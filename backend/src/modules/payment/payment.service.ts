import { Types } from "mongoose";
import type {
  AdminInvoiceInDto,
  AdminPaymentListOutDto,
  CheckoutDomainOutDto,
  CheckoutEmailOutDto,
  CheckoutInDto,
  CheckoutItemInDto,
  CheckoutLineOutDto,
  CheckoutSwitchOutDto,
  CheckoutOutDto,
  CheckoutQuoteOutDto,
  PaymentListOutDto,
  PaymentOutDto,
  SettlePaymentInDto,
} from "../../dto/payment.dto";
import { env } from "../../environment/env";
import { logger } from "../../logger/logger";
import { nextSequence } from "../../models/counter/counter.model";
import type {
  PaymentInterface,
  CheckoutPlacement,
  PaymentCurrency,
  PaymentItem,
  PaymentSource,
  PaymentStatus,
  UsdQuote,
} from "../../models/payment/payment.interface";
import type { BillingRegion } from "../../models/user/user.interface";
import { PaymentModel } from "../../models/payment/payment.model";
import { PurchaseModel } from "../../models/purchase/purchase.model";
import { UserModel } from "../../models/user/user.model";
import { UserProductPeriodModel } from "../../models/userProductPeriod/userProductPeriod.model";
import { escapeRegex } from "../../validation/adminUser";
import { isOwnCustomApp } from "../customApp/customApp.link";
import {
  domainPaid,
  quoteDomain,
  type DomainQuote,
  type PaidDomain,
} from "../domain/domain.orders";
import type { EmailMonths } from "../../models/emailDomain/emailDomain.interface";
import {
  emailPaidNow,
  quoteEmail,
  type EmailQuote,
  type PaidEmail,
} from "../email/email.orders";
import { storageLabel } from "../email/emailPrice.service";
import { newWebsiteTemplateOf, websiteNameOf } from "../deployment/websiteName";
import {
  isWebsite,
  productService,
  toProductSummary,
} from "../product/product.service";
import { FIRST_SLOT, slotFilter, slotOf, type Slot } from "../../utils/slot";
import {
  AlreadyOwnedError,
  purchaseService,
} from "../purchase/purchase.service";
import type { VariantApplyMode } from "../../models/userProductPeriod/userProductPeriod.interface";
import {
  lineName,
  variantIdOf,
  variantOf,
  variantsOf,
} from "../product/product.variants";
import { PlanScheduleError } from "../userProduct/userProduct.planner";
import { userProductService } from "../userProduct/userProduct.service";
import {
  clampQuantity,
  discounted,
  formatInvoiceNumber,
  lineAmount,
  MAX_CHECKOUT_LINES,
  maxQuantity,
  mergeDuplicateItems,
  offeredPlans,
  planDiscount,
  totalAmount,
} from "./checkout.rules";
import {
  MidtransProvider,
  midtransStatus,
  type MidtransNotification,
} from "./midtrans.provider";
import { exchangeRates, usdCentsToIdr } from "./exchangeRate";
import { formatMoney } from "./money";
import {
  allowAllProvider,
  type PaymentProvider,
  type ProviderStatus,
  type SavedCardInfo,
} from "./payment.provider";
import { mongoSavedCards } from "./savedCard";
import { UserError } from "../../utils/userError";

const logSource = "modules/payment/payment.service.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

/** A grant held longer than this is assumed crashed and may be retried. */
const GRANT_CLAIM_STALE_MS = 2 * 60_000;
/** Ask the provider about one payment at most this often. */
const CHECK_THROTTLE_MS = 5_000;
/** Paid invoices shown for one website; older ones are under billing. */
const MAX_WEBSITE_INVOICES = 10;
/** Pending payments are kept this long past expiry for late settlements. */
const EXPIRY_GRACE_MS = 15 * 60_000;

/** A payment as the service works with it. */
export type PaymentRecord = PaymentInterface & { id: string };

type Product = Awaited<ReturnType<typeof productService.get>>;

/** Thrown when checkout is refused for a reason the user can fix. */
export class CheckoutError extends UserError {
  constructor(message: string) {
    super(message, 409);
  }
}

/** Thrown when the provider refused to charge an invoice it was given. */
export class ChargeFailedError extends UserError {
  constructor(
    readonly paymentId: string,
    readonly reason: string,
  ) {
    super(`Payment failed: ${reason}`, 400);
  }
}

/** How an auto-renewal charge went. */
export type RenewalResult =
  | { status: "paid" | "pending"; paymentId: string }
  /** `paymentId` is null when nothing was charged, e.g. no saved card. */
  | { status: "failed"; paymentId: string | null; reason: string };

/** The card each user saved for auto-renewal. */
export interface SavedCards {
  /** Who the user is to the provider; made on first use. */
  customerRefOf(userId: string): Promise<string>;
  /** The token to charge, or null when no card is saved. */
  tokenOf(userId: string): Promise<string | null>;
  /** Keep the card saved with this payment, replacing any earlier one. */
  save(userId: string, paymentId: string, card: SavedCardInfo): Promise<void>;
}

/** How an invoice is charged, beyond the default Snap payment. */
type ChargeMode = {
  /** Save the card paid with, for auto-renewal. */
  saveCard?: boolean;
  /** Charge this saved card at once. */
  savedCardToken?: string | null;
};

/** Longest an admin invoice may stay open. */
export const MAX_INVOICE_DUE_DAYS = 90;

/** A priced line about to go on an invoice. */
type InvoiceLine = Omit<
  PaymentItem,
  "productId" | "domainId" | "emailId" | "periodIds" | "purchaseId"
> & {
  productId: string | null;
  domainId?: string | null;
  emailId?: string | null;
};

/** A priced domain about to go on an invoice. */
type PricedDomainLine = CheckoutDomainOutDto & {
  /** For one year. */
  priceIdr: number;
};

/** A priced email about to go on an invoice. */
type PricedEmailLine = CheckoutEmailOutDto & { priceIdr: number };

const NO_RATE = "Dollar prices are unavailable right now: try again later";

/**
 * The currency a billing region sees prices in. Outside Indonesia prices
 * are in US dollars, but Midtrans charges their rupiah worth.
 */
export function currencyOf(region: BillingRegion): PaymentCurrency {
  return region === "INTL" ? "USD" : "IDR";
}

/**
 * Where payments are stored. A small seam so the checkout and grant rules
 * can be tested without MongoDB; `mongoPaymentStore` is the real one.
 */
export interface PaymentStore {
  create(
    doc: Omit<PaymentInterface, "createdAt" | "updatedAt">,
  ): Promise<string>;
  get(id: string): Promise<PaymentRecord | null>;
  /** Set fields; with `onlyIf`, only while the payment has one of these statuses. Returns whether it changed. */
  update(
    id: string,
    set: Partial<PaymentInterface>,
    onlyIf?: PaymentStatus[],
  ): Promise<boolean>;
  /** Take the right to grant a paid payment. Null when granted or someone else holds it. */
  claimGrant(id: string, now: Date): Promise<PaymentRecord | null>;
  /**
   * Unpaid, unexpired invoices of this user that hold one of these
   * products; with `sources`, only invoices made that way.
   */
  pendingHolding(
    userId: string,
    productIds: string[],
    now: Date,
    sources?: PaymentSource[],
  ): Promise<{ invoiceNumber: string; productId: string }[]>;
  /** The user's unpaid invoices from their own checkouts. */
  pendingCheckouts(userId: string): Promise<PaymentRecord[]>;
  /** Every unpaid invoice of this user that pays for this website, made any way. */
  pendingForWebsite(
    userId: string,
    productId: string,
    slot: Slot,
  ): Promise<PaymentRecord[]>;
  /** Periods this payment already created for a product (and website). */
  periodIdsFrom(
    paymentId: string,
    productId: string,
    slot?: Slot,
  ): Promise<string[]>;
  purchaseOf(
    userId: string,
    productId: string,
  ): Promise<{ id: string; paymentId: string | null } | null>;
  /** The payment a provider knows by this transaction id. */
  findByReference(
    provider: string,
    reference: string,
  ): Promise<PaymentRecord | null>;
}

/** Where a user is billed, and whether that can still change. */
export interface BillingProfiles {
  regionOf(userId: string): Promise<{ region: BillingRegion; locked: boolean }>;
  /** Fix the region once the user has checked out in it. */
  lockRegion(userId: string, region: BillingRegion): Promise<void>;
}

/** Everyone is billed in Indonesia: for tests. */
export const indonesiaOnly: BillingProfiles = {
  regionOf: async () => ({ region: "ID", locked: false }),
  lockRegion: async () => {},
};

