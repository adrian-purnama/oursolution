import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ExchangeRates } from "./exchangeRate";

const HOUR = 60 * 60_000;

function answering(...answers: (number | "down")[]) {
  let calls = 0;
  const fetchImpl = (async () => {
    const answer = answers[Math.min(calls, answers.length - 1)];
    calls += 1;
    if (answer === "down") throw new Error("offline");
    return new Response(JSON.stringify({ rates: { IDR: answer } }));
  }) as typeof fetch;
  return { fetchImpl, calls: () => calls };
}

describe("USD to IDR rate", () => {
  it("uses the fixed rate without asking", async () => {
    const source = answering(17_000);
    const rates = new ExchangeRates(16_500, source.fetchImpl);
    assert.equal(await rates.usdToIdr(), 16_500);
    assert.equal(source.calls(), 0);
  });

  it("keeps the day's rate for a few hours", async () => {
    const source = answering(16_000, 16_200);
    const rates = new ExchangeRates(null, source.fetchImpl);
    assert.equal(await rates.usdToIdr(0), 16_000);
    assert.equal(await rates.usdToIdr(HOUR), 16_000);
    assert.equal(source.calls(), 1);
    assert.equal(await rates.usdToIdr(7 * HOUR), 16_200);
  });

  it("falls back to the last rate, and is null with none", async () => {
    const down = new ExchangeRates(null, answering("down").fetchImpl);
    assert.equal(await down.usdToIdr(0), null);

    const flaky = new ExchangeRates(null, answering(16_000, "down").fetchImpl);
    assert.equal(await flaky.usdToIdr(0), 16_000);
    assert.equal(await flaky.usdToIdr(7 * HOUR), 16_000);
  });
});
