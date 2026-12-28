import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";
import { Types } from "mongoose";
import type { PaymentInterface } from "../../models/payment/payment.interface";
import { AlreadyOwnedError } from "../purchase/purchase.service";
import { PlanScheduleError } from "../userProduct/userProduct.planner";
import {
  clampQuantity,
  formatInvoiceNumber,
  planDiscount,
  mergeDuplicateItems,
  totalAmount,
} from "./checkout.rules";
import { usdCentsToIdr } from "./exchangeRate";
import { MidtransProvider, midtransStatus } from "./midtrans.provider";
import {
  allowAllProvider,
  type ChargeRequest,
  type ChargeResult,
  type PaymentProvider,
  type ProviderStatus,
} from "./payment.provider";
import { CheckoutError } from "./payment.errors";
import { toPaymentOut } from "./payment.lists";
import { PaymentService } from "./payment.service";
import type {
  BillingProfiles,
  PaymentRecord,
  PaymentStore,
} from "./payment.types";
import { domainLine } from "./sold/domain";
import { emailLine } from "./sold/email";

const USER = new Types.ObjectId().toString();
const SUB = new Types.ObjectId().toString();
const ONE = new Types.ObjectId().toString();
const WEB = new Types.ObjectId().toString();
const DOMAIN = new Types.ObjectId().toString();
const EMAIL = new Types.ObjectId().toString();

const subscription = {
  id: SUB,
  name: "n8n hosting",
  kind: "subscription",
  color: "#000000",
  images: [],
  priceIdr: 99_000,
  durationDays: 30,
  showOnPricingPage: true,
  deletedAt: null,
};

const oneTime = {
  id: ONE,
  name: "Lead scraper workflow",
  kind: "oneTime",
  color: "#000000",
  images: [],
  priceIdr: 150_000,
  durationDays: null,
  showOnPricingPage: true,
  deletedAt: null,
};

/** The website hosting product: a customer can have several of it. */
const website = {
  ...subscription,
  id: WEB,
  name: "Website",
  priceIdr: 50_000,
  deployment: { siteSetup: "instatic" },
};

function paid(amount: number | null): ProviderStatus {
  return {
    state: "paid",
    raw: "settlement",
    amount,
    reference: "tx1",
    paymentType: "qris",
  };
}

/** A provider that leaves payments pending, like Midtrans Snap. */
function pendingProvider(charges: ChargeRequest[] = []): PaymentProvider {
  return {
    name: "midtrans",
    async charge(request) {
      charges.push(request);
      return {
        status: "pending",
        reference: null,
        redirectUrl: "https://pay.example/1",
        snapToken: "snap-token-1",
      };
    },
    async fetchStatus() {
      return null;
    },
  };
}

function setup(
  opts: {
    products?: Record<string, Record<string, unknown>>;
    provider?: PaymentProvider | null;
    cannotSchedule?: boolean;
    owned?: boolean;
    /** Has the subscription, or had it before. */
    subscribed?: boolean;
    /** The hidden product is the user's own custom app. */
    customApp?: boolean;
    /** The variant of the user's last period of the product. */
    latestVariant?: string;
    billing?: BillingProfiles;
    /** Rupiah per dollar; null when it cannot be had. Default 16,000. */
    rate?: number | null;
    /** The user's saved card token, if any. */
    savedToken?: string | null;
    /** The user's websites: their names by slot. */
    websites?: Record<number, string>;
    /** What the chosen domain costs, or why it cannot be bought. */
    domain?: { priceIdr: number; problem?: string };
    /** Email chosen with that domain. */
    email?: { priceIdr: number; problem?: string };
  } = {},
) {
  /** Cards saved, in order, and the order of saves and grants. */
  const savedCards: { userId: string; paymentId: string; token: string }[] = [];
  const events: string[] = [];
  let savedToken = opts.savedToken ?? null;
  const payments = new Map<string, PaymentRecord>();
  const periods: {
    paymentId: string;
    productId: string;
    id: string;
    variantId?: string;
    applyVariant?: string;
    slot?: number;
  }[] = [];
  /** Days asked of each planAppendFor call. */
  const plannedDays: number[] = [];
  /** Each switchNow call: the days bought and the variant. */
  const switches: { days: number; variantId: string; applyVariant: string }[] =
    [];
  const purchases: { productId: string; paymentId: string; id: string }[] = [];
  const granted: string[] = [];
  /** Domain lines granted, and the websites each quote was asked with. */
  const emailsPaid: { emailId: string; priceIdr: number; months: number }[] =
    [];
  const domainsPaid: { domainId: string; priceIdr: number; years: number }[] =
    [];
  const domainWebsites: string[][] = [];
  /** Makes adding time fail, like a database that is down. */
  const failGrants = { on: false };
  const websites = { ...opts.websites };
  const products = opts.products ?? { [SUB]: subscription, [ONE]: oneTime };
  let seq = 0;

  const store: PaymentStore = {
    async create(doc) {
      const id = new Types.ObjectId().toString();
      payments.set(id, { ...doc, id, createdAt: new Date() });
      return id;
    },
    async get(id) {
      const p = payments.get(id);
      return p ? { ...p, items: p.items.map((i) => ({ ...i })) } : null;
    },
    async update(id, set, onlyIf) {
      const p = payments.get(id);
      if (!p || (onlyIf && !onlyIf.includes(p.status))) return false;
      payments.set(id, { ...p, ...set });
      return true;
    },
    async claimPage(id, closesAt, until) {
      const p = payments.get(id);
      if (p?.status !== "pending") return false;
      if (p.pageExpiresAt?.getTime() !== closesAt.getTime()) return false;
      p.pageExpiresAt = until;
      return true;
    },
    async claimGrant(id, now) {
      const p = payments.get(id);
      if (!p || p.status !== "paid" || p.grantedAt || p.grantClaimedAt) {
        return null;
      }
      p.grantClaimedAt = now;
      return { ...p, items: p.items.map((i) => ({ ...i })) };
    },
    async pendingHolding(_userId, productIds, now, sources) {
      return [...payments.values()]
        .filter(
          (p) =>
            p.status === "pending" &&
            p.expiresAt > now &&
            (!sources || sources.includes(p.source)),
        )
        .flatMap((p) =>
          p.items.flatMap((item) => {
            const productId = item.productId?.toString();
            return productId && productIds.includes(productId)
              ? [{ invoiceNumber: p.invoiceNumber, productId }]
              : [];
          }),
        );
    },
    async pendingCheckouts() {
      return [...payments.values()].filter(
        (p) => p.status === "pending" && p.source === "checkout",
      );
    },
    async pendingForWebsite(_userId, productId, slot) {
      return [...payments.values()].filter(
        (p) =>
          p.status === "pending" &&
          p.items.some(
            (item) =>
              item.productId?.toString() === productId &&
              (item.slot ?? 0) === slot,
          ),
      );
    },
    async periodIdsFrom(paymentId, productId, slot = 0) {
      return periods
        .filter(
          (p) =>
            p.paymentId === paymentId &&
            p.productId === productId &&
            (p.slot ?? 0) === slot,
        )
        .map((p) => p.id);
    },
    async purchaseOf(_userId, productId) {
      const found = purchases.find((p) => p.productId === productId);
      return found ? { id: found.id, paymentId: found.paymentId } : null;
    },
    async findByReference(provider, reference) {
      const found = [...payments.values()].find(
        (p) => p.provider === provider && p.reference === reference,
      );
      return found
        ? { ...found, items: found.items.map((i) => ({ ...i })) }
        : null;
    },
  };

  const service = new PaymentService({
    provider: opts.provider === undefined ? pendingProvider() : opts.provider,
    billing: opts.billing,
    isOwnCustomApp: async () => opts.customApp ?? false,
    websiteName: async (_userId, _productId, slot) => websites[slot] ?? null,
    reserveWebsite: async () => {
      const slot = Object.keys(websites).length;
      websites[slot] = `web-new-${slot}`;
      return slot;
    },
    usdToIdr: async () => (opts.rate === undefined ? 16_000 : opts.rate),
    // Only the fields checkout reads; the real one is a Mongoose document.
    products: {
      get: (async (id: string) => {
        const product = products[id];
        if (!product) throw new Error("Product not found");
        return product;
      }) as never,
    },
    userProducts: {
      hasHadPeriod: async () => opts.subscribed ?? false,
      latestVariantOf: async () => opts.latestVariant ?? null,
      planSwitchFor: async (_userId, _product, _variantId, days) => {
        if (opts.cannotSchedule) throw new PlanScheduleError("no end");
        const DAY = 24 * 60 * 60 * 1000;
        return {
          truncateId: "running",
          deleteIds: [],
          startsAt: new Date(0),
          endsAt: new Date((days + 7.5) * DAY),
          creditIdr: 25_000,
          bonusMs: 7.5 * DAY,
        };
      },
      switchNow: async (_userId, _product, days, origin, variant) => {
        switches.push({ days, ...variant });
        const id = new Types.ObjectId().toString();
        periods.push({
          paymentId: origin.source === "checkout" ? origin.paymentId : "",
          productId: SUB,
          id,
          ...variant,
        });
        return id;
      },
      planAppendFor: async (_userId, _productId, end) => {
        if (end.kind === "days") plannedDays.push(end.days);
        if (opts.cannotSchedule) throw new PlanScheduleError("no end");
        return { startsAt: new Date(0), endsAt: new Date(1) };
      },
      grant: async (_userId, productId, _plan, origin, variant, slot) => {
        if (failGrants.on) throw new Error("database is down");
        const id = new Types.ObjectId().toString();
        periods.push({
          paymentId: origin.source === "checkout" ? origin.paymentId : "",
          productId,
          id,
          variantId: variant?.variantId,
          applyVariant: variant?.applyVariant,
          slot,
        });
        return id;
      },
    },
    purchases: {
      owns: async () => opts.owned ?? false,
      grant: async (_userId, productId, origin) => {
        if (purchases.some((p) => p.productId === productId)) {
          throw new AlreadyOwnedError("owned");
        }
        const id = new Types.ObjectId().toString();
        purchases.push({
          productId,
          paymentId: origin.source === "checkout" ? origin.paymentId : "",
          id,
        });
        return id;
      },
    },
    store,
    domains: {
      quote: async (_userId, id, websites, _now, years) => {
        domainWebsites.push(websites);
        return opts.domain && id === DOMAIN
          ? {
              id,
              name: "kopisenja.com",
              priceIdr: opts.domain.priceIdr,
              years,
              yearOptions: [1, 2, 3, 5],
              problem: opts.domain.problem ?? null,
            }
          : null;
      },
      paid: async ({ domainId, priceIdr, years }) => {
        domainsPaid.push({ domainId, priceIdr, years });
        return null;
      },
    },
    emails: {
      quote: async (_userId, domainId) =>
        opts.email && domainId === DOMAIN
          ? {
              id: EMAIL,
              name: "kopisenja.com",
              productId: SUB,
              slot: 1,
              storageGb: 10,
              months: 1,
              priceIdr: opts.email.priceIdr,
              problem: opts.email.problem ?? null,
            }
          : null,
      paid: async ({ emailId, priceIdr, months }) => {
        emailsPaid.push({ emailId, priceIdr, months });
        return null;
      },
    },
    cards: {
      customerRefOf: async (userId) => `ref-${userId}`,
      tokenOf: async () => savedToken,
      save: async (userId, paymentId, card) => {
        savedToken = card.token;
        savedCards.push({ userId, paymentId, token: card.token });
        events.push(`saved ${card.token}`);
      },
    },
    customerEmail: async () => "buyer@example.com",
    nextInvoiceNumber: async (now) =>
      formatInvoiceNumber(now.getUTCFullYear(), ++seq),
    onGranted: async (paymentId) => {
      granted.push(paymentId);
      events.push(`granted ${paymentId}`);
    },
    finishUrl: (id) => `https://app.example/billing/${id}`,
  });

  return {
    emailsPaid,
    service,
    payments,
    periods,
    purchases,
    granted,
    plannedDays,
    switches,
    savedCards,
    events,
    failGrants,
    domainsPaid,
    domainWebsites,
  };
}