type Deps = {
  /** Charges every invoice, in rupiah. Null when none is set up: checkout is refused. */
  provider: PaymentProvider | null;
  /** Missing: everyone is billed in Indonesia. */
  billing?: BillingProfiles;
  /** Rupiah per US dollar, for prices shown in dollars; null when unknown. */
  usdToIdr(): Promise<number | null>;
  products: Pick<typeof productService, "get">;
  userProducts: Pick<
    typeof userProductService,
    | "planAppendFor"
    | "grant"
    | "hasHadPeriod"
    | "planSwitchFor"
    | "switchNow"
    | "latestVariantOf"
  >;
  purchases: Pick<typeof purchaseService, "owns" | "grant">;
  store: PaymentStore;
  /** Missing: cards cannot be saved, so nothing renews by itself. */
  cards?: SavedCards;
  /** Missing: no one has a custom app. Its hidden product is open to them. */
  isOwnCustomApp?(userId: string, productId: string): Promise<boolean>;
  /**
   * The name of one of the user's websites (see utils/slot), or null when
   * they have no such website. Missing: no one has a website.
   */
  websiteName?(
    userId: string,
    productId: string,
    slot: Slot,
  ): Promise<string | null>;
  /**
   * The template a website that was never turned on is to start with (null
   * inside: blank), or null for any other website. Missing: none is new.
   */
  newWebsiteTemplate?(
    userId: string,
    productId: string,
    slot: Slot,
  ): Promise<{ templateId: string | null } | null>;
  /** Missing: no domains are sold. */
  domains?: {
    /** `websites`: those on the same checkout, as "productId:slot". */
    quote(
      userId: string,
      domainId: string,
      websites: string[],
      now: Date,
      years: number,
    ): Promise<DomainQuote | null>;
    /** What an admin must look at, or null. Safe to call again. */
    paid(line: PaidDomain, now: Date): Promise<string | null>;
  };
  /** As for domains. Missing: no email is sold. */
  emails?: {
    /** The email chosen with a domain that is not paid yet, if any. */
    quote(userId: string, domainId: string): Promise<EmailQuote | null>;
    paid(line: PaidEmail, now: Date): Promise<string | null>;
  };
  customerEmail(userId: string): Promise<string>;
  nextInvoiceNumber(now: Date): Promise<string>;
  /** After products are granted: e.g. email the invoice. Errors are logged. */
  onGranted(paymentId: string): Promise<void>;
  finishUrl(paymentId: string): string;
};

function toRecord(
  doc: PaymentInterface & { _id: Types.ObjectId },
): PaymentRecord {
  return { ...doc, id: doc._id.toString() };
}

export const mongoPaymentStore: PaymentStore = {
  async create(doc) {
    const created = await PaymentModel.create(doc);
    return created.id as string;
  },
  async get(id) {
    if (!Types.ObjectId.isValid(id)) return null;
    const doc = await PaymentModel.findById(id).lean().exec();
    return doc ? toRecord(doc) : null;
  },
  async update(id, set, onlyIf) {
    const result = await PaymentModel.updateOne(
      { _id: id, ...(onlyIf ? { status: { $in: onlyIf } } : {}) },
      { $set: set },
    ).exec();
    return result.modifiedCount > 0;
  },
  async claimGrant(id, now) {
    const doc = await PaymentModel.findOneAndUpdate(
      {
        _id: id,
        status: "paid",
        grantedAt: null,
        $or: [
          { grantClaimedAt: null },
          {
            grantClaimedAt: {
              $lte: new Date(now.getTime() - GRANT_CLAIM_STALE_MS),
            },
          },
        ],
      },
      { $set: { grantClaimedAt: now } },
      { returnDocument: "after" },
    )
      .lean()
      .exec();
    return doc ? toRecord(doc) : null;
  },
  async pendingHolding(userId, productIds, now, sources) {
    if (productIds.length === 0) return [];
    const docs = await PaymentModel.find({
      userId,
      status: "pending",
      expiresAt: { $gt: now },
      "items.productId": { $in: productIds },
      // Invoices from before sources existed were all checkouts.
      ...(sources
        ? sources.includes("checkout")
          ? { source: { $in: [...sources, null] } }
          : { source: { $in: sources } }
        : {}),
    })
      .select("invoiceNumber items.productId")
      .lean()
      .exec();
    return docs.flatMap((doc) =>
      doc.items.flatMap((item) => {
        const productId = item.productId?.toString();
        return productId && productIds.includes(productId)
          ? [{ invoiceNumber: doc.invoiceNumber, productId }]
          : [];
      }),
    );
  },
  async pendingCheckouts(userId) {
    const docs = await PaymentModel.find({
      userId,
      status: "pending",
      // Older invoices have no source: they were checkouts.
      source: { $nin: ["admin", "renewal"] },
    })
      .lean()
      .exec();
    return docs.map(toRecord);
  },
  async pendingForWebsite(userId, productId, slot) {
    const docs = await PaymentModel.find({
      userId,
      status: "pending",
      items: {
        $elemMatch: {
          productId: new Types.ObjectId(productId),
          ...slotFilter(slot),
        },
      },
    })
      .lean()
      .exec();
    return docs.map(toRecord);
  },
  async periodIdsFrom(paymentId, productId, slot = FIRST_SLOT) {
    const ids = await UserProductPeriodModel.find({
      paymentId,
      productId,
      ...slotFilter(slot),
    })
      .distinct("_id")
      .exec();
    return ids.map((id) => id.toString());
  },
  async purchaseOf(userId, productId) {
    const doc = await PurchaseModel.findOne({ userId, productId })
      .lean()
      .exec();
    if (!doc) return null;
    return {
      id: doc._id.toString(),
      paymentId: doc.paymentId?.toString() ?? null,
    };
  },
  async findByReference(provider, reference) {
    const doc = await PaymentModel.findOne({ provider, reference })
      .lean()
      .exec();
    return doc ? toRecord(doc) : null;
  },
};

export function toPaymentOut(
  payment: PaymentRecord,
  user: { id: string; email: string } | null = null,
  now: Date = new Date(),
): PaymentOutDto {
  const payable =
    payment.status === "pending" && payment.expiresAt.getTime() > now.getTime();
  return {
    id: payment.id,
    invoiceNumber: payment.invoiceNumber,
    status: payment.status,
    // Older documents read through `lean()` have no source yet.
    source: payment.source ?? "checkout",
    currency: payment.currency ?? "IDR",
    amount: payment.amount,
    items: payment.items.map((item) => ({
      productId: item.productId?.toString() ?? null,
      name: item.name,
      description: item.description ?? null,
      kind: item.kind,
      unitPrice: item.unitPrice,
      discountPercent: item.discountPercent ?? 0,
      quantity: item.quantity,
      durationDays: item.durationDays,
      months: item.kind === "email" ? (item.months ?? 12) : null,
      variantId: item.variantId ?? null,
      slot: item.kind === "subscription" ? slotOf(item.slot) : null,
      amount: item.amount,
    })),
    provider: payment.provider,
    paymentType: payment.paymentType,
    redirectUrl: payable ? payment.redirectUrl : null,
    snapToken: payable ? payment.snapToken : null,
    usdQuote: payment.usdQuote ?? null,
    expiresAt: payment.expiresAt.toISOString(),
    paidAt: payment.paidAt?.toISOString() ?? null,
    settlement: payment.settlement
      ? {
          kind: payment.settlement.kind,
          at: payment.settlement.at.toISOString(),
          // `user` is only filled for admins, and so are these.
          reason: user ? payment.settlement.reason : null,
          by: user ? payment.settlement.by.email : null,
        }
      : null,
    grantedAt: payment.grantedAt?.toISOString() ?? null,
    needsReview: payment.needsReview,
    reviewNote: payment.reviewNote,
    failureReason: payment.failureReason,
    createdAt: (payment.createdAt ?? now).toISOString(),
    user,
  };
}

type PricedLine = CheckoutLineOutDto & {
  productDoc: Product;
  /** What one unit is charged, in rupiah: the dollar price converted outside Indonesia. */
  unitPriceIdr: number;
};

/**
 * Checkout: a user pays for one or more products at once and gets one
 * invoice. Listed products are open to anyone; a subscription hidden from
 * pricing is open only to those who have or had it, and a custom app to the
 * customer it was made for.
 *
 * - Each unit of a subscription adds one period of its duration after
 *   whatever the user already has of it.
 * - A one-time product is owned for good once paid, and can be bought once.
 * - Nothing is granted until the provider says the money is in.
 */
export class PaymentService {
  constructor(private readonly deps: Deps) {}

  private get billing(): BillingProfiles {
    return this.deps.billing ?? indonesiaOnly;
  }

  /** The provider a payment was made with, when it is still set up. */
  private providerNamed(name: string): PaymentProvider | null {
    const { provider } = this.deps;
    return provider?.name === name ? provider : null;
  }

  /** Where this user is billed. */
  async regionOf(
    userId: string,
  ): Promise<{ region: BillingRegion; locked: boolean }> {
    return this.billing.regionOf(userId);
  }

  /** Rupiah per dollar when the region sees dollar prices; else null. */
  private async rateFor(region: BillingRegion): Promise<number | null> {
    return region === "INTL" ? this.deps.usdToIdr() : null;
  }

  /** Price these items now, saying what stops each from being bought. */
  async quote(
    userId: string,
    items: CheckoutItemInDto[],
    now: Date = new Date(),
    domainId: string | null = null,
    domainYears = 1,
  ): Promise<CheckoutQuoteOutDto> {
    const { region, locked } = await this.regionOf(userId);
    const rate = await this.rateFor(region);
    const lines = await this.priceLines(userId, items, now, region, rate);
    const domain = domainId
      ? await this.priceDomain(
          userId,
          { id: domainId, years: domainYears },
          lines,
          now,
          region,
          rate,
        )
      : null;
    const email = domain
      ? await this.priceEmail(userId, domain.id, region, rate)
      : null;
    return {
      ...this.toQuote(lines, rate, domain, email),
      currency: currencyOf(region),
      region,
      regionLocked: locked,
    };
  }

