import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Types } from "mongoose";
import type { RenewalResult } from "../payment/payment.service";
import { CHARGE_LEAD_DAYS, MAX_ATTEMPTS } from "./autoRenewal.rules";
import {
  AutoRenewalService,
  type AutoRenewalRecord,
  type AutoRenewalStore,
  type LastRenewal,
} from "./autoRenewal.service";

const DAY = 24 * 60 * 60 * 1000;
const USER = new Types.ObjectId().toString();
const SUB = new Types.ObjectId().toString();
const PAY = new Types.ObjectId().toString();
const now = new Date("2026-12-10T00:00:00Z");
const inDays = (days: number) => new Date(now.getTime() + days * DAY);

function setup(
  opts: {
    token?: string | null;
    /** When the paid time ends; "extends" adds 30 days per paid renewal. */
    paidUntil?: Date | null | undefined;
    renew?: RenewalResult[];
    /** The user's newest renewal payment, as stored. */
    last?: LastRenewal | null;
    /** Days one period of the product lasts. */
    periodDays?: number;
    variants?: string[];
    /** Runs while the card is being charged. */
    during?: () => Promise<void> | void;
  } = {},
) {
  const rows = new Map<string, AutoRenewalRecord>();
  const renewCalls: { productId: string; variantId: string | null }[] = [];
  const notices: { title: string; body: string }[] = [];
  const results = [...(opts.renew ?? [])];
  let token = opts.token === undefined ? "tok-1" : opts.token;
  const world = {
    paidUntil: "paidUntil" in opts ? opts.paidUntil : inDays(10),
    last: opts.last ?? null,
    during: opts.during,
    /** Periods the last charge bought. */
    renewedPeriods: undefined as number | undefined,
  };

  const store: AutoRenewalStore = {
    async find(userId, productId) {
      return (
        [...rows.values()].find(
          (r) =>
            r.userId.toString() === userId &&
            r.productId.toString() === productId,
        ) ?? null
      );
    },
    async getById(id) {
      return rows.get(id) ?? null;
    },
    async upsert(userId, productId, set) {
      const found = await store.find(userId, productId);
      if (found) {
        rows.set(found.id, { ...found, ...set });
        return;
      }
      const id = new Types.ObjectId().toString();
      rows.set(id, {
        id,
        userId: new Types.ObjectId(userId),
        productId: new Types.ObjectId(productId),
        status: "off",
        variantId: null,
        nextAttemptAt: null,
        failures: 0,
        lastFailure: null,
        lastFailureKind: null,
        lastAttemptAt: null,
        lastPaymentId: null,
        claimedAt: null,
        turnedOffBy: null,
        ...set,
      });
    },
    async update(id, set, onlyActive) {
      const found = rows.get(id);
      if (onlyActive && found?.status !== "active") return;
      if (found) rows.set(id, { ...found, ...set });
    },
    async claimDue(at) {
      return [...rows.values()].filter(
        (r) =>
          r.status === "active" &&
          r.nextAttemptAt !== null &&
          r.nextAttemptAt <= at &&
          r.claimedAt === null,
      );
    },
    async claim(id) {
      const r = rows.get(id);
      return r && r.claimedAt === null ? r : null;
    },
    async listFor(userId) {
      return [...rows.values()].filter((r) => r.userId.toString() === userId);
    },
  };

  const service = new AutoRenewalService({
    store,
    payments: {
      async renew(_userId, productId, variantId, _now, _slot, quantity) {
        renewCalls.push({ productId, variantId });
        world.renewedPeriods = quantity;
        await world.during?.();
        const result = results.shift() ?? {
          status: "paid",
          paymentId: new Types.ObjectId().toString(),
        };
        if (result.paymentId) {
          world.last = {
            id: result.paymentId,
            state: result.status === "pending" ? "open" : result.status,
            reason: result.status === "failed" ? result.reason : null,
          };
        }
        return result;
      },
      lastRenewal: async () => world.last,
      periodDays: async () => opts.periodDays ?? 30,
    },
    plans: { paidUntil: async () => world.paidUntil },
    cards: {
      tokenOf: async () => token,
      remove: async () => {
        token = null;
      },
    },
    products: {
      nameOf: async () => "n8n hosting",
      hasVariant: async (_productId, variantId) =>
        variantId === null || (opts.variants ?? []).includes(variantId),
    },
    notify: async (_userId, _productId, text) => {
      notices.push(text);
    },
  });

  const only = () => [...rows.values()][0];
  return { service, rows, renewCalls, notices, only, world };
}

