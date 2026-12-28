import { Types } from "mongoose";
import type {
  AdminAutoRenewalListOutDto,
  AdminUserAutoRenewalsOutDto,
  AutoRenewalOutDto,
  MyAutoRenewalsOutDto,
  SavedCardOutDto,
  SubscriptionRenewalOutDto,
} from "../../dto/autoRenewal.dto";
import { env } from "../../environment/env";
import type {
  AutoRenewalFailureKind,
  AutoRenewalInterface,
  AutoRenewalStatus,
} from "../../models/autoRenewal/autoRenewal.interface";
import { AutoRenewalModel } from "../../models/autoRenewal/autoRenewal.model";
import { PaymentModel } from "../../models/payment/payment.model";
import { ProductModel } from "../../models/product/product.model";
import { UserModel } from "../../models/user/user.model";
import type {
  PaymentItem,
  PaymentSource,
} from "../../models/payment/payment.interface";
import { logger } from "../../logger/logger";
import { UserError } from "../../utils/userError";
import { renewLink } from "../customApp/customApp.link";
import { mailer } from "../mail/mail.service";
import {
  absoluteLink,
  notificationService,
} from "../notification/notification.service";
import { discounted, lineAmount } from "../payment/checkout.rules";
import { paymentService } from "../payment/payment.service";
import type { RenewalResult } from "../payment/payment.types";
import {
  forgetSavedCard,
  mongoSavedCards,
  savedCardOf,
} from "../payment/savedCard";
import { productService } from "../product/product.service";
import { variantOf } from "../product/product.variants";
import { userProductService } from "../userProduct/userProduct.service";
import { FIRST_SLOT, slotFilter, slotOf, type Slot } from "../../utils/slot";
import {
  afterFailure,
  chargeAtOf,
  decide,
  endedNotice,
  failureNotice,
  MAX_ATTEMPTS,
  renewalStateOf,
  type RenewalState,
} from "./autoRenewal.rules";

const logSource = "modules/autoRenewal/autoRenewal.service.ts";

/** An auto-renewal as the service works with it. */
export type AutoRenewalRecord = AutoRenewalInterface & { id: string };

/** Where auto-renewals are stored; `mongoAutoRenewalStore` is the real one. */
export interface AutoRenewalStore {
  find(
    userId: string,
    productId: string,
    slot?: Slot,
  ): Promise<AutoRenewalRecord | null>;
  getById(id: string): Promise<AutoRenewalRecord | null>;
  /** Set fields, creating it for this user, product and slot when missing. */
  upsert(
    userId: string,
    productId: string,
    set: Partial<AutoRenewalInterface>,
    slot?: Slot,
  ): Promise<void>;
  /** Set fields; with `onlyActive`, only while it is still active. */
  update(
    id: string,
    set: Partial<AutoRenewalInterface>,
    onlyActive?: boolean,
  ): Promise<void>;
  /** Take active ones due by `now` that no one else holds. */
  claimDue(now: Date, limit: number): Promise<AutoRenewalRecord[]>;
  /** Take this one, whatever its due time, when no one else holds it. */
  claim(id: string, now: Date): Promise<AutoRenewalRecord | null>;
  listFor(userId: string): Promise<AutoRenewalRecord[]>;
}

/** What a paid payment must say for auto-renewal to be turned on. */
export type GrantedPayment = {
  id: string;
  userId: Types.ObjectId;
  source: PaymentSource;
  items: Pick<
    PaymentItem,
    | "productId"
    | "kind"
    | "variantId"
    | "autoRenew"
    | "slot"
    | "quantity"
    | "discountPercent"
  >[];
};

/** The newest renewal payment of a user's product. */
export type LastRenewal = {
  id: string;
  state: RenewalState;
  /** Why it failed, when the provider said. */
  reason: string | null;
};