  private toQuote(
    lines: PricedLine[],
    rate: number | null,
    domain: PricedDomainLine | null,
    email: PricedEmailLine | null,
  ): Omit<CheckoutQuoteOutDto, "currency" | "region" | "regionLocked"> {
    const ok = lines.filter((line) => !line.problem);
    const okDomain = domain?.problem ? null : domain;
    const okEmail = email?.problem ? null : email;
    const out = lines.map(
      ({ productDoc: _product, unitPriceIdr: _idr, ...line }) => line,
    );
    return {
      lines: out,
      domain: domain
        ? {
            id: domain.id,
            name: domain.name,
            years: domain.years,
            yearOptions: domain.yearOptions,
            unitPrice: domain.unitPrice,
            amount: domain.amount,
            problem: domain.problem,
          }
        : null,
      email: email
        ? {
            id: email.id,
            name: email.name,
            productId: email.productId,
            slot: email.slot,
            storageGb: email.storageGb,
            months: email.months,
            amount: email.amount,
            problem: email.problem,
          }
        : null,
      total: ok.reduce(
        (sum, line) => sum + line.amount,
        (okDomain?.amount ?? 0) + (okEmail?.amount ?? 0),
      ),
      canCheckout:
        (out.length > 0 || domain !== null) &&
        out.every((line) => !line.problem) &&
        !domain?.problem &&
        !email?.problem,
      charge:
        rate === null
          ? null
          : {
              currency: "IDR",
              total: ok.reduce(
                (sum, line) =>
                  sum + lineAmount(line.unitPriceIdr, line.quantity),
                (okDomain ? lineAmount(okDomain.priceIdr, okDomain.years) : 0) +
                  (okEmail?.priceIdr ?? 0),
              ),
              usdToIdr: rate,
            },
    };
  }

  /**
   * The domain the user chose, priced now. Priced in rupiah like a custom
   * app: abroad, dollars show what that is worth.
   */
  private async priceDomain(
    userId: string,
    { id, years }: { id: string; years: number },
    lines: PricedLine[],
    now: Date,
    region: BillingRegion,
    rate: number | null,
  ): Promise<PricedDomainLine | null> {
    const quote = await this.deps.domains?.quote(
      userId,
      id,
      lines.flatMap(({ site, product }) =>
        site ? [`${product.id}:${site.slot}`] : [],
      ),
      now,
      years,
    );
    if (!quote) return null;
    const noRate = region === "INTL" && !rate;
    const unitPrice = rate
      ? Math.round((quote.priceIdr / rate) * 100)
      : quote.priceIdr;
    return {
      ...quote,
      unitPrice,
      amount: lineAmount(unitPrice, quote.years),
      problem: quote.problem ?? (noRate ? NO_RATE : null),
    };
  }

  /** The email chosen with that domain, priced now, as the domain is. */
  private async priceEmail(
    userId: string,
    domainId: string,
    region: BillingRegion,
    rate: number | null,
  ): Promise<PricedEmailLine | null> {
    const quote = await this.deps.emails?.quote(userId, domainId);
    if (!quote) return null;
    return {
      ...quote,
      amount: rate ? Math.round((quote.priceIdr / rate) * 100) : quote.priceIdr,
      problem: quote.problem ?? (region === "INTL" && !rate ? NO_RATE : null),
    };
  }

  private toEmailLine(email: {
    id: string;
    name: string;
    description: string;
    /** For all of `months`. */
    priceIdr: number;
    months: EmailMonths;
  }): InvoiceLine {
    return {
      productId: null,
      emailId: email.id,
      months: email.months,
      name: email.name,
      description: email.description,
      kind: "email",
      unitPrice: email.priceIdr,
      quantity: 1,
      durationDays: null,
      variantId: null,
      applyVariant: null,
      placement: null,
      amount: email.priceIdr,
    };
  }

  private toDomainLine(domain: {
    id: string;
    name: string;
    /** For one year. */
    priceIdr: number;
    years: number;
  }): InvoiceLine {
    return {
      productId: null,
      domainId: domain.id,
      name: domain.name,
      description: null,
      kind: "domain",
      unitPrice: domain.priceIdr,
      quantity: domain.years,
      durationDays: null,
      variantId: null,
      applyVariant: null,
      placement: null,
      amount: lineAmount(domain.priceIdr, domain.years),
    };
  }

  private async priceLines(
    userId: string,
    rawItems: CheckoutItemInDto[],
    now: Date,
    region: BillingRegion,
    rate: number | null,
  ): Promise<PricedLine[]> {
    const { products, userProducts, purchases, store } = this.deps;
    const intl = region === "INTL";
    const items = mergeDuplicateItems(rawItems).slice(0, MAX_CHECKOUT_LINES);

    const found: {
      product: Product;
      quantity: number;
      variantId: string | null;
      applyVariant: VariantApplyMode;
      placement: CheckoutPlacement;
      slot: Slot;
    }[] = [];
    for (const item of items) {
      try {
        const product = await products.get(item.productId);
        // Only website products have more than one per user.
        const slot = isWebsite(product) ? slotOf(item.slot) : FIRST_SLOT;
        found.push({
          product,
          quantity: item.quantity,
          slot,
          // No variant named: extend the one the user is on, else the base.
          variantId:
            item.variantId ??
            (product.kind === "subscription"
              ? await userProducts.latestVariantOf(
                  userId,
                  item.productId,
                  now,
                  slot,
                )
              : null),
          applyVariant: item.applyVariant ?? "auto",
          placement: item.placement ?? "after",
        });
      } catch {
        // Gone for good: nothing to show or buy.
      }
    }

    // The user's own unpaid checkouts do not block: a new checkout voids
    // them. An invoice an admin made does.
    const pending = await store.pendingHolding(
      userId,
      found
        .filter(({ product }) => product.kind === "oneTime")
        .map(({ product }) => product.id as string),
      now,
      ["admin"],
    );

    const lines: PricedLine[] = [];
    for (const {
      product,
      quantity: wanted,
      variantId,
      applyVariant,
      placement,
      slot,
    } of found) {
      const productId = product.id as string;
      const website = isWebsite(product);
      const siteName = website
        ? ((await this.deps.websiteName?.(userId, productId, slot)) ?? null)
        : null;
      const isSubscription = product.kind === "subscription";
      const quantity = clampQuantity(product.kind, wanted);
      const variant = isSubscription ? variantOf(product, variantId) : null;
      const customApp =
        !product.showOnPricingPage &&
        ((await this.deps.isOwnCustomApp?.(userId, productId)) ?? false);
      // What the line costs: the chosen variant, or the product as it was.
      const ownPriceUsd = isSubscription
        ? (variant?.priceUsdCents ?? null)
        : (product.priceUsdCents ?? null);
      // A custom app is priced in rupiah for its one customer, wherever they
      // are: abroad, dollars only show what that is worth.
      const rupiahOnly = intl && customApp && ownPriceUsd === null;
      const unitPriceUsd =
        rupiahOnly && rate
          ? Math.round(((variant?.priceIdr ?? product.priceIdr) / rate) * 100)
          : ownPriceUsd;
      const listPrice = intl
        ? (unitPriceUsd ?? 0)
        : (variant?.priceIdr ?? product.priceIdr);
      const plans = isSubscription ? offeredPlans(product.periodPlans) : [];
      const discountPercent = planDiscount(plans, quantity);
      const unitPrice = discounted(listPrice, discountPercent);
      const unitPriceIdr = rupiahOnly
        ? discounted(variant?.priceIdr ?? product.priceIdr, discountPercent)
        : intl
          ? usdCentsToIdr(unitPrice, rate ?? 0)
          : unitPrice;
      const durationDays = isSubscription
        ? (variant?.durationDays ?? product.durationDays)
        : null;
      let problem: string | null = null;
      let switchOut: CheckoutSwitchOutDto | null = null;

      if (product.deletedAt) {
        problem = "No longer available";
      } else if (website && siteName === null) {
        problem = "Set up the website first, then pay for it there";
      } else if (isSubscription && !variant) {
        problem = "This variant is no longer available: choose another";
      } else if (intl && unitPriceUsd === null && !rupiahOnly) {
        problem = "Not available outside Indonesia yet";
      } else if (intl && rate === null) {
        problem = "Dollar prices are unavailable right now: try again later";
      } else if (
        !product.showOnPricingPage &&
        !(
          product.kind === "subscription" &&
          (customApp ||
            (await userProducts.hasHadPeriod(userId, productId, slot)))
        )
      ) {
        problem = "Not available for checkout";
      } else if (isSubscription) {
        if (!durationDays || !variant) {
          problem = "This subscription has no duration set";
        } else {
          try {
            if (placement === "now") {
              const plan = await userProducts.planSwitchFor(
                userId,
                product,
                variant.id,
                durationDays * quantity,
                now,
                slot,
              );
              switchOut = {
                creditIdr: plan.creditIdr,
                bonusDays: Math.round((plan.bonusMs / DAY_MS) * 10) / 10,
                endsAt: plan.endsAt.toISOString(),
              };
            } else {
              await userProducts.planAppendFor(
                userId,
                productId,
                { kind: "days", days: durationDays },
                now,
                slot,
              );
            }
          } catch (error) {
            if (!(error instanceof PlanScheduleError)) throw error;
            problem = error.message;
          }
        }
      } else if (await purchases.owns(userId, productId)) {
        problem = "You already own this";
      } else {
        const held = pending.find((p) => p.productId === productId);
        if (held) {
          problem = `Already in unpaid invoice ${held.invoiceNumber}: pay or cancel it first`;
        }
      }

      lines.push({
        productDoc: product,
        unitPriceIdr,
        product: toProductSummary(product),
        unitPrice,
        listPrice,
        discountPercent,
        plans: plans.map((plan) => ({
          periods: plan.periods,
          discountPercent: plan.discountPercent,
        })),
        quantity,
        maxQuantity: maxQuantity(product.kind),
        durationDays,
        amount: lineAmount(unitPrice, quantity),
        variant: variant ? { id: variant.id, name: variant.name } : null,
        variants: isSubscription
          ? variantsOf(product).flatMap((option) => {
              const price = intl ? option.priceUsdCents : option.priceIdr;
              // Outside Indonesia, only variants with a USD price are sold.
              if (price === null) return [];
              return [
                {
                  id: option.id,
                  name: option.name,
                  specs: option.specs,
                  unitPrice: price,
                  durationDays: option.durationDays,
                },
              ];
            })
          : [],
        applyVariant: isSubscription ? applyVariant : null,
        placement: isSubscription ? placement : null,
        switch: switchOut,
        site: website && siteName !== null ? { slot, name: siteName } : null,
        problem,
      });
    }
    await this.refuseOtherTemplates(userId, lines);
    return lines;
  }

