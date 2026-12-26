import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Types } from "mongoose";
import type { DomainRenewal } from "../../models/domain/domain.interface";
import {
  parseChooseDomainInDto,
  parseDomainBoughtInDto,
  parseManualPrice,
} from "../../validation/domain";
import {
  isAvailabilityFresh,
  isPriceFresh,
  parseDomainSearch,
  renewalStep,
  sellingPrice,
  splitDomain,
  withMarkup,
} from "./domain.rules";
import { availabilityFrom, pricesFromCatalog } from "./hostinger.service";

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date("2026-12-25T03:00:00Z");
const inDays = (days: number) => new Date(NOW.getTime() + days * DAY);

describe("searching a domain", () => {
  it("reads a name, a domain or a pasted link", () => {
    assert.deepEqual(parseDomainSearch("Kopi Senja"), {
      label: "kopisenja",
      ending: null,
    });
    assert.deepEqual(
      parseDomainSearch("https://www.kopisenja.my.id/menu?a=1"),
      {
        label: "kopisenja",
        ending: "my.id",
      },
    );
  });

  it("refuses names no one can register", () => {
    for (const bad of [
      "",
      "ab",
      "-kopi",
      "kopi-",
      "kopi_senja",
      "xn--80ak6",
      "a.b.c.d",
      "kopi.",
    ]) {
      const parsed = parseDomainSearch(bad);
      assert.ok(parsed === null || bad === "kopi.", bad);
    }
  });

  it("splits a two-part ending whole", () => {
    assert.deepEqual(splitDomain("kopisenja.my.id"), {
      label: "kopisenja",
      ending: "my.id",
    });
  });
});

describe("Hostinger's answers", () => {
  const item = (name: string, price: number, first: number) => ({
    name,
    prices: [
      {
        currency: "IDR",
        price: price * 2,
        first_period_price: 1,
        period: 2,
        period_unit: "year",
      },
      {
        currency: "IDR",
        price,
        first_period_price: first,
        period: 1,
        period_unit: "year",
      },
    ],
  });

  it("lists the years that can be bought, never dearer than yearly", () => {
    const year = (period: number, price: number, first: number) => ({
      currency: "IDR",
      price,
      first_period_price: first,
      period,
      period_unit: "year",
    });
    const prices = pricesFromCatalog([
      {
        name: ".COM Domain",
        prices: [
          year(3, 62_970_000, 52_970_000),
          year(1, 20_990_000, 15_990_000),
          // Dearer than five single years: we would lose on it.
          year(5, 104_950_100, 1),
          { ...year(2, 1, 1), period_unit: "month" },
        ],
      },
    ]);
    assert.deepEqual(prices.get("com")?.periods, [
      { years: 1, firstIdr: 159_900 },
      { years: 3, firstIdr: 529_700 },
    ]);
  });

  it("takes the real yearly price, not the first-year offer or a transfer", () => {
    const prices = pricesFromCatalog([
      item(".STORE Domain", 95_690_000, 1_790_000),
      item(".MY.ID Domain", 2_990_000, 2_190_000),
      item(".STORE Domain Transfer", 100, 100),
    ]);
    assert.deepEqual(prices.get("store"), {
      yearlyIdr: 956_900,
      firstYearIdr: 17_900,
      periods: [
        { years: 1, firstIdr: 17_900 },
        { years: 2, firstIdr: 0 },
      ],
    });
    assert.deepEqual(prices.get("my.id"), {
      yearlyIdr: 29_900,
      firstYearIdr: 21_900,
      periods: [
        { years: 1, firstIdr: 21_900 },
        { years: 2, firstIdr: 0 },
      ],
    });
    assert.equal(prices.size, 2);
  });

  it("marks names that need documents", () => {
    assert.deepEqual(
      availabilityFrom([
        {
          domain: "Kopi.co.id",
          is_available: true,
          is_premium: false,
          restriction: "co_id_legal_documents",
        },
      ]),
      [
        {
          name: "kopi.co.id",
          available: true,
          premium: false,
          needsDocuments: true,
        },
      ],
    );
  });
});

describe("selling price", () => {
  it("adds the markup and rounds up to a thousand", () => {
    assert.equal(withMarkup(209_900, 20), 252_000);
    assert.equal(withMarkup(100_000, 10), 110_000);
    assert.equal(withMarkup(29_900, 0), 30_000);
  });

  it("prefers a price set by hand, and has none without a markup", () => {
    assert.equal(
      sellingPrice({ costIdr: 209_900, manualPriceIdr: 199_000 }, 20),
      199_000,
    );
    assert.equal(
      sellingPrice({ costIdr: 209_900, manualPriceIdr: null }, null),
      null,
    );
    assert.equal(
      sellingPrice({ costIdr: null, manualPriceIdr: null }, 20),
      null,
    );
  });
});

