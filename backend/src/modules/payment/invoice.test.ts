import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import { Types } from "mongoose";
import { UserModel } from "../../models/user/user.model";
import { parseInvoiceLang } from "../../validation/payment";
import { buildInvoicePdf, type InvoicePdfInput } from "./invoice.pdf";
import {
  drawable,
  drawableName,
  formatDateTime,
  INVOICE_LANGS,
  type InvoiceState,
  invoiceStateOf,
  invoiceSummary,
  itemDetail,
  methodName,
} from "./invoice.text";
import { invoicePdfFor } from "./payment.invoice";
import type { PaymentRecord } from "./payment.service";

const NOW = new Date("2026-12-20T03:00:00Z");
const LATER = new Date("2026-12-21T03:00:00Z");

const pending = {
  status: "pending" as const,
  expiresAt: LATER,
  redirectUrl: "https://pay.example.com",
  snapToken: null,
  providerStatus: null,
};

const line: InvoicePdfInput["items"][number] = {
  kind: "subscription",
  name: "Website",
  description: null,
  quantity: 1,
  durationDays: 30,
  months: null,
  unitPrice: 150000,
  amount: 150000,
};

function input(patch: Partial<InvoicePdfInput> = {}): InvoicePdfInput {
  return {
    lang: "en",
    brand: "Test",
    siteUrl: "https://example.com",
    contact: { email: "", phone: "", whatsapp: "", address: "" },
    invoiceNumber: "INV-2026-000042",
    state: "due",
    customer: {
      email: "user@example.com",
      name: null,
      phone: null,
      address: null,
    },
    createdAt: NOW,
    expiresAt: LATER,
    paidAt: null,
    paymentType: null,
    items: [line],
    amount: 150000,
    currency: "IDR",
    usdQuoteCents: null,
    payUrl: "https://example.com/billing/1",
    logo: null,
    ...patch,
  };
}

const pagesOf = (pdf: Buffer) =>
  pdf.toString("latin1").match(/\/Type \/Page\b/g)?.length ?? 0;
const has = (pdf: Buffer, text: string) =>
  pdf.toString("latin1").includes(text);

describe("invoice state", () => {
  it("is due only while it can be paid", () => {
    assert.equal(invoiceStateOf(pending, NOW), "due");
    assert.equal(invoiceStateOf(pending, LATER), "expired");
  });

  it("does not ask for money while a charge is being confirmed", () => {
    assert.equal(
      invoiceStateOf({ ...pending, redirectUrl: null }, NOW),
      "processing",
    );
  });

  it("tells a partial refund from a full one", () => {
    const refunded = { ...pending, status: "refunded" as const };
    assert.equal(
      invoiceStateOf({ ...refunded, providerStatus: "refund" }, NOW),
      "refunded",
    );
    for (const providerStatus of ["partial_refund", "partial_chargeback"]) {
      assert.equal(
        invoiceStateOf({ ...refunded, providerStatus }, NOW),
        "partlyRefunded",
      );
    }
  });
});

