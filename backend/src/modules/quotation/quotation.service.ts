import { randomBytes } from "node:crypto";
import { Types } from "mongoose";
import type { AdminInvoiceInDto, CheckoutOutDto } from "../../dto/payment.dto";
import type {
  AcceptQuotationOutDto,
  PublicQuotationOutDto,
  QuotationInDto,
  QuotationListOutDto,
  QuotationOutDto,
  QuotationState,
} from "../../dto/quotation.dto";
import { env } from "../../environment/env";
import { nextSequence } from "../../models/counter/counter.model";
import { PaymentModel } from "../../models/payment/payment.model";
import type {
  QuotationInterface,
  QuotationLine,
  QuotationStatus,
} from "../../models/quotation/quotation.interface";
import { QuotationModel } from "../../models/quotation/quotation.model";
import { UserModel } from "../../models/user/user.model";
import { UserError } from "../../utils/userError";
import { escapeRegex } from "../../validation/adminUser";
import type { Slot } from "../../utils/slot";
import { websiteNameOf } from "../deployment/websiteName";
import { clampQuantity, hasProductTwice } from "../payment/checkout.rules";
import { exchangeRates } from "../payment/exchangeRate";
import { paymentService } from "../payment/payment.service";
import { totalsOf } from "../payment/totals";
import { isWebsite, productService } from "../product/product.service";
import { lineName, variantOf } from "../product/product.variants";
import {
  formatQuotationNumber,
  inRupiah,
  priceQuotation,
  quotationStateOf,
  validUntilOf,
  type UnpricedLine,
} from "./quotation.rules";

/** An accept held longer than this is assumed crashed and may be retried. */
const CLAIM_STALE_MS = 2 * 60_000;

export type QuotationRecord = QuotationInterface & {
  id: string;
  /** Set when one is loaded by itself: its invoice ended without being paid. */
  invoiceEnded?: boolean;
};

/** Refused because of how the quotation stands now. */
export class QuotationStateError extends UserError {
  constructor(message: string) {
    super(message, 409);
  }
}

export class QuotationNotFoundError extends UserError {
  constructor() {
    super("Quotation not found", 404);
  }
}

type QuotationUser = {
  id: string;
  email: string;
  fullName: string | null;
  phone: string | null;
};

/**
 * Where quotations are stored. A seam so the rules can be tested without
 * MongoDB; `mongoQuotationStore` is the real one.
 */
export interface QuotationStore {
  create(
    doc: Omit<QuotationInterface, "createdAt" | "updatedAt">,
  ): Promise<QuotationRecord>;
  get(id: string): Promise<QuotationRecord | null>;
  byToken(token: string): Promise<QuotationRecord | null>;
  /**
   * Set fields while it has one of these statuses and nobody is accepting
   * it; with `version`, only that one. Null when it does not match.
   */
  update(
    id: string,
    set: Partial<QuotationInterface>,
    only: { statuses: readonly QuotationStatus[]; version?: number },
    now: Date,
  ): Promise<QuotationRecord | null>;
  /** End an accept: its result, or nothing when it failed. */
  settle(id: string, set: Partial<QuotationInterface>): Promise<void>;
  /** The invoice made from it for this user, unless it ended unpaid. */
  invoiceOf(id: string, userId: string): Promise<AcceptQuotationOutDto | null>;
  /** Whether it was there to delete: an accepted one stays. */
  remove(id: string): Promise<boolean>;
}

type Deps = {
  store: QuotationStore;
  products: Pick<typeof productService, "get">;
  payments: {
    issueForUser(
      userId: string,
      input: AdminInvoiceInDto,
      now?: Date,
    ): Promise<Pick<CheckoutOutDto, "paymentId" | "invoiceNumber">>;
  };
  userOf(id: string): Promise<QuotationUser | null>;
  /** The name of one of the user's websites; null when there is none. */
  websiteName(
    userId: string,
    productId: string,
    slot: Slot,
  ): Promise<string | null>;
  nextNumber(now: Date): Promise<string>;
  /** Rupiah per dollar today; null when it is not known. */
  usdToIdr(): Promise<number | null>;
};

