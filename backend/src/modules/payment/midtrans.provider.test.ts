import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MidtransProvider } from "./midtrans.provider";
import type { ChargeRequest } from "./payment.provider";

const DAY_MS = 24 * 60 * 60_000;

/** Charges an invoice due in this many days, and says what was asked. */
async function chargeDueIn(days: number) {
  let sent: Record<string, { duration: number }> = {};
  const provider = new MidtransProvider({
    serverKey: "key",
    sandbox: true,
    notificationUrl: null,
  });
  provider.setFetch(async (_url, init) => {
    sent = JSON.parse(String(init?.body)) as typeof sent;
    const page = { token: "t", redirect_url: "https://pay.example/t" };
    return new Response(JSON.stringify(page), { status: 201 });
  });
  const request: ChargeRequest = {
    paymentId: "p",
    invoiceNumber: "INV-1",
    userId: "u",
    customerEmail: "buyer@example.com",
    currency: "IDR",
    amount: 10_000,
    lines: [{ id: "a", name: "A", unitPrice: 10_000, quantity: 1 }],
    expiresAt: new Date(Date.now() + days * DAY_MS),
    finishUrl: "https://app.example",
    methods: null,
  };
  return { result: await provider.charge(request), sent };
}

describe("how long a Midtrans page stays open", () => {
  it("is at most 7 days, while the payment itself runs on", async () => {
    const { result, sent } = await chargeDueIn(30);
    assert.equal(sent.expiry.duration, 30 * 24 * 60);
    assert.equal(sent.page_expiry.duration, 7 * 24 * 60);
    assert.ok(result.status === "pending" && result.pageExpiresAt);
    const days = (result.pageExpiresAt.getTime() - Date.now()) / DAY_MS;
    assert.equal(Math.round(days), 7);
  });

  it("is as long as the invoice when that is shorter", async () => {
    const { result, sent } = await chargeDueIn(3);
    assert.equal(sent.page_expiry.duration, 3 * 24 * 60);
    assert.ok(result.status === "pending");
    assert.equal(result.pageExpiresAt, null);
  });
});
