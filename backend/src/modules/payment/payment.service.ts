import { Types } from "mongoose";
import type {
  AdminInvoiceInDto,
  CheckoutDomainOutDto,
  CheckoutEmailOutDto,
  CheckoutInDto,
  CheckoutItemInDto,
  CheckoutOutDto,
  CheckoutQuoteOutDto,
  PaymentOutDto,
  SettlePaymentInDto,
} from "../../dto/payment.dto";
import { env } from "../../environment/env";
import { logger } from "../../logger/logger";
import { nextSequence } from "../../models/counter/counter.model";
import type {
  Discount,
  PaymentCurrency,
  PaymentInterface,
  PaymentItem,
  PaymentSource,
  UsdQuote,
} from "../../models/payment/payment.interface";
import type { BillingRegion } from "../../models/user/user.interface";
import { UserModel } from "../../models/user/user.model";
import { FIRST_SLOT, type Slot } from "../../utils/slot";
import { UserError } from "../../utils/userError";
import { isOwnCustomApp } from "../customApp/customApp.link";
import { reserveWebsite } from "../deployment/websiteDraft";
import { newWebsiteTemplateOf, websiteNameOf } from "../deployment/websiteName";
import { domainPaid, quoteDomain } from "../domain/domain.orders";
import { emailPaidNow, quoteEmail } from "../email/email.orders";
import { productService } from "../product/product.service";
import { purchaseService } from "../purchase/purchase.service";
import { userProductService } from "../userProduct/userProduct.service";
import {
  applyDiscount,
  formatInvoiceNumber,
  hasProductTwice,
  lineAmount,
  MAX_CHECKOUT_LINES,
  mergeDuplicateItems,
  totalAmount,
} from "./checkout.rules";
import { exchangeRates, idrToUsdCents, NO_DOLLAR_RATE } from "./exchangeRate";
import {
  MidtransProvider,
  midtransStatus,
  type MidtransNotification,
} from "./midtrans.provider";
import { formatMoney } from "./money";
import { ChargeFailedError, CheckoutError } from "./payment.errors";
import { toPaymentOut } from "./payment.lists";
import {
  allowAllProvider,
  type ChargeLine,
  type ChargeResult,
  type PaymentProvider,
  type ProviderStatus,
  type SavedCardInfo,
} from "./payment.provider";
import { mongoBillingProfiles, mongoPaymentStore } from "./payment.store";
import {
  currencyOf,
  indonesiaOnly,
  type BillingProfiles,
  type PaymentDeps,
  type PaymentRecord,
  type RenewalResult,
} from "./payment.types";
import { withNotes } from "./reviewNote";
import { mongoSavedCards } from "./savedCard";
import { keyOf, soldAs } from "./sold";
import { customLine } from "./sold/custom";
import { offerDomain } from "./sold/domain";
import { offerEmail } from "./sold/email";
import {
  billProduct,
  offerProducts,
  productKey,
  type ProductOffer,
} from "./sold/product";
import type { Buyer, InvoiceLine, Offer } from "./sold/sold.types";
import { totalsOf } from "./totals";

const logSource = "modules/payment/payment.service.ts";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Ask the provider about one payment at most this often. */
const CHECK_THROTTLE_MS = 5_000;
/** Pending payments are kept this long past expiry for late settlements. */
const EXPIRY_GRACE_MS = 15 * 60_000;
/** A page to pay on is replaced this long before it closes. */
const RENEW_PAGE_BEFORE_MS = 60 * 60_000;
/** After a page could not be replaced. */
const RETRY_PAGE_MS = 5 * 60_000;
/** Longest an admin invoice may stay open. */
const MAX_INVOICE_DUE_DAYS = 90;

/** What is on one checkout, priced now. */
type Basket = {
  products: ProductOffer[];
  domain: Offer<CheckoutDomainOutDto> | null;
  email: Offer<CheckoutEmailOutDto> | null;
  /**
   * All of it, in the order it goes on the invoice. The domain is first: a
   * paid website may be turned on at once. Email is after its domain: it is
   * only set up for one that is paid.
   */
  all: Offer<{ problem: string | null }>[];
};