/** A provider that settles at once: like a charge on a saved card. */
function instantProvider(
  result: ChargeResult,
  charges: ChargeRequest[] = [],
): PaymentProvider {
  return {
    name: "midtrans",
    async charge(request) {
      charges.push(request);
      return result;
    },
    async fetchStatus() {
      return null;
    },
  };
}

const basket = {
  items: [
    { productId: SUB, quantity: 3 },
    { productId: ONE, quantity: 1 },
  ],
  fromBasket: true,
};

describe("checkout rules", () => {
  it("keeps a one-time product at quantity 1 and caps subscriptions", () => {
    assert.equal(clampQuantity("oneTime", 5), 1);
    assert.equal(clampQuantity("subscription", 3), 3);
    assert.equal(clampQuantity("subscription", 99), 12);
    assert.equal(clampQuantity("subscription", 0), 1);
  });

  it("totals lines and numbers invoices", () => {
    assert.equal(
      totalAmount([
        { unitPrice: 99_000, quantity: 3 },
        { unitPrice: 150_000, quantity: 1 },
      ]),
      447_000,
    );
    assert.equal(formatInvoiceNumber(2026, 42), "INV-2026-000042");
  });

  it("merges the same product sent twice", () => {
    const merged = mergeDuplicateItems([
      { productId: "a", quantity: 1 },
      { productId: "a", quantity: 4 },
      { productId: "b", quantity: 2 },
    ]);
    assert.deepEqual(merged, [
      { productId: "a", quantity: 4 },
      { productId: "b", quantity: 2 },
    ]);
  });
});

describe("PaymentService with websites", () => {
  const products = { [WEB]: website };

  it("keeps two websites of one product as two lines", () => {
    const merged = mergeDuplicateItems([
      { productId: "w", quantity: 1, slot: 0 },
      { productId: "w", quantity: 2, slot: 1 },
      { productId: "w", quantity: 3, slot: 1 },
    ]);
    assert.deepEqual(merged, [
      { productId: "w", quantity: 1, slot: 0 },
      { productId: "w", quantity: 3, slot: 1 },
    ]);
  });

  it("refuses to pay for a website the user does not have", async () => {
    const { service } = setup({ products, websites: { 0: "jo" } });
    const quote = await service.quote(USER, [
      { productId: WEB, quantity: 1, slot: 1 },
    ]);
    assert.equal(quote.canCheckout, false);
    assert.match(quote.lines[0]!.problem ?? "", /Set up the website first/);
    await assert.rejects(
      () =>
        service.checkout(USER, {
          items: [{ productId: WEB, quantity: 1, slot: 1 }],
          fromBasket: false,
        }),
      CheckoutError,
    );
  });

  it("names the website on the line and gives the time to it", async () => {
    const { service, payments, periods } = setup({
      products,
      provider: allowAllProvider,
      websites: { 0: "jo", 1: "web-jo-2" },
    });
    const quote = await service.quote(USER, [
      { productId: WEB, quantity: 1, slot: 1 },
    ]);
    assert.deepEqual(quote.lines[0]!.site, { slot: 1, name: "web-jo-2" });

    const out = await service.checkout(USER, {
      items: [{ productId: WEB, quantity: 2, slot: 1 }],
      fromBasket: false,
    });
    assert.equal(out.status, "paid");
    const item = payments.get(out.paymentId)!.items[0]!;
    assert.equal(item.slot, 1);
    assert.equal(item.description, "web-jo-2");
    assert.deepEqual(
      periods.map((period) => period.slot),
      [1, 1],
    );
  });

  it("gives a website line without a slot to the first website", async () => {
    const { service, periods } = setup({
      products,
      provider: allowAllProvider,
      websites: { 0: "jo" },
    });
    await service.checkout(USER, {
      items: [{ productId: WEB, quantity: 1 }],
      fromBasket: false,
    });
    assert.deepEqual(
      periods.map((period) => period.slot),
      [0],
    );
  });

  it("ignores a slot on a product that is not a website", async () => {
    const { service, periods } = setup({ provider: allowAllProvider });
    await service.checkout(USER, {
      items: [{ productId: SUB, quantity: 1, slot: 3 }],
      fromBasket: false,
    });
    assert.deepEqual(
      periods.map((period) => period.slot),
      [0],
    );
  });
});

describe("Midtrans", () => {
  it("maps transaction statuses", () => {
    assert.equal(
      midtransStatus({ transaction_status: "settlement" }).state,
      "paid",
    );
    assert.equal(
      midtransStatus({ transaction_status: "capture", fraud_status: "accept" })
        .state,
      "paid",
    );
    assert.equal(
      midtransStatus({
        transaction_status: "capture",
        fraud_status: "challenge",
      }).state,
      "review",
    );
    assert.equal(
      midtransStatus({ transaction_status: "expire" }).state,
      "expired",
    );
    assert.equal(
      midtransStatus({ transaction_status: "deny" }).state,
      "failed",
    );
    assert.equal(
      midtransStatus({ transaction_status: "refund" }).state,
      "refunded",
    );
    assert.equal(midtransStatus({ gross_amount: "447000.00" }).amount, 447_000);
  });

  it("accepts only notifications signed with the server key", () => {
    const provider = new MidtransProvider({
      serverKey: "secret",
      sandbox: true,
      notificationUrl: null,
    });
    const n = {
      order_id: "abc",
      status_code: "200",
      gross_amount: "447000.00",
    };
    const good = createHash("sha512")
      .update("abc200447000.00secret")
      .digest("hex");
    assert.equal(provider.verifySignature({ ...n, signature_key: good }), true);
    assert.equal(
      provider.verifySignature({ ...n, signature_key: "0".repeat(128) }),
      false,
    );
    assert.equal(provider.verifySignature(n), false);
  });

  it("offers only the payment methods asked for", async () => {
    const sent: Record<string, unknown>[] = [];
    const provider = new MidtransProvider({
      serverKey: "secret",
      sandbox: true,
      notificationUrl: null,
    });
    provider.setFetch((async (_url: string, init: RequestInit) => {
      sent.push(JSON.parse(String(init.body)) as Record<string, unknown>);
      return new Response(
        JSON.stringify({ token: "t", redirect_url: "https://pay.example/t" }),
      );
    }) as typeof fetch);
    const request = {
      paymentId: "p1",
      invoiceNumber: "INV-2026-000001",
      userId: USER,
      customerEmail: "a@example.com",
      currency: "IDR" as const,
      amount: 144_000,
      lines: [{ id: SUB, name: "n8n", unitPrice: 144_000, quantity: 1 }],
      expiresAt: new Date(Date.now() + 60 * 60_000),
      finishUrl: "https://app.example/billing/p1",
    };
    await provider.charge({ ...request, methods: ["card", "googlePay"] });
    await provider.charge({ ...request, methods: null });
    assert.deepEqual(sent[0].enabled_payments, ["credit_card", "google_pay"]);
    assert.deepEqual(sent[0].credit_card, { secure: true });
    assert.equal("enabled_payments" in sent[1], false);
  });
});

