import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  MAX_SLOTS,
  firstFreeSlot,
  parseSlot,
  siteNameOf,
  slotFilter,
  slotOf,
} from "./slot";

describe("slots", () => {
  it("reads a missing slot as the first", () => {
    assert.equal(slotOf(undefined), 0);
    assert.equal(slotOf(null), 0);
    assert.equal(slotOf(3), 3);
  });

  it("matches records without a slot only for the first", () => {
    assert.deepEqual(slotFilter(0), { slot: { $in: [0, null] } });
    assert.deepEqual(slotFilter(2), { slot: 2 });
  });

  it("parses a slot from a request", () => {
    assert.equal(parseSlot(undefined), 0);
    assert.equal(parseSlot(""), 0);
    assert.equal(parseSlot("2"), 2);
    assert.equal(parseSlot(4), 4);
    for (const bad of [-1, 1.5, "x", "100", 100, {}, true]) {
      assert.throws(() => parseSlot(bad), /Unknown website/);
    }
  });

  it("names the first website after the user and numbers the rest", () => {
    assert.equal(siteNameOf("jo", 0), "jo");
    assert.equal(siteNameOf("jo", 1), "jo-2");
    assert.equal(siteNameOf("jo2", 1), "jo2-2");
  });

  it("finds the lowest free slot, reusing a gap a deleted draft left", () => {
    assert.equal(firstFreeSlot([]), 0);
    assert.equal(firstFreeSlot([0, 1]), 2);
    assert.equal(firstFreeSlot([0, 2, 3]), 1);
    assert.equal(firstFreeSlot([1]), 0);
    assert.equal(
      firstFreeSlot(Array.from({ length: MAX_SLOTS }, (_, slot) => slot)),
      null,
    );
  });
});