/** Everything but an accepted one can still change. */
const OPEN: readonly QuotationStatus[] = ["draft", "sent", "declined"];

const NOTHING_YET = {
  status: "draft",
  validUntil: null,
  version: 1,
  sentAt: null,
  acceptedAt: null,
  declinedAt: null,
  declineReason: null,
  paymentId: null,
  invoiceNumber: null,
  claimedAt: null,
} as const;

function newToken(): string {
  return randomBytes(24).toString("base64url");
}

/**
 * Quotations: an admin offers store products and custom work, with
 * discounts, to a user or to someone without an account. Accepting one makes
 * a normal invoice at the prices it promised.
 */
export class QuotationService {
  constructor(private readonly deps: Deps) {}

  async get(id: string): Promise<QuotationRecord> {
    const quotation = await this.deps.store.get(id);
    if (!quotation) throw new QuotationNotFoundError();
    return this.withInvoice(quotation);
  }

  /** From the customer's link. A draft is not theirs to see yet. */
  async byToken(token: string): Promise<QuotationRecord> {
    const quotation = await this.deps.store.byToken(token);
    if (!quotation || quotation.status === "draft") {
      throw new QuotationNotFoundError();
    }
    return this.withInvoice(quotation);
  }

  private async withInvoice(
    quotation: QuotationRecord,
  ): Promise<QuotationRecord> {
    const { id, status, userId } = quotation;
    if (status !== "accepted" || !userId) return quotation;
    const invoice = await this.deps.store.invoiceOf(id, userId.toString());
    return { ...quotation, invoiceEnded: invoice === null };
  }

  /** The offer as asked for, with today's product names and store prices. */
  private async offerOf(input: QuotationInDto) {
    if (hasProductTwice(input.lines)) {
      throw new UserError("Each product can be on the quotation only once");
    }

    const lines: UnpricedLine[] = [];
    for (const line of input.lines) {
      const discount = line.discount ?? null;
      if (line.type === "custom") {
        lines.push({
          kind: "custom",
          productId: null,
          variantId: null,
          site: null,
          name: line.name,
          description: line.description,
          unitPrice: line.unitPrice,
          quantity: line.quantity,
          durationDays: null,
          discount,
        });
        continue;
      }
      const product = await this.deps.products
        .get(line.productId)
        .catch(() => null);
      if (!product) throw new UserError("A product no longer exists");
      if (product.deletedAt) {
        throw new UserError(`${product.name}: no longer available`);
      }
      const isSubscription = product.kind === "subscription";
      const variant = isSubscription
        ? variantOf(product, line.variantId ?? null)
        : null;
      if (isSubscription && !variant?.durationDays) {
        throw new UserError(
          `${product.name}: this variant does not exist or has no duration`,
        );
      }
      const inStore =
        input.currency === "USD"
          ? variant
            ? variant.priceUsdCents
            : product.priceUsdCents
          : (variant?.priceIdr ?? product.priceIdr);
      const unitPrice = line.unitPrice ?? inStore ?? null;
      if (unitPrice === null) {
        throw new UserError(
          `${product.name}: the store has no dollar price for it, so enter one`,
        );
      }
      lines.push({
        kind: product.kind,
        productId: new Types.ObjectId(line.productId),
        variantId: variant?.id ?? null,
        site: isWebsite(product) ? await this.siteOf(input.userId, line) : null,
        name: lineName(product, variant),
        description: line.description,
        unitPrice,
        quantity: clampQuantity(product.kind, line.quantity),
        durationDays: variant?.durationDays ?? null,
        discount,
      });
    }

    const user = input.userId ? await this.userOf(input.userId) : null;
    return {
      userId: user ? new Types.ObjectId(user.id) : null,
      userEmail: user?.email ?? null,
      customer: user
        ? {
            name: input.customer.name ?? user.fullName,
            company: input.customer.company,
            email: user.email,
            phone: input.customer.phone ?? user.phone,
          }
        : input.customer,
      lang: input.lang,
      currency: input.currency,
      ...priceQuotation(lines, input.discount),
      note: input.note,
      validDays: input.validDays,
      dueDays: input.dueDays,
    };
  }