describe("PaymentService.checkout", () => {
  it("creates one pending invoice for the whole basket and grants nothing yet", async () => {
    const charges: ChargeRequest[] = [];
    const { service, payments, periods, purchases } = setup({
      provider: pendingProvider(charges),
    });

    const out = await service.checkout(USER, basket);

    assert.equal(out.status, "pending");
    assert.equal(out.redirectUrl, "https://pay.example/1");
    assert.equal(out.snapToken, "snap-token-1");
    assert.match(out.invoiceNumber, /^INV-\d{4}-000001$/);
    const payment = payments.get(out.paymentId)!;
    assert.equal(payment.amount, 3 * 99_000 + 150_000);
    assert.deepEqual(
      payment.items.map((i) => [i.name, i.quantity, i.amount]),
      [
        ["n8n hosting", 3, 297_000],
        ["Lead scraper workflow", 1, 150_000],
      ],
    );
    assert.equal(charges[0]?.amount, 447_000);
    assert.equal(charges[0]?.lines[0]?.quantity, 3);
    assert.equal(charges[0]?.methods, null);
    assert.equal(periods.length, 0);
    assert.equal(purchases.length, 0);
  });

  it("buys a one-time product once even when asked for more", async () => {
    const { service, payments } = setup();
    const out = await service.checkout(USER, {
      items: [{ productId: ONE, quantity: 4 }],
      fromBasket: false,
    });
    const payment = payments.get(out.paymentId)!;
    assert.equal(payment.items[0]?.quantity, 1);
    assert.equal(payment.amount, 150_000);
  });

  it("is paid and granted at once by the allow-all provider", async () => {
    const { service, periods, purchases, payments, granted } = setup({
      provider: allowAllProvider,
    });
    const out = await service.checkout(USER, basket);
    assert.equal(out.status, "paid");
    assert.equal(periods.length, 3);
    assert.equal(purchases.length, 1);
    assert.ok(payments.get(out.paymentId)!.grantedAt);
    assert.deepEqual(granted, [out.paymentId]);
  });

  it("refuses without a provider", async () => {
    const { service, payments } = setup({ provider: null });
    await assert.rejects(() => service.checkout(USER, basket), CheckoutError);
    assert.equal(payments.size, 0);
  });

  for (const [label, opts] of [
    [
      "a hidden subscription to someone who never had it",
      {
        products: { [SUB]: { ...subscription, showOnPricingPage: false } },
      },
    ],
    [
      "a deleted product",
      { products: { [SUB]: { ...subscription, deletedAt: new Date() } } },
    ],
    [
      "a deleted product to someone who had it",
      {
        products: { [SUB]: { ...subscription, deletedAt: new Date() } },
        subscribed: true,
      },
    ],
    ["a subscription whose period cannot be added", { cannotSchedule: true }],
  ] as const) {
    it(`refuses ${label}, creating nothing`, async () => {
      const { service, payments } = setup(opts);
      await assert.rejects(
        () =>
          service.checkout(USER, {
            items: [{ productId: SUB, quantity: 1 }],
            fromBasket: false,
          }),
        CheckoutError,
      );
      assert.equal(payments.size, 0);
    });
  }

  it("lets a current or past subscriber extend a hidden subscription", async () => {
    const { service } = setup({
      products: { [SUB]: { ...subscription, showOnPricingPage: false } },
      subscribed: true,
    });
    const out = await service.checkout(USER, {
      items: [{ productId: SUB, quantity: 2 }],
      fromBasket: false,
    });
    assert.equal(out.status, "pending");
  });

  it("lets a customer pay for their own custom app, never paid before", async () => {
    const { service } = setup({
      products: { [SUB]: { ...subscription, showOnPricingPage: false } },
      customApp: true,
    });
    const out = await service.checkout(USER, {
      items: [{ productId: SUB, quantity: 1 }],
      fromBasket: false,
    });
    assert.equal(out.status, "pending");
  });

  it("charges a custom app's exact rupiah price outside Indonesia too", async () => {
    const { service } = setup({
      products: {
        [SUB]: {
          ...subscription,
          showOnPricingPage: false,
          priceIdr: 500_001,
          priceUsdCents: null,
        },
      },
      customApp: true,
      billing: {
        regionOf: async () => ({ region: "INTL", locked: false }),
        lockRegion: async () => {},
      },
    });
    const items = [{ productId: SUB, quantity: 2 }];
    const quote = await service.quote(USER, items);
    assert.equal(quote.lines[0].problem, null);
    assert.equal(quote.lines[0].unitPrice, 3125);
    assert.equal(quote.charge?.total, 1_000_002);
    const out = await service.checkout(USER, { items, fromBasket: false });
    assert.equal(out.status, "pending");
  });

  it("refuses a one-time product already owned or in an unpaid invoice", async () => {
    const owned = setup({ owned: true });
    await assert.rejects(
      () => owned.service.checkout(USER, basket),
      /already own/,
    );

    // An invoice an admin made holds the product.
    const held = setup();
    const invoice = await held.service.issueForUser(USER, {
      lines: [
        {
          type: "product",
          productId: ONE,
          quantity: 1,
          unitPriceIdr: null,
          description: null,
        },
      ],
      dueDays: 7,
      notify: false,
    });
    await assert.rejects(
      () => held.service.checkout(USER, basket),
      new RegExp(invoice.invoiceNumber),
    );
    assert.equal(held.payments.size, 1);
  });

  it("voids the user's earlier unpaid checkout when a new one is made", async () => {
    const expired: string[] = [];
    const provider: PaymentProvider = {
      ...pendingProvider(),
      async expire(paymentId) {
        expired.push(paymentId);
      },
    };
    const { service, payments } = setup({ provider });

    const first = await service.checkout(USER, basket);
    const adminInvoice = await service.issueForUser(USER, {
      lines: [
        {
          type: "custom",
          name: "Support",
          description: null,
          unitPriceIdr: 10_000,
          quantity: 1,
        },
      ],
      dueDays: 7,
      notify: false,
    });
    const second = await service.checkout(USER, basket);

    const voided = payments.get(first.paymentId)!;
    assert.equal(voided.status, "cancelled");
    assert.equal(voided.failureReason, `Replaced by ${second.invoiceNumber}`);
    assert.deepEqual(expired, [first.paymentId]);
    assert.equal(payments.get(second.paymentId)!.status, "pending");
    // An invoice an admin made stays open.
    assert.equal(payments.get(adminInvoice.paymentId)!.status, "pending");
  });

  it("keeps the earlier checkout when the new one fails", async () => {
    let fail = false;
    const base = pendingProvider();
    const provider: PaymentProvider = {
      ...base,
      async charge(request) {
        return fail
          ? { status: "failed", reason: "gateway down" }
          : base.charge(request);
      },
    };
    const { service, payments } = setup({ provider });
    const first = await service.checkout(USER, basket);
    fail = true;
    await assert.rejects(() => service.checkout(USER, basket), /gateway down/);
    assert.equal(payments.get(first.paymentId)!.status, "pending");
  });

  it("refuses a product that no longer exists", async () => {
    const { service } = setup({ products: { [SUB]: subscription } });
    await assert.rejects(() => service.checkout(USER, basket), CheckoutError);
  });

  it("records a refused charge as failed", async () => {
    const provider: PaymentProvider = {
      name: "midtrans",
      charge: async (): Promise<ChargeResult> => ({
        status: "failed",
        reason: "card declined",
      }),
      fetchStatus: async () => null,
    };
    const { service, payments } = setup({ provider });
    await assert.rejects(() => service.checkout(USER, basket), /card declined/);
    assert.equal([...payments.values()][0]?.status, "failed");
  });
});

