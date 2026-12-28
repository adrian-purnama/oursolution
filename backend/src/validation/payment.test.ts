import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseAdminInvoiceInDto,
  parseCheckoutInDto,
  parseCheckoutQuoteInDto,
} from "./payment";

const PRODUCT = "6b299484b8e1ad14e6e1b229";

describe("checkout items", () => {
  it("keeps which website a line pays for", () => {
    const body = { items: [{ productId: PRODUCT, quantity: 1, slot: 1 }] };
    assert.equal(parseCheckoutInDto(body).items[0].slot, 1);
    assert.equal(parseCheckoutQuoteInDto(body).items[0].slot, 1);
  });

  it("reads a missing website as the first", () => {
    const body = { items: [{ productId: PRODUCT, quantity: 1 }] };
    assert.equal(parseCheckoutInDto(body).items[0].slot, 0);
  });

  it("refuses an unknown website", () => {
    const body = { items: [{ productId: PRODUCT, quantity: 1, slot: -1 }] };
    assert.throws(() => parseCheckoutInDto(body), /Unknown website/);
  });
});

describe("an invoice an admin makes", () => {
  const work = { type: "custom", name: "Logo", unitPriceIdr: 500_000 };

  it("takes discounts on a line and on the total", () => {
    const parsed = parseAdminInvoiceInDto({
      lines: [{ ...work, discount: { kind: "percent", value: 10 } }],
      discount: { kind: "amount", value: 50_000 },
    });
    assert.deepEqual(parsed.lines[0]?.discount, { kind: "percent", value: 10 });
    assert.deepEqual(parsed.discount, { kind: "amount", value: 50_000 });
  });

  it("refuses a discount over 100 percent", () => {
    const discount = { kind: "percent", value: 101 };
    assert.throws(
      () => parseAdminInvoiceInDto({ lines: [{ ...work, discount }] }),
      /0 to 100/,
    );
  });

  it("keeps which website is billed, and none as not said", () => {
    const line = { type: "product", productId: PRODUCT };
    const { lines } = parseAdminInvoiceInDto({
      lines: [line, { ...line, slot: 1 }],
    });
    assert.deepEqual(
      lines.map((parsed) => parsed.type === "product" && parsed.slot),
      [null, 1],
    );
  });
});
