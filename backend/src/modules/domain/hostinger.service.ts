import { env } from "../../environment/env";
import { logger } from "../../logger/logger";
import { UserError } from "../../utils/userError";
import { normalizeEnding } from "./domain.rules";

const SOURCE = "modules/domain/hostinger.service.ts";
const API = "https://developers.hostinger.com/api";
const TIMEOUT_MS = 20_000;
/** The price list is one large answer for every ending: kept an hour. */
const CATALOG_TTL_MS = 60 * 60_000;

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** How long an ending can be bought for at once. */
export interface EndingPeriod {
  years: number;
  /** What buying it costs, with the first year's offer. */
  firstIdr: number;
}

/** What a year of an ending costs, in rupiah. */
export interface EndingPrice {
  /** The normal price, which every renewal costs. */
  yearlyIdr: number;
  firstYearIdr: number;
  /** Shortest first. Not every number: .com has no 4 years. */
  periods: EndingPeriod[];
}

export interface NameAvailability {
  name: string;
  available: boolean;
  premium: boolean;
  needsDocuments: boolean;
}

/** Hostinger's amounts are in hundredths of a rupiah. */
function rupiah(value: unknown): number | null {
  return typeof value === "number" && value > 0
    ? Math.round(value / 100)
    : null;
}

/** One year's prices by ending, out of Hostinger's catalog. */
export function pricesFromCatalog(catalog: unknown): Map<string, EndingPrice> {
  const prices = new Map<string, EndingPrice>();
  for (const item of Array.isArray(catalog) ? catalog.filter(isRecord) : []) {
    // ".MY.ID Domain"; ".MY.ID Domain Transfer" is something else.
    const match = /^\.?(\S+) Domain$/i.exec(String(item.name ?? "").trim());
    const ending = match?.[1] ? normalizeEnding(match[1]) : null;
    if (!ending || !Array.isArray(item.prices)) continue;
    const periods = item.prices.filter(isRecord).flatMap((price) => {
      const priceIdr = rupiah(price.price);
      return priceIdr &&
        typeof price.period === "number" &&
        price.period_unit === "year" &&
        price.currency === "IDR"
        ? [
            {
              years: price.period,
              priceIdr,
              firstIdr: rupiah(price.first_period_price) ?? priceIdr,
            },
          ]
        : [];
    });
    const year = periods.find(({ years }) => years === 1);
    if (!year) continue;
    prices.set(ending, {
      yearlyIdr: year.priceIdr,
      firstYearIdr: year.firstIdr,
      periods: periods
        // We sell each year at the yearly price: never where that is less.
        .filter(({ years, priceIdr }) => priceIdr <= year.priceIdr * years)
        .map(({ years, firstIdr }) => ({ years, firstIdr }))
        .sort((a, b) => a.years - b.years),
    });
  }
  return prices;
}

export function availabilityFrom(answer: unknown): NameAvailability[] {
  return (Array.isArray(answer) ? answer.filter(isRecord) : []).flatMap(
    (item) =>
      typeof item.domain === "string"
        ? [
            {
              name: item.domain.toLowerCase(),
              available: item.is_available === true,
              premium: item.is_premium === true,
              needsDocuments: Boolean(item.restriction),
            },
          ]
        : [],
  );
}

/** Thrown when Hostinger cannot be asked: the customer can try again. */
export class HostingerUnavailableError extends UserError {
  constructor() {
    super("We can't check domains right now. Try again in a minute", 503);
  }
}

/**
 * Asks Hostinger which names are free and what they cost. It never buys
 * anything: the team does that in Hostinger itself.
 */
export class HostingerService {
  private catalog: { prices: Map<string, EndingPrice>; at: number } | null =
    null;

  get configured(): boolean {
    return Boolean(env.hostingerApiKey);
  }

  private async request(
    method: "GET" | "POST",
    path: string,
    payload?: Json,
  ): Promise<unknown> {
    if (!env.hostingerApiKey) {
      logger.warn(
        "HOSTINGER_API_KEY is not set in the backend .env",
        SOURCE,
        "request",
      );
      throw new HostingerUnavailableError();
    }
    try {
      const response = await fetch(`${API}${path}`, {
        method,
        headers: {
          authorization: `Bearer ${env.hostingerApiKey}`,
          accept: "application/json",
          "content-type": "application/json",
        },
        body: payload ? JSON.stringify(payload) : undefined,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`answered ${response.status}`);
      return await response.json();
    } catch (error) {
      logger.error(
        `Hostinger ${method} ${path} failed: ${error instanceof Error ? error.message : String(error)}`,
        SOURCE,
        "request",
      );
      throw new HostingerUnavailableError();
    }
  }

  /** Whether `label` is free with each of these endings. */
  async availability(
    label: string,
    endings: string[],
  ): Promise<NameAvailability[]> {
    return availabilityFrom(
      await this.request("POST", "/domains/v1/availability", {
        domain: label,
        tlds: endings,
        with_alternatives: false,
      }),
    );
  }

  /** What a year of each ending costs. */
  async prices(): Promise<Map<string, EndingPrice>> {
    if (this.catalog && Date.now() - this.catalog.at < CATALOG_TTL_MS) {
      return this.catalog.prices;
    }
    const prices = pricesFromCatalog(
      await this.request("GET", "/billing/v1/catalog?category=DOMAIN"),
    );
    if (prices.size === 0) {
      logger.error(
        "Hostinger's price list has no rupiah prices",
        SOURCE,
        "prices",
      );
      throw new HostingerUnavailableError();
    }
    this.catalog = { prices, at: Date.now() };
    return prices;
  }
}

export const hostingerService = new HostingerService();