describe("PaymentService: provider status", () => {
  it("grants every period and product once paid, only once", async () => {
    const { service, payments, periods, purchases, granted } = setup();
    const { paymentId } = await service.checkout(USER, basket);

    await service.applyProviderStatus(paymentId, paid(447_000), "notification");
    await service.applyProviderStatus(paymentId, paid(447_000), "poll");

    const payment = payments.get(paymentId)!;
    assert.equal(payment.status, "paid");
    assert.equal(payment.paymentType, "qris");
    assert.equal(periods.length, 3);
    assert.equal(purchases.length, 1);
    assert.equal(payment.items[0]?.periodIds.length, 3);
    assert.ok(payment.items[1]?.purchaseId);
    assert.equal(granted.length, 1);
  });

  it("finishes an interrupted grant without adding periods twice", async () => {
    const { service, payments, periods } = setup();
    const { paymentId } = await service.checkout(USER, basket);
    // A crash after one period was stored, before the grant was recorded.
    periods.push({
      paymentId,
      productId: SUB,
      id: new Types.ObjectId().toString(),
    });
    payments.set(paymentId, {
      ...payments.get(paymentId)!,
      status: "paid",
      paidAt: new Date(),
    });

    await service.refresh(paymentId);

    assert.equal(periods.length, 3);
    assert.ok(payments.get(paymentId)!.grantedAt);
  });

  it("flags an amount mismatch and grants nothing", async () => {
    const { service, payments, periods } = setup();
    const { paymentId } = await service.checkout(USER, basket);
    await service.applyProviderStatus(paymentId, paid(1_000), "notification");
    const payment = payments.get(paymentId)!;
    assert.equal(payment.status, "pending");
    assert.equal(payment.needsReview, true);
    assert.equal(periods.length, 0);
  });

  it("never moves a paid payment back to expired", async () => {
    const { service, payments } = setup();
    const { paymentId } = await service.checkout(USER, basket);
    await service.applyProviderStatus(paymentId, paid(null), "notification");
    await service.applyProviderStatus(
      paymentId,
      { ...paid(null), state: "expired", raw: "expire" },
      "notification",
    );
    assert.equal(payments.get(paymentId)!.status, "paid");
  });

  it("still grants a payment that arrives after the invoice was cancelled", async () => {
    const { service, payments, purchases } = setup();
    const { paymentId } = await service.checkout(USER, basket);
    await service.cancel(USER, paymentId);
    await service.applyProviderStatus(paymentId, paid(447_000), "notification");
    assert.equal(payments.get(paymentId)!.status, "paid");
    assert.equal(purchases.length, 1);
  });

  it("flags for review when a one-time product was already owned at grant time", async () => {
    const { service, payments, purchases } = setup();
    const { paymentId } = await service.checkout(USER, basket);
    purchases.push({ productId: ONE, paymentId: "other", id: "p-other" });
    await service.applyProviderStatus(paymentId, paid(447_000), "notification");
    const payment = payments.get(paymentId)!;
    assert.ok(payment.grantedAt);
    assert.equal(payment.needsReview, true);
    assert.match(payment.reviewNote ?? "", /already owned/);
  });

  it("expires an unpaid invoice well past its expiry", async () => {
    const { service, payments } = setup();
    const { paymentId } = await service.checkout(USER, basket);
    const later = new Date(Date.now() + 24 * 60 * 60_000);
    await service.refresh(paymentId, later);
    assert.equal(payments.get(paymentId)!.status, "expired");
  });

  it("makes a new page to pay on before the old one closes", async () => {
    const DAY = 24 * 60 * 60_000;
    const start = Date.now();
    const at = (days: number) => new Date(start + days * DAY);
    const charges: ChargeRequest[] = [];
    let clock = at(0);
    const provider: PaymentProvider = {
      ...pendingProvider(),
      async charge(request) {
        charges.push(request);
        return {
          status: "pending",
          reference: null,
          redirectUrl: `https://pay.example/${charges.length}`,
          snapToken: `token-${charges.length}`,
          pageExpiresAt: new Date(clock.getTime() + 7 * DAY),
        };
      },
    };
    const { service, payments } = setup({ provider });
    const { paymentId } = await service.issueForUser(
      USER,
      {
        lines: [
          {
            type: "custom",
            name: "Website design",
            description: null,
            unitPriceIdr: 500_000,
            quantity: 2,
            discount: { kind: "percent", value: 10 },
          },
        ],
        dueDays: 30,
        notify: false,
      },
      clock,
    );
    await service.refresh(paymentId, at(6));
    assert.equal(charges.length, 1, "the page is still open");

    clock = at(8);
    await Promise.all([
      service.refresh(paymentId, clock, true),
      service.refresh(paymentId, clock, true),
    ]);
    assert.equal(charges.length, 2, "one new page, also when asked twice");
    assert.deepEqual(
      { ...charges[1], expiresAt: null },
      { ...charges[0], expiresAt: null },
    );
    assert.equal(payments.get(paymentId)?.snapToken, "token-2");

    clock = at(31);
    await service.refresh(paymentId, clock);
    assert.equal(charges.length, 2, "none for an invoice that ended");
    assert.equal(payments.get(paymentId)?.status, "expired");
  });

  it("hides another user's invoice", async () => {
    const { service } = setup();
    const { paymentId } = await service.checkout(USER, basket);
    await assert.rejects(
      () => service.getOwn(new Types.ObjectId().toString(), paymentId),
      /Invoice not found/,
    );
  });
});

// Keep the record type honest with the model.
const _shape: Omit<PaymentRecord, "id"> extends PaymentInterface
  ? true
  : false = true;
void _shape;

describe("PaymentService.issueForUser", () => {
  const websiteLine = (slot: number | null) => ({
    type: "product" as const,
    productId: WEB,
    quantity: 2,
    unitPriceIdr: null,
    description: "First two months",
    slot,
  });
  const forWebsites = (...slots: (number | null)[]) => ({
    lines: slots.map(websiteLine),
    dueDays: 7,
    notify: false,
  });

  it("makes the website first when the user has none to pay for", async () => {
    const { service, payments, periods } = setup({
      products: { [WEB]: website },
      provider: allowAllProvider,
    });
    const { paymentId } = await service.issueForUser(USER, forWebsites(null));
    const [item] = payments.get(paymentId)!.items;
    assert.equal(item.slot, 0);
    assert.equal(item.description, "web-new-0\nFirst two months");
    assert.deepEqual(
      periods.map((period) => period.slot),
      [0, 0],
    );
  });

  it("gives the time to the website that was chosen", async () => {
    const { service, periods } = setup({
      products: { [WEB]: website },
      provider: allowAllProvider,
      websites: { 0: "jo", 1: "web-jo-2" },
    });
    await service.issueForUser(USER, forWebsites(1, 0));
    assert.deepEqual(
      periods.map((period) => period.slot),
      [1, 1, 0, 0],
    );
    await assert.rejects(
      () => service.issueForUser(USER, forWebsites(5)),
      /no such website/,
    );
    await assert.rejects(
      () => service.issueForUser(USER, forWebsites(1, 1)),
      /only once/,
    );
  });

  it("offers only cards abroad, also for a price in rupiah", async () => {
    const work = {
      lines: [
        {
          type: "custom" as const,
          name: "Website build",
          description: null,
          unitPriceIdr: 1_000_000,
          quantity: 1,
        },
      ],
      dueDays: 7,
      notify: false,
    };
    const abroad: ChargeRequest[] = [];
    const home: ChargeRequest[] = [];
    await setup({
      provider: pendingProvider(abroad),
      billing: intlBilling(),
    }).service.issueForUser(USER, work);
    await setup({ provider: pendingProvider(home) }).service.issueForUser(
      USER,
      { ...work, usdQuote: { amountCents: 6_250, rate: 16_000 } },
    );
    assert.deepEqual(abroad[0].methods, ["card", "googlePay"]);
    // In Indonesia every way to pay works, whatever it was quoted in.
    assert.equal(home[0].methods, null);
  });

  it("takes discounts off the lines and the total, as a quotation promised", async () => {
    const charges: ChargeRequest[] = [];
    const { service, payments, plannedDays } = setup({
      provider: pendingProvider(charges),
    });
    const quotationId = new Types.ObjectId().toString();
    const out = await service.issueForUser(USER, {
      lines: [
        {
          type: "custom",
          name: "Website build",
          description: null,
          unitPriceIdr: 1_000_000,
          quantity: 2,
          discount: { kind: "percent", value: 10 },
        },
        {
          type: "product",
          productId: SUB,
          quantity: 1,
          unitPriceIdr: 99_000,
          description: null,
          discount: { kind: "amount", value: 9_000 },
          promised: { name: "n8n (old name)", durationDays: 60 },
        },
      ],
      discount: { kind: "amount", value: 90_000 },
      quotationId,
      dueDays: 7,
      notify: false,
    });
    const payment = payments.get(out.paymentId)!;
    assert.equal(payment.amount, 1_800_000);
    assert.equal(payment.discount?.amount, 90_000);
    assert.equal(payment.quotationId?.toString(), quotationId);
    assert.equal(payment.items[0].unitPrice, 1_000_000);
    assert.equal(payment.items[0].amount, 1_800_000);
    assert.equal(payment.items[1].amount, 90_000);
    assert.equal(payment.items[1].name, "n8n (old name)");
    assert.equal(payment.items[1].durationDays, 60);
    assert.equal(plannedDays[0], 60);
    // Midtrans refuses lines that do not add up to the amount.
    assert.equal(
      charges[0].lines.reduce((n, l) => n + l.unitPrice * l.quantity, 0),
      charges[0].amount,
    );
  });

  it("bills custom work and store products at an edited price", async () => {
    const charges: ChargeRequest[] = [];
    const { service, payments } = setup({
      provider: pendingProvider(charges),
      // Hidden from the store: an admin can still bill it.
      products: { [SUB]: { ...subscription, showOnPricingPage: false } },
    });
    const now = new Date("2026-01-01T00:00:00Z");
    const out = await service.issueForUser(
      USER,
      {
        lines: [
          {
            type: "custom",
            name: "Website build",
            description: "Landing page and CMS",
            unitPriceIdr: 2_500_000,
            quantity: 2,
          },
          {
            type: "product",
            productId: SUB,
            quantity: 3,
            unitPriceIdr: 50_000,
            description: null,
          },
        ],
        dueDays: 14,
        notify: false,
      },
      now,
    );

    assert.equal(out.status, "pending");
    const payment = payments.get(out.paymentId)!;
    assert.equal(payment.source, "admin");
    assert.equal(payment.amount, 5_150_000);
    assert.equal(payment.items[0].kind, "custom");
    assert.equal(payment.items[0].productId, null);
    assert.equal(payment.items[0].description, "Landing page and CMS");
    assert.equal(payment.items[1].unitPrice, 50_000);
    assert.equal(
      payment.expiresAt.getTime(),
      now.getTime() + 14 * 24 * 60 * 60_000,
    );
    assert.equal(charges[0].amount, 5_150_000);
    assert.equal(charges[0].lines[0].id, "custom-1");
  });

  it("keeps the store price when none is given", async () => {
    const { service, payments } = setup();
    const out = await service.issueForUser(USER, {
      lines: [
        {
          type: "product",
          productId: ONE,
          quantity: 1,
          unitPriceIdr: null,
          description: null,
        },
      ],
      dueDays: 7,
      notify: false,
    });
    assert.equal(payments.get(out.paymentId)!.amount, 150_000);
  });

  it("grants the products but nothing for custom lines once paid", async () => {
    const { service, payments, periods, granted } = setup({
      provider: allowAllProvider,
    });
    const out = await service.issueForUser(USER, {
      lines: [
        {
          type: "custom",
          name: "Consulting",
          description: null,
          unitPriceIdr: 100_000,
          quantity: 1,
        },
        {
          type: "product",
          productId: SUB,
          quantity: 2,
          unitPriceIdr: 0,
          description: null,
        },
      ],
      dueDays: 7,
      notify: false,
    });
    const payment = payments.get(out.paymentId)!;
    assert.equal(payment.status, "paid");
    assert.ok(payment.grantedAt);
    assert.equal(periods.length, 2);
    assert.equal(payment.items[0].periodIds.length, 0);
    assert.deepEqual(granted, [out.paymentId]);
  });

  it("refuses a one-time product the user already owns", async () => {
    const { service } = setup({ owned: true });
    await assert.rejects(
      service.issueForUser(USER, {
        lines: [
          {
            type: "product",
            productId: ONE,
            quantity: 1,
            unitPriceIdr: null,
            description: null,
          },
        ],
        dueDays: 7,
        notify: false,
      }),
      CheckoutError,
    );
  });
});

