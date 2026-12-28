import { env } from "../../environment/env";
import { logger } from "../../logger/logger";

const logSource = "modules/payment/exchangeRate.ts";

/** European Central Bank rates, free and keyless; updated each working day. */
const RATE_URL = "https://api.frankfurter.dev/v1/latest?base=USD&symbols=IDR";
const FRESH_MS = 6 * 60 * 60_000;
const TIMEOUT_MS = 5_000;

type FetchLike = typeof fetch;

/** Said when a price abroad cannot be worked out. */
export const NO_DOLLAR_RATE =
  "Dollar prices are unavailable right now: try again later";

/** US cents for a price in rupiah: what a buyer abroad is shown. */
export function idrToUsdCents(priceIdr: number, rate: number): number {
  return Math.round((priceIdr / rate) * 100);
}

/**
 * Rupiah for a price in US cents, rounded up to the next Rp 100 so the
 * customer is never charged less than the dollar price. Pure; for tests.
 */
export function usdCentsToIdr(cents: number, rate: number): number {
  return Math.ceil((cents * rate) / 100 / 100) * 100;
}

/**
 * How many rupiah one US dollar is, for customers outside Indonesia: they
 * see dollar prices, and Midtrans charges the rupiah. USD_IDR_RATE fixes
 * it; otherwise the day's rate, kept for a few hours, and the last one
 * known when the source cannot be reached. Null when there is none.
 */
export class ExchangeRates {
  private cached: { rate: number; at: number } | null = null;

  constructor(
    private readonly fixed: number | null,
    private fetchImpl: FetchLike = fetch,
  ) {}

  /** Test seam: inject a fake fetch. */
  setFetch(fn: FetchLike): void {
    this.fetchImpl = fn;
  }

  async usdToIdr(now: number = Date.now()): Promise<number | null> {
    if (this.fixed) return this.fixed;
    if (this.cached && now - this.cached.at < FRESH_MS) return this.cached.rate;
    try {
      const res = await this.fetchImpl(RATE_URL, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as { rates?: { IDR?: unknown } };
      const rate = Number(body.rates?.IDR);
      if (!Number.isFinite(rate) || rate <= 0) {
        throw new Error("no IDR rate in the answer");
      }
      this.cached = { rate, at: now };
      return rate;
    } catch (error) {
      logger.warn(
        `Could not fetch the USD to IDR rate: ${error instanceof Error ? error.message : String(error)}`,
        logSource,
        "usdToIdr",
      );
      return this.cached?.rate ?? null;
    }
  }
}

export const exchangeRates = new ExchangeRates(env.usdIdrRate);
