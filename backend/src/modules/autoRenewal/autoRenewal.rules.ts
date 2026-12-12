/**
 * When an auto-renewal charges, and what follows a failed charge. Pure, so
 * the scheduler's choices can be tested without a database or a clock.
 */

import type {
  PaymentItem,
  PaymentStatus,
} from "../../models/payment/payment.interface";

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

/** A renewal is charged this many days before the paid time ends. */
export const CHARGE_LEAD_DAYS = 3;
/** Charges tried for one renewal, a day apart, before it fails. */
export const MAX_ATTEMPTS = 3;
/** How long to wait on a renewal payment the provider has not settled. */
const PENDING_RECHECK_MS = HOUR_MS;

/**
 * How long before the end to charge, and between tries. A product sold for
 * a few days at a time is charged in the second half of its period, so a
 * paid renewal always ends the wait and is never followed by another.
 */
export function chargeTiming(periodDays: number | null): {
  leadMs: number;
  retryGapMs: number;
} {
  const leadDays =
    periodDays === null
      ? CHARGE_LEAD_DAYS
      : Math.min(CHARGE_LEAD_DAYS, periodDays / 2);
  return {
    leadMs: leadDays * DAY_MS,
    retryGapMs: (leadDays * DAY_MS) / MAX_ATTEMPTS,
  };
}

/** When the card is charged for the time after `paidUntil`. */
export function chargeAtOf(paidUntil: Date, periodDays: number | null): Date {
  return new Date(paidUntil.getTime() - chargeTiming(periodDays).leadMs);
}

/**
 * How a renewal payment stands.
 * - open: the money may be taken or on its way, so nothing else is charged.
 *   This includes a paid one whose time was not added yet.
 * - paid: the time was added.
 * - failed: nothing was charged.
 */
export type RenewalState = "open" | "paid" | "failed";

export function renewalStateOf(payment: {
  status: PaymentStatus;
  items: Pick<PaymentItem, "periodIds">[];
}): RenewalState {
  switch (payment.status) {
    case "pending":
      return "open";
    case "paid":
      return payment.items.some((item) => item.periodIds.length > 0)
        ? "paid"
        : "open";
    case "refunded":
      return "paid";
    default:
      return "failed";
  }
}

export type RenewalDecision =
  /** The last renewal is not settled: look again soon. */
  | { kind: "settling"; until: Date }
  /** Paid far enough ahead. */
  | { kind: "wait"; until: Date }
  | { kind: "charge" }
  /** Nothing left to renew: the subscription already ended. */
  | { kind: "lapse"; reason: string };

/**
 * What to do with an active auto-renewal now.
 * - `paidUntil`: when the last period the user has ends, null when it never
 *   does, undefined when they have none.
 * - `renewalOpen`: its last renewal payment is not settled.
 * - `periodDays`: how long the period to buy lasts, null when unknown.
 */
export function decide(input: {
  paidUntil: Date | null | undefined;
  now: Date;
  renewalOpen: boolean;
  periodDays: number | null;
}): RenewalDecision {
  const { paidUntil, now, renewalOpen, periodDays } = input;
  if (renewalOpen) {
    return {
      kind: "settling",
      until: new Date(now.getTime() + PENDING_RECHECK_MS),
    };
  }
  if (paidUntil === undefined) {
    return { kind: "lapse", reason: "The subscription ended before it could renew" };
  }
  if (paidUntil === null) {
    return { kind: "wait", until: new Date(now.getTime() + DAY_MS) };
  }
  const chargeAt = chargeAtOf(paidUntil, periodDays);
  return now < chargeAt ? { kind: "wait", until: chargeAt } : { kind: "charge" };
}

/**
 * An auto-renewal after a charge at `chargedAt` failed, as it did `failures`
 * times before.
 */
export function afterFailure(
  failures: number,
  chargedAt: Date,
  periodDays: number | null,
):
  | { status: "active"; failures: number; nextAttemptAt: Date }
  | { status: "failed"; failures: number; nextAttemptAt: null } {
  const next = failures + 1;
  return next >= MAX_ATTEMPTS
    ? { status: "failed", failures: next, nextAttemptAt: null }
    : {
        status: "active",
        failures: next,
        nextAttemptAt: new Date(
          chargedAt.getTime() + chargeTiming(periodDays).retryGapMs,
        ),
      };
}

/** What the user is told when a renewal could not be charged. */
export function failureNotice(
  productName: string,
  opts: { final: boolean },
): { title: string; body: string } {
  return opts.final
    ? {
        title: `${productName} could not renew`,
        body: `We could not charge your saved card to renew ${productName}, so auto-renewal is turned off. Pay by hand before your time ends to keep the service running.`,
      }
    : {
        title: `${productName}: renewal payment failed`,
        body: `We could not charge your saved card to renew ${productName}. We will try again soon. To avoid a gap, pay now or use another card.`,
      };
}

/** What the user is told when their time ended before it could renew. */
export function endedNotice(productName: string): {
  title: string;
  body: string;
} {
  return {
    title: `${productName} ended without renewing`,
    body: `Your ${productName} subscription ended before we could renew it, so auto-renewal stopped and nothing was charged. Buy it again to start it.`,
  };
}
