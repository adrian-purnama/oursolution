import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Types } from "mongoose";
import type { AdminInvoiceInDto } from "../../dto/payment.dto";
import type { QuotationInDto } from "../../dto/quotation.dto";
import { parseQuotationInDto } from "../../validation/quotation";
import { buildInvoicePdf } from "../payment/invoice.pdf";
import { totalsOf } from "../payment/totals";
import {
  inRupiah,
  priceQuotation,
  quotationStateOf,
  validUntilOf,
  type UnpricedLine,
} from "./quotation.rules";
import {
  QuotationService,
  type QuotationRecord,
  type QuotationStore,
  toPublicQuotationOut,
} from "./quotation.service";
import { QUOTATION_LABELS, quotationSummary } from "./quotation.text";

const USER = new Types.ObjectId().toString();
const OTHER = new Types.ObjectId().toString();
const SUB = new Types.ObjectId().toString();
const NOW = new Date("2026-12-29T03:00:00Z");
const DAY = 24 * 60 * 60_000;

const product = {
  id: SUB,
  name: "Website",
  kind: "subscription",
  priceIdr: 150_000,
  priceUsdCents: null as number | null,
  durationDays: 30,
  deletedAt: null as Date | null,
  deployment: null as { siteSetup: string } | null,
};

const custom = (patch: Partial<UnpricedLine> = {}): UnpricedLine => ({
  kind: "custom",
  productId: null,
  variantId: null,
  name: "Website build",
  description: null,
  unitPrice: 1_000_000,
  quantity: 2,
  durationDays: null,
  discount: null,
  ...patch,
});

function input(patch: Partial<QuotationInDto> = {}): QuotationInDto {
  return {
    userId: null,
    customer: { name: "Budi", company: null, email: null, phone: null },
    lang: "id",
    currency: "IDR",
    lines: [
      {
        type: "custom",
        name: "Website build",
        description: null,
        unitPrice: 1_000_000,
        quantity: 2,
        discount: { kind: "percent", value: 10 },
      },
      {
        type: "product",
        productId: SUB,
        quantity: 3,
        unitPrice: null,
        description: null,
      },
    ],
    discount: { kind: "amount", value: 50_000 },
    note: null,
    validDays: 14,
    dueDays: 7,
    ...patch,
  };
}

function setup(opts: { fail?: Error } = {}) {
  const rows = new Map<string, QuotationRecord>();
  const issued: {
    userId: string;
    input: AdminInvoiceInDto;
    paymentId: string;
    ended?: boolean;
  }[] = [];
  const state = {
    fail: opts.fail as Error | undefined,
    rate: 16_543.21 as number | null,
  };
  const store: QuotationStore = {
    async create(doc) {
      const row = { ...doc, id: new Types.ObjectId().toString() };
      rows.set(row.id, row);
      return { ...row };
    },
    async get(id) {
      const row = rows.get(id);
      return row ? { ...row } : null;
    },
    async byToken(token) {
      const row = [...rows.values()].find((r) => r.token === token);
      return row ? { ...row } : null;
    },
    async update(id, set, { statuses, version }) {
      const row = rows.get(id);
      if (
        !row ||
        row.claimedAt ||
        !statuses.includes(row.status) ||
        (version !== undefined && row.version !== version)
      ) {
        return null;
      }
      Object.assign(row, set);
      return { ...row };
    },
    async settle(id, set) {
      Object.assign(rows.get(id)!, set);
    },
    async invoiceOf(id, userId) {
      const made = issued.find(
        (invoice) =>
          !invoice.ended &&
          invoice.userId === userId &&
          invoice.input.quotationId === id,
      );
      return made
        ? { paymentId: made.paymentId, invoiceNumber: "INV-2026-000001" }
        : null;
    },
    async remove(id) {
      return rows.delete(id);
    },
  };
  const service = new QuotationService({
    store,
    products: { get: (async () => product) as never },
    payments: {
      async issueForUser(userId, invoice) {
        if (state.fail) throw state.fail;
        const paymentId = new Types.ObjectId().toString();
        issued.push({ userId, input: invoice, paymentId });
        return {
          paymentId,
          invoiceNumber: `INV-2026-${String(issued.length).padStart(6, "0")}`,
        };
      },
    },
    userOf: async (id) => ({
      id,
      email: `${id}@example.com`,
      fullName: "Siti",
      phone: null,
    }),
    websiteName: async (_userId, _productId, slot) =>
      slot < 2 ? `web-siti-${slot}` : null,
    nextNumber: async () => `QUO-2026-${rows.size + 1}`,
    usdToIdr: async () => state.rate,
  });
  return { service, rows, issued, state };
}

