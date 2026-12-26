import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ADDRESS_COOLDOWN_MS,
  addressProblem,
  matchesSubdomain,
  nextAddressChange,
  normalizeAddress,
} from "./websiteAddress";

describe("addressProblem", () => {
  it("accepts ordinary names", () => {
    for (const name of ["kopisenja", "kopi-senja", "abc", "toko24", "9lives"]) {
      assert.equal(addressProblem(name), null, name);
    }
  });

  it("says what is wrong", () => {
    assert.equal(addressProblem(""), "tooShort");
    assert.equal(addressProblem("ab"), "tooShort");
    assert.equal(addressProblem("a".repeat(41)), "tooLong");
    for (const name of [
      "-kopi",
      "kopi-",
      "kopi.senja",
      "kopi senja",
      "kopi_senja",
      "kopí",
      "xn--kop-1ma",
    ]) {
      assert.equal(addressProblem(name), "invalid", name);
    }
    for (const name of ["www", "admin", "api", "web-jane", "oursolution"]) {
      assert.equal(addressProblem(name), "reserved", name);
    }
  });

  it("is given names without capitals or spaces around", () => {
    assert.equal(normalizeAddress("  KopiSenja "), "kopisenja");
  });
});

describe("matchesSubdomain", () => {
  it("matches what a product could give a customer", () => {
    assert.ok(matchesSubdomain("n8n-${USERNAME}", "n8n-jo"));
    assert.ok(matchesSubdomain("${USERNAME}-chat", "jo-chat"));
    assert.ok(!matchesSubdomain("n8n-${USERNAME}", "n8njo"));
    assert.ok(!matchesSubdomain("n8n-${USERNAME}", "my-n8n-jo"));
  });

  it("does not match everything for a bare variable", () => {
    assert.ok(!matchesSubdomain("${ADDRESS}", "kopisenja"));
    assert.ok(!matchesSubdomain("${USERNAME}", "kopisenja"));
  });
});

describe("nextAddressChange", () => {
  const now = new Date("2026-12-25T10:00:00Z");
  it("waits a day after a change", () => {
    assert.equal(nextAddressChange(null, now), null);
    const changed = new Date(now.getTime() - ADDRESS_COOLDOWN_MS + 1000);
    assert.equal(
      nextAddressChange(changed, now)?.getTime(),
      now.getTime() + 1000,
    );
    assert.equal(
      nextAddressChange(new Date(now.getTime() - ADDRESS_COOLDOWN_MS), now),
      null,
    );
  });
});