  /**
   * A template bought together with a new website must be the one chosen for
   * it. A page opened before the choice changed would sell the old one.
   */
  private async refuseOtherTemplates(
    userId: string,
    lines: PricedLine[],
  ): Promise<void> {
    const templates = lines.filter((line) => line.productDoc.template);
    if (templates.length === 0) return;
    const choices: (string | null)[] = [];
    for (const { site, productDoc } of lines) {
      if (!site) continue;
      const choice = await this.deps.newWebsiteTemplate?.(
        userId,
        productDoc.id as string,
        slotOf(site.slot),
      );
      if (choice) choices.push(choice.templateId);
    }
    if (choices.length === 0) return;
    for (const line of templates) {
      if (!line.problem && !choices.includes(line.product.id)) {
        line.problem =
          "Not the template chosen for this website: choose it in the Template step first";
      }
    }
  }

  async checkout(
    userId: string,
    input: CheckoutInDto,
    now: Date = new Date(),
  ): Promise<CheckoutOutDto> {
    if (input.items.length === 0 && !input.domainId) {
      throw new CheckoutError("Choose at least one product");
    }
    if (input.items.length > MAX_CHECKOUT_LINES) {
      throw new CheckoutError(
        `At most ${MAX_CHECKOUT_LINES} products per checkout`,
      );
    }

    const { region } = await this.regionOf(userId);
    const rate = await this.rateFor(region);
    const lines = await this.priceLines(userId, input.items, now, region, rate);
    if (lines.length < mergeDuplicateItems(input.items).length) {
      throw new CheckoutError("A product in your checkout no longer exists");
    }
    const blocked = lines.find((line) => line.problem);
    if (blocked) {
      throw new CheckoutError(`${blocked.product.name}: ${blocked.problem}`);
    }

    let domain: PricedDomainLine | null = null;
    if (input.domainId) {
      domain = await this.priceDomain(
        userId,
        { id: input.domainId, years: input.domainYears ?? 1 },
        lines,
        now,
        region,
        rate,
      );
      if (!domain) {
        throw new CheckoutError(
          "The domain in your checkout is no longer chosen: load the page again",
        );
      }
      if (domain.problem) {
        throw new CheckoutError(`${domain.name}: ${domain.problem}`);
      }
    }

    // Only the one they saw: chosen again meanwhile, it is another one.
    let email: PricedEmailLine | null = null;
    if (input.emailId) {
      email =
        domain && (await this.priceEmail(userId, domain.id, region, rate));
      if (email?.id !== input.emailId) {
        throw new CheckoutError(
          "The email in your checkout just changed: load the page again",
        );
      }
      if (email.problem) {
        throw new CheckoutError(`Email for ${email.name}: ${email.problem}`);
      }
    }

    let savedCardToken: string | null = null;
    if (input.payWithSavedCard) {
      savedCardToken = (await this.deps.cards?.tokenOf(userId)) ?? null;
      if (!savedCardToken) {
        throw new CheckoutError("You have no saved card: pay another way");
      }
    }
    const renewing = new Set(
      input.items
        .filter((item) => item.autoRenew)
        .map((item) => `${item.productId}:${item.slot ?? FIRST_SLOT}`),
    );
    const invoiceLines: InvoiceLine[] = [
      // First: a paid website may be turned on at once.
      ...(domain ? [this.toDomainLine(domain)] : []),
      // After its domain: it is only set up for one that is paid.
      ...(email
        ? [
            this.toEmailLine({
              ...email,
              description: storageLabel(email.storageGb),
            }),
          ]
        : []),
      ...lines.map((line) => ({
        ...this.toInvoiceLine(line),
        autoRenew:
          line.product.kind === "subscription" &&
          renewing.has(`${line.product.id}:${line.site?.slot ?? FIRST_SLOT}`),
      })),
    ];

    const created = await this.issue(
      userId,
      invoiceLines,
      new Date(now.getTime() + env.paymentTtlMinutes * 60_000),
      "checkout",
      now,
      this.usdQuoteOf(
        [...lines, ...(domain ? [domain] : []), ...(email ? [email] : [])],
        rate,
      ),
      {
        saveCard:
          !savedCardToken && invoiceLines.some((line) => line.autoRenew),
        savedCardToken,
      },
    );
    await this.billing.lockRegion(userId, region);
    await this.voidEarlierCheckouts(userId, created);
    return created;
  }

  /**
   * Midtrans charges rupiah: dollar prices go on the invoice converted, and
   * the dollar total is kept to show what the customer was quoted.
   */
  private usdQuoteOf(
    lines: { amount: number }[],
    rate: number | null,
  ): UsdQuote | null {
    return rate === null
      ? null
      : {
          amountCents: lines.reduce((sum, line) => sum + line.amount, 0),
          rate,
        };
  }

  private toInvoiceLine(line: PricedLine): InvoiceLine {
    return {
      productId: line.product.id,
      name: lineName(line.productDoc, line.variant),
      // Which website it pays for, on the invoice too.
      description: line.site?.name ?? null,
      slot: line.site?.slot ?? null,
      kind: line.product.kind,
      unitPrice: line.unitPriceIdr,
      discountPercent: line.discountPercent || null,
      quantity: line.quantity,
      durationDays: line.durationDays,
      variantId: line.variant?.id ?? null,
      applyVariant: line.applyVariant,
      placement: line.placement,
      amount: lineAmount(line.unitPriceIdr, line.quantity),
    };
  }

  /**
   * What the next renewal would cost: as many periods as `item` says while
   * that many cost less, else one, so a plan that ended never bills several
   * periods at full price.
   */
  async quoteRenewal(
    userId: string,
    item: CheckoutItemInDto,
    now: Date = new Date(),
  ): Promise<CheckoutQuoteOutDto> {
    const quote = await this.quote(userId, [item], now);
    return item.quantity === 1 || quote.lines[0]?.discountPercent
      ? quote
      : this.quote(userId, [{ ...item, quantity: 1 }], now);
  }

  /**
   * Charge the user's saved card for the next renewal of a subscription (see
   * `quoteRenewal`), priced as a checkout would be today (dollar prices at today's rate). It
   * starts after what the user has. Nothing is charged when there is no
   * saved card or the product cannot be bought; a refused charge leaves a
   * failed invoice.
   * - `variantId`: the variant to renew with; null keeps the one the user
   *   is on.
   */
  async renew(
    userId: string,
    productId: string,
    variantId: string | null,
    now: Date = new Date(),
    slot: Slot = FIRST_SLOT,
    quantity = 1,
  ): Promise<RenewalResult> {
    const token = (await this.deps.cards?.tokenOf(userId)) ?? null;
    if (!token) {
      return { status: "failed", paymentId: null, reason: "No saved card" };
    }
    const { region } = await this.regionOf(userId);
    const rate = await this.rateFor(region);
    const price = async (periods: number) => {
      const [priced] = await this.priceLines(
        userId,
        [
          {
            productId,
            quantity: periods,
            variantId,
            applyVariant: "auto",
            placement: "after",
            slot,
          },
        ],
        now,
        region,
        rate,
      );
      return priced;
    };
    let line = await price(quantity);
    if (line && line.quantity > 1 && !line.discountPercent) {
      line = await price(1);
    }
    if (!line || line.product.kind !== "subscription") {
      return {
        status: "failed",
        paymentId: null,
        reason: "The product no longer exists",
      };
    }
    if (line.problem) {
      return { status: "failed", paymentId: null, reason: line.problem };
    }

    try {
      const out = await this.issue(
        userId,
        [this.toInvoiceLine(line)],
        new Date(now.getTime() + env.paymentTtlMinutes * 60_000),
        "renewal",
        now,
        this.usdQuoteOf([line], rate),
        { savedCardToken: token },
      );
      return {
        status: out.status === "paid" ? "paid" : "pending",
        paymentId: out.paymentId,
      };
    } catch (error) {
      if (!(error instanceof ChargeFailedError)) throw error;
      return {
        status: "failed",
        paymentId: error.paymentId,
        reason: error.reason,
      };
    }
  }

  /**
   * Bills a user for another year of their domain. Like an admin's invoice,
   * a new checkout does not void it.
   */
  async issueDomainRenewal(
    userId: string,
    domain: { id: string; name: string; priceIdr: number },
    expiresAt: Date,
    now: Date = new Date(),
  ): Promise<CheckoutOutDto> {
    const { region } = await this.regionOf(userId);
    const rate = await this.rateFor(region);
    // Without it the invoice would offer Indonesian ways to pay only.
    if (region === "INTL" && !rate) {
      throw new CheckoutError(
        "Dollar prices are unavailable right now: try again later",
      );
    }
    const amount = rate ? Math.round((domain.priceIdr / rate) * 100) : 0;
    return this.issue(
      userId,
      [
        {
          ...this.toDomainLine({ ...domain, years: 1 }),
          description: "Renewal",
        },
      ],
      expiresAt,
      "admin",
      now,
      this.usdQuoteOf([{ amount }], rate),
    );
  }

