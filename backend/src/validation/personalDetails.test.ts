import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizeFullName, normalizePhone } from "./personalDetails";

describe("normalizePhone", () => {
  it("keeps an E.164 number, dropping spaces, dashes, dots and brackets", () => {
    assert.equal(normalizePhone("+62 812-3456-7890"), "+6281234567890");
    assert.equal(normalizePhone("+1 (415) 555.2671"), "+14155552671");
    assert.equal(normalizePhone("+44 20 7946 0958"), "+442079460958");
  });

  it("reads an Indonesian 08… number as +62", () => {
    assert.equal(normalizePhone("0812 3456 7890"), "+6281234567890");
  });

  it("reads a 00 international prefix as +", () => {
    assert.equal(normalizePhone("0062 812 3456 7890"), "+6281234567890");
  });

  it("refuses anything that is not a plausible number", () => {
    for (const bad of [
      "",
      "   ",
      "abc",
      "+0812345678",
      "+62",
      "812345",
      "+6281234567890123",
      "+62 812 3456 7890 ext 2",
      "+62+812345678",
      12345678,
      null,
      undefined,
    ]) {
      assert.equal(normalizePhone(bad), null, String(bad));
    }
  });
});

describe("normalizeFullName", () => {
  it("trims and collapses spaces", () => {
    assert.equal(normalizeFullName("  Siti   Nurhaliza "), "Siti Nurhaliza");
  });

  it("allows one-word names and letters from any language", () => {
    assert.equal(normalizeFullName("Sukarno"), "Sukarno");
    assert.equal(normalizeFullName("José O'Neil-Ng"), "José O'Neil-Ng");
  });

  it("refuses empty, too long, control characters and non-strings", () => {
    assert.equal(normalizeFullName(""), null);
    assert.equal(normalizeFullName("   "), null);
    assert.equal(normalizeFullName("A"), null);
    assert.equal(normalizeFullName("x".repeat(101)), null);
    assert.equal(normalizeFullName("Bad\u0000Name"), null);
    assert.equal(normalizeFullName("Line\nBreak"), null);
    assert.equal(normalizeFullName(42), null);
  });
});
