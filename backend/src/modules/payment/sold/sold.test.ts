import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Types } from "mongoose";
import type { PaymentItem } from "../../../models/payment/payment.interface";
import { afterPaidText } from "./index";
import { withNotes } from "../reviewNote";

function item(patch: Partial<PaymentItem>): PaymentItem {
  return {
    productId: null,
    name: "Website build",
    description: null,
    kind: "custom",
    unitPrice: 1_000,
    quantity: 1,
    durationDays: null,
    variantId: null,
    applyVariant: null,
    placement: null,
    amount: 1_000,
    periodIds: [],
    purchaseId: null,
    ...patch,
  };
}

const text = (...items: Partial<PaymentItem>[]) =>
  afterPaidText(items.map(item));

describe("what is said once paid", () => {
  const periodIds = [new Types.ObjectId()];

  it("never calls custom work active", () => {
    assert.equal(text({}), "");
  });

  it("says something else for each kind of thing bought", () => {
    assert.equal(
      text({}, { kind: "subscription", name: "n8n", periodIds }),
      "n8n is now active.",
    );
    assert.match(
      text({ kind: "subscription", slot: 0, periodIds }),
      /turned it on/,
    );
    const both = text(
      { kind: "domain", name: "kopi.com" },
      { kind: "email", name: "kopi.com" },
    );
    assert.match(both, /taking care of kopi\.com.*setting it up/);
    assert.doesNotMatch(both, /active/);
  });

  it("does not call active what was not granted", () => {
    assert.equal(text({ kind: "oneTime", name: "Workflow" }), "");
  });
});

describe("review notes", () => {
  it("keeps every note, each once", () => {
    const both = withNotes(withNotes(null, ["refund it"]), ["its email"]);
    assert.equal(both, "refund it\nits email");
    assert.equal(withNotes(both, ["refund it"]), both);
  });
});