type Deps = {
  store: AutoRenewalStore;
  payments: {
    renew(
      userId: string,
      productId: string,
      variantId: string | null,
      now: Date,
      slot?: Slot,
      quantity?: number,
    ): Promise<RenewalResult>;
    /**
     * Read from the payments themselves, so a charge is known about even
     * when the server stopped before it was noted here.
     */
    lastRenewal(
      userId: string,
      productId: string,
      slot?: Slot,
    ): Promise<LastRenewal | null>;
    /** Days the next renewal buys; null when it cannot be told. */
    periodDays(
      userId: string,
      productId: string,
      variantId: string | null,
      slot?: Slot,
    ): Promise<number | null>;
  };
  plans: {
    /**
     * When the user's last period ends, the one a renewal is added after;
     * null: never; undefined: they have none.
     */
    paidUntil(
      userId: string,
      productId: string,
      now: Date,
      slot?: Slot,
    ): Promise<Date | null | undefined>;
  };
  cards: {
    tokenOf(userId: string): Promise<string | null>;
    /** Forget the user's saved card. */
    remove(userId: string): Promise<void>;
  };
  products: {
    nameOf(productId: string): Promise<string | null>;
    hasVariant(productId: string, variantId: string | null): Promise<boolean>;
  };
  /** Tell the user, by email and in the app. */
  notify(
    userId: string,
    productId: string,
    text: { title: string; body: string },
  ): Promise<void>;
};

/** Most auto-renewals handled in one sweep; the rest wait for the next. */
const SWEEP_BATCH = 25;

/**
 * Subscriptions that renew themselves on the user's saved card. Turned on
 * per product at checkout, charged a few days before the paid time ends,
 * retried daily, and turned off after the last failed try. See
 * docs/adr/0001-auto-renew-charged-by-us.md.
 */
export class AutoRenewalService {
  constructor(private readonly deps: Deps) {}

  /**
   * After a payment is granted: turn on auto-renewal for the subscriptions
   * bought with it ticked, once the user has a saved card.
   */
  async onPaymentGranted(
    payment: GrantedPayment,
    now: Date = new Date(),
  ): Promise<void> {
    const { store, cards } = this.deps;
    const lines = payment.items.filter(
      (item) =>
        item.kind === "subscription" && item.autoRenew && item.productId,
    );
    if (lines.length === 0) return;
    const userId = payment.userId.toString();
    if (!(await cards.tokenOf(userId))) {
      logger.warn(
        `Payment ${payment.id} asked to renew but no card was saved`,
        logSource,
        "onPaymentGranted",
      );
      return;
    }
    for (const line of lines) {
      const productId = line.productId!.toString();
      const slot = slotOf(line.slot);
      await store.upsert(
        userId,
        productId,
        {
          ...(await this.freshStart(userId, productId, now, slot)),
          // Whatever they are on then, also after a later upgrade by hand.
          variantId: null,
          // A plan renews as that plan; any other time, period by period.
          quantity: line.discountPercent ? line.quantity : 1,
        },
        slot,
      );
    }
  }

  /** Turn it on with a clean count: earlier failures are not counted. */
  private async freshStart(
    userId: string,
    productId: string,
    now: Date,
    slot: Slot = FIRST_SLOT,
  ): Promise<Partial<AutoRenewalInterface>> {
    const last = await this.deps.payments.lastRenewal(userId, productId, slot);
    return {
      status: "active",
      nextAttemptAt: now,
      failures: 0,
      lastFailure: null,
      lastFailureKind: null,
      turnedOffBy: null,
      ...(last && last.state !== "open"
        ? { lastPaymentId: new Types.ObjectId(last.id) }
        : {}),
    };
  }

  /** Handle every auto-renewal that is due. Returns how many were. */
  async sweep(now: Date = new Date()): Promise<number> {
    const due = await this.deps.store.claimDue(now, SWEEP_BATCH);
    for (const renewal of due) {
      await this.process(renewal, now);
    }
    return due.length;
  }