describe("priceQuotation", () => {
  it("takes line discounts off first, then the one on the total", () => {
    const priced = priceQuotation(
      [
        custom({ discount: { kind: "percent", value: 10 } }),
        custom({
          quantity: 1,
          discount: { kind: "amount", value: 100_000 },
        }),
      ],
      { kind: "percent", value: 20 },
    );
    assert.deepEqual(
      priced.lines.map((line) => line.amount),
      [1_800_000, 900_000],
    );
    assert.equal(priced.subtotal, 2_700_000);
    assert.equal(priced.amount, 2_160_000);
    assert.deepEqual(
      totalsOf(priced).discounts.map(({ amount }) => amount),
      [200_000, 100_000, 540_000],
    );
  });

  it("refuses a rupiah discount above the price", () => {
    const tooMuch = { kind: "amount" as const, value: 2_000_001 };
    assert.throws(
      () => priceQuotation([custom({ discount: tooMuch })], null),
      /more than the price/,
    );
    assert.throws(
      () => priceQuotation([custom()], tooMuch),
      /more than the price/,
    );
  });
});

describe("quotation days", () => {
  it("runs to the end of the last day in Jakarta", () => {
    assert.equal(
      validUntilOf(new Date("2026-12-29T18:00:00Z"), 7).toISOString(),
      // 18:00 UTC is already the 30th in Jakarta.
      "2027-01-06T16:59:59.999Z",
    );
  });

  it("is expired only when it was sent", () => {
    const past = new Date(NOW.getTime() - 1);
    assert.equal(
      quotationStateOf({ status: "sent", validUntil: past }, NOW),
      "expired",
    );
    assert.equal(
      quotationStateOf({ status: "accepted", validUntil: past }, NOW),
      "accepted",
    );
  });
});