describe("PaymentService with variants", () => {
  const minecraft = {
    ...subscription,
    name: "Minecraft",
    variantName: "2 cores / 2 GB",
    variantSpecs: "",
    deployment: null,
    variants: [
      {
        id: "big",
        name: "4 cores / 4 GB",
        specs: "",
        priceIdr: 180_000,
        durationDays: 15,
        composeFile: null,
      },
    ],
  };
  const products = { [SUB]: minecraft };

  it("prices a line by its variant and lists every variant to pick from", async () => {
    const { service } = setup({ products });
    const quote = await service.quote(USER, [
      { productId: SUB, quantity: 2, variantId: "big", applyVariant: "manual" },
    ]);
    const [line] = quote.lines;
    assert.equal(line.unitPrice, 180_000);
    assert.equal(line.durationDays, 15);
    assert.equal(line.amount, 360_000);
    assert.deepEqual(line.variant, { id: "big", name: "4 cores / 4 GB" });
    assert.equal(line.applyVariant, "manual");
    assert.deepEqual(
      line.variants.map((v) => [v.id, v.unitPrice]),
      [
        ["default", 99_000],
        ["big", 180_000],
      ],
    );
  });

  it("buys the base variant when none is given", async () => {
    const { service } = setup({ products });
    const [line] = (
      await service.quote(USER, [{ productId: SUB, quantity: 1 }])
    ).lines;
    assert.equal(line.variant?.id, "default");
    assert.equal(line.unitPrice, 99_000);
    assert.equal(line.applyVariant, "auto");
  });

  it("extends the variant the user is on when none is named", async () => {
    const { service } = setup({ products, latestVariant: "big" });
    const [line] = (
      await service.quote(USER, [{ productId: SUB, quantity: 1 }])
    ).lines;
    assert.equal(line.variant?.id, "big");
    assert.equal(line.unitPrice, 180_000);
  });

  it("flags a variant the product no longer has", async () => {
    const { service } = setup({ products });
    const quote = await service.quote(USER, [
      { productId: SUB, quantity: 1, variantId: "gone" },
    ]);
    assert.match(quote.lines[0].problem ?? "", /variant/);
    assert.equal(quote.canCheckout, false);
  });

  it("names the invoice line after the variant and grants periods on it", async () => {
    const { service, payments, periods, plannedDays } = setup({
      products,
      provider: allowAllProvider,
    });
    const out = await service.checkout(USER, {
      items: [
        {
          productId: SUB,
          quantity: 2,
          variantId: "big",
          applyVariant: "manual",
        },
      ],
      fromBasket: false,
    });
    const [item] = payments.get(out.paymentId)!.items;
    assert.equal(item.name, "Minecraft (4 cores / 4 GB)");
    assert.equal(item.variantId, "big");
    assert.equal(item.applyVariant, "manual");
    assert.equal(periods.length, 2);
    assert.ok(
      periods.every(
        (p) => p.variantId === "big" && p.applyVariant === "manual",
      ),
    );
    // Each period is the variant's length, not the product's.
    assert.ok(plannedDays.length > 0 && plannedDays.every((d) => d === 15));
  });

  it("shows what switching now does, and starts after by default", async () => {
    const { service } = setup({ products });
    const [later] = (
      await service.quote(USER, [
        { productId: SUB, quantity: 1, variantId: "big" },
      ])
    ).lines;
    assert.equal(later.placement, "after");
    assert.equal(later.switch, null);

    const [now] = (
      await service.quote(USER, [
        { productId: SUB, quantity: 2, variantId: "big", placement: "now" },
      ])
    ).lines;
    assert.equal(now.placement, "now");
    assert.deepEqual(now.switch, {
      creditIdr: 25_000,
      bonusDays: 7.5,
      endsAt: new Date((30 + 7.5) * 24 * 60 * 60 * 1000).toISOString(),
    });
  });

  it("flags a switch that cannot be done", async () => {
    const { service } = setup({ products, cannotSchedule: true });
    const quote = await service.quote(USER, [
      { productId: SUB, quantity: 1, variantId: "big", placement: "now" },
    ]);
    assert.equal(quote.lines[0].problem, "no end");
  });

  it("switches once for every unit bought when paid, and not again", async () => {
    const { service, payments, switches, plannedDays } = setup({
      products,
      provider: allowAllProvider,
    });
    const out = await service.checkout(USER, {
      items: [
        {
          productId: SUB,
          quantity: 2,
          variantId: "big",
          applyVariant: "manual",
          placement: "now",
        },
      ],
      fromBasket: false,
    });
    assert.deepEqual(switches, [
      {
        days: 30,
        variantId: "big",
        applyVariant: "manual",
        discountPercent: 0,
      },
    ]);
    assert.deepEqual(plannedDays, []);
    const [item] = payments.get(out.paymentId)!.items;
    assert.equal(item.placement, "now");
    assert.equal(item.periodIds.length, 1);
    await service.grant(out.paymentId);
    assert.equal(switches.length, 1);
  });

  it("keeps the plain product name when there is no choice of variant", async () => {
    const { service, payments } = setup();
    const out = await service.checkout(USER, basket);
    assert.equal(payments.get(out.paymentId)!.items[0].name, "n8n hosting");
  });

  it("lets an admin invoice a variant at its price", async () => {
    const { service, payments } = setup({ products });
    const out = await service.issueForUser(USER, {
      lines: [
        {
          type: "product",
          productId: SUB,
          quantity: 1,
          variantId: "big",
          unitPriceIdr: null,
          description: null,
        },
      ],
      dueDays: 7,
      notify: false,
    });
    const [item] = payments.get(out.paymentId)!.items;
    assert.equal(item.unitPrice, 180_000);
    assert.equal(item.durationDays, 15);
    assert.equal(item.variantId, "big");
    await assert.rejects(
      () =>
        service.issueForUser(USER, {
          lines: [
            {
              type: "product",
              productId: SUB,
              quantity: 1,
              variantId: "gone",
              unitPriceIdr: null,
              description: null,
            },
          ],
          dueDays: 7,
          notify: false,
        }),
      CheckoutError,
    );
  });
});

/** Billed outside Indonesia; records whether the region got locked. */
function intlBilling(opts: { locked?: string[] } = {}): BillingProfiles {
  return {
    regionOf: async () => ({ region: "INTL", locked: false }),
    lockRegion: async (userId, region) => {
      opts.locked?.push(`${userId}:${region}`);
    },
  };
}

const usdProducts = {
  [SUB]: { ...subscription, priceUsdCents: 900 },
  [ONE]: { ...oneTime, priceUsdCents: 2500 },
};

describe("dollar prices to rupiah", () => {
  it("rounds up to the next Rp 100", () => {
    assert.equal(usdCentsToIdr(900, 16_000), 144_000);
    assert.equal(usdCentsToIdr(999, 16_321), 163_100);
    assert.equal(usdCentsToIdr(0, 16_321), 0);
  });
});

describe("checkout outside Indonesia", () => {
  it("shows US cents and says the rupiah it charges", async () => {
    const { service } = setup({
      products: usdProducts,
      billing: intlBilling(),
    });
    const quote = await service.quote(USER, basket.items);
    assert.equal(quote.currency, "USD");
    assert.equal(quote.region, "INTL");
    assert.deepEqual(
      quote.lines.map((l) => [l.unitPrice, l.quantity]),
      [
        [900, 3],
        [2500, 1],
      ],
    );
    assert.equal(quote.total, 5200);
    assert.deepEqual(quote.charge, {
      currency: "IDR",
      total: 3 * 144_000 + 400_000,
      usdToIdr: 16_000,
    });
    assert.equal(quote.canCheckout, true);
  });

  it("has no rupiah note in Indonesia", async () => {
    const { service } = setup({ products: usdProducts });
    const quote = await service.quote(USER, basket.items);
    assert.equal(quote.currency, "IDR");
    assert.equal(quote.charge, null);
    assert.equal(quote.lines[0].unitPrice, 99_000);
  });

  it("refuses a product without a USD price", async () => {
    const { service } = setup({ billing: intlBilling() });
    const quote = await service.quote(USER, basket.items);
    assert.equal(quote.canCheckout, false);
    assert.equal(quote.lines[0].problem, "Not available outside Indonesia yet");
  });

  it("refuses while there is no exchange rate", async () => {
    const { service } = setup({
      products: usdProducts,
      billing: intlBilling(),
      rate: null,
    });
    const quote = await service.quote(USER, basket.items);
    assert.equal(quote.canCheckout, false);
    assert.match(quote.lines[0].problem ?? "", /unavailable right now/);
  });

  it("charges the rupiah through Midtrans, keeps the dollar quote and locks the region", async () => {
    const charges: ChargeRequest[] = [];
    const locked: string[] = [];
    const { service, payments } = setup({
      products: usdProducts,
      provider: pendingProvider(charges),
      billing: intlBilling({ locked }),
    });
    const out = await service.checkout(USER, basket);
    assert.equal(out.provider, "midtrans");
    assert.equal(out.snapToken, "snap-token-1");
    assert.equal(charges[0].currency, "IDR");
    assert.equal(charges[0].amount, 832_000);
    assert.deepEqual(
      charges[0].lines.map((l) => l.unitPrice),
      [144_000, 400_000],
    );
    assert.deepEqual(charges[0].methods, ["card", "googlePay"]);
    const payment = payments.get(out.paymentId)!;
    assert.equal(payment.currency, "IDR");
    assert.equal(payment.amount, 832_000);
    assert.deepEqual(payment.usdQuote, { amountCents: 5200, rate: 16_000 });
    assert.deepEqual(locked, [`${USER}:INTL`]);
  });
});