  /** Charge, wait or stop one claimed auto-renewal; always releases it. */
  private async process(claimed: AutoRenewalRecord, now: Date): Promise<void> {
    const { store, payments, plans } = this.deps;
    const userId = claimed.userId.toString();
    const productId = claimed.productId.toString();
    const slot = slotOf(claimed.slot);
    try {
      // Others of the batch were charged since it was claimed: the user may
      // have turned it off meanwhile.
      const renewal = await store.getById(claimed.id);
      if (renewal?.status !== "active") {
        await store.update(claimed.id, { claimedAt: null });
        return;
      }
      const last = await payments.lastRenewal(userId, productId, slot);
      const periodDays = await payments.periodDays(
        userId,
        productId,
        renewal.variantId,
        slot,
      );
      const decision = decide({
        paidUntil: await plans.paidUntil(userId, productId, now, slot),
        now,
        renewalOpen: last?.state === "open",
        periodDays,
      });
      const settledId =
        last && last.state !== "open"
          ? new Types.ObjectId(last.id)
          : renewal.lastPaymentId;

      if (decision.kind === "settling") {
        await this.settle(renewal.id, { nextAttemptAt: decision.until }, {});
        return;
      }
      if (decision.kind === "wait") {
        // Paid ahead, by a renewal or by hand: the next one starts afresh.
        await this.settle(
          renewal.id,
          {
            nextAttemptAt: decision.until,
            failures: 0,
            lastFailure: null,
            lastFailureKind: null,
          },
          { lastPaymentId: settledId },
        );
        return;
      }
      if (decision.kind === "lapse") {
        const stopped = await this.settle(
          renewal.id,
          {
            status: "failed",
            nextAttemptAt: null,
            lastFailure: decision.reason,
            lastFailureKind: "ended",
          },
          { lastPaymentId: settledId },
        );
        if (stopped) await this.tell(userId, productId, endedNotice);
        return;
      }

      // A charge we had no answer to turned out to have failed.
      if (
        last?.state === "failed" &&
        last.id !== renewal.lastPaymentId?.toString()
      ) {
        await this.onFailure(renewal, {
          reason: last.reason ?? "The payment was not confirmed",
          kind: "card",
          chargedAt: renewal.lastAttemptAt ?? now,
          lastPaymentId: settledId,
          periodDays,
        });
        return;
      }

      const result = await payments.renew(
        userId,
        productId,
        renewal.variantId,
        now,
        slot,
        renewal.quantity ?? 1,
      );

      if (result.status === "failed") {
        await this.onFailure(renewal, {
          reason: result.reason,
          kind:
            result.paymentId !== null
              ? "card"
              : result.reason === "No saved card"
                ? "noCard"
                : "product",
          chargedAt: now,
          lastPaymentId: result.paymentId
            ? new Types.ObjectId(result.paymentId)
            : renewal.lastPaymentId,
          periodDays,
        });
        return;
      }

      // The next sweep works out the next charge from the new end, or
      // waits while the payment is not settled.
      await this.settle(
        renewal.id,
        result.status === "paid"
          ? {
              failures: 0,
              lastFailure: null,
              lastFailureKind: null,
              nextAttemptAt: now,
            }
          : { nextAttemptAt: now },
        {
          lastAttemptAt: now,
          ...(result.status === "paid"
            ? { lastPaymentId: new Types.ObjectId(result.paymentId) }
            : {}),
        },
      );
      logger.info(
        `Renewal of ${productId} for ${userId}: ${result.status}`,
        logSource,
        "process",
      );
    } catch (error) {
      // Try again on a later sweep, which finds any payment this one made.
      await store.update(claimed.id, { claimedAt: null });
      logger.error(
        `Renewal of ${productId} for ${userId} broke: ${error instanceof Error ? error.message : String(error)}`,
        logSource,
        "process",
      );
    }
  }

  /**
   * Store how a claimed auto-renewal went and release it. `next` is dropped
   * when it was turned off meanwhile; `facts` are kept either way. Returns
   * whether it is still the user's wish.
   */
  private async settle(
    id: string,
    next: Partial<AutoRenewalInterface>,
    facts: Partial<AutoRenewalInterface>,
  ): Promise<boolean> {
    const { store } = this.deps;
    const wanted = (await store.getById(id))?.status === "active";
    await store.update(id, next, true);
    await store.update(id, { ...facts, claimedAt: null });
    return wanted;
  }