  /** The website an admin chose for a line: only someone with an account has one. */
  private async siteOf(
    userId: string | null,
    { productId, slot }: { productId: string; slot?: number | null },
  ): Promise<QuotationLine["site"]> {
    if (slot === undefined || slot === null) return null;
    const name =
      userId && (await this.deps.websiteName(userId, productId, slot));
    if (!name) throw new UserError("The user has no such website");
    return { slot, name };
  }

  private async userOf(id: string): Promise<QuotationUser> {
    const user = await this.deps.userOf(id);
    if (!user) throw new UserError("User not found", 404);
    return user;
  }

  async create(
    input: QuotationInDto,
    now: Date = new Date(),
  ): Promise<QuotationRecord> {
    const offer = await this.offerOf(input);
    return this.deps.store.create({
      ...NOTHING_YET,
      ...offer,
      number: await this.deps.nextNumber(now),
      token: newToken(),
    });
  }

  /**
   * Change the offer. A sent one stays open with the same link; a declined
   * one goes back to draft, to be sent again.
   */
  async update(
    id: string,
    input: QuotationInDto,
    now: Date = new Date(),
  ): Promise<QuotationRecord> {
    const before = await this.get(id);
    this.refuseAccepted(before);
    const offer = await this.offerOf(input);
    const saved = await this.deps.store.update(
      id,
      {
        ...offer,
        version: before.version + 1,
        ...(before.status === "sent" && before.sentAt
          ? { validUntil: validUntilOf(before.sentAt, offer.validDays) }
          : {}),
        ...(before.status === "declined"
          ? { status: "draft", declinedAt: null, declineReason: null }
          : {}),
      },
      { statuses: [before.status], version: before.version },
      now,
    );
    if (!saved) throw this.changedMeanwhile();
    return saved;
  }

  /**
   * Open it for the customer. One that is still open keeps its last day;
   * any other gets its days from now.
   */
  async send(id: string, now: Date = new Date()): Promise<QuotationRecord> {
    const before = await this.get(id);
    this.refuseAccepted(before);
    if (quotationStateOf(before, now) === "sent") return before;
    const sent = await this.deps.store.update(
      id,
      {
        status: "sent",
        sentAt: now,
        validUntil: validUntilOf(now, before.validDays),
        declinedAt: null,
        declineReason: null,
      },
      { statuses: [before.status], version: before.version },
      now,
    );
    if (!sent) throw this.changedMeanwhile();
    return sent;
  }

  /** The same offer again, as a new draft at the same prices. */
  async duplicate(
    id: string,
    now: Date = new Date(),
  ): Promise<QuotationRecord> {
    const from = await this.get(id);
    return this.deps.store.create({
      ...NOTHING_YET,
      userId: from.userId,
      userEmail: from.userEmail,
      customer: from.customer,
      lang: from.lang,
      currency: from.currency,
      lines: from.lines,
      subtotal: from.subtotal,
      discount: from.discount,
      amount: from.amount,
      note: from.note,
      validDays: from.validDays,
      dueDays: from.dueDays,
      number: await this.deps.nextNumber(now),
      token: newToken(),
    });
  }

  async remove(id: string): Promise<void> {
    this.refuseAccepted(await this.get(id));
    if (!(await this.deps.store.remove(id))) throw this.changedMeanwhile();
  }

  /** The customer says yes to the version on their screen. */
  async accept(
    token: string,
    userId: string,
    version: number,
    now: Date = new Date(),
  ): Promise<{ quotation: QuotationRecord; invoice: AcceptQuotationOutDto }> {
    const quotation = await this.byToken(token);
    if (quotation.userId && quotation.userId.toString() !== userId) {
      throw new UserError(
        "This quotation is for another account. Sign in with that one to accept it.",
        403,
      );
    }
    this.refuseInvoiced(quotation);
    const state = quotationStateOf(quotation, now);
    // Its price was only promised until then, also for a second invoice.
    const isLate =
      quotation.validUntil !== null &&
      quotation.validUntil.getTime() <= now.getTime();
    if (state === "expired" || (state === "accepted" && isLate)) {
      throw new QuotationStateError("This quotation has expired");
    }
    if (state === "declined") {
      throw new QuotationStateError("This quotation was declined");
    }
    if (quotation.version !== version) throw this.changedMeanwhile();
    return this.makeInvoice(quotation, userId, now);
  }