  /**
   * Bills a user for a month or year of email on a domain. A renewal is like an
   * admin's invoice: a new checkout does not void it.
   */
  async issueEmail(
    userId: string,
    email: {
      id: string;
      name: string;
      storage: string;
      priceIdr: number;
      months: EmailMonths;
    },
    renewal: boolean,
    expiresAt: Date,
    now: Date = new Date(),
  ): Promise<CheckoutOutDto> {
    const { region } = await this.regionOf(userId);
    const rate = await this.rateFor(region);
    if (region === "INTL" && !rate) {
      throw new CheckoutError(
        "Dollar prices are unavailable right now: try again later",
      );
    }
    const amount = rate ? Math.round((email.priceIdr / rate) * 100) : 0;
    return this.issue(
      userId,
      [
        this.toEmailLine({
          ...email,
          description: renewal ? `${email.storage}, renewal` : email.storage,
        }),
      ],
      expiresAt,
      renewal ? "admin" : "checkout",
      now,
      this.usdQuoteOf([{ amount }], rate),
    );
  }

  /** Keep a card the provider saved. Logged, not thrown: granting goes on. */
  private async keepSavedCard(
    userId: string,
    paymentId: string,
    card: SavedCardInfo | null | undefined,
  ): Promise<void> {
    if (!card || !this.deps.cards) return;
    try {
      await this.deps.cards.save(userId, paymentId, card);
    } catch (error) {
      logger.error(
        `Could not save the card of payment ${paymentId}: ${error instanceof Error ? error.message : String(error)}`,
        logSource,
        "keepSavedCard",
      );
    }
  }

  /**
   * One open checkout per user: once a new one exists, the user's earlier
   * unpaid checkouts are cancelled and closed at the provider. Invoices an
   * admin made are left alone.
   */
  private async voidEarlierCheckouts(
    userId: string,
    created: CheckoutOutDto,
  ): Promise<void> {
    const earlier = (await this.deps.store.pendingCheckouts(userId)).filter(
      (payment) => payment.id !== created.paymentId,
    );
    for (const payment of earlier) {
      const voided = await this.deps.store.update(
        payment.id,
        {
          status: "cancelled",
          failureReason: `Replaced by ${created.invoiceNumber}`,
        },
        ["pending"],
      );
      if (!voided) continue;
      await this.expireAtProvider(payment);
      logger.info(
        `${payment.invoiceNumber} voided: replaced by ${created.invoiceNumber}`,
        logSource,
        "voidEarlierCheckouts",
      );
    }
  }

  /**
   * An invoice that was already closed got paid after all: the customer's
   * open checkouts for the same website or one-time product are cancelled,
   * so they do not pay for it twice.
   */
  private async voidDuplicatesOf(paid: PaymentRecord): Promise<void> {
    const lineKey = (item: PaymentItem) => {
      if (item.domainId) return `domain:${item.domainId.toString()}`;
      if (item.emailId) return `email:${item.emailId.toString()}`;
      return item.productId && item.kind !== "custom"
        ? `${item.productId.toString()}:${slotOf(item.slot)}`
        : null;
    };
    const bought = new Set(paid.items.map(lineKey).filter(Boolean));
    const open = await this.deps.store.pendingCheckouts(paid.userId.toString());
    for (const payment of open) {
      if (payment.id === paid.id) continue;
      if (!payment.items.some((item) => bought.has(lineKey(item)))) continue;
      // A saved card may already be paying it: too late to stop.
      if (!payment.redirectUrl) continue;
      const voided = await this.deps.store.update(
        payment.id,
        {
          status: "cancelled",
          failureReason: `${paid.invoiceNumber} was paid instead`,
        },
        ["pending"],
      );
      if (voided) await this.expireAtProvider(payment);
    }
  }

  /** Close a payment at its provider. Failures are logged, not thrown. */
  private async expireAtProvider(payment: PaymentRecord): Promise<void> {
    const provider = this.providerNamed(payment.provider);
    if (!provider?.expire) return;
    try {
      await provider.expire(payment.id, payment.reference);
    } catch (error) {
      // Paid anyway later: the late payment is still granted.
      logger.warn(
        `Could not close ${payment.invoiceNumber} at ${provider.name}: ${error instanceof Error ? error.message : String(error)}`,
        logSource,
        "expireAtProvider",
      );
    }
  }

  /**
   * An admin bills a user: store products at the store price or another
   * one, and custom lines (e.g. software work) that grant nothing. The user
   * pays it like any invoice; products are granted once paid.
   */
  async issueForUser(
    userId: string,
    input: AdminInvoiceInDto,
    now: Date = new Date(),
  ): Promise<CheckoutOutDto> {
    const { products, userProducts, purchases, store } = this.deps;
    if (input.lines.length === 0) {
      throw new CheckoutError("Add at least one line");
    }
    if (input.lines.length > MAX_CHECKOUT_LINES) {
      throw new CheckoutError(
        `At most ${MAX_CHECKOUT_LINES} lines per invoice`,
      );
    }
    // Fails for an unknown user before anything is stored.
    await this.deps.customerEmail(userId);

    const productIds = input.lines.flatMap((line) =>
      line.type === "product" ? [line.productId] : [],
    );
    if (new Set(productIds).size < productIds.length) {
      throw new CheckoutError("Each product can be on the invoice only once");
    }
    const pending = await store.pendingHolding(userId, productIds, now);

    const lines: InvoiceLine[] = [];
    for (const line of input.lines) {
      if (line.type === "custom") {
        lines.push({
          productId: null,
          name: line.name,
          description: line.description,
          kind: "custom",
          unitPrice: line.unitPriceIdr,
          quantity: line.quantity,
          durationDays: null,
          variantId: null,
          applyVariant: null,
          placement: null,
          amount: lineAmount(line.unitPriceIdr, line.quantity),
        });
        continue;
      }

      let product: Product;
      try {
        product = await products.get(line.productId);
      } catch {
        throw new CheckoutError("A product on the invoice no longer exists");
      }
      const productId = product.id as string;
      if (product.deletedAt) {
        throw new CheckoutError(`${product.name}: no longer available`);
      }
      const isSubscription = product.kind === "subscription";
      const variant = isSubscription
        ? variantOf(product, line.variantId ?? null)
        : null;
      const durationDays = isSubscription
        ? (variant?.durationDays ?? null)
        : null;
      if (isSubscription) {
        if (!variant) {
          throw new CheckoutError(
            `${product.name}: the product has no such variant`,
          );
        }
        if (!durationDays) {
          throw new CheckoutError(
            `${product.name}: this subscription has no duration set`,
          );
        }
        try {
          await userProducts.planAppendFor(
            userId,
            productId,
            { kind: "days", days: durationDays },
            now,
          );
        } catch (error) {
          if (!(error instanceof PlanScheduleError)) throw error;
          throw new CheckoutError(`${product.name}: ${error.message}`);
        }
      } else {
        if (await purchases.owns(userId, productId)) {
          throw new CheckoutError(`${product.name}: the user already owns it`);
        }
        const held = pending.find((p) => p.productId === productId);
        if (held) {
          throw new CheckoutError(
            `${product.name}: already in unpaid invoice ${held.invoiceNumber}`,
          );
        }
      }

      const quantity = clampQuantity(product.kind, line.quantity);
      const unitPrice =
        line.unitPriceIdr ?? variant?.priceIdr ?? product.priceIdr;
      lines.push({
        productId,
        name: lineName(product, variant),
        description: line.description,
        kind: product.kind,
        unitPrice,
        quantity,
        durationDays,
        variantId: variant?.id ?? null,
        // An admin's invoice adds time after what the user has, and
        // applies a new variant by itself.
        applyVariant: isSubscription ? "auto" : null,
        placement: isSubscription ? "after" : null,
        amount: lineAmount(unitPrice, quantity),
      });
    }

    const dueDays = Math.min(MAX_INVOICE_DUE_DAYS, Math.max(1, input.dueDays));
    return this.issue(
      userId,
      lines,
      new Date(now.getTime() + dueDays * 24 * 60 * 60_000),
      "admin",
      now,
    );
  }