  /** Count a failed charge: try again later, or stop after the last. */
  private async onFailure(
    renewal: AutoRenewalRecord,
    failure: {
      reason: string;
      kind: AutoRenewalFailureKind;
      chargedAt: Date;
      lastPaymentId: Types.ObjectId | null;
      periodDays: number | null;
    },
  ): Promise<void> {
    const userId = renewal.userId.toString();
    const productId = renewal.productId.toString();
    const next = afterFailure(
      // Without a card there is nothing to retry with.
      failure.kind === "noCard" ? MAX_ATTEMPTS - 1 : renewal.failures,
      failure.chargedAt,
      failure.periodDays,
    );
    const wanted = await this.settle(
      renewal.id,
      {
        ...next,
        lastFailure: failure.reason,
        lastFailureKind: failure.kind,
      },
      {
        lastAttemptAt: failure.chargedAt,
        lastPaymentId: failure.lastPaymentId,
      },
    );
    logger.warn(
      `Renewal of ${productId} for ${userId} failed (${next.failures}): ${failure.reason}`,
      logSource,
      "onFailure",
    );
    const final = next.status === "failed";
    if (wanted && (renewal.failures === 0 || final)) {
      await this.tell(userId, productId, (name) =>
        failureNotice(name, { final }),
      );
    }
  }

  private async tell(
    userId: string,
    productId: string,
    notice: (productName: string) => { title: string; body: string },
  ): Promise<void> {
    try {
      const name =
        (await this.deps.products.nameOf(productId)) ?? "Your subscription";
      await this.deps.notify(userId, productId, notice(name));
    } catch (error) {
      logger.error(
        `Could not tell ${userId} about a failed renewal: ${error instanceof Error ? error.message : String(error)}`,
        logSource,
        "tell",
      );
    }
  }

  /**
   * The user turns auto-renewal of a product on or off, or picks the
   * variant the next renewal buys (null: the one they are on).
   */
  async setOwn(
    userId: string,
    productId: string,
    change: { active?: boolean; variantId?: string | null },
    now: Date = new Date(),
    slot: Slot = FIRST_SLOT,
  ): Promise<AutoRenewalRecord> {
    const { store, cards, products, plans } = this.deps;
    const set: Partial<AutoRenewalInterface> = {};
    if (change.variantId !== undefined) {
      if (!(await products.hasVariant(productId, change.variantId))) {
        throw new UserError("The product has no such variant");
      }
      set.variantId = change.variantId;
    }
    if (change.active === true) {
      if (!(await cards.tokenOf(userId))) {
        throw new UserError(
          "You have no saved card: buy with auto-renew ticked to save one",
        );
      }
      if ((await plans.paidUntil(userId, productId, now, slot)) === undefined) {
        throw new UserError(
          "This subscription is not running: buy it to start it",
        );
      }
      Object.assign(set, await this.freshStart(userId, productId, now, slot));
    } else if (change.active === false) {
      Object.assign(set, {
        status: "off",
        nextAttemptAt: null,
        turnedOffBy: "user",
      });
    }

    const existing = await store.find(userId, productId, slot);
    if (!existing && change.active !== true) {
      throw new UserError("This product does not renew automatically", 404);
    }
    await store.upsert(userId, productId, set, slot);
    return (await store.find(userId, productId, slot))!;
  }

  /** The user forgets their saved card: nothing can renew any more. */
  async removeCard(userId: string): Promise<void> {
    const { store, cards } = this.deps;
    await cards.remove(userId);
    for (const renewal of await store.listFor(userId)) {
      if (renewal.status !== "active") continue;
      await store.update(renewal.id, {
        status: "off",
        nextAttemptAt: null,
        turnedOffBy: "user",
      });
    }
  }

  async listFor(userId: string): Promise<AutoRenewalRecord[]> {
    return this.deps.store.listFor(userId);
  }

  /** Admin: turn off a user's auto-renewal. */
  async turnOffByAdmin(id: string): Promise<AutoRenewalRecord> {
    const renewal = await this.mustGet(id);
    await this.deps.store.update(id, {
      status: "off",
      nextAttemptAt: null,
      turnedOffBy: "admin",
    });
    return {
      ...renewal,
      status: "off",
      nextAttemptAt: null,
      turnedOffBy: "admin",
    };
  }