  /**
   * An admin does it for the customer, who agreed some other way. Someone
   * unknown needs an account first, picked here. Also makes the invoice
   * again when the first one ended unpaid.
   */
  async acceptFor(
    id: string,
    userId: string | null,
    now: Date = new Date(),
  ): Promise<{ quotation: QuotationRecord; invoice: AcceptQuotationOutDto }> {
    const quotation = await this.get(id);
    this.refuseInvoiced(quotation);
    const target = quotation.userId?.toString() ?? userId;
    if (!target) throw new UserError("Choose which user the invoice is for");
    return this.makeInvoice(quotation, target, now);
  }

  /** The invoice, once: held while it is made, and found again after a crash. */
  private async makeInvoice(
    quotation: QuotationRecord,
    userId: string,
    now: Date,
  ) {
    const { store, payments } = this.deps;
    const user = await this.userOf(userId);
    const held = await store.update(
      quotation.id,
      { claimedAt: now },
      { statuses: [quotation.status], version: quotation.version },
      now,
    );
    if (!held) throw this.changedMeanwhile();

    try {
      const made =
        (await store.invoiceOf(held.id, userId)) ??
        (await payments.issueForUser(userId, await this.invoiceOf(held), now));
      const invoice = {
        paymentId: made.paymentId,
        invoiceNumber: made.invoiceNumber,
      };
      const result = {
        status: "accepted" as const,
        acceptedAt: now,
        declinedAt: null,
        declineReason: null,
        userId: new Types.ObjectId(user.id),
        userEmail: user.email,
        paymentId: new Types.ObjectId(invoice.paymentId),
        invoiceNumber: invoice.invoiceNumber,
        claimedAt: null,
      };
      await store.settle(held.id, result);
      return {
        quotation: { ...held, ...result, invoiceEnded: false },
        invoice,
      };
    } catch (error) {
      await store.settle(held.id, { claimedAt: null });
      throw error;
    }
  }

  /** The invoice it becomes. In rupiah, also when it was in dollars. */
  private async invoiceOf(
    quotation: QuotationRecord,
  ): Promise<AdminInvoiceInDto> {
    const isUsd = quotation.currency === "USD";
    const rate = isUsd ? await this.deps.usdToIdr() : null;
    if (isUsd && rate === null) {
      throw new UserError(
        "The dollar rate is unavailable right now. Try again later.",
        503,
      );
    }
    const priced = rate === null ? quotation : inRupiah(quotation, rate);
    return {
      lines: quotation.lines.map((line, index) => {
        const { unitPrice, discount } = priced.lines[index];
        const common = {
          quantity: line.quantity,
          description: line.description,
          unitPriceIdr: unitPrice,
          discount,
        };
        return line.productId
          ? {
              ...common,
              type: "product" as const,
              productId: line.productId.toString(),
              variantId: line.variantId,
              slot: line.site?.slot ?? null,
              promised: { name: line.name, durationDays: line.durationDays },
            }
          : { ...common, type: "custom" as const, name: line.name };
      }),
      discount: priced.discount,
      quotationId: quotation.id,
      usdQuote: rate === null ? null : { amountCents: quotation.amount, rate },
      dueDays: quotation.dueDays,
      notify: false,
    };
  }

  async decline(
    token: string,
    reason: string | null,
    now: Date = new Date(),
  ): Promise<QuotationRecord> {
    const quotation = await this.byToken(token);
    this.refuseAccepted(quotation);
    if (quotationStateOf(quotation, now) !== "sent") {
      throw new QuotationStateError("This quotation is no longer open");
    }
    const declined = await this.deps.store.update(
      quotation.id,
      { status: "declined", declinedAt: now, declineReason: reason },
      { statuses: ["sent"] },
      now,
    );
    if (!declined) throw this.changedMeanwhile();
    return declined;
  }