  /** Store the invoice and start the payment; a free one is paid at once. */
  private async issue(
    userId: string,
    lines: InvoiceLine[],
    expiresAt: Date,
    source: PaymentSource,
    now: Date,
    usdQuote: UsdQuote | null = null,
    mode: ChargeMode = {},
  ): Promise<CheckoutOutDto> {
    const { store, provider, cards } = this.deps;
    const currency: PaymentCurrency = "IDR";
    const amount = totalAmount(lines);
    const free = amount === 0;
    if (!free && !provider) {
      throw new CheckoutError("Payments are not set up yet");
    }

    const items: PaymentItem[] = lines.map((line) => ({
      ...line,
      productId: line.productId ? new Types.ObjectId(line.productId) : null,
      domainId: line.domainId ? new Types.ObjectId(line.domainId) : null,
      emailId: line.emailId ? new Types.ObjectId(line.emailId) : null,
      periodIds: [],
      purchaseId: null,
    }));
    const invoiceNumber = await this.deps.nextInvoiceNumber(now);

    const paymentId = await store.create({
      userId: new Types.ObjectId(userId),
      invoiceNumber,
      items,
      amount,
      currency,
      usdQuote,
      status: "pending",
      source,
      provider: free ? "free" : provider!.name,
      reference: null,
      redirectUrl: null,
      snapToken: null,
      paymentType: null,
      providerStatus: null,
      failureReason: null,
      expiresAt,
      paidAt: null,
      grantedAt: null,
      grantClaimedAt: null,
      checkedAt: null,
      needsReview: false,
      reviewNote: null,
    });

    if (free) {
      await this.markPaid(paymentId, { reference: null }, now);
      return {
        paymentId,
        invoiceNumber,
        status: "paid",
        provider: "free",
        redirectUrl: null,
        snapToken: null,
      };
    }

    const customerRef =
      mode.saveCard && cards ? await cards.customerRefOf(userId) : null;
    const result = await provider!.charge({
      paymentId,
      invoiceNumber,
      userId,
      customerEmail: await this.deps.customerEmail(userId),
      currency,
      amount,
      // Free lines add nothing; payment gateways may refuse a zero price.
      lines: lines
        .filter((line) => line.unitPrice > 0)
        .map((line, index) => ({
          id: line.productId ?? `custom-${index + 1}`,
          name:
            line.durationDays !== null
              ? `${line.name} (${line.durationDays} days)`
              : line.kind === "domain"
                ? `${line.name} (1 year)`
                : line.kind === "email"
                  ? `Email ${line.name} (${line.months === 1 ? "1 month" : "1 year"})`
                  : line.name,
          unitPrice: line.unitPrice,
          quantity: line.quantity,
        })),
      expiresAt,
      finishUrl: this.deps.finishUrl(paymentId),
      // Outside Indonesia only cards work: Indonesian banks and e-wallets
      // need a local account. Only a card can be saved to charge again.
      methods: customerRef ? ["card"] : usdQuote ? ["card", "googlePay"] : null,
      saveCard: customerRef ? { customerRef } : null,
      savedCardToken: mode.savedCardToken ?? null,
    });

    if (result.status === "failed") {
      await store.update(paymentId, {
        status: "failed",
        failureReason: result.reason,
      });
      throw new ChargeFailedError(paymentId, result.reason);
    }

    if (result.status === "paid") {
      await this.keepSavedCard(userId, paymentId, result.savedCard);
      let granted = true;
      try {
        await this.markPaid(paymentId, { reference: result.reference }, now);
      } catch (error) {
        // The money is taken, so this must not read as a failed payment:
        // the minute poll finishes it.
        granted = false;
        logger.error(
          `${invoiceNumber} was paid but not finished yet: ${error instanceof Error ? error.message : String(error)}`,
          logSource,
          "issue",
        );
      }
      logger.info(
        `Invoice ${invoiceNumber} paid via ${provider!.name}`,
        logSource,
        "issue",
      );
      return {
        paymentId,
        invoiceNumber,
        status: granted ? "paid" : "pending",
        provider: provider!.name,
        redirectUrl: null,
        snapToken: null,
      };
    }

    await store.update(paymentId, {
      reference: result.reference,
      redirectUrl: result.redirectUrl,
      snapToken: result.snapToken,
    });
    return {
      paymentId,
      invoiceNumber,
      status: "pending",
      provider: provider!.name,
      redirectUrl: result.redirectUrl,
      snapToken: result.snapToken,
    };
  }

  /** Mark paid (once) and grant. Safe to call again. */
  private async markPaid(
    paymentId: string,
    fields: { reference: string | null; paymentType?: string | null },
    now: Date,
  ): Promise<void> {
    await this.deps.store.update(
      paymentId,
      {
        status: "paid",
        paidAt: now,
        ...(fields.reference ? { reference: fields.reference } : {}),
        ...(fields.paymentType ? { paymentType: fields.paymentType } : {}),
      },
      ["pending", "expired", "cancelled", "failed"],
    );
    await this.grant(paymentId, now);
  }

  /**
   * Grant what a paid payment bought. Idempotent: what was already granted
   * for this payment is found and not granted again, and only one caller
   * grants at a time.
   */
  async grant(paymentId: string, now: Date = new Date()): Promise<void> {
    const { store, userProducts, purchases, products } = this.deps;
    const payment = await store.claimGrant(paymentId, now);
    if (!payment) return;

    const userId = payment.userId.toString();
    const notes: string[] = [];
    const items: PaymentItem[] = [];

    try {
      for (const item of payment.items) {
        if (item.kind === "domain" && item.domainId) {
          const note = await this.deps.domains?.paid(
            {
              userId,
              domainId: item.domainId.toString(),
              paymentId: new Types.ObjectId(paymentId),
              name: item.name,
              priceIdr: item.amount,
              years: item.quantity,
            },
            now,
          );
          if (note) notes.push(note);
          items.push(item);
          continue;
        }
        if (item.kind === "email" && item.emailId) {
          const note = await this.deps.emails?.paid(
            {
              userId,
              emailId: item.emailId.toString(),
              paymentId: new Types.ObjectId(paymentId),
              name: item.name,
              priceIdr: item.amount,
              months: item.months === 1 ? 1 : 12,
            },
            now,
          );
          if (note) notes.push(note);
          items.push(item);
          continue;
        }
        // A custom line is billed work: nothing to grant.
        if (item.kind === "custom" || !item.productId) {
          items.push(item);
          continue;
        }
        const productId = item.productId.toString();
        if (item.kind === "subscription") {
          const slot = slotOf(item.slot);
          const periodIds = await store.periodIdsFrom(
            paymentId,
            productId,
            slot,
          );
          const variant = {
            variantId: variantIdOf(item.variantId),
            applyVariant: item.applyVariant ?? "auto",
            discountPercent: item.discountPercent ?? 0,
          };
          try {
            if (item.placement === "now") {
              // One period for every unit bought, worked out as of now.
              if (periodIds.length === 0) {
                periodIds.push(
                  await userProducts.switchNow(
                    userId,
                    await products.get(productId),
                    (item.durationDays ?? 1) * item.quantity,
                    { source: "checkout", paymentId },
                    variant,
                    now,
                    slot,
                  ),
                );
              }
            }
            while (
              item.placement !== "now" &&
              periodIds.length < item.quantity
            ) {
              const plan = await userProducts.planAppendFor(
                userId,
                productId,
                { kind: "days", days: item.durationDays ?? 1 },
                now,
                slot,
              );
              periodIds.push(
                await userProducts.grant(
                  userId,
                  productId,
                  plan,
                  { source: "checkout", paymentId },
                  variant,
                  slot,
                ),
              );
            }
          } catch (error) {
            if (!(error instanceof PlanScheduleError)) throw error;
            notes.push(
              `${item.name}: granted ${periodIds.length} of ${item.quantity} periods (${error.message})`,
            );
          }
          items.push({
            ...item,
            periodIds: periodIds.map((id) => new Types.ObjectId(id)),
          });
        } else {
          let purchaseId: string | null = null;
          const owned = await store.purchaseOf(userId, productId);
          if (owned?.paymentId === paymentId) {
            purchaseId = owned.id;
          } else if (owned) {
            notes.push(`${item.name}: already owned, so not granted again`);
          } else {
            try {
              purchaseId = await purchases.grant(userId, productId, {
                source: "checkout",
                paymentId,
              });
            } catch (error) {
              if (!(error instanceof AlreadyOwnedError)) throw error;
              notes.push(`${item.name}: already owned, so not granted again`);
            }
          }
          items.push({
            ...item,
            purchaseId: purchaseId ? new Types.ObjectId(purchaseId) : null,
          });
        }
      }
    } catch (error) {
      await store.update(paymentId, { grantClaimedAt: null });
      logger.error(
        `Granting ${payment.invoiceNumber} failed: ${error instanceof Error ? error.message : String(error)}`,
        logSource,
        "grant",
      );
      throw error;
    }

    await store.update(paymentId, {
      items,
      grantedAt: now,
      grantClaimedAt: null,
      ...(notes.length > 0
        ? {
            needsReview: true,
            reviewNote: [payment.reviewNote, ...notes]
              .filter(Boolean)
              .join("\n"),
          }
        : {}),
    });
    if (notes.length > 0) {
      logger.error(
        `Paid ${payment.invoiceNumber} needs review: ${notes.join("; ")}`,
        logSource,
        "grant",
      );
    }

    try {
      await this.deps.onGranted(paymentId);
    } catch (error) {
      logger.error(
        `After-payment step for ${payment.invoiceNumber} failed: ${error instanceof Error ? error.message : String(error)}`,
        logSource,
        "grant",
      );
    }
  }

