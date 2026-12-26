import type { DomainRenewal } from "../../models/domain/domain.interface";

const DAY_MS = 24 * 60 * 60 * 1000;

/** How long a saved price is used before Hostinger is asked again. */
export const PRICE_TTL_MS = 30 * DAY_MS;
/** A taken name may be let go: asked again sooner. */
export const TAKEN_TTL_MS = DAY_MS;
/** Before money changes hands, "free" must be no older than this. */
export const FRESH_MS = 5 * 60_000;

/** Prices are rounded up to this many rupiah. */
const ROUND_TO_IDR = 1000;
export const MAX_MARKUP_PERCENT = 500;

/** The renewal invoice goes out this many days before a domain expires. */
export const RENEWAL_INVOICE_DAYS = 30;
/** Reminders for an unpaid renewal, days before. */
export const RENEWAL_REMINDER_DAYS = [14, 7] as const;

/** When to bill for more time, in days before the end. */
export interface RenewalDays {
  invoice: number;
  reminders: readonly number[];
}
const YEARLY: RenewalDays = {
  invoice: RENEWAL_INVOICE_DAYS,
  reminders: RENEWAL_REMINDER_DAYS,
};

/** The team hears about a renewal that is still open, days before. */
export const RENEWAL_WARNING_DAYS = 3;

const LABEL = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;
const MIN_LABEL = 3;
const MAX_LABEL = 63;

/** "my.id" of ".My.ID ": as endings are kept. Null when it cannot be one. */
export function normalizeEnding(raw: string): string | null {
  const ending = raw.trim().toLowerCase().replace(/^\.+/, "");
  const parts = ending.split(".");
  return parts.length <= 2 && parts.every((part) => LABEL.test(part))
    ? ending
    : null;
}

/**
 * What someone typed, as a name to search: "Kopi Senja" is "kopisenja" with
 * any ending, "https://www.kopisenja.com/menu" is that one. Null when no
 * domain can be called that.
 */
export function parseDomainSearch(
  raw: string,
): { label: string; ending: string | null } | null {
  const host = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[/?#].*$/, "")
    .replace(/\s+/g, "")
    .replace(/^www\./, "")
    .replace(/\.+$/, "");
  const dot = host.indexOf(".");
  const label = dot === -1 ? host : host.slice(0, dot);
  if (label.length < MIN_LABEL || label.length > MAX_LABEL) return null;
  // "xn--…" shows as other letters in a browser: a look-alike of any name.
  if (!LABEL.test(label) || label.slice(2, 4) === "--") return null;
  if (dot === -1) return { label, ending: null };
  const ending = normalizeEnding(host.slice(dot + 1));
  return ending ? { label, ending } : null;
}

/** "kopisenja.my.id" as its name and ending. */
export function splitDomain(name: string): { label: string; ending: string } {
  const dot = name.indexOf(".");
  return { label: name.slice(0, dot), ending: name.slice(dot + 1) };
}

/** A price by the markup: rounded up to the nearest thousand rupiah. */
export function withMarkup(costIdr: number, markupPercent: number): number {
  return (
    Math.ceil((costIdr * (100 + markupPercent)) / 100 / ROUND_TO_IDR) *
    ROUND_TO_IDR
  );
}

/**
 * What a domain sells for a year: the price an admin set, else its real
 * yearly cost (never the first-year offer) with the markup. Null when
 * neither is known.
 */
export function sellingPrice(
  price: { costIdr: number | null; manualPriceIdr: number | null },
  markupPercent: number | null,
): number | null {
  if (price.manualPriceIdr !== null) return price.manualPriceIdr;
  if (price.costIdr === null || markupPercent === null) return null;
  return withMarkup(price.costIdr, markupPercent);
}

/** Whether a saved cost still counts. */
export function isPriceFresh(saved: { pricedAt: Date }, now: Date): boolean {
  return now.getTime() - saved.pricedAt.getTime() < PRICE_TTL_MS;
}

/**
 * Whether a saved "free" or "taken" still counts. For a search a free name
 * counts as long as its price; before paying it must be `fresh`.
 */
export function isAvailabilityFresh(
  saved: { checkedAt: Date; available: boolean },
  now: Date,
  fresh: boolean,
): boolean {
  const age = now.getTime() - saved.checkedAt.getTime();
  if (fresh) return age < FRESH_MS;
  return age < (saved.available ? PRICE_TTL_MS : TAKEN_TTL_MS);
}

/** Whole days until `date`, rounded up; 0 or less once it has passed. */
export function daysUntil(date: Date, now: Date): number {
  return Math.ceil((date.getTime() - now.getTime()) / DAY_MS);
}

/** What is due for an active domain's renewal now. */
export type RenewalStep =
  | { type: "none" }
  /** Send the invoice; reminders already due are covered by it. */
  | { type: "invoice"; covers: number[] }
  | { type: "remind"; day: number; covers: number[] }
  /** Tell the team: unpaid, or paid but not renewed at Hostinger yet. */
  | { type: "warn"; paid: boolean }
  | { type: "expire" };

/** One thing at a time; the next sweep does the next. */
export function renewalStep(
  domain: { expiresAt: Date; renewal: DomainRenewal | null },
  now: Date,
  when: RenewalDays = YEARLY,
): RenewalStep {
  const { expiresAt, renewal } = domain;
  const days = daysUntil(expiresAt, now);
  if (days > when.invoice) return { type: "none" };
  const warn = days <= RENEWAL_WARNING_DAYS && !renewal?.warnedAt;

  // The money is in: the website stays, and the team must renew.
  if (renewal?.paidAt) {
    return warn ? { type: "warn", paid: true } : { type: "none" };
  }
  if (expiresAt <= now) return { type: "expire" };

  const due = when.reminders.filter((day) => days <= day);
  if (!renewal) return { type: "invoice", covers: due };
  const unsent = due.filter((day) => !renewal.remindersSent.includes(day));
  if (unsent.length > 0) {
    return { type: "remind", day: Math.min(...unsent), covers: due };
  }
  return warn ? { type: "warn", paid: false } : { type: "none" };
}