  /**
   * Admin: try it now, with a clean count. A renewal is charged only when
   * it is due, so this does not charge one whose time is far from ending.
   * One that was turned off stays off: only the user turns it on again.
   */
  async retryNow(
    id: string,
    now: Date = new Date(),
  ): Promise<AutoRenewalRecord> {
    const renewal = await this.mustGet(id);
    if (renewal.status === "off") {
      throw new UserError(
        "This auto-renewal is turned off: only the customer can turn it on",
      );
    }
    await this.deps.store.update(
      id,
      await this.freshStart(
        renewal.userId.toString(),
        renewal.productId.toString(),
        now,
      ),
    );
    const claimed = await this.deps.store.claim(id, now);
    if (claimed) await this.process(claimed, now);
    return this.mustGet(id);
  }

  private async mustGet(id: string): Promise<AutoRenewalRecord> {
    const renewal = await this.deps.store.getById(id);
    if (!renewal) throw new UserError("Auto-renewal not found", 404);
    return renewal;
  }
}

/** A claim held longer than this is assumed crashed and may be taken again. */
const CLAIM_STALE_MS = 10 * 60_000;

function toRecord(
  doc: AutoRenewalInterface & { _id: Types.ObjectId },
): AutoRenewalRecord {
  return { ...doc, id: doc._id.toString() };
}

function unclaimed(now: Date) {
  return {
    $or: [
      { claimedAt: null },
      { claimedAt: { $lte: new Date(now.getTime() - CLAIM_STALE_MS) } },
    ],
  };
}

export const mongoAutoRenewalStore: AutoRenewalStore = {
  async find(userId, productId, slot = FIRST_SLOT) {
    const doc = await AutoRenewalModel.findOne({
      userId,
      productId,
      ...slotFilter(slot),
    })
      .lean()
      .exec();
    return doc ? toRecord(doc) : null;
  },
  async getById(id) {
    if (!Types.ObjectId.isValid(id)) return null;
    const doc = await AutoRenewalModel.findById(id).lean().exec();
    return doc ? toRecord(doc) : null;
  },
  async upsert(userId, productId, set, slot = FIRST_SLOT) {
    await AutoRenewalModel.updateOne(
      { userId, productId, ...slotFilter(slot) },
      { $set: set, $setOnInsert: { slot } },
      { upsert: true, setDefaultsOnInsert: true },
    ).exec();
  },
  async update(id, set, onlyActive) {
    await AutoRenewalModel.updateOne(
      { _id: id, ...(onlyActive ? { status: "active" } : {}) },
      { $set: set },
    ).exec();
  },
  async claimDue(now, limit) {
    const claimed: AutoRenewalRecord[] = [];
    while (claimed.length < limit) {
      const doc = await AutoRenewalModel.findOneAndUpdate(
        { status: "active", nextAttemptAt: { $lte: now }, ...unclaimed(now) },
        { $set: { claimedAt: now } },
        { sort: { nextAttemptAt: 1 }, returnDocument: "after" },
      )
        .lean()
        .exec();
      if (!doc) break;
      claimed.push(toRecord(doc));
    }
    return claimed;
  },
  async claim(id, now) {
    if (!Types.ObjectId.isValid(id)) return null;
    const doc = await AutoRenewalModel.findOneAndUpdate(
      { _id: id, ...unclaimed(now) },
      { $set: { claimedAt: now } },
      { returnDocument: "after" },
    )
      .lean()
      .exec();
    return doc ? toRecord(doc) : null;
  },
  async listFor(userId) {
    const docs = await AutoRenewalModel.find({ userId })
      .sort({ createdAt: 1 })
      .lean()
      .exec();
    return docs.map(toRecord);
  },
};

/** The newest renewal payment of this product (and website), settled or not. */
async function lastRenewalOf(
  userId: string,
  productId: string,
  slot: Slot = FIRST_SLOT,
): Promise<LastRenewal | null> {
  const doc = await PaymentModel.findOne({
    userId,
    source: "renewal",
    items: {
      $elemMatch: {
        productId: new Types.ObjectId(productId),
        ...slotFilter(slot),
      },
    },
  })
    .sort({ createdAt: -1 })
    .select("status items.periodIds failureReason")
    .lean()
    .exec();
  return doc
    ? {
        id: doc._id.toString(),
        state: renewalStateOf(doc),
        reason: doc.failureReason ?? null,
      }
    : null;
}