  /** Apply what the provider says about a payment. Idempotent. */
  async applyProviderStatus(
    paymentId: string,
    status: ProviderStatus,
    source: "notification" | "poll",
    now: Date = new Date(),
  ): Promise<void> {
    const { store } = this.deps;
    const payment = await store.get(paymentId);
    if (!payment) return;

    const known: Partial<PaymentInterface> = {
      providerStatus: status.raw || payment.providerStatus,
      ...(status.reference ? { reference: status.reference } : {}),
      ...(status.paymentType ? { paymentType: status.paymentType } : {}),
    };

    // Closed by an admin already: money that still comes in must go back.
    if (payment.settlement) {
      const note =
        status.state === "paid"
          ? `Also paid online after it was ${payment.settlement.kind === "waived" ? "waived" : "marked as paid"}: refund the online payment`
          : status.state === "refunded"
            ? "The online payment was refunded"
            : null;
      await store.update(paymentId, {
        ...known,
        ...(note ? { needsReview: true, reviewNote: note } : {}),
      });
      if (note) {
        logger.error(
          `${payment.invoiceNumber}: ${note}`,
          logSource,
          "applyProviderStatus",
        );
      }
      return;
    }

    if (status.amount !== null && status.amount !== payment.amount) {
      const currency = payment.currency ?? "IDR";
      await store.update(paymentId, {
        ...known,
        needsReview: true,
        reviewNote: `Provider reported ${formatMoney(status.amount, currency)}, invoice is ${formatMoney(payment.amount, currency)} (${source})`,
      });
      logger.error(
        `Amount mismatch on ${payment.invoiceNumber} (${source})`,
        logSource,
        "applyProviderStatus",
      );
      return;
    }

    switch (status.state) {
      case "paid":
        await store.update(paymentId, known);
        if (payment.status !== "pending" && payment.status !== "paid") {
          logger.warn(
            `Late payment on ${payment.status} ${payment.invoiceNumber} (${source}); granting anyway`,
            logSource,
            "applyProviderStatus",
          );
        }
        // Before granting: turning on auto-renewal needs the card.
        await this.keepSavedCard(
          payment.userId.toString(),
          paymentId,
          status.savedCard,
        );
        await this.markPaid(
          paymentId,
          { reference: status.reference, paymentType: status.paymentType },
          now,
        );
        if (payment.status !== "pending" && payment.status !== "paid") {
          await this.voidDuplicatesOf(payment);
        }
        return;
      case "pending":
        await store.update(paymentId, known);
        return;
      case "expired":
      case "cancelled":
      case "failed":
        // A paid payment never goes back.
        await store.update(paymentId, { ...known, status: status.state }, [
          "pending",
        ]);
        return;
      case "refunded":
        await store.update(paymentId, {
          ...known,
          status: "refunded",
          needsReview: true,
          reviewNote: `Refunded or charged back at the provider (${status.raw}): remove access by hand if needed`,
        });
        logger.error(
          `${payment.invoiceNumber} was ${status.raw}`,
          logSource,
          "applyProviderStatus",
        );
        return;
      case "review":
        await store.update(paymentId, {
          ...known,
          needsReview: true,
          reviewNote: `Provider flagged the payment (${status.raw})`,
        });
        return;
    }
  }

  /**
   * Midtrans' HTTP notification. Trusted only when signed with our server
   * key; applied to the Midtrans invoice it names. Throws when it cannot be
   * applied right now, so Midtrans retries it.
   */
  async onMidtransNotification(
    body: MidtransNotification,
  ): Promise<"applied" | "unknown" | "bad-signature" | "not-set-up"> {
    const midtrans = this.deps.provider;
    if (!(midtrans instanceof MidtransProvider)) return "not-set-up";
    if (!midtrans.verifySignature(body)) return "bad-signature";
    const payment = await this.deps.store.get(String(body.order_id));
    if (!payment || payment.provider !== midtrans.name) return "unknown";
    await this.applyProviderStatus(
      payment.id,
      midtransStatus(body),
      "notification",
    );
    return "applied";
  }

  /**
   * Ask the provider how a pending payment stands, at most every few
   * seconds, and expire it once it is well past its expiry unpaid. Also
   * finishes granting a paid payment that was interrupted. `force` asks
   * again however recently it was asked.
   */
  async refresh(
    paymentId: string,
    now: Date = new Date(),
    force = false,
  ): Promise<void> {
    const { store } = this.deps;
    const payment = await store.get(paymentId);
    if (!payment) return;

    if (payment.status === "paid" && !payment.grantedAt) {
      await this.grant(paymentId, now);
      return;
    }
    if (payment.status !== "pending") return;
    if (
      !force &&
      payment.checkedAt &&
      now.getTime() - payment.checkedAt.getTime() < CHECK_THROTTLE_MS
    ) {
      return;
    }
    await store.update(paymentId, { checkedAt: now });

    const pastGrace =
      now.getTime() > payment.expiresAt.getTime() + EXPIRY_GRACE_MS;
    const provider = this.providerNamed(payment.provider);
    if (!provider) {
      if (pastGrace)
        await store.update(paymentId, { status: "expired" }, ["pending"]);
      return;
    }

    let status: ProviderStatus | null;
    try {
      status = await provider.fetchStatus(paymentId, payment.reference);
    } catch (error) {
      logger.warn(
        `Status check for ${payment.invoiceNumber} failed: ${error instanceof Error ? error.message : String(error)}`,
        logSource,
        "refresh",
      );
      return;
    }

    if (status) {
      await this.applyProviderStatus(paymentId, status, "poll", now);
    }
    if ((!status || status.state === "pending") && pastGrace) {
      const expired = await store.update(paymentId, { status: "expired" }, [
        "pending",
      ]);
      if (expired) await this.expireAtProvider(payment);
    }
  }

  /**
   * An admin closes an unpaid invoice by hand: paid another way, or waived.
   * What it is for is given either way, and it can no longer be paid online.
   */
  async settleByAdmin(
    paymentId: string,
    input: SettlePaymentInDto,
    admin: { id: string; email: string },
    now: Date = new Date(),
  ): Promise<PaymentRecord> {
    const { store } = this.deps;
    // The customer may have paid it this minute.
    await this.refresh(paymentId, now, true);
    const payment = await store.get(paymentId);
    if (!payment) throw new UserError("Invoice not found", 404);
    if (payment.status !== "pending") {
      throw new CheckoutError(
        payment.status === "paid"
          ? "This invoice is already paid"
          : "Only an unpaid invoice can be marked as paid or waived",
      );
    }
    if (!payment.redirectUrl) {
      throw new CheckoutError(
        "The customer's saved card may already be charged: wait for the result",
      );
    }
    const settled = await store.update(
      paymentId,
      {
        status: "paid",
        paidAt: now,
        settlement: {
          ...input,
          at: now,
          by: { id: new Types.ObjectId(admin.id), email: admin.email },
        },
      },
      ["pending"],
    );
    if (!settled) {
      throw new CheckoutError("This invoice just changed: load it again");
    }
    logger.info(
      `${payment.invoiceNumber} ${input.kind === "waived" ? "waived" : "marked as paid"} by admin ${admin.id}`,
      logSource,
      "settleByAdmin",
    );
    await this.expireAtProvider(payment);
    try {
      await this.grant(paymentId, now);
    } catch {
      // Logged there; the minute sweep finishes it.
    }
    return (await store.get(paymentId))!;
  }

  /** The user gives up on an unpaid invoice. */
  async cancel(userId: string, paymentId: string): Promise<PaymentOutDto> {
    const payment = await this.getOwn(userId, paymentId);
    if (payment.status !== "pending") {
      throw new CheckoutError("Only an unpaid invoice can be cancelled");
    }
    if (!payment.redirectUrl) {
      throw new CheckoutError(
        "Your saved card may already be charged: wait for the result",
      );
    }
    const cancelled = await this.deps.store.update(
      paymentId,
      { status: "cancelled" },
      ["pending"],
    );
    if (cancelled) await this.expireAtProvider(payment);
    return toPaymentOut((await this.deps.store.get(paymentId))!);
  }

  /**
   * Cancels every unpaid invoice that pays for this website, or none of
   * them: an invoice that also pays for something else (a template or
   * domain bought with the website goes with it), or that a saved
   * card may already be paying, stops it before anything changes. Returns
   * the invoice numbers cancelled. An invoice paid anyway later is still
   * granted, to this website number.
   */
  async cancelForWebsite(
    userId: string,
    productId: string,
    slot: Slot,
  ): Promise<string[]> {
    const pending = await this.deps.store.pendingForWebsite(
      userId,
      productId,
      slot,
    );
    for (const payment of pending) {
      const others = payment.items.filter(
        (item) =>
          item.productId?.toString() !== productId ||
          slotOf(item.slot) !== slot,
      );
      const extras = await Promise.all(
        others.map((item) => this.goesWithWebsite(item)),
      );
      if (extras.includes(false)) {
        throw new CheckoutError(
          `Invoice ${payment.invoiceNumber} also pays for other things: cancel it from your invoices first`,
        );
      }
      if (!payment.redirectUrl) {
        throw new CheckoutError(
          `Invoice ${payment.invoiceNumber} may already be charged to your saved card: wait for the result`,
        );
      }
    }
    for (const payment of pending) await this.cancel(userId, payment.id);
    return pending.map((payment) => payment.invoiceNumber);
  }

  /**
   * A new website is to start with another template: cancels the customer's
   * own unpaid checkouts made for the old choice, so the next one has the
   * right things on it. Those are the checkouts paying for this website, and
   * those paying for the old template without any website. The provider is
   * asked first: one paid a moment ago is granted, not cancelled, so the
   * caller must look again at what is paid. Returns the numbers cancelled.
   */
  async cancelForTemplateChange(
    userId: string,
    productId: string,
    slot: Slot,
    oldTemplateId: string | null,
  ): Promise<string[]> {
    return this.cancelUnpaid(
      userId,
      ({ items }) =>
        items.some(
          (item) =>
            item.productId?.toString() === productId &&
            slotOf(item.slot) === slot,
        ) ||
        (oldTemplateId !== null &&
          items.some((item) => item.productId?.toString() === oldTemplateId) &&
          !items.some((item) => item.productId?.toString() === productId)),
      "template",
    );
  }

  /**
   * Another domain is chosen for a website, or none: cancels the unpaid
   * checkouts with the old one, as for a template.
   */
  async cancelForDomainChange(
    userId: string,
    domainId: string,
  ): Promise<string[]> {
    return this.cancelUnpaid(
      userId,
      ({ items }) =>
        items.some((item) => item.domainId?.toString() === domainId),
      "domain",
    );
  }