describe("invoice wording", () => {
  const summary = (state: InvoiceState, lang: "en" | "id" = "en") =>
    invoiceSummary(
      {
        state,
        total: "Rp 150.000",
        expiresAt: LATER,
        paidAt: NOW,
        paymentType: "bank_transfer",
      },
      lang,
    );

  it("says what to pay and by when", () => {
    assert.equal(summary("due").headline, "Rp 150.000");
    assert.equal(summary("due").line, "Pay by 21 December 2026, 10:00 (GMT+7)");
    assert.equal(
      summary("due", "id").line,
      "Bayar sebelum 21 Desember 2026, 10.00 WIB",
    );
  });

  it("says a waived invoice cost nothing", () => {
    assert.equal(summary("waived").headline, "Nothing to pay");
    assert.match(summary("waived").line, /^Waived on 20 December 2026/);
  });

  it("says a refund was returned, not that it is paid", () => {
    assert.equal(summary("refunded").badge, "Refunded");
    assert.match(summary("refunded").line, /returned in full/);
    assert.match(summary("partlyRefunded").line, /^Part of/);
  });

  it("asks nothing for an invoice that is over", () => {
    for (const state of ["expired", "cancelled", "failed"] as const) {
      assert.equal(summary(state).headline, "Nothing to pay");
      assert.equal(summary(state).hint, "Nothing was charged.");
      assert.equal(summary(state, "id").headline, "Tidak perlu dibayar");
    }
  });

  it("names payment methods as people know them", () => {
    assert.equal(
      summary("paid").line,
      "Paid on 20 December 2026, 10:00 (GMT+7) · Bank transfer",
    );
    assert.equal(methodName("qris", "id"), "QRIS");
    assert.equal(methodName("bca_klikpay", "en"), "Bca klikpay");
  });

  it("writes midnight as 00", () => {
    assert.equal(
      formatDateTime(new Date("2026-12-20T17:05:00Z"), "en"),
      "21 December 2026, 00:05 (GMT+7)",
    );
  });

  it("describes each kind of line in both languages", () => {
    assert.equal(itemDetail(line, "en"), "Subscription · 30 days");
    assert.equal(
      itemDetail({ ...line, kind: "domain", quantity: 2 }, "en"),
      "Domain name · 2 years",
    );
    assert.equal(
      itemDetail({ ...line, kind: "email", months: 1 }, "id"),
      "Email · 1 bulan",
    );
    assert.equal(
      itemDetail({ ...line, kind: "custom", description: "Setup" }, "id"),
      "Setup",
    );
  });

  it("keeps to what the font can draw", () => {
    assert.equal(drawable("Nguyễn Văn Đạt"), "Nguyen Van Dat");
    assert.equal(drawable("Paket ✓ café 🚀"), "Paket café");
    assert.equal(drawable("咖啡 bar"), "?? bar");
    assert.equal(drawableName("Sari"), "Sari");
    assert.equal(drawableName("李明"), null);
  });
});

describe("invoice PDF", () => {
  it("is one page in every state and language", async () => {
    const states: InvoiceState[] = [
      "due",
      "processing",
      "paid",
      "waived",
      "refunded",
      "partlyRefunded",
      "expired",
      "cancelled",
      "failed",
    ];
    for (const state of states) {
      for (const lang of INVOICE_LANGS) {
        const pdf = await buildInvoicePdf(input({ state, lang, paidAt: NOW }));
        assert.equal(pagesOf(pdf), 1, `${state} ${lang}`);
        // Only an invoice that can be paid links to where it is paid.
        assert.equal(has(pdf, "/billing/1"), state === "due", state);
      }
    }
  });

  it("goes on to more pages when it is long", async () => {
    const pdf = await buildInvoicePdf(
      input({
        items: [
          { ...line, description: "x\n".repeat(80) },
          ...Array.from({ length: 12 }, () => line),
        ],
      }),
    );
    assert.equal(pagesOf(pdf), 4);
  });

  it("draws the brand name when the logo cannot be read", async () => {
    const pdf = await buildInvoicePdf(input({ logo: Buffer.from("nope") }));
    assert.equal(pagesOf(pdf), 1);
  });
});

describe("invoice language", () => {
  afterEach(() => mock.restoreAll());

  const payment = {
    ...pending,
    id: "64b7f0c2a1d3e4f5a6b7c8d9",
    userId: new Types.ObjectId(),
    invoiceNumber: "INV-2026-000042",
    items: [line],
    amount: 150000,
    paidAt: null,
    paymentType: null,
    createdAt: NOW,
  } as unknown as PaymentRecord;

  const billedIn = (billingRegion: "ID" | "INTL" | null) =>
    mock.method(UserModel, "findById", () => {
      const query = {
        select: () => query,
        lean: () => query,
        exec: async () => ({ email: "user@example.com", billingRegion }),
      };
      return query;
    });

  it("follows the customer's region when none is asked", async () => {
    billedIn("INTL");
    assert.ok(has((await invoicePdfFor(payment)).buffer, "/Lang (en)"));
    mock.restoreAll();
    billedIn(null);
    assert.ok(has((await invoicePdfFor(payment)).buffer, "/Lang (id)"));
  });

  it("uses the language that is asked", async () => {
    billedIn("INTL");
    const { buffer } = await invoicePdfFor(payment, "id");
    assert.ok(has(buffer, "/Lang (id)"));
  });

  it("ignores a language we do not have", () => {
    assert.equal(parseInvoiceLang("id"), "id");
    assert.equal(parseInvoiceLang("fr"), null);
    assert.equal(parseInvoiceLang(["en"]), null);
    assert.equal(parseInvoiceLang(undefined), null);
  });
});
