import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { totalRows } from "./invoice.text";
import { totalsOf } from "./totals";

describe("totalsOf", () => {
  // In US cents: 12 months of a website and its design, each with a discount.
  const website = {
    name: "Website",
    unitPrice: 900,
    quantity: 12,
    discount: { kind: "percent" as const, value: 20, amount: 2160 },
  };
  const design = {
    name: "Website design",
    unitPrice: 4900,
    quantity: 1,
    discount: { kind: "amount" as const, value: 1470, amount: 1470 },
  };

  it("lists every discount between the total and the grand total", () => {
    const totals = totalsOf({
      lines: [website, design],
      discount: { kind: "percent", value: 10, amount: 1207 },
      amount: 10863,
    });
    assert.deepEqual(totalRows(totals, "en", "USD"), [
      { label: "Total", amount: "$157.00" },
      { label: "Discount 20% · Website", amount: "−$21.60" },
      { label: "Discount · Website design", amount: "−$14.70" },
      { label: "Discount 10%", amount: "−$12.07" },
      { label: "Grand total", amount: "$108.63" },
    ]);
    assert.equal(
      totals.total - totals.discounts.reduce((sum, d) => sum + d.amount, 0),
      totals.grandTotal,
    );
  });

  it("shows only the total when nothing is taken off", () => {
    const line = { name: "Website", unitPrice: 150_000, quantity: 2 };
    const totals = totalsOf({ lines: [line], amount: 300_000 });
    assert.deepEqual(totalRows(totals, "id", "IDR"), [
      { label: "Total", amount: "Rp 300.000" },
    ]);
  });

  it("counts what is off for buying several periods", () => {
    const line = {
      name: "Website",
      listPrice: 100_000,
      unitPrice: 80_000,
      discountPercent: 20,
      quantity: 12,
    };
    assert.deepEqual(totalsOf({ lines: [line], amount: 960_000 }), {
      total: 1_200_000,
      discounts: [{ itemName: "Website", percent: 20, amount: 240_000 }],
      grandTotal: 960_000,
    });
    // An older invoice does not know the price before it.
    const older = { ...line, listPrice: null };
    assert.deepEqual(totalsOf({ lines: [older], amount: 960_000 }), {
      total: 960_000,
      discounts: [],
      grandTotal: 960_000,
    });
  });
});