export const autoRenewalService = new AutoRenewalService({
  store: mongoAutoRenewalStore,
  payments: {
    renew: (userId, productId, variantId, now, slot, quantity) =>
      paymentService.renew(userId, productId, variantId, now, slot, quantity),
    lastRenewal: lastRenewalOf,
    async periodDays(userId, productId, variantId, slot) {
      const quote = await paymentService.quote(userId, [
        { productId, quantity: 1, variantId, slot },
      ]);
      return quote.lines[0]?.durationDays ?? null;
    },
  },
  plans: {
    paidUntil: (userId, productId, now, slot) =>
      userProductService.paidUntil(userId, productId, now, slot),
  },
  cards: {
    tokenOf: (userId) => mongoSavedCards.tokenOf(userId),
    remove: forgetSavedCard,
  },
  products: {
    async nameOf(productId) {
      const doc = await ProductModel.findById(productId)
        .select("name")
        .lean()
        .exec();
      return doc?.name ?? null;
    },
    async hasVariant(productId, variantId) {
      try {
        return (
          variantOf(await productService.get(productId), variantId) !== null
        );
      } catch {
        return false;
      }
    },
  },
  async notify(userId, productId, { title, body }) {
    const link = await renewLink(productId);
    await notificationService.send(
      { userId, title, body, link, channels: "both" },
      {
        customEmail: (to) =>
          mailer.sendNotification(to, {
            title,
            body,
            url: absoluteLink(env.appBaseUrl, link),
            buttonLabel: "Pay now",
          }),
      },
    );
  },
});

/** Shape auto-renewals for the browser, with product and variant names. */
export async function toAutoRenewalOuts(
  records: AutoRenewalRecord[],
): Promise<AutoRenewalOutDto[]> {
  const productIds = [...new Set(records.map((r) => r.productId.toString()))];
  const products = await ProductModel.find({ _id: { $in: productIds } }).exec();
  const byId = new Map(products.map((p) => [p.id as string, p]));
  return records.map((r) => {
    const product = byId.get(r.productId.toString()) ?? null;
    const variant =
      product && r.variantId !== null ? variantOf(product, r.variantId) : null;
    return {
      id: r.id,
      productId: r.productId.toString(),
      slot: slotOf(r.slot),
      productName: product?.name ?? null,
      status: r.status,
      variantId: r.variantId,
      variantName: variant?.name ?? null,
      quantity: r.quantity ?? 1,
      nextAttemptAt:
        r.status === "active" ? (r.nextAttemptAt?.toISOString() ?? null) : null,
      failures: r.failures,
      lastFailure: r.lastFailure,
      lastFailureKind: r.lastFailureKind ?? null,
      lastAttemptAt: r.lastAttemptAt?.toISOString() ?? null,
      turnedOffBy: r.turnedOffBy,
    };
  });
}

async function cardOutOf(userId: string): Promise<SavedCardOutDto | null> {
  const card = await savedCardOf(userId);
  return card
    ? {
        maskedCard: card.maskedCard,
        expiresAt: card.expiresAt?.toISOString() ?? null,
      }
    : null;
}

/** Admin: a user's saved card and every auto-renewal they ever had. */
export async function autoRenewalsOf(
  userId: string,
): Promise<AdminUserAutoRenewalsOutDto> {
  return {
    card: await cardOutOf(userId),
    renewals: await toAutoRenewalOuts(await autoRenewalService.listFor(userId)),
  };
}