/** An invoice about to be made. */
type NewInvoice = {
  lines: InvoiceLine[];
  source: PaymentSource;
  expiresAt: Date;
  /** What the customer was quoted, when that was in dollars. */
  usdQuote?: UsdQuote | null;
  /** Off the total of the lines. */
  discount?: Discount | null;
  quotationId?: string;
  /** Save the card paid with, for auto-renewal. */
  saveCard?: boolean;
  /** Charge this saved card at once. */
  savedCardToken?: string | null;
};

/** In the currency the buyer sees. */
function shownTotal(offers: Offer<{ problem: string | null }>[]): number {
  return offers.reduce(
    (sum, { shown }) => sum + lineAmount(shown.unitPrice, shown.quantity),
    0,
  );
}

/**
 * One path for everything that is paid for, whatever it is: price it, make
 * the invoice, charge it, give what was bought and tell the customer. What is
 * special about a product, a website, a domain, email or custom work is in
 * its own file in ./sold; how an invoice reads is in invoice.pdf.ts and
 * payment.invoice.ts.
 *
 * An invoice starts in one of four ways, and all end in `issue`:
 * - `checkout`: the customer buys;
 * - `renew`: a subscription renews on their saved card;
 * - `issueOrder`: a domain or email, ordered or renewed on its own;
 * - `issueForUser`: an admin bills someone, or a quotation is accepted.
 *
 * Nothing is granted until the provider, or an admin, says the money is in.
 */
export class PaymentService {
  constructor(private readonly deps: PaymentDeps) {}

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

  /** The user as someone who buys, with today's dollar rate if they need it. */
  private async buyerOf(
    userId: string,
    now: Date,
  ): Promise<Buyer & { locked: boolean }> {
    const { region, locked } = await this.regionOf(userId);
    const rate = region === "INTL" ? await this.deps.usdToIdr() : null;
    return { userId, region, rate, now, locked };
  }

  // --------------------------------------------------------------- pricing

  /** Price these items now, saying what stops each from being bought. */
  async quote(
    userId: string,
    items: CheckoutItemInDto[],
    now: Date = new Date(),
    domainId: string | null = null,
    domainYears = 1,
  ): Promise<CheckoutQuoteOutDto> {
    const buyer = await this.buyerOf(userId, now);
    const basket = await this.priceBasket(buyer, items, domainId, domainYears);
    const { products, domain, email, all } = basket;
    const sellable = all.filter(({ out }) => !out.problem);
    const total = shownTotal(sellable);
    return {
      lines: products.map(({ out }) => out),
      domain: domain?.out ?? null,
      email: email?.out ?? null,
      total,
      totals: totalsOf({
        lines: sellable.map(({ shown }) => shown),
        amount: total,
      }),
      canCheckout: all.length > 0 && sellable.length === all.length,
      currency: currencyOf(buyer.region),
      charge:
        buyer.rate === null
          ? null
          : {
              currency: "IDR",
              total: totalAmount(sellable.map(({ line }) => line)),
              usdToIdr: buyer.rate,
            },
      region: buyer.region,
      regionLocked: buyer.locked,
    };
  }