  /** One invoice at a time: another only when the last ended unpaid. */
  private refuseInvoiced(quotation: QuotationRecord): void {
    if (!quotation.invoiceEnded) this.refuseAccepted(quotation);
  }

  private refuseAccepted(quotation: QuotationRecord): void {
    if (OPEN.includes(quotation.status)) return;
    throw new QuotationStateError(
      `This quotation was already accepted: see invoice ${quotation.invoiceNumber}`,
    );
  }

  private changedMeanwhile(): QuotationStateError {
    return new QuotationStateError(
      "This quotation just changed. Reload the page and look at it again.",
    );
  }
}

function toRecord(
  doc: QuotationInterface & { _id: Types.ObjectId },
): QuotationRecord {
  // Made before quotations could be in dollars: rupiah.
  return { ...doc, currency: doc.currency ?? "IDR", id: doc._id.toString() };
}

export const mongoQuotationStore: QuotationStore = {
  async create(doc) {
    const created = await QuotationModel.create(doc);
    return toRecord(created.toObject());
  },
  async get(id) {
    const doc = await QuotationModel.findById(id).lean().exec();
    return doc ? toRecord(doc) : null;
  },
  async byToken(token) {
    const doc = await QuotationModel.findOne({ token }).lean().exec();
    return doc ? toRecord(doc) : null;
  },
  async update(id, set, { statuses, version }, now) {
    const doc = await QuotationModel.findOneAndUpdate(
      {
        _id: id,
        status: { $in: [...statuses] },
        ...(version === undefined ? {} : { version }),
        $or: [
          { claimedAt: null },
          { claimedAt: { $lte: new Date(now.getTime() - CLAIM_STALE_MS) } },
        ],
      },
      { $set: set },
      { returnDocument: "after" },
    )
      .lean()
      .exec();
    return doc ? toRecord(doc) : null;
  },
  async settle(id, set) {
    await QuotationModel.updateOne({ _id: id }, { $set: set }).exec();
  },
  async invoiceOf(id, userId) {
    const doc = await PaymentModel.findOne({
      quotationId: new Types.ObjectId(id),
      userId,
      // A refunded one was paid: what comes next is for the team to say.
      status: { $in: ["pending", "paid", "refunded"] },
    })
      .select("invoiceNumber")
      .lean()
      .exec();
    return doc
      ? { paymentId: doc._id.toString(), invoiceNumber: doc.invoiceNumber }
      : null;
  },
  async remove(id) {
    const result = await QuotationModel.deleteOne({
      _id: id,
      status: { $in: [...OPEN] },
      claimedAt: null,
    }).exec();
    return result.deletedCount > 0;
  },
};

export const quotationService = new QuotationService({
  store: mongoQuotationStore,
  products: productService,
  payments: paymentService,
  async userOf(id) {
    const user = await UserModel.findById(id)
      .select("email fullName phone")
      .lean()
      .exec();
    return user
      ? {
          id: user._id.toString(),
          email: user.email,
          fullName: user.fullName ?? null,
          phone: user.phone ?? null,
        }
      : null;
  },
  async nextNumber(now) {
    const year = now.getUTCFullYear();
    return formatQuotationNumber(year, await nextSequence(`quotation-${year}`));
  },
  websiteName: websiteNameOf,
  usdToIdr: () => exchangeRates.usdToIdr(),
});

/** The path of the customer's link. */
export function quotationPath(quotation: Pick<QuotationRecord, "token">) {
  return `/quotations/${quotation.token}`;
}

export function quotationUrl(quotation: Pick<QuotationRecord, "token">) {
  return `${env.appBaseUrl}${quotationPath(quotation)}`;
}