describe("QuotationService", () => {
  it("hides a draft from its link until it is sent", async () => {
    const { service } = setup();
    const draft = await service.create(input(), NOW);
    assert.equal(draft.amount, 1_800_000 + 450_000 - 50_000);
    await assert.rejects(() => service.byToken(draft.token), /not found/);
    await service.send(draft.id, NOW);
    const open = await service.byToken(draft.token);
    assert.equal(toPublicQuotationOut(open, NOW).status, "sent");
  });

  it("makes an invoice with the same lines and discounts, for whoever accepts", async () => {
    const { service, rows, issued } = setup();
    const { id, token } = await service.create(input(), NOW);
    await service.send(id, NOW);
    product.priceIdr = 999_000;
    try {
      const { invoice } = await service.accept(token, USER, 1, NOW);
      assert.equal(invoice.invoiceNumber, "INV-2026-000001");
    } finally {
      product.priceIdr = 150_000;
    }
    assert.equal(issued[0].userId, USER);
    assert.equal(issued[0].input.quotationId, id);
    assert.equal(issued[0].input.discount?.value, 50_000);
    // The price it promised, not the store's new one.
    assert.equal(issued[0].input.lines[1].unitPriceIdr, 150_000);
    assert.equal(rows.get(id)!.status, "accepted");
    assert.equal(rows.get(id)!.userId?.toString(), USER);
    await assert.rejects(
      () => service.accept(token, USER, 1, NOW),
      /already accepted/,
    );
    await assert.rejects(() => service.update(id, input(), NOW), /accepted/);
    await assert.rejects(() => service.remove(id), /accepted/);
  });

  it("makes one invoice when accepted twice at once", async () => {
    const { service, issued } = setup();
    const { id, token } = await service.create(input(), NOW);
    await service.send(id, NOW);
    const results = await Promise.allSettled([
      service.accept(token, USER, 1, NOW),
      service.accept(token, OTHER, 1, NOW),
    ]);
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(issued.length, 1);
  });

  it("makes the invoice again once the first one ended unpaid", async () => {
    const { service, issued } = setup();
    const { id, token } = await service.create(input(), NOW);
    await service.send(id, NOW);
    await service.accept(token, USER, 1, NOW);
    assert.equal((await service.byToken(token)).invoiceEnded, false);

    issued[0].ended = true;
    assert.equal((await service.byToken(token)).invoiceEnded, true);
    await assert.rejects(
      () => service.accept(token, OTHER, 1, NOW),
      /another account/,
    );
    const results = await Promise.allSettled([
      service.accept(token, USER, 1, NOW),
      service.accept(token, USER, 1, NOW),
    ]);
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(issued.length, 2);
    assert.equal((await service.get(id)).invoiceNumber, "INV-2026-000002");
    await assert.rejects(
      () => service.accept(token, USER, 1, NOW),
      /already accepted/,
    );

    // Past its last day the price is no longer promised: only we decide.
    issued[1].ended = true;
    const late = new Date(NOW.getTime() + 20 * DAY);
    await assert.rejects(() => service.accept(token, USER, 1, late), /expired/);
    await service.acceptFor(id, null, late);
    assert.equal(issued[2].userId, USER);
  });

  it("bills the website that was chosen", async () => {
    product.deployment = { siteSetup: "instatic" };
    try {
      const { service, issued } = setup();
      const forSlot = (slot: number, userId: string | null = USER) =>
        input({
          userId,
          lines: [
            {
              type: "product",
              productId: SUB,
              quantity: 1,
              unitPrice: null,
              description: null,
              slot,
            },
          ],
          discount: null,
        });
      const { id, lines } = await service.create(forSlot(1), NOW);
      assert.deepEqual(lines[0].site, { slot: 1, name: "web-siti-1" });
      await service.acceptFor(id, null, NOW);
      const [line] = issued[0].input.lines;
      assert.equal(line.type === "product" && line.slot, 1);
      for (const wrong of [forSlot(7), forSlot(1, null)]) {
        await assert.rejects(
          () => service.create(wrong, NOW),
          /no such website/,
        );
      }
    } finally {
      product.deployment = null;
    }
  });

  it("lets only its user accept one made for a user", async () => {
    const { service } = setup();
    const { id, token, customer } = await service.create(
      input({ userId: USER }),
      NOW,
    );
    assert.equal(customer.email, `${USER}@example.com`);
    await service.send(id, NOW);
    await assert.rejects(
      () => service.accept(token, OTHER, 1, NOW),
      /another account/,
    );
    await service.accept(token, USER, 1, NOW);
  });

  it("refuses an old version, an expired one and a declined one", async () => {
    const { service } = setup();
    const { id, token } = await service.create(input(), NOW);
    await service.send(id, NOW);
    await service.update(id, input({ discount: null }), NOW);
    await assert.rejects(
      () => service.accept(token, USER, 1, NOW),
      /just changed/,
    );
    const late = new Date(NOW.getTime() + 20 * DAY);
    await assert.rejects(() => service.accept(token, USER, 2, late), /expired/);
    await service.decline(token, "Too expensive", NOW);
    await assert.rejects(() => service.accept(token, USER, 2, NOW), /declined/);
    // Sent again, it is open for its days from then.
    const again = await service.send(id, late);
    assert.equal(quotationStateOf(again, late), "sent");
    assert.equal(again.declineReason, null);
  });

  it("can be accepted again after the invoice failed", async () => {
    const { service, rows, state } = setup({ fail: new Error("gateway down") });
    const { id, token } = await service.create(input(), NOW);
    await service.send(id, NOW);
    await assert.rejects(
      () => service.accept(token, USER, 1, NOW),
      /gateway down/,
    );
    assert.equal(rows.get(id)!.status, "sent");
    state.fail = undefined;
    await service.accept(token, USER, 1, NOW);
  });

  it("needs a user when an admin accepts for someone unknown", async () => {
    const { service, issued } = setup();
    const { id } = await service.create(input(), NOW);
    await assert.rejects(() => service.acceptFor(id, null, NOW), /which user/);
    await service.acceptFor(id, USER, NOW);
    assert.equal(issued[0].userId, USER);
  });

  it("charges a dollar one in rupiah at the day's rate", async () => {
    const { service, issued, state } = setup();
    const dollars = input({
      currency: "USD",
      lines: [
        {
          type: "custom",
          name: "Website build",
          description: null,
          unitPrice: 49_999,
          quantity: 3,
          discount: { kind: "amount", value: 5_000 },
        },
        {
          type: "product",
          productId: SUB,
          quantity: 2,
          unitPrice: 1_250,
          description: null,
        },
      ],
      discount: { kind: "percent", value: 15 },
    });
    const { id, token, amount } = await service.create(dollars, NOW);
    assert.equal(amount, 125_372);
    await service.send(id, NOW);
    const rate = state.rate!;
    state.rate = null;
    await assert.rejects(
      () => service.accept(token, USER, 1, NOW),
      /rate is unavailable/,
    );
    state.rate = rate;
    await service.accept(token, USER, 1, NOW);
    const made = issued[0].input;
    assert.deepEqual(made.usdQuote, { amountCents: amount, rate });
    const rupiah = priceQuotation(
      made.lines.map((line) =>
        custom({
          unitPrice: line.unitPriceIdr!,
          quantity: line.quantity,
          discount: line.discount ?? null,
        }),
      ),
      made.discount!,
    ).amount;
    const exact = (amount * rate) / 100;
    assert.ok(Math.abs(rupiah - exact) < 200, `${rupiah} for ${exact}`);
  });

  it("keeps a dollar one that is free at nothing", () => {
    const priced = priceQuotation([custom({ unitPrice: 333 })], {
      kind: "amount",
      value: 666,
    });
    const { lines, discount } = inRupiah(priced, 16_543.21);
    assert.equal(discount?.value, lines[0].unitPrice * 2);
  });

  it("asks for a price when the store has none in dollars", async () => {
    const { service } = setup();
    await assert.rejects(
      () => service.create(input({ currency: "USD" }), NOW),
      /no dollar price/,
    );
  });

  it("copies one as a new draft with its own link", async () => {
    const { service } = setup();
    const first = await service.create(input(), NOW);
    await service.send(first.id, NOW);
    const copy = await service.duplicate(first.id, NOW);
    assert.equal(copy.status, "draft");
    assert.equal(copy.amount, first.amount);
    assert.notEqual(copy.token, first.token);
    assert.notEqual(copy.number, first.number);
  });
});