const paidCheckout = (
  autoRenew: boolean,
  variantId: string | null = "pro",
  bought: { quantity: number; discountPercent?: number } = { quantity: 1 },
) => ({
  id: new Types.ObjectId().toString(),
  userId: new Types.ObjectId(USER),
  source: "checkout" as const,
  items: [
    {
      productId: new Types.ObjectId(SUB),
      kind: "subscription" as const,
      variantId,
      autoRenew,
      ...bought,
    },
  ],
});

describe("AutoRenewalService: turning on at checkout", () => {
  it("turns on a product bought with auto-renew once paid", async () => {
    const { service, only } = setup();
    await service.onPaymentGranted(paidCheckout(true), now);
    assert.equal(only().status, "active");
    assert.deepEqual(only().nextAttemptAt, now);
  });

  it("renews a plan as that plan, and anything else period by period", async () => {
    const plan = setup();
    await plan.service.onPaymentGranted(
      paidCheckout(true, null, { quantity: 6, discountPercent: 10 }),
      now,
    );
    assert.equal(plan.only().quantity, 6);
    plan.world.paidUntil = inDays(1);
    await plan.service.sweep(now);
    assert.equal(plan.world.renewedPeriods, 6);

    const noPlan = setup();
    await noPlan.service.onPaymentGranted(
      paidCheckout(true, null, { quantity: 3 }),
      now,
    );
    assert.equal(noPlan.only().quantity, 1);
  });

  it("renews whatever variant the user is on, not the one bought then", async () => {
    const { service, only } = setup();
    await service.onPaymentGranted(paidCheckout(true, "pro"), now);
    assert.equal(only().variantId, null);
  });

  it("does nothing without a saved card", async () => {
    const { service, rows } = setup({ token: null });
    await service.onPaymentGranted(paidCheckout(true), now);
    assert.equal(rows.size, 0);
  });

  it("does nothing for a line bought without auto-renew", async () => {
    const { service, rows } = setup();
    await service.onPaymentGranted(paidCheckout(false), now);
    assert.equal(rows.size, 0);
  });

  it("starts a failed one again with a clean count", async () => {
    const { service, only } = setup();
    await service.onPaymentGranted(paidCheckout(true), now);
    only().status = "failed";
    only().failures = MAX_ATTEMPTS;
    await service.onPaymentGranted(paidCheckout(true), now);
    assert.equal(only().status, "active");
    assert.equal(only().failures, 0);
  });
});