describe("Midtrans saved cards", () => {
  const base = {
    paymentId: "p1",
    invoiceNumber: "INV-2026-000001",
    userId: USER,
    customerEmail: "a@example.com",
    currency: "IDR" as const,
    amount: 99_000,
    lines: [{ id: SUB, name: "n8n", unitPrice: 99_000, quantity: 1 }],
    expiresAt: new Date(Date.now() + 60 * 60_000),
    finishUrl: "https://app.example/billing/p1",
    methods: null,
  };

  function recording(response: unknown) {
    const sent: {
      url: string;
      body: Record<string, unknown>;
      headers: Record<string, string>;
    }[] = [];
    const provider = new MidtransProvider({
      serverKey: "secret",
      sandbox: true,
      notificationUrl: null,
    });
    provider.setFetch((async (url: string, init: RequestInit) => {
      sent.push({
        url,
        body: JSON.parse(String(init.body)) as Record<string, unknown>,
        headers: init.headers as Record<string, string>,
      });
      return new Response(JSON.stringify(response));
    }) as typeof fetch);
    return { provider, sent };
  }

  it("asks Snap to save the card, cards only, with 3-D Secure", async () => {
    const { provider, sent } = recording({
      token: "t",
      redirect_url: "https://pay.example/t",
    });
    await provider.charge({ ...base, saveCard: { customerRef: "ref-1" } });
    assert.deepEqual(sent[0].body.enabled_payments, ["credit_card"]);
    assert.deepEqual(sent[0].body.credit_card, {
      secure: true,
      save_card: true,
    });
    assert.equal(sent[0].body.user_id, "ref-1");
  });

  it("charges a saved card through the Core API as the merchant", async () => {
    const { provider, sent } = recording({
      status_code: "200",
      transaction_status: "capture",
      fraud_status: "accept",
      transaction_id: "tx-9",
      gross_amount: "99000.00",
    });
    const result = await provider.charge({ ...base, savedCardToken: "tok-1" });
    assert.deepEqual(result, { status: "paid", reference: "tx-9" });
    assert.equal(sent[0].url, "https://api.sandbox.midtrans.com/v2/charge");
    assert.equal(sent[0].body.payment_type, "credit_card");
    assert.deepEqual(sent[0].body.credit_card, {
      token_id: "tok-1",
      initiated_by: "merchant",
    });
    assert.deepEqual(sent[0].body.transaction_details, {
      order_id: "p1",
      gross_amount: 99_000,
    });
    assert.equal(sent[0].headers["Idempotency-Key"], "p1");
  });

  it("reports a declined saved card as failed", async () => {
    const { provider } = recording({
      status_code: "202",
      transaction_status: "deny",
      status_message: "Card declined by bank",
    });
    const result = await provider.charge({ ...base, savedCardToken: "tok-1" });
    assert.equal(result.status, "failed");
  });

  it("leaves a charge without an answer open: the money may be taken", async () => {
    const silent = new MidtransProvider({
      serverKey: "secret",
      sandbox: true,
      notificationUrl: null,
    });
    silent.setFetch((async () => {
      throw new TypeError("fetch failed");
    }) as typeof fetch);
    const result = await silent.charge({ ...base, savedCardToken: "tok-1" });
    assert.equal(result.status, "pending");

    const broken = recording({ status_code: "500", status_message: "Oops" });
    assert.equal(
      (await broken.provider.charge({ ...base, savedCardToken: "tok-1" }))
        .status,
      "pending",
    );
  });

  it("leaves a charge held by the fraud check open", async () => {
    const { provider } = recording({
      status_code: "201",
      transaction_status: "capture",
      fraud_status: "challenge",
      transaction_id: "tx-9",
    });
    const result = await provider.charge({ ...base, savedCardToken: "tok-1" });
    assert.equal(result.status, "pending");
  });

  it("reports a request Midtrans refused as failed", async () => {
    const { provider } = recording({
      status_code: "400",
      status_message: "One or more parameters in the payload is invalid.",
    });
    const result = await provider.charge({ ...base, savedCardToken: "tok-1" });
    assert.equal(result.status, "failed");
  });

  it("reads the saved card from a paid transaction", () => {
    const status = midtransStatus({
      transaction_status: "capture",
      fraud_status: "accept",
      saved_token_id: "481111ROMUdhBGeQDUNdErzROvLv1114",
      saved_token_id_expired_at: "2028-12-31 07:00:00",
      masked_card: "481111-1114",
    });
    assert.deepEqual(status.savedCard, {
      token: "481111ROMUdhBGeQDUNdErzROvLv1114",
      maskedCard: "481111-1114",
      expiresAt: new Date("2028-12-31T00:00:00Z"),
    });
    assert.equal(
      midtransStatus({ transaction_status: "settlement" }).savedCard,
      null,
    );
  });
});

describe("PaymentService: auto-renew", () => {
  const renewing = {
    items: [
      { productId: SUB, quantity: 1, autoRenew: true },
      { productId: ONE, quantity: 1, autoRenew: true },
    ],
    fromBasket: false,
  };

  it("saves the card at a checkout that asks to renew, offering cards only", async () => {
    const charges: ChargeRequest[] = [];
    const { service, payments } = setup({ provider: pendingProvider(charges) });
    const out = await service.checkout(USER, renewing);

    assert.deepEqual(charges[0].saveCard, { customerRef: `ref-${USER}` });
    assert.deepEqual(charges[0].methods, ["card"]);
    // Only a subscription renews.
    assert.deepEqual(
      payments.get(out.paymentId)!.items.map((i) => i.autoRenew),
      [true, false],
    );
  });

  it("does not save a card otherwise", async () => {
    const charges: ChargeRequest[] = [];
    const { service } = setup({ provider: pendingProvider(charges) });
    await service.checkout(USER, basket);
    assert.equal(charges[0].saveCard ?? null, null);
  });

  it("stores the saved card before granting", async () => {
    const { service, savedCards, events } = setup();
    const out = await service.checkout(USER, renewing);
    await service.applyProviderStatus(
      out.paymentId,
      {
        ...paid(249_000),
        savedCard: {
          token: "tok-1",
          maskedCard: "481111-1114",
          expiresAt: null,
        },
      },
      "notification",
    );
    assert.deepEqual(savedCards, [
      { userId: USER, paymentId: out.paymentId, token: "tok-1" },
    ]);
    assert.deepEqual(events, ["saved tok-1", `granted ${out.paymentId}`]);
  });

  it("renews one period on the saved card, granted at once", async () => {
    const charges: ChargeRequest[] = [];
    const { service, payments, periods } = setup({
      provider: instantProvider({ status: "paid", reference: "tx-1" }, charges),
      savedToken: "tok-1",
      subscribed: true,
    });
    const result = await service.renew(USER, SUB, null);

    assert.equal(result.status, "paid");
    const payment = payments.get(result.paymentId!)!;
    assert.equal(payment.source, "renewal");
    assert.equal(payment.amount, 99_000);
    assert.deepEqual(
      payment.items.map((i) => [i.quantity, i.placement]),
      [[1, "after"]],
    );
    assert.equal(charges[0].savedCardToken, "tok-1");
    assert.equal(charges[0].saveCard ?? null, null);
    assert.equal(periods.length, 1);
  });

  it("renews outside Indonesia at today's rate", async () => {
    const charges: ChargeRequest[] = [];
    const { service, payments } = setup({
      provider: instantProvider({ status: "paid", reference: "tx-1" }, charges),
      products: { [SUB]: { ...subscription, priceUsdCents: 600 } },
      billing: {
        regionOf: async () => ({ region: "INTL", locked: true }),
        lockRegion: async () => {},
      },
      rate: 17_000,
      savedToken: "tok-1",
      subscribed: true,
    });
    const result = await service.renew(USER, SUB, null);
    const payment = payments.get(result.paymentId!)!;
    assert.equal(payment.amount, usdCentsToIdr(600, 17_000));
    assert.deepEqual(payment.usdQuote, { amountCents: 600, rate: 17_000 });
  });

  it("fails without a saved card, making no invoice", async () => {
    const { service, payments } = setup({ subscribed: true });
    const result = await service.renew(USER, SUB, null);
    assert.equal(result.status, "failed");
    assert.equal(result.paymentId, null);
    assert.equal(payments.size, 0);
  });

  it("fails without an invoice when the product cannot be bought", async () => {
    const { service, payments } = setup({
      savedToken: "tok-1",
      products: { [SUB]: { ...subscription, deletedAt: new Date() } },
    });
    const result = await service.renew(USER, SUB, null);
    assert.equal(result.status, "failed");
    assert.match(
      result.status === "failed" ? result.reason : "",
      /no longer available/i,
    );
    assert.equal(payments.size, 0);
  });

  it("records a declined renewal as a failed invoice", async () => {
    const { service, payments, periods } = setup({
      provider: instantProvider({ status: "failed", reason: "Card declined" }),
      savedToken: "tok-1",
      subscribed: true,
    });
    const result = await service.renew(USER, SUB, null);
    assert.equal(result.status, "failed");
    assert.equal(payments.get(result.paymentId!)!.status, "failed");
    assert.equal(periods.length, 0);
  });

  it("does not lose a paid renewal whose time could not be added yet", async () => {
    const { service, payments, failGrants } = setup({
      provider: instantProvider({ status: "paid", reference: "tx-1" }),
      savedToken: "tok-1",
      subscribed: true,
    });
    failGrants.on = true;
    const result = await service.renew(USER, SUB, null);
    assert.equal(result.status, "pending");
    assert.equal(payments.get(result.paymentId!)!.status, "paid");
    // The minute poll finishes it.
    failGrants.on = false;
    await service.refresh(result.paymentId!);
    assert.ok(payments.get(result.paymentId!)!.grantedAt);
  });

  it("leaves a pending renewal alone when the user checks out", async () => {
    const { service, payments } = setup({
      provider: pendingProvider(),
      savedToken: "tok-1",
      subscribed: true,
    });
    const renewal = await service.renew(USER, SUB, null);
    await service.checkout(USER, basket);
    assert.equal(payments.get(renewal.paymentId!)!.status, "pending");
  });

  it("does not let the user cancel a card charge being confirmed", async () => {
    const { service } = setup({
      provider: instantProvider({
        status: "pending",
        reference: null,
        redirectUrl: null,
        snapToken: null,
      }),
      savedToken: "tok-1",
      subscribed: true,
    });
    const { paymentId } = await service.renew(USER, SUB, null);
    await assert.rejects(
      service.cancel(USER, paymentId!),
      /already be charged/i,
    );
  });

  it("pays a checkout with the saved card when asked", async () => {
    const charges: ChargeRequest[] = [];
    const { service } = setup({
      provider: instantProvider({ status: "paid", reference: "tx-1" }, charges),
      savedToken: "tok-1",
    });
    const out = await service.checkout(USER, {
      ...basket,
      payWithSavedCard: true,
    });
    assert.equal(out.status, "paid");
    assert.equal(charges[0].savedCardToken, "tok-1");
  });

  it("refuses to pay with a saved card the user does not have", async () => {
    const { service } = setup();
    await assert.rejects(
      service.checkout(USER, { ...basket, payWithSavedCard: true }),
      CheckoutError,
    );
  });
});

