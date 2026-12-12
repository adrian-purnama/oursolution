import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Types } from "mongoose";
import {
  afterFailure,
  chargeAtOf,
  CHARGE_LEAD_DAYS,
  decide,
  failureNotice,
  MAX_ATTEMPTS,
  renewalStateOf,
} from "./autoRenewal.rules";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date("2026-12-10T00:00:00Z");
const inDays = (days: number) => new Date(now.getTime() + days * DAY);

describe("decide", () => {
  it("waits until the lead time before the end", () => {
    assert.deepEqual(
      decide({ paidUntil: inDays(10), now, renewalOpen: false, periodDays: 30 }),
      { kind: "wait", until: inDays(10 - CHARGE_LEAD_DAYS) },
    );
  });

  it("charges once inside the lead time", () => {
    assert.deepEqual(
      decide({ paidUntil: inDays(3), now, renewalOpen: false, periodDays: 30 }),
      { kind: "charge" },
    );
    assert.deepEqual(
      decide({ paidUntil: inDays(0.5), now, renewalOpen: false, periodDays: 30 }),
      { kind: "charge" },
    );
  });

  it("lapses when the subscription is not running", () => {
    const d = decide({ paidUntil: undefined, now, renewalOpen: false, periodDays: 30 });
    assert.equal(d.kind, "lapse");
  });

  it("waits a day when the time has no end", () => {
    assert.deepEqual(decide({ paidUntil: null, now, renewalOpen: false, periodDays: 30 }), {
      kind: "wait",
      until: inDays(1),
    });
  });

  it("waits for a renewal payment still being confirmed", () => {
    const d = decide({ paidUntil: inDays(2), now, renewalOpen: true, periodDays: 30 });
    assert.ok(d.kind === "settling" && d.until > now);
  });
});

describe("renewalStateOf", () => {
  const item = (granted: boolean) => ({
    periodIds: granted ? [new Types.ObjectId()] : [],
  });

  it("keeps a paid renewal open until its time was added", () => {
    assert.equal(
      renewalStateOf({ status: "paid", items: [item(false)] }),
      "open",
    );
    assert.equal(renewalStateOf({ status: "paid", items: [item(true)] }), "paid");
  });

  it("is failed only when nothing was charged", () => {
    const items = [item(false)];
    assert.equal(renewalStateOf({ status: "pending", items }), "open");
    assert.equal(renewalStateOf({ status: "failed", items }), "failed");
    assert.equal(renewalStateOf({ status: "expired", items }), "failed");
    assert.equal(renewalStateOf({ status: "refunded", items }), "paid");
  });
});

describe("short periods", () => {
  it("fits every try before the end", () => {
    for (const periodDays of [1, 2, 3, 7, 30]) {
      let at = chargeAtOf(inDays(periodDays), periodDays);
      assert.ok(at > now, "a fresh period is not charged at once");
      for (let failures = 0; failures < MAX_ATTEMPTS - 1; failures += 1) {
        at = afterFailure(failures, at, periodDays).nextAttemptAt!;
      }
      assert.ok(at < inDays(periodDays), `${periodDays} days`);
    }
  });
});

describe("afterFailure", () => {
  it("retries a day later until the last attempt", () => {
    assert.deepEqual(afterFailure(0, now, 30), {
      status: "active",
      failures: 1,
      nextAttemptAt: inDays(1),
    });
    assert.deepEqual(afterFailure(MAX_ATTEMPTS - 2, now, 30), {
      status: "active",
      failures: MAX_ATTEMPTS - 1,
      nextAttemptAt: inDays(1),
    });
  });

  it("fails after the last attempt", () => {
    assert.deepEqual(afterFailure(MAX_ATTEMPTS - 1, now, 30), {
      status: "failed",
      failures: MAX_ATTEMPTS,
      nextAttemptAt: null,
    });
  });
});

describe("failureNotice", () => {
  it("says a retry follows on the first failure", () => {
    const text = failureNotice("n8n hosting", { final: false });
    assert.match(text.title, /n8n hosting/);
    assert.match(text.body, /try again/i);
  });

  it("says auto-renewal stopped after the last", () => {
    const text = failureNotice("n8n hosting", { final: true });
    assert.match(text.body, /turned off/i);
  });
});