export function toPublicQuotationOut(
  quotation: QuotationRecord,
  now: Date = new Date(),
): PublicQuotationOutDto {
  const { customer } = quotation;
  return {
    number: quotation.number,
    status: quotationStateOf(quotation, now),
    version: quotation.version,
    customer: {
      name: customer.name ?? null,
      company: customer.company ?? null,
      email: customer.email ?? null,
      phone: customer.phone ?? null,
    },
    userEmail: quotation.userEmail,
    lang: quotation.lang,
    currency: quotation.currency,
    lines: quotation.lines.map((line) => ({
      kind: line.kind,
      productId: line.productId?.toString() ?? null,
      variantId: line.variantId ?? null,
      site: line.site ?? null,
      name: line.name,
      description: line.description ?? null,
      unitPrice: line.unitPrice,
      quantity: line.quantity,
      durationDays: line.durationDays ?? null,
      discount: line.discount ?? null,
      amount: line.amount,
    })),
    discount: quotation.discount ?? null,
    amount: quotation.amount,
    totals: totalsOf(quotation),
    note: quotation.note,
    sentAt: quotation.sentAt?.toISOString() ?? null,
    validUntil: quotation.validUntil?.toISOString() ?? null,
    dueDays: quotation.dueDays,
    paymentId: quotation.paymentId?.toString() ?? null,
    invoiceEnded: quotation.invoiceEnded ?? false,
  };
}

export function toQuotationOut(
  quotation: QuotationRecord,
  now: Date = new Date(),
): QuotationOutDto {
  return {
    ...toPublicQuotationOut(quotation, now),
    id: quotation.id,
    userId: quotation.userId?.toString() ?? null,
    validDays: quotation.validDays,
    url: quotationUrl(quotation),
    acceptedAt: quotation.acceptedAt?.toISOString() ?? null,
    declinedAt: quotation.declinedAt?.toISOString() ?? null,
    declineReason: quotation.declineReason,
    invoiceNumber: quotation.invoiceNumber,
    createdAt: (quotation.createdAt ?? now).toISOString(),
  };
}

export const QUOTATION_STATES = [
  "draft",
  "sent",
  "accepted",
  "declined",
  "expired",
] as const satisfies readonly QuotationState[];

function stateQuery(state: QuotationState, now: Date): Record<string, unknown> {
  if (state === "expired") return { status: "sent", validUntil: { $lte: now } };
  if (state === "sent") return { status: "sent", validUntil: { $gt: now } };
  return { status: state };
}

/**
 * Admin: every quotation, newest first, by state and by number, name,
 * company, email or phone. Counts per state follow the search.
 */
export async function listQuotations(
  filter: { state: QuotationState | null; search: string },
  page: number,
  pageSize: number,
  now: Date = new Date(),
): Promise<QuotationListOutDto> {
  const search = filter.search.trim();
  const pattern = { $regex: escapeRegex(search), $options: "i" };
  // Kept as +62812...: found by 0812... too.
  const digits = search.replace(/[\s+()-]/g, "").replace(/^0/, "");
  const base = search
    ? {
        $or: [
          { number: pattern },
          { "customer.name": pattern },
          { "customer.company": pattern },
          { "customer.email": pattern },
          { userEmail: pattern },
          ...(/^\d{4,}$/.test(digits)
            ? [{ "customer.phone": { $regex: digits } }]
            : []),
        ],
      }
    : {};
  const query = filter.state
    ? { ...base, ...stateQuery(filter.state, now) }
    : base;
  const [docs, total, all, ...perState] = await Promise.all([
    QuotationModel.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean()
      .exec(),
    QuotationModel.countDocuments(query).exec(),
    QuotationModel.countDocuments(base).exec(),
    ...QUOTATION_STATES.map((state) =>
      QuotationModel.countDocuments({
        ...base,
        ...stateQuery(state, now),
      }).exec(),
    ),
  ]);
  const [draft, sent, accepted, declined, expired] = perState;
  return {
    items: docs.map((doc) => toQuotationOut(toRecord(doc), now)),
    page,
    pageSize,
    total,
    counts: { all, draft, sent, accepted, declined, expired },
  };
}