describe("a domain on a checkout", () => {
  const products = { [WEB]: website };
  const items = [{ productId: WEB, quantity: 1, slot: 1 }];
  const websites = { 1: "web-jo-2" };
  const domain = { priceIdr: 252_000 };

  it("is priced and paid together with its website", async () => {
    const charges: ChargeRequest[] = [];
    const t = setup({
      products,
      websites,
      domain,
      provider: pendingProvider(charges),
    });
    const quote = await t.service.quote(USER, items, new Date(), DOMAIN);
    assert.equal(quote.total, 302_000);
    assert.equal(quote.canCheckout, true);
    assert.deepEqual(t.domainWebsites[0], [`${WEB}:1`]);

    const out = await t.service.checkout(USER, {
      items,
      domainId: DOMAIN,
      fromBasket: false,
    });
    assert.equal(charges[0]?.amount, 302_000);
    assert.deepEqual(t.domainsPaid, []);

    await t.service.applyProviderStatus(
      out.paymentId,
      paid(302_000),
      "notification",
    );
    await t.service.applyProviderStatus(out.paymentId, paid(302_000), "poll");
    assert.deepEqual(t.domainsPaid, [
      { domainId: DOMAIN, priceIdr: 252_000, years: 1 },
    ]);
    assert.equal(t.periods.length, 1);
  });

  it("is charged for every year picked", async () => {
    const charges: ChargeRequest[] = [];
    const t = setup({
      products,
      websites,
      domain,
      provider: pendingProvider(charges),
    });
    const quote = await t.service.quote(USER, items, new Date(), DOMAIN, 3);
    assert.equal(quote.domain?.unitPrice, 252_000);
    assert.equal(quote.domain?.amount, 756_000);
    assert.equal(quote.total, 806_000);

    const out = await t.service.checkout(USER, {
      items,
      domainId: DOMAIN,
      domainYears: 3,
      fromBasket: false,
    });
    assert.equal(charges[0]?.amount, 806_000);
    assert.equal(charges[0]?.lines[0]?.quantity, 3);
    await t.service.applyProviderStatus(
      out.paymentId,
      paid(806_000),
      "notification",
    );
    assert.deepEqual(t.domainsPaid, [
      { domainId: DOMAIN, priceIdr: 756_000, years: 3 },
    ]);
  });

  it("can be bought alone, for a website that has time", async () => {
    const t = setup({ products, websites, domain });
    const out = await t.service.checkout(USER, {
      items: [],
      domainId: DOMAIN,
      fromBasket: false,
    });
    const payment = t.payments.get(out.paymentId)!;
    assert.equal(payment.amount, 252_000);
    assert.equal(payment.items[0]?.kind, "domain");
  });

  it("stops the checkout when it is taken or no longer chosen", async () => {
    const taken = setup({
      products,
      websites,
      domain: { ...domain, problem: "No longer available" },
    });
    const quote = await taken.service.quote(USER, items, new Date(), DOMAIN);
    assert.equal(quote.canCheckout, false);
    assert.equal(quote.total, 50_000);
    const checkout = { items, domainId: DOMAIN, fromBasket: false };
    await assert.rejects(taken.service.checkout(USER, checkout), CheckoutError);
    const gone = setup({ products, websites });
    await assert.rejects(gone.service.checkout(USER, checkout), CheckoutError);
    assert.equal(gone.payments.size, 0);
  });

  it("charges its exact rupiah abroad, showing dollars", async () => {
    const t = setup({
      domain,
      billing: {
        regionOf: async () => ({ region: "INTL", locked: true }),
        lockRegion: async () => {},
      },
    });
    const quote = await t.service.quote(USER, [], new Date(), DOMAIN);
    assert.equal(quote.domain?.amount, 1575);
    assert.equal(quote.charge?.total, 252_000);
  });

  it("renews abroad in dollars by card, never without a rate", async () => {
    const renew = (rate: number | null, charges: ChargeRequest[]) => {
      const t = setup({
        provider: instantProvider(
          { status: "paid", reference: "tx-1" },
          charges,
        ),
        billing: {
          regionOf: async () => ({ region: "INTL", locked: true }),
          lockRegion: async () => {},
        },
        rate,
      });
      const bill = t.service.issueOrder(
        USER,
        domainLine({
          id: DOMAIN,
          name: "kopisenja.com",
          priceIdr: 252_000,
          years: 1,
        }),
        { isRenewal: true, expiresAt: new Date(Date.now() + 60 * 60_000) },
      );
      return { t, bill };
    };
    const charges: ChargeRequest[] = [];
    const { t, bill } = renew(16_000, charges);
    const { paymentId } = await bill;
    assert.deepEqual(t.payments.get(paymentId)?.usdQuote, {
      amountCents: 1575,
      rate: 16_000,
    });
    assert.deepEqual(charges[0].methods, ["card", "googlePay"]);
    const none = renew(null, []);
    await assert.rejects(none.bill, CheckoutError);
    assert.equal(none.t.payments.size, 0);
  });

  it("takes the email chosen with it on the same invoice", async () => {
    const charges: ChargeRequest[] = [];
    const t = setup({
      products,
      websites,
      domain,
      email: { priceIdr: 72_000 },
      provider: pendingProvider(charges),
    });
    const quote = await t.service.quote(USER, items, new Date(), DOMAIN);
    assert.equal(quote.email?.amount, 72_000);
    assert.equal(quote.total, 374_000);
    const checkout = { items, domainId: DOMAIN, fromBasket: false };
    const out = await t.service.checkout(USER, { ...checkout, emailId: EMAIL });
    assert.equal(charges[0]?.amount, 374_000);
    assert.deepEqual(
      t.payments.get(out.paymentId)?.items.map(({ kind }) => kind),
      ["domain", "email", "subscription"],
    );
    await t.service.applyProviderStatus(
      out.paymentId,
      paid(374_000),
      "notification",
    );
    assert.deepEqual(t.emailsPaid, [
      { emailId: EMAIL, priceIdr: 72_000, months: 1 },
    ]);
    assert.equal(t.domainsPaid.length, 1);
  });

  it("charges only for the email that was shown", async () => {
    const billing: BillingProfiles = {
      regionOf: async () => ({ region: "INTL", locked: true }),
      lockRegion: async () => {},
    };
    const t = setup({ domain, email: { priceIdr: 72_000 }, billing });
    const checkout = { items: [], domainId: DOMAIN, fromBasket: false };
    await assert.rejects(
      t.service.checkout(USER, { ...checkout, emailId: ONE }),
      /just changed/,
    );
    const without = await t.service.checkout(USER, checkout);
    assert.equal(t.payments.get(without.paymentId)?.items.length, 1);
    const both = await t.service.checkout(USER, {
      ...checkout,
      emailId: EMAIL,
    });
    assert.deepEqual(t.payments.get(both.paymentId)?.usdQuote, {
      amountCents: 1575 + 450,
      rate: 16_000,
    });
    const quote = await t.service.quote(USER, [], new Date(), DOMAIN);
    assert.equal(quote.total, 2025);
    assert.equal(quote.charge?.total, 324_000);

    const unsold = setup({
      domain,
      email: { priceIdr: 0, problem: "No longer sold" },
    });
    assert.equal(
      (await unsold.service.quote(USER, [], new Date(), DOMAIN)).canCheckout,
      false,
    );
    await assert.rejects(
      unsold.service.checkout(USER, { ...checkout, emailId: EMAIL }),
      /No longer sold/,
    );
  });

  it("cancels its unpaid checkout when another domain is chosen", async () => {
    const t = setup({ products, websites, domain });
    const out = await t.service.checkout(USER, {
      items,
      domainId: DOMAIN,
      fromBasket: false,
    });
    await t.service.cancelOrder(USER, "domain", DOMAIN);
    assert.equal(t.payments.get(out.paymentId)?.status, "cancelled");
  });

  it("does not keep a website draft from being cancelled", async () => {
    const t = setup({ products, websites, domain });
    await t.service.checkout(USER, {
      items,
      domainId: DOMAIN,
      fromBasket: false,
    });
    assert.equal((await t.service.cancelForWebsite(USER, WEB, 1)).length, 1);
  });

  it("keeps a renewal invoice open when the user checks out again", async () => {
    const t = setup({ products, websites, domain });
    const renewal = await t.service.issueOrder(
      USER,
      domainLine({
        id: DOMAIN,
        name: "kopisenja.com",
        priceIdr: 252_000,
        years: 1,
      }),
      {
        isRenewal: true,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60_000),
      },
    );
    await t.service.checkout(USER, { items, fromBasket: false });
    assert.equal(t.payments.get(renewal.paymentId)?.status, "pending");
  });
});