/** The user's subscriptions, how each renews and on which card. */
export async function myAutoRenewals(
  userId: string,
  now: Date = new Date(),
): Promise<MyAutoRenewalsOutDto> {
  const [{ card, renewals }, paidUntil] = await Promise.all([
    autoRenewalsOf(userId),
    userProductService.paidUntilByProduct(userId, now),
  ]);
  // One per product, and per website for website products.
  const keys = [...paidUntil.keys()].map((key) => {
    const [productId, slot] = key.split(":");
    return { key, productId: productId!, slot: slotOf(Number(slot ?? 0)) };
  });
  const products = await ProductModel.find({
    _id: { $in: [...new Set(keys.map(({ productId }) => productId))] },
  })
    .select("name")
    .lean()
    .exec();
  const nameOf = new Map(products.map((p) => [p._id.toString(), p.name]));
  const rows = keys
    .filter(({ productId }) => nameOf.has(productId))
    .sort(
      (a, b) =>
        nameOf.get(a.productId)!.localeCompare(nameOf.get(b.productId)!) ||
        a.slot - b.slot,
    );
  const subscriptions = await Promise.all(
    rows.map(
      async ({ key, productId, slot }): Promise<SubscriptionRenewalOutDto> => {
        const name = nameOf.get(productId)!;
        const until = paidUntil.get(key) ?? null;
        const renewal =
          renewals.find(
            (item) => item.productId === productId && item.slot === slot,
          ) ?? null;
        const [quote, last] = await Promise.all([
          paymentService.quoteRenewal(
            userId,
            {
              productId,
              quantity: renewal?.quantity ?? 1,
              variantId: renewal?.variantId ?? null,
              slot,
            },
            now,
          ),
          lastRenewalOf(userId, productId, slot),
        ]);
        const line = quote.lines[0];
        // A failed charge is tried again later than the first date.
        const retryAt =
          renewal?.status === "active" && renewal.failures > 0
            ? renewal.nextAttemptAt
            : null;
        return {
          productId,
          slot,
          site: line?.site ?? null,
          name,
          paidUntil: until?.toISOString() ?? null,
          renewal,
          chargeAt: until
            ? (retryAt ??
              chargeAtOf(until, line?.durationDays ?? null).toISOString())
            : null,
          confirming: last?.state === "open",
          price:
            line && !line.problem
              ? {
                  amount: line.amount,
                  currency: quote.currency,
                  quantity: line.quantity,
                  durationDays: line.durationDays
                    ? line.durationDays * line.quantity
                    : null,
                }
              : null,
          variants: (line?.variants ?? []).map((variant) => ({
            id: variant.id,
            name: variant.name,
            price: lineAmount(
              discounted(variant.unitPrice, line?.discountPercent ?? 0),
              line?.quantity ?? 1,
            ),
            durationDays: variant.durationDays
              ? variant.durationDays * (line?.quantity ?? 1)
              : null,
          })),
        };
      },
    ),
  );
  return { card, subscriptions };
}

/** Admin: every user's auto-renewals, by status. */
export async function listAllAutoRenewals(
  status: AutoRenewalStatus | null,
  page: number,
  pageSize: number,
): Promise<AdminAutoRenewalListOutDto> {
  const query = status ? { status } : {};
  const [docs, total, grouped] = await Promise.all([
    AutoRenewalModel.find(query)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean()
      .exec(),
    AutoRenewalModel.countDocuments(query).exec(),
    AutoRenewalModel.aggregate<{ _id: AutoRenewalStatus; n: number }>([
      { $group: { _id: "$status", n: { $sum: 1 } } },
    ]).exec(),
  ]);
  const outs = await toAutoRenewalOuts(docs.map(toRecord));
  const users = await UserModel.find({
    _id: { $in: docs.map((d) => d.userId) },
  })
    .select("email")
    .lean()
    .exec();
  const emailOf = new Map(users.map((u) => [u._id.toString(), u.email]));
  const count = (s: AutoRenewalStatus) =>
    grouped.find((g) => g._id === s)?.n ?? 0;
  return {
    items: outs.map((out, i) => {
      const userId = docs[i].userId.toString();
      const email = emailOf.get(userId);
      return { ...out, user: email ? { id: userId, email } : null };
    }),
    page,
    pageSize,
    total,
    counts: {
      all: grouped.reduce((sum, g) => sum + g.n, 0),
      active: count("active"),
      off: count("off"),
      failed: count("failed"),
    },
  };
}