  private async priceBasket(
    buyer: Buyer,
    items: CheckoutItemInDto[],
    domainId: string | null | undefined,
    domainYears: number,
  ): Promise<Basket> {
    const products = await offerProducts(this.deps, buyer, items);
    const domain = domainId
      ? await offerDomain(
          this.deps,
          buyer,
          { id: domainId, years: domainYears },
          products.flatMap(({ out: { site, product } }) =>
            site ? [productKey(product.id, site.slot)] : [],
          ),
        )
      : null;
    const email = domain
      ? await offerEmail(this.deps, buyer, domain.out.id)
      : null;
    return {
      products,
      domain,
      email,
      all: [domain, email, ...products].filter((offer) => offer !== null),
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
   * Midtrans charges rupiah: dollar prices go on the invoice converted, and
   * the dollar total is kept to show what the customer was quoted.
   */
  private usdQuoteOf({ rate }: Buyer, amountCents: number): UsdQuote | null {
    return rate === null ? null : { amountCents, rate };
  }

  // ------------------------------------------------- the ways to an invoice

  /** The customer buys what is in their basket, or one thing directly. */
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

    const buyer = await this.buyerOf(userId, now);
    const { products, domain, email, all } = await this.priceBasket(
      buyer,
      input.items,
      input.domainId,
      input.domainYears ?? 1,
    );
    if (products.length < mergeDuplicateItems(input.items).length) {
      throw new CheckoutError("A product in your checkout no longer exists");
    }
    // Only the ones they saw: chosen again meanwhile, it is another one.
    if (input.domainId && !domain) {
      throw new CheckoutError(
        "The domain in your checkout is no longer chosen: load the page again",
      );
    }
    if (input.emailId && email?.out.id !== input.emailId) {
      throw new CheckoutError(
        "The email in your checkout just changed: load the page again",
      );
    }
    // Email they were not shown is left out, not sold without a word.
    const bought = all.filter((offer) => offer !== email || input.emailId);
    const blocked = bought.find(({ out }) => out.problem);
    if (blocked) {
      throw new CheckoutError(`${blocked.label}: ${blocked.out.problem}`);
    }

    let savedCardToken: string | null = null;
    if (input.payWithSavedCard) {
      savedCardToken = (await this.deps.cards?.tokenOf(userId)) ?? null;
      if (!savedCardToken) {
        throw new CheckoutError("You have no saved card: pay another way");
      }
    }
    const lines = bought.map(({ line }) => line);
    const created = await this.issue(
      userId,
      {
        lines,
        source: "checkout",
        expiresAt: this.checkoutExpiry(now),
        usdQuote: this.usdQuoteOf(buyer, shownTotal(bought)),
        saveCard: !savedCardToken && lines.some((line) => line.autoRenew),
        savedCardToken,
      },
      now,
    );
    await this.billing.lockRegion(userId, buyer.region);
    await this.voidEarlierCheckouts(userId, created);
    return created;
  }

  /** How long a customer has to pay what they are buying right now. */
  private checkoutExpiry(now: Date): Date {
    return new Date(now.getTime() + env.paymentTtlMinutes * 60_000);
  }

  /**
   * Charge the user's saved card for the next renewal of a subscription (see
   * `quoteRenewal`), priced as a checkout would be today (dollar prices at
   * today's rate). It starts after what the user has. Nothing is charged when
   * there is no saved card or the product cannot be bought; a refused charge
   * leaves a failed invoice.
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
    const buyer = await this.buyerOf(userId, now);
    const price = async (periods: number) => {
      const [priced] = await offerProducts(this.deps, buyer, [
        { productId, quantity: periods, variantId, slot },
      ]);
      return priced;
    };
    let offer = await price(quantity);
    if (offer && offer.out.quantity > 1 && !offer.out.discountPercent) {
      offer = await price(1);
    }
    if (!offer || offer.line.kind !== "subscription") {
      return {
        status: "failed",
        paymentId: null,
        reason: "The product no longer exists",
      };
    }
    if (offer.out.problem) {
      return { status: "failed", paymentId: null, reason: offer.out.problem };
    }

    try {
      const out = await this.issue(
        userId,
        {
          lines: [offer.line],
          source: "renewal",
          expiresAt: this.checkoutExpiry(now),
          usdQuote: this.usdQuoteOf(buyer, shownTotal([offer])),
          savedCardToken: token,
        },
        now,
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
   * Bills one thing priced in rupiah that has a page of its own, such as
   * email, or another year of a domain. A new checkout voids an unpaid order,
   * but never a renewal.
   */
  async issueOrder(
    userId: string,
    line: InvoiceLine,
    { isRenewal, expiresAt }: { isRenewal: boolean; expiresAt: Date },
    now: Date = new Date(),
  ): Promise<CheckoutOutDto> {
    const buyer = await this.buyerOf(userId, now);
    if (buyer.region === "INTL" && !buyer.rate) {
      throw new CheckoutError(NO_DOLLAR_RATE);
    }
    return this.issue(
      userId,
      {
        lines: [line],
        source: isRenewal ? "renewal" : "checkout",
        expiresAt,
        usdQuote: this.usdQuoteOf(
          buyer,
          buyer.rate ? idrToUsdCents(line.amount, buyer.rate) : 0,
        ),
      },
      now,
    );
  }

  /**
   * An admin bills a user, by hand or through a quotation: store products at
   * the store price or another one, and custom work that grants nothing. The
   * user pays it like any invoice; products are granted once paid.
   */
  async issueForUser(
    userId: string,
    input: AdminInvoiceInDto,
    now: Date = new Date(),
  ): Promise<CheckoutOutDto> {
    if (input.lines.length === 0) {
      throw new CheckoutError("Add at least one line");
    }
    if (input.lines.length > MAX_CHECKOUT_LINES) {
      throw new CheckoutError(
        `At most ${MAX_CHECKOUT_LINES} lines per invoice`,
      );
    }
    if (hasProductTwice(input.lines)) {
      throw new CheckoutError("Each product can be on the invoice only once");
    }
    // Fails for an unknown user before anything is stored.
    await this.deps.customerEmail(userId);

    const buyer = await this.buyerOf(userId, now);
    const held = await this.deps.store.pendingHolding(
      userId,
      input.lines.flatMap((line) =>
        line.type === "product" ? [line.productId] : [],
      ),
      now,
    );
    const lines: InvoiceLine[] = [];
    for (const line of input.lines) {
      lines.push(
        line.type === "custom"
          ? customLine(line)
          : await billProduct(this.deps, buyer, line, held),
      );
    }
    const dueDays = Math.min(MAX_INVOICE_DUE_DAYS, Math.max(1, input.dueDays));
    return this.issue(
      userId,
      {
        lines,
        source: "admin",
        expiresAt: new Date(now.getTime() + dueDays * DAY_MS),
        usdQuote: input.usdQuote,
        discount: input.discount,
        quotationId: input.quotationId,
      },
      now,
    );
  }

  // ------------------------------------------------- the invoice, and paying

  /** Store the invoice and start the payment; a free one is paid at once. */
  private async issue(
    userId: string,
    invoice: NewInvoice,
    now: Date,
  ): Promise<CheckoutOutDto> {
    const { store, provider } = this.deps;
    const { lines, expiresAt } = invoice;
    const currency: PaymentCurrency = "IDR";
    const subtotal = totalAmount(lines);
    const discount = applyDiscount(subtotal, invoice.discount);
    const amount = subtotal - (discount?.amount ?? 0);
    const free = amount === 0;
    if (!free && !provider) {
      throw new CheckoutError("Payments are not set up yet");
    }

    const idOf = (id: string | null | undefined) =>
      id ? new Types.ObjectId(id) : null;
    const invoiceNumber = await this.deps.nextInvoiceNumber(now);
    const paymentId = await store.create({
      userId: new Types.ObjectId(userId),
      invoiceNumber,
      items: lines.map((line) => ({
        ...line,
        productId: idOf(line.productId),
        domainId: idOf(line.domainId),
        emailId: idOf(line.emailId),
        periodIds: [],
        purchaseId: null,
      })),
      amount,
      discount,
      quotationId: idOf(invoice.quotationId),
      currency,
      usdQuote: invoice.usdQuote ?? null,
      status: "pending",
      source: invoice.source,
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
    const made = {
      paymentId,
      invoiceNumber,
      provider: free ? "free" : provider!.name,
      redirectUrl: null,
      snapToken: null,
    };

    if (free) {
      await this.markPaid(paymentId, { reference: null }, now);
      return { ...made, status: "paid" };
    }

    const result = await this.charge(
      provider!,
      { paymentId, invoiceNumber, userId, amount, lines, expiresAt },
      invoice,
    );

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
      return { ...made, status: granted ? "paid" : "pending" };
    }

    const { reference, redirectUrl, snapToken, pageExpiresAt } = result;
    await store.update(paymentId, {
      reference,
      redirectUrl,
      snapToken,
      pageExpiresAt: pageExpiresAt ?? null,
    });
    return { ...made, status: "pending", redirectUrl, snapToken };
  }

  /** Asks the provider for the money of an invoice. */
  private async charge(
    provider: PaymentProvider,
    invoice: {
      paymentId: string;
      invoiceNumber: string;
      userId: string;
      amount: number;
      lines: InvoiceLine[];
      expiresAt: Date;
    },
    how: Pick<NewInvoice, "saveCard" | "savedCardToken"> = {},
  ): Promise<ChargeResult> {
    const { cards } = this.deps;
    const { userId, paymentId, lines, ...rest } = invoice;
    const { region } = await this.regionOf(userId);
    const customerRef =
      how.saveCard && cards ? await cards.customerRefOf(userId) : null;
    return provider.charge({
      ...rest,
      paymentId,
      userId,
      customerEmail: await this.deps.customerEmail(userId),
      currency: "IDR",
      lines: chargeLinesOf(lines, invoice.amount),
      finishUrl: this.deps.finishUrl(paymentId),
      // Outside Indonesia only cards work, whatever currency it was quoted
      // in: Indonesian banks and e-wallets need a local account. Only a card
      // can be saved to charge again.
      methods: customerRef
        ? ["card"]
        : region === "INTL"
          ? ["card", "googlePay"]
          : null,
      saveCard: customerRef ? { customerRef } : null,
      savedCardToken: how.savedCardToken ?? null,
    });
  }

  /**
   * A page to pay on may close long before the invoice does: makes a new one
   * shortly before, or after when nobody looked. Only while no way to pay was
   * picked; from then on the provider keeps the payment itself open.
   */
  private async renewPage(
    provider: PaymentProvider,
    payment: PaymentRecord,
    now: Date,
  ): Promise<void> {
    const { id, pageExpiresAt, expiresAt, invoiceNumber, amount } = payment;
    const renewFrom = now.getTime() + RENEW_PAGE_BEFORE_MS;
    if (!pageExpiresAt || pageExpiresAt.getTime() > renewFrom) return;
    if (expiresAt <= now) return;
    const { store } = this.deps;
    const until = new Date(renewFrom + RETRY_PAGE_MS);
    if (!(await store.claimPage(id, pageExpiresAt, until))) return;

    const result = await this.charge(provider, {
      paymentId: id,
      invoiceNumber,
      userId: payment.userId.toString(),
      amount,
      lines: payment.items.map(toLine),
      expiresAt,
    });
    if (result.status !== "pending") {
      logger.error(
        `No new payment page for ${invoiceNumber}, trying again later`,
        logSource,
        "renewPage",
      );
      return;
    }
    await store.update(
      id,
      {
        redirectUrl: result.redirectUrl,
        snapToken: result.snapToken,
        pageExpiresAt: result.pageExpiresAt ?? null,
      },
      ["pending"],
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
    const { store } = this.deps;
    const payment = await store.claimGrant(paymentId, now);
    if (!payment) return;

    const userId = payment.userId.toString();
    const notes: string[] = [];
    const items: PaymentItem[] = [];
    try {
      for (const item of payment.items) {
        const granted = await soldAs(item.kind).grant(item, {
          deps: this.deps,
          paymentId,
          userId,
          now,
        });
        items.push(granted.item);
        if (granted.note) notes.push(granted.note);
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
            reviewNote: withNotes(payment.reviewNote, notes),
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

  // ------------------------------------------------- what the provider says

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

    const review = (note: string) => ({
      needsReview: true,
      reviewNote: withNotes(payment.reviewNote, [note]),
    });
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
        ...(note ? review(note) : {}),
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
        ...review(
          `Provider reported ${formatMoney(status.amount, currency)}, invoice is ${formatMoney(payment.amount, currency)}`,
        ),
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
          ...review(
            `Refunded or charged back at the provider (${status.raw}): remove access by hand if needed`,
          ),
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
          ...review(`Provider flagged the payment (${status.raw})`),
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
    if (!status) await this.renewPage(provider, payment, now);
    if ((!status || status.state === "pending") && pastGrace) {
      const expired = await store.update(paymentId, { status: "expired" }, [
        "pending",
      ]);
      if (expired) await this.expireAtProvider(payment);
    }
  }

  // ------------------------------------------------- by hand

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

  // --------------------------------------------------- closing what is unpaid

  /** Close one invoice for a reason. False when it was no longer unpaid. */
  private async close(
    payment: PaymentRecord,
    reason: string,
  ): Promise<boolean> {
    const closed = await this.deps.store.update(
      payment.id,
      { status: "cancelled", failureReason: reason },
      ["pending"],
    );
    if (!closed) return false;
    await this.expireAtProvider(payment);
    logger.info(
      `${payment.invoiceNumber} closed: ${reason}`,
      logSource,
      "close",
    );
    return true;
  }

  /**
   * One open checkout per user: once a new one exists, the user's earlier
   * unpaid checkouts are cancelled and closed at the provider. Renewals and
   * invoices an admin made are left alone.
   */
  private async voidEarlierCheckouts(
    userId: string,
    created: CheckoutOutDto,
  ): Promise<void> {
    const open = await this.deps.store.pendingCheckouts(userId);
    for (const payment of open) {
      if (payment.id === created.paymentId) continue;
      await this.close(payment, `Replaced by ${created.invoiceNumber}`);
    }
  }

  /**
   * An invoice that was already closed got paid after all: the customer's
   * open checkouts for the same thing are cancelled, so they do not pay for
   * it twice.
   */
  private async voidDuplicatesOf(paid: PaymentRecord): Promise<void> {
    const bought = new Set(paid.items.map(keyOf));
    bought.delete(null);
    const open = await this.deps.store.pendingCheckouts(paid.userId.toString());
    for (const payment of open) {
      if (payment.id === paid.id) continue;
      if (!payment.items.some((item) => bought.has(keyOf(item)))) continue;
      // A saved card may already be paying it: too late to stop.
      if (!payment.redirectUrl) continue;
      await this.close(payment, `${paid.invoiceNumber} was paid instead`);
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
    const website = productKey(productId, slot);
    const pending = await this.deps.store.pendingForWebsite(
      userId,
      productId,
      slot,
    );
    for (const payment of pending) {
      const others = payment.items.filter((item) => keyOf(item) !== website);
      const extras = await Promise.all(
        others.map((item) =>
          soldAs(item.kind).goesWithWebsite(item, this.deps),
        ),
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
        items.some((item) => keyOf(item) === productKey(productId, slot)) ||
        (oldTemplateId !== null &&
          items.some((item) => item.productId?.toString() === oldTemplateId) &&
          !items.some((item) => item.productId?.toString() === productId)),
      "template",
    );
  }

  /**
   * A domain or email is not wanted after all, or another one is: cancels
   * the unpaid checkouts with it on, as for a template.
   */
  async cancelOrder(
    userId: string,
    kind: "domain" | "email",
    id: string,
  ): Promise<string[]> {
    return this.cancelUnpaid(
      userId,
      ({ items }) =>
        items.some((item) => String(item[`${kind}Id`] ?? "") === id),
      kind,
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

  /** Whether an unpaid invoice could still pay for this website. */
  async hasOpenInvoice(
    userId: string,
    productId: string,
    slot: Slot,
  ): Promise<boolean> {
    const open = await this.deps.store.pendingForWebsite(
      userId,
      productId,
      slot,
    );
    return open.length > 0;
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

/** A stored line, as it was before it was stored. */
function toLine(item: PaymentItem): InvoiceLine {
  return {
    ...item,
    productId: item.productId?.toString() ?? null,
    domainId: item.domainId?.toString() ?? null,
    emailId: item.emailId?.toString() ?? null,
  };
}

/** Lines as the payment provider gets them. */
function chargeLinesOf(lines: InvoiceLine[], amount: number): ChargeLine[] {
  const charged = lines
    // Free lines add nothing; payment gateways may refuse a zero price.
    .filter((line) => line.unitPrice > 0)
    .map((line, index) => ({
      id: line.productId ?? `custom-${index + 1}`,
      name: soldAs(line.kind).chargeNameOf(line),
      unitPrice: line.unitPrice,
      quantity: line.quantity,
    }));
  // Lines are at their full price, so what is off is a line of its own:
  // Midtrans refuses lines that do not add up to the amount.
  const off = totalAmount(charged) - amount;
  return off > 0
    ? [
        ...charged,
        { id: "discount", name: "Discount", unitPrice: -off, quantity: 1 },
      ]
    : charged;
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
  reserveWebsite,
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