describe("email on a domain", () => {
  const email = {
    id: new Types.ObjectId().toString(),
    name: "kopisenja.com",
    storageGb: 10,
    priceIdr: 864_000,
    months: 12,
  } as const;
  const later = () => new Date(Date.now() + 60 * 60_000);

  it("is billed for a year and granted once paid", async () => {
    const t = setup({});
    const { paymentId } = await t.service.issueOrder(USER, emailLine(email), {
      isRenewal: false,
      expiresAt: later(),
    });
    const invoice = t.payments.get(paymentId)!;
    assert.equal(invoice.amount, 864_000);
    assert.equal(invoice.source, "checkout");
    assert.equal(invoice.items[0]?.kind, "email");
    assert.deepEqual(t.emailsPaid, []);
    await t.service.applyProviderStatus(
      paymentId,
      paid(864_000),
      "notification",
    );
    assert.deepEqual(t.emailsPaid, [
      { emailId: email.id, priceIdr: 864_000, months: 12 },
    ]);
  });

  it("is billed for a month, and says so", async () => {
    const t = setup({});
    const { paymentId } = await t.service.issueOrder(
      USER,
      emailLine({ ...email, priceIdr: 72_000, months: 1 }),
      { isRenewal: false, expiresAt: later() },
    );
    const mine = await t.service.getOwn(USER, paymentId);
    assert.equal(mine.items[0]?.months, 1);
    await t.service.applyProviderStatus(
      paymentId,
      paid(72_000),
      "notification",
    );
    assert.equal(t.emailsPaid[0]?.months, 1);
  });

  it("cancels an order, but never a renewal", async () => {
    const t = setup({});
    const order = await t.service.issueOrder(USER, emailLine(email), {
      isRenewal: false,
      expiresAt: later(),
    });
    const renewal = await t.service.issueOrder(USER, emailLine(email), {
      isRenewal: true,
      expiresAt: later(),
    });
    await t.service.cancelOrder(USER, "email", email.id);
    assert.equal(t.payments.get(order.paymentId)?.status, "cancelled");
    assert.equal(t.payments.get(renewal.paymentId)?.status, "pending");
    assert.equal(t.payments.get(renewal.paymentId)?.source, "renewal");
  });
});

describe("period plans", () => {
  const plans = [
    { periods: 6, discountPercent: 10 },
    { periods: 12, discountPercent: 20 },
  ];
  const withPlans = (extra: Record<string, unknown> = {}) => ({
    [SUB]: { ...subscription, periodPlans: plans, ...extra },
    [ONE]: oneTime,
  });
  const buy = (quantity: number) => ({
    items: [{ productId: SUB, quantity }],
    fromBasket: false,
  });

  it("takes the discount of the largest plan reached", () => {
    assert.deepEqual(
      [1, 5, 6, 7, 11, 12].map((n) => planDiscount(plans, n)),
      [0, 0, 10, 10, 10, 20],
    );
    assert.equal(planDiscount(undefined, 12), 0);
  });

  it("offers a plan without a discount too, at what really applies", async () => {
    const offered = async (periodPlans: typeof plans) => {
      const { service } = setup({ products: withPlans({ periodPlans }) });
      return (await service.quote(USER, buy(12).items)).lines[0];
    };
    const free = { periods: 12, discountPercent: 0 };
    const alone = await offered([free]);
    assert.deepEqual(alone.plans, [free]);
    assert.equal(alone.amount, 12 * 99_000);

    // Past the plan of 6, twelve still get its discount: the button says so.
    const after = await offered([free, plans[0]]);
    assert.deepEqual(after.plans, [
      plans[0],
      { periods: 12, discountPercent: 10 },
    ]);
    assert.equal(after.amount, 12 * 89_100);
  });

  it("charges the discounted price, and the lines add up to the total", async () => {
    const charges: ChargeRequest[] = [];
    const { service, payments } = setup({
      products: withPlans({ priceIdr: 99_999 }),
      provider: pendingProvider(charges),
    });
    const { paymentId } = await service.checkout(USER, buy(6));
    const [item] = payments.get(paymentId)!.items;
    assert.equal(item.unitPrice, 89_999);
    assert.equal(item.listPrice, 99_999);
    assert.equal(item.discountPercent, 10);
    assert.equal(charges[0].amount, 6 * 89_999);
    assert.equal(
      charges[0].lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0),
      charges[0].amount,
    );
  });

  it("charges the rupiah worth of the discounted dollars abroad", async () => {
    const { service } = setup({
      products: withPlans({ priceUsdCents: 1000 }),
      billing: {
        regionOf: async () => ({ region: "INTL", locked: true }),
        lockRegion: async () => {},
      },
    });
    const quote = await service.quote(USER, buy(12).items);
    assert.equal(quote.total, 12 * 800);
    assert.deepEqual(
      [quote.totals.total, quote.totals.grandTotal],
      [12 * 1000, 12 * 800],
    );
    assert.equal(quote.charge?.total, 12 * 8 * 16_000);
  });

  it("renews a plan at its discount, and one period once the plan is gone", async () => {
    const provider = instantProvider({ status: "paid", reference: "tx" });
    const on = setup({
      products: withPlans(),
      provider,
      savedToken: "tok",
      subscribed: true,
    });
    await on.service.renew(USER, SUB, null, new Date(), 0, 6);
    assert.equal([...on.payments.values()][0].amount, 6 * 89_100);
    assert.equal(on.periods.length, 6);

    const gone = setup({ provider, savedToken: "tok", subscribed: true });
    await gone.service.renew(USER, SUB, null, new Date(), 0, 6);
    assert.equal([...gone.payments.values()][0].amount, 99_000);
    const quote = await gone.service.quoteRenewal(USER, {
      productId: SUB,
      quantity: 6,
    });
    assert.equal(quote.lines[0].quantity, 1);
  });
});

describe("settleByAdmin", () => {
  const ADMIN = {
    id: new Types.ObjectId().toString(),
    email: "admin@example.com",
  };

  it("waives an unpaid invoice, gives what it is for and says who and why", async () => {
    const expired: string[] = [];
    const { service, payments, periods, purchases } = setup({
      provider: {
        ...pendingProvider(),
        expire: async (id) => void expired.push(id),
      },
    });
    const { paymentId } = await service.checkout(USER, basket);
    const now = new Date();
    await service.settleByAdmin(
      paymentId,
      { kind: "waived", reason: "Partner" },
      ADMIN,
      now,
    );
    const payment = payments.get(paymentId)!;
    assert.equal(payment.status, "paid");
    assert.equal(payment.settlement?.kind, "waived");
    assert.equal(payment.settlement?.reason, "Partner");
    assert.equal(payment.settlement?.by.email, ADMIN.email);
    assert.deepEqual(payment.settlement?.at, now);
    assert.equal(periods.length, 3);
    assert.equal(purchases.length, 1);
    assert.deepEqual(expired, [paymentId]);

    // The customer sees that it was waived, not why or by whom.
    const own = toPaymentOut(payment);
    assert.equal(own.settlement?.kind, "waived");
    assert.equal(own.settlement?.reason, null);
    assert.equal(own.settlement?.by, null);
  });

  it("asks for a refund when it is paid online anyway, giving nothing twice", async () => {
    const { service, payments, periods } = setup({
      provider: pendingProvider(),
    });
    const { paymentId } = await service.checkout(USER, basket);
    await service.settleByAdmin(
      paymentId,
      { kind: "paid", reason: "Cash" },
      ADMIN,
    );
    await service.applyProviderStatus(paymentId, paid(447_000), "poll");
    const payment = payments.get(paymentId)!;
    assert.equal(payment.needsReview, true);
    assert.match(payment.reviewNote ?? "", /refund the online payment/);
    assert.equal(periods.length, 3);

    await service.applyProviderStatus(
      paymentId,
      { ...paid(447_000), state: "refunded", raw: "refund" },
      "notification",
    );
    assert.equal(payments.get(paymentId)!.status, "paid");
  });

  it("refuses one the customer just paid", async () => {
    const { service, payments } = setup({
      provider: {
        ...pendingProvider(),
        fetchStatus: async () => paid(447_000),
      },
    });
    const { paymentId } = await service.checkout(USER, basket);
    await assert.rejects(
      service.settleByAdmin(paymentId, { kind: "waived", reason: "x" }, ADMIN),
      /already paid/,
    );
    assert.equal(payments.get(paymentId)!.settlement ?? null, null);
  });
});
