import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseCheckoutInDto, parseCheckoutQuoteInDto } from "./payment";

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