describe("AutoRenewalService.sweep", () => {
  async function activeOne(opts: Parameters<typeof setup>[0] = {}) {
    const ctx = setup(opts);
    await ctx.service.onPaymentGranted(paidCheckout(true), now);
    return ctx;
  }

  it("waits until the lead time without charging", async () => {
    const { service, renewCalls, only } = await activeOne();
    await service.sweep(now);
    assert.equal(renewCalls.length, 0);
    assert.deepEqual(only().nextAttemptAt, inDays(10 - CHARGE_LEAD_DAYS));
    assert.equal(only().claimedAt, null);
  });

  it("charges the variant to renew with once due", async () => {
    const { service, renewCalls, only, notices } = await activeOne({
      paidUntil: inDays(2),
      variants: ["pro"],
    });
    await service.setOwn(USER, SUB, { variantId: "pro" }, now);
    await service.sweep(now);
    assert.deepEqual(renewCalls, [{ productId: SUB, variantId: "pro" }]);
    assert.equal(only().failures, 0);
    assert.ok(only().lastPaymentId);
    assert.equal(notices.length, 0);
  });

  it("retries tomorrow and tells the user after a failure", async () => {
    const { service, only, notices } = await activeOne({
      paidUntil: inDays(2),
      renew: [{ status: "failed", paymentId: PAY, reason: "Card declined" }],
    });
    await service.sweep(now);
    assert.equal(only().status, "active");
    assert.equal(only().failures, 1);
    assert.equal(only().lastFailure, "Card declined");
    assert.deepEqual(only().nextAttemptAt, inDays(1));
    assert.equal(notices.length, 1);
    assert.match(notices[0].body, /try again/i);
  });

  it("gives up after the last attempt and says so", async () => {
    const failed: RenewalResult = {
      status: "failed",
      paymentId: PAY,
      reason: "Card declined",
    };
    const { service, only, notices, renewCalls } = await activeOne({
      paidUntil: inDays(2.5),
      renew: [failed, failed, failed],
    });
    for (let day = 0; day < MAX_ATTEMPTS; day += 1) {
      await service.sweep(inDays(day));
    }
    assert.equal(renewCalls.length, MAX_ATTEMPTS);
    assert.equal(only().status, "failed");
    assert.equal(only().nextAttemptAt, null);
    // Told on the first failure and the last, not in between.
    assert.equal(notices.length, 2);
    assert.match(notices[1].body, /turned off/i);
  });

  it("gives up at once when the card is gone", async () => {
    const { service, only, notices } = await activeOne({
      paidUntil: inDays(2),
      renew: [{ status: "failed", paymentId: null, reason: "No saved card" }],
    });
    await service.sweep(now);
    assert.equal(only().status, "failed");
    assert.equal(notices.length, 1);
  });

  it("stops when the subscription already ended", async () => {
    const { service, only, renewCalls, notices } = await activeOne({
      paidUntil: undefined,
    });
    await service.sweep(now);
    assert.equal(renewCalls.length, 0);
    assert.equal(only().status, "failed");
    assert.equal(only().lastFailureKind, "ended");
    // Their service is off: say why, instead of stopping in silence.
    assert.equal(notices.length, 1);
    assert.match(notices[0].body, /ended/i);
  });

  it("does not charge again while the last renewal is unconfirmed", async () => {
    const { service, only, renewCalls } = await activeOne({
      paidUntil: inDays(2),
      last: { id: PAY, state: "open", reason: null },
    });
    await service.sweep(now);
    assert.equal(renewCalls.length, 0);
    assert.ok(only().nextAttemptAt! > now);
    assert.equal(only().claimedAt, null);
  });

  it("stays off when the user turns it off during a charge that fails", async () => {
    const ctx = await activeOne({
      paidUntil: inDays(2),
      renew: [{ status: "failed", paymentId: PAY, reason: "Card declined" }],
    });
    ctx.world.during = async () => {
      await ctx.service.setOwn(USER, SUB, { active: false }, now);
    };
    await ctx.service.sweep(now);
    assert.equal(ctx.only().status, "off");
    assert.equal(ctx.only().nextAttemptAt, null);
    assert.equal(ctx.only().claimedAt, null);
    // "We will try again" would be wrong now.
    assert.equal(ctx.notices.length, 0);
  });

  it("does not charge one turned off while it waited in the batch", async () => {
    const ctx = await activeOne({ paidUntil: inDays(2) });
    const other = new Types.ObjectId().toString();
    await ctx.service.setOwn(USER, other, { active: true }, now);
    // The first charge takes a while; the user turns the second off.
    ctx.world.during = async () => {
      ctx.world.during = undefined;
      await ctx.service.setOwn(USER, other, { active: false }, now);
    };
    await ctx.service.sweep(now);
    assert.deepEqual(
      ctx.renewCalls.map((c) => c.productId),
      [SUB],
    );
  });

  it("does not charge again when a charge broke after the money was taken", async () => {
    const ctx = await activeOne({ paidUntil: inDays(2) });
    ctx.world.during = () => {
      ctx.world.last = { id: PAY, state: "open", reason: null };
      throw new Error("granting failed");
    };
    await ctx.service.sweep(now);
    await ctx.service.sweep(new Date(now.getTime() + 5 * 60_000));
    assert.equal(ctx.renewCalls.length, 1);
  });

  it("counts an unanswered charge that turns out failed, then retries", async () => {
    const ctx = await activeOne({
      paidUntil: inDays(2),
      renew: [{ status: "pending", paymentId: PAY }],
    });
    await ctx.service.sweep(now);
    assert.equal(ctx.only().failures, 0);
    ctx.world.last = { id: PAY, state: "failed", reason: null };
    const later = new Date(now.getTime() + 2 * 60 * 60_000);
    await ctx.service.sweep(later);
    assert.equal(ctx.renewCalls.length, 1);
    assert.equal(ctx.only().failures, 1);
    // A day after the charge, not after we learned it failed.
    assert.deepEqual(ctx.only().nextAttemptAt, inDays(1));
    assert.equal(ctx.notices.length, 1);
    // Counted once: the next one is a real charge.
    await ctx.service.sweep(inDays(1));
    assert.equal(ctx.renewCalls.length, 2);
  });

  it("starts the next period with a clean count when the user pays by hand", async () => {
    const ctx = await activeOne({
      paidUntil: inDays(2),
      renew: [{ status: "failed", paymentId: PAY, reason: "Card declined" }],
    });
    await ctx.service.sweep(now);
    ctx.world.paidUntil = inDays(32);
    await ctx.service.sweep(inDays(1));
    assert.equal(ctx.renewCalls.length, 1);
    assert.equal(ctx.only().failures, 0);
    assert.equal(ctx.only().lastFailure, null);
    assert.deepEqual(ctx.only().nextAttemptAt, inDays(32 - CHARGE_LEAD_DAYS));
  });

  it("charges a one-day product once per period, not three times", async () => {
    const ctx = await activeOne({ paidUntil: inDays(0.4), periodDays: 1 });
    ctx.world.during = () => {
      ctx.world.paidUntil = new Date(ctx.world.paidUntil!.getTime() + DAY);
    };
    await ctx.service.sweep(now);
    await ctx.service.sweep(new Date(now.getTime() + 5 * 60_000));
    assert.equal(ctx.renewCalls.length, 1);
  });
});