  /** Email is not wanted after all, or on another domain or plan. */
  async cancelForEmail(userId: string, emailId: string): Promise<string[]> {
    return this.cancelUnpaid(
      userId,
      ({ items }) => items.some((item) => item.emailId?.toString() === emailId),
      "email",
    );
  }

  private async cancelUnpaid(
    userId: string,
    matches: (payment: PaymentRecord) => boolean,
    what: "template" | "domain" | "email",
  ): Promise<string[]> {
    const open = (await this.deps.store.pendingCheckouts(userId)).filter(
      matches,
    );
    const unpaid: PaymentRecord[] = [];
    for (const { id } of open) {
      await this.refresh(id, new Date(), true);
      const payment = await this.deps.store.get(id);
      if (payment?.status === "pending") unpaid.push(payment);
    }
    const charging = unpaid.find((payment) => !payment.redirectUrl);
    if (charging) {
      throw new CheckoutError(
        `Invoice ${charging.invoiceNumber} is being paid right now: wait for the result, then change the ${what}`,
      );
    }
    for (const payment of unpaid) await this.cancel(userId, payment.id);
    return unpaid.map((payment) => payment.invoiceNumber);
  }

  private async goesWithWebsite(
    item: PaymentRecord["items"][number],
  ): Promise<boolean> {
    if (item.kind === "domain" || item.kind === "email") return true;
    if (item.kind !== "oneTime" || !item.productId) return false;
    const product = await this.deps.products.get(item.productId.toString());
    return Boolean(product.template);
  }

  /** One of the user's own payments; someone else's reads as not found. */
  async getOwn(userId: string, paymentId: string): Promise<PaymentRecord> {
    const payment = await this.deps.store.get(paymentId);
    if (!payment || payment.userId.toString() !== userId) {
      throw new UserError("Invoice not found", 404);
    }
    return payment;
  }
}

/** Midtrans when a server key is set; otherwise free approval in development only. */
function chooseProvider(): PaymentProvider | null {
  if (env.midtransServerKey) {
    return new MidtransProvider({
      serverKey: env.midtransServerKey,
      sandbox: env.midtransSandbox,
      notificationUrl: env.midtransNotificationUrl,
    });
  }
  return env.isDevelopment ? allowAllProvider : null;
}

export const paymentProvider = chooseProvider();

export const mongoBillingProfiles: BillingProfiles = {
  async regionOf(userId) {
    const user = await UserModel.findById(userId)
      .select("billingRegion billingRegionLocked")
      .lean()
      .exec();
    return {
      region: user?.billingRegion ?? "ID",
      locked: user?.billingRegionLocked ?? false,
    };
  },
  async lockRegion(userId, region) {
    await UserModel.updateOne(
      { _id: userId, billingRegionLocked: { $ne: true } },
      { $set: { billingRegion: region, billingRegionLocked: true } },
    ).exec();
  },
};

/** Late-bound so payment.service does not import the mail module eagerly. */
let afterGrant: (paymentId: string) => Promise<void> = async () => {};
export function setAfterGrant(fn: (paymentId: string) => Promise<void>): void {
  afterGrant = fn;
}

export const paymentService = new PaymentService({
  provider: paymentProvider,
  billing: mongoBillingProfiles,
  usdToIdr: () => exchangeRates.usdToIdr(),
  products: productService,
  userProducts: userProductService,
  purchases: purchaseService,
  store: mongoPaymentStore,
  cards: mongoSavedCards,
  isOwnCustomApp,
  websiteName: websiteNameOf,
  newWebsiteTemplate: newWebsiteTemplateOf,
  domains: { quote: quoteDomain, paid: domainPaid },
  emails: { quote: quoteEmail, paid: emailPaidNow },
  async customerEmail(userId) {
    const user = await UserModel.findById(userId).select("email").lean().exec();
    if (!user) throw new Error("User not found");
    return user.email;
  },
  async nextInvoiceNumber(now) {
    const year = now.getUTCFullYear();
    return formatInvoiceNumber(year, await nextSequence(`invoice-${year}`));
  },
  onGranted: (paymentId) => afterGrant(paymentId),
  finishUrl: (paymentId) =>
    `${env.frontendUrl.replace(/\/+$/, "")}/billing/${paymentId}`,
});

/**
 * What was paid for a website, newest first: every paid invoice with it on,
 * and the one that bought the template it starts with.
 */
export async function paidInvoicesForWebsite(
  userId: string,
  productId: string,
  slot: Slot,
  templateId: string | null,
): Promise<PaymentOutDto[]> {
  const purchase = templateId
    ? await PurchaseModel.findOne({ userId, productId: templateId })
        .select("paymentId")
        .lean()
        .exec()
    : null;
  const docs = await PaymentModel.find({
    userId,
    status: "paid",
    $or: [
      {
        items: {
          $elemMatch: {
            productId: new Types.ObjectId(productId),
            ...slotFilter(slot),
          },
        },
      },
      ...(purchase?.paymentId ? [{ _id: purchase.paymentId }] : []),
    ],
  })
    .sort({ paidAt: -1 })
    .limit(MAX_WEBSITE_INVOICES)
    .lean()
    .exec();
  return docs.map((doc) => toPaymentOut(toRecord(doc)));
}

/** Lists for the billing pages. */
export async function listPayments(
  filter: { userId?: string; unpaidOnly?: boolean },
  page: number,
  pageSize: number,
  withUser: boolean,
): Promise<PaymentListOutDto> {
  const query = {
    ...(filter.userId ? { userId: filter.userId } : {}),
    // Unpaid and still payable: kept past expiry only for late settlements.
    ...(filter.unpaidOnly
      ? {
          status: "pending" as const,
          expiresAt: { $gt: new Date() },
          // A saved-card charge being confirmed has nothing to pay.
          redirectUrl: { $ne: null },
        }
      : {}),
  };
  return pagePayments(query, page, pageSize, withUser);
}

/**
 * Admin list groups: paid, unpaid, closed without paying, refunded. Waived
 * ones are stored as paid, but are a group of their own (see `groupQuery`).
 */
export const PAYMENT_GROUPS = {
  paid: ["paid"],
  waived: ["paid"],
  pending: ["pending"],
  closed: ["failed", "expired", "cancelled"],
  refunded: ["refunded"],
} as const satisfies Record<string, readonly PaymentStatus[]>;
export type PaymentGroup = keyof typeof PAYMENT_GROUPS;

function groupQuery(group: PaymentGroup): Record<string, unknown> {
  return {
    status: { $in: [...PAYMENT_GROUPS[group]] },
    ...(group === "waived" ? { "settlement.kind": "waived" } : {}),
    ...(group === "paid" ? { "settlement.kind": { $ne: "waived" } } : {}),
  };
}

/**
 * Admin: every payment, filtered by group and searched by email or invoice
 * number. Each word of the search must appear somewhere in the email, so
 * "adrian gmail" finds adrian.p@gmail.com. Counts per group follow the search.
 */
export async function listAllPayments(
  filter: { group: PaymentGroup | null; search: string },
  page: number,
  pageSize: number,
): Promise<AdminPaymentListOutDto> {
  const base: Record<string, unknown> = {};
  const words = filter.search.trim().split(/\s+/).filter(Boolean);
  if (words.length > 0) {
    const users = await UserModel.find({
      $and: words.map((word) => ({
        email: { $regex: escapeRegex(word), $options: "i" },
      })),
    })
      .select("_id")
      .limit(1000)
      .lean()
      .exec();
    base.$or = [
      { userId: { $in: users.map((user) => user._id) } },
      {
        invoiceNumber: {
          $regex: escapeRegex(filter.search.trim()),
          $options: "i",
        },
      },
    ];
  }
  const query = filter.group ? { ...base, ...groupQuery(filter.group) } : base;
  const [list, byStatus] = await Promise.all([
    pagePayments(query, page, pageSize, true),
    PaymentModel.aggregate<{
      _id: { status: PaymentStatus; waived: boolean };
      n: number;
    }>([
      { $match: base },
      {
        $group: {
          _id: {
            status: "$status",
            waived: { $eq: ["$settlement.kind", "waived"] },
          },
          n: { $sum: 1 },
        },
      },
    ]).exec(),
  ]);
  const counts = {
    all: 0,
    paid: 0,
    waived: 0,
    pending: 0,
    closed: 0,
    refunded: 0,
  };
  for (const { _id, n } of byStatus) {
    counts.all += n;
    for (const [group, statuses] of Object.entries(PAYMENT_GROUPS)) {
      if (
        (statuses as readonly string[]).includes(_id.status) &&
        (_id.status !== "paid" || (group === "waived") === _id.waived)
      ) {
        counts[group as PaymentGroup] += n;
      }
    }
  }
  return { ...list, counts };
}

async function pagePayments(
  query: Record<string, unknown>,
  page: number,
  pageSize: number,
  withUser: boolean,
): Promise<PaymentListOutDto> {
  const [total, docs] = await Promise.all([
    PaymentModel.countDocuments(query).exec(),
    PaymentModel.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean()
      .exec(),
  ]);
  const users = withUser
    ? new Map(
        (
          await UserModel.find({
            _id: { $in: [...new Set(docs.map((d) => d.userId.toString()))] },
          })
            .select("email")
            .lean()
            .exec()
        ).map((u) => [u._id.toString(), u.email]),
      )
    : null;
  return {
    items: docs.map((doc) => {
      const record = toRecord(doc);
      const email = users?.get(record.userId.toString());
      return toPaymentOut(
        record,
        email ? { id: record.userId.toString(), email } : null,
      );
    }),
    page,
    pageSize,
    total,
  };
}