describe("parseQuotationInDto", () => {
  const body = {
    customer: { name: "Budi", phone: "0812 3456 7890" },
    lang: "id",
    lines: [
      {
        type: "custom",
        name: "Work",
        unitPrice: 1000,
        quantity: 1,
        discount: { kind: "percent", value: 15 },
      },
    ],
  };

  it("reads discounts and contact details, with 14 days by default", () => {
    const parsed = parseQuotationInDto(body);
    assert.equal(parsed.customer.phone, "+6281234567890");
    assert.deepEqual(parsed.lines[0].discount, { kind: "percent", value: 15 });
    assert.equal(parsed.validDays, 14);
  });

  it("asks who it is for, and refuses more than 100 percent", () => {
    assert.throws(() => parseQuotationInDto({ ...body, customer: {} }), /who/);
    for (const customer of [
      { company: "PT Maju" },
      { email: "a@example.com" },
      { phone: "0812 3456 7890" },
    ]) {
      assert.equal(parseQuotationInDto({ ...body, customer }).userId, null);
    }
    assert.throws(
      () =>
        parseQuotationInDto({
          ...body,
          discount: { kind: "percent", value: 101 },
        }),
      /0 to 100/,
    );
  });
});

describe("quotation PDF", () => {
  it("is titled a quotation, and links to its page while it is open", async () => {
    const { service } = setup();
    const { id } = await service.create(input({ note: "Termasuk training" }));
    const sent = await service.send(id);
    for (const lang of ["en", "id"] as const) {
      const pdf = await buildInvoicePdf({
        lang,
        brand: "Test",
        siteUrl: "https://example.com",
        contact: { email: "", phone: "", whatsapp: "", address: "" },
        invoiceNumber: sent.number,
        state: "due",
        quotation: {
          labels: QUOTATION_LABELS[lang],
          summary: quotationSummary({ ...sent, lang }, "sent", "Rp 1"),
          isOpen: true,
          note: sent.note,
        },
        customer: { ...sent.customer, address: null },
        createdAt: NOW,
        expiresAt: NOW,
        paidAt: null,
        paymentType: null,
        items: sent.lines,
        discount: sent.discount,
        amount: sent.amount,
        currency: "IDR",
        usdQuoteCents: null,
        payUrl: "https://example.com/quotations/abc",
        logo: null,
      });
      const text = pdf.toString("latin1");
      assert.ok(text.includes("https://example.com/quotations/abc"));
      assert.ok(text.includes(lang === "en" ? "Quotation" : "Penawaran"));
    }
  });
});
