import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseAutoRenewalPatchInDto,
  parseAutoRenewalStatus,
} from "./autoRenewal";

describe("parseAutoRenewalPatchInDto", () => {
  it("reads the fields given", () => {
    assert.deepEqual(parseAutoRenewalPatchInDto({ active: false }), {
      active: false,
    });
    assert.deepEqual(parseAutoRenewalPatchInDto({ variantId: "pro" }), {
      variantId: "pro",
    });
    assert.deepEqual(parseAutoRenewalPatchInDto({ variantId: null }), {
      variantId: null,
    });
  });

  it("refuses nothing to change, or a bad value", () => {
    assert.throws(() => parseAutoRenewalPatchInDto({}), /Nothing to change/);
    assert.throws(() => parseAutoRenewalPatchInDto({ active: "yes" }));
    assert.throws(() => parseAutoRenewalPatchInDto({ variantId: "a b" }));
  });
});

describe("parseAutoRenewalStatus", () => {
  it("keeps a known status only", () => {
    assert.equal(parseAutoRenewalStatus("failed"), "failed");
    assert.equal(parseAutoRenewalStatus("nope"), null);
  });
});