describe("saved answers", () => {
  it("keeps a price 30 days", () => {
    assert.equal(isPriceFresh({ pricedAt: inDays(-29.9) }, NOW), true);
    assert.equal(isPriceFresh({ pricedAt: inDays(-30) }, NOW), false);
  });

  it("asks again before paying, and sooner for taken names", () => {
    const hourOld = { checkedAt: inDays(-1 / 24), available: true };
    assert.equal(isAvailabilityFresh(hourOld, NOW, false), true);
    assert.equal(isAvailabilityFresh(hourOld, NOW, true), false);
    const taken = { checkedAt: inDays(-2), available: false };
    assert.equal(isAvailabilityFresh(taken, NOW, false), false);
  });
});

describe("renewals", () => {
  const renewal = (set: Partial<DomainRenewal> = {}): DomainRenewal => ({
    paymentId: new Types.ObjectId(),
    priceIdr: 252_000,
    years: 1,
    remindersSent: [],
    paidAt: null,
    warnedAt: null,
    ...set,
  });
  const step = (days: number, open: DomainRenewal | null) =>
    renewalStep({ expiresAt: inDays(days), renewal: open }, NOW);

  it("invoices 30 days before, and not sooner", () => {
    assert.deepEqual(step(31, null), { type: "none" });
    assert.deepEqual(step(30, null), { type: "invoice", covers: [] });
  });

  it("counts reminders already due as sent with a late invoice", () => {
    assert.deepEqual(step(6, null), { type: "invoice", covers: [14, 7] });
  });

  it("reminds at 14 and 7 days, once each", () => {
    assert.deepEqual(step(20, renewal()), { type: "none" });
    assert.deepEqual(step(14, renewal()), {
      type: "remind",
      day: 14,
      covers: [14],
    });
    assert.deepEqual(step(10, renewal({ remindersSent: [14] })), {
      type: "none",
    });
    assert.deepEqual(step(7, renewal({ remindersSent: [14] })), {
      type: "remind",
      day: 7,
      covers: [14, 7],
    });
  });

  it("sends one reminder after a long outage, not two", () => {
    assert.deepEqual(step(5, renewal()), {
      type: "remind",
      day: 7,
      covers: [14, 7],
    });
  });

  it("warns the team once when it is still unpaid", () => {
    const open = { remindersSent: [14, 7] };
    assert.deepEqual(step(3, renewal(open)), { type: "warn", paid: false });
    assert.deepEqual(step(2, renewal({ ...open, warnedAt: NOW })), {
      type: "none",
    });
  });

  it("expires an unpaid domain, never a paid one", () => {
    assert.deepEqual(step(0, renewal({ remindersSent: [14, 7] })), {
      type: "expire",
    });
    assert.deepEqual(step(-2, null), { type: "expire" });
    assert.deepEqual(step(-1, renewal({ paidAt: NOW })), {
      type: "warn",
      paid: true,
    });
    assert.deepEqual(step(-1, renewal({ paidAt: NOW, warnedAt: NOW })), {
      type: "none",
    });
  });
});

describe("what is typed about a domain", () => {
  const owner = {
    fullName: "Sari Dewi",
    email: "Sari@Example.com",
    phone: "0812 3456 7890",
    address: "Jl. Melati 5",
    city: "Bandung",
    province: "Jawa Barat",
    postalCode: "40111",
    country: "id",
  };

  it("cleans the owner's details", () => {
    const parsed = parseChooseDomainInDto({ name: "KopiSenja.com", owner });
    assert.equal(parsed.name, "kopisenja.com");
    assert.equal(parsed.owner?.phone, "+6281234567890");
    assert.equal(parsed.owner?.country, "ID");
    assert.throws(() => parseChooseDomainInDto({ name: "kopisenja", owner }));
    assert.throws(() =>
      parseChooseDomainInDto({
        name: "kopisenja.com",
        owner: { ...owner, city: "" },
      }),
    );
  });

  it("needs an expiry date ahead and a price that is not free", () => {
    const bought = parseDomainBoughtInDto(
      { expiresAt: "2027-12-25", costIdr: 159_900 },
      NOW,
    );
    assert.equal(bought.expiresAt.toISOString(), "2027-12-25T00:00:00.000Z");
    assert.throws(() =>
      parseDomainBoughtInDto({ expiresAt: "2026-12-01", costIdr: 1 }, NOW),
    );
    assert.throws(() =>
      parseDomainBoughtInDto({ expiresAt: "2999-01-01", costIdr: 1 }, NOW),
    );
    assert.throws(() =>
      parseDomainBoughtInDto({ expiresAt: "soon", costIdr: 1 }, NOW),
    );
    assert.throws(() => parseManualPrice({ manualPriceIdr: 0 }));
    assert.equal(parseManualPrice({ manualPriceIdr: null }), null);
  });
});