describe("AutoRenewalService: the user's changes", () => {
  it("turns off and on, with a clean count", async () => {
    const { service, only } = setup();
    await service.onPaymentGranted(paidCheckout(true), now);
    await service.setOwn(USER, SUB, { active: false }, now);
    assert.equal(only().status, "off");
    assert.equal(only().turnedOffBy, "user");
    only().failures = 2;
    await service.setOwn(USER, SUB, { active: true }, now);
    assert.equal(only().status, "active");
    assert.equal(only().failures, 0);
  });

  it("refuses to turn on without a saved card", async () => {
    const { service } = setup({ token: null });
    await assert.rejects(
      service.setOwn(USER, SUB, { active: true }, now),
      /saved card/i,
    );
  });

  it("refuses to turn on for a subscription that is not running", async () => {
    const { service, rows } = setup({ paidUntil: undefined });
    await assert.rejects(
      service.setOwn(USER, SUB, { active: true }, now),
      /not running/i,
    );
    assert.equal(rows.size, 0);
  });

  it("does not count an old failure when turned on again", async () => {
    const { service, only, notices, renewCalls } = setup({
      paidUntil: inDays(2),
      last: { id: PAY, state: "failed", reason: "Card declined" },
    });
    await service.setOwn(USER, SUB, { active: true }, now);
    await service.sweep(now);
    assert.equal(renewCalls.length, 1);
    assert.equal(only().failures, 0);
    assert.equal(notices.length, 0);
  });

  it("changes the variant to renew with, refusing an unknown one", async () => {
    const { service, only } = setup({ variants: ["pro", "max"] });
    await service.onPaymentGranted(paidCheckout(true), now);
    await service.setOwn(USER, SUB, { variantId: "max" }, now);
    assert.equal(only().variantId, "max");
    await assert.rejects(
      service.setOwn(USER, SUB, { variantId: "gone" }, now),
      /variant/i,
    );
  });

  it("forgetting the card turns every auto-renewal off", async () => {
    const { service, only } = setup();
    await service.onPaymentGranted(paidCheckout(true), now);
    await service.removeCard(USER);
    assert.equal(only().status, "off");
  });
});

describe("AutoRenewalService: admin", () => {
  it("retries a failed one now", async () => {
    const { service, only, renewCalls } = setup({ paidUntil: inDays(1) });
    await service.onPaymentGranted(paidCheckout(true), now);
    only().status = "failed";
    only().failures = MAX_ATTEMPTS;
    await service.retryNow(only().id, now);
    assert.equal(renewCalls.length, 1);
    assert.equal(only().status, "active");
  });

  it("does not charge a card the user said not to", async () => {
    const { service, only, renewCalls } = setup({ paidUntil: inDays(1) });
    await service.onPaymentGranted(paidCheckout(true), now);
    await service.setOwn(USER, SUB, { active: false }, now);
    await assert.rejects(service.retryNow(only().id, now), /turned off/i);
    assert.equal(renewCalls.length, 0);
    assert.equal(only().status, "off");
  });

  it("turns one off for the user", async () => {
    const { service, only } = setup();
    await service.onPaymentGranted(paidCheckout(true), now);
    await service.turnOffByAdmin(only().id);
    assert.equal(only().status, "off");
    assert.equal(only().turnedOffBy, "admin");
  });
});
