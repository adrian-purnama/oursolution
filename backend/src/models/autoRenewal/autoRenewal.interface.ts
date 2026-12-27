import { Types } from "mongoose";

/**
 * - active: renewals are charged to the saved card.
 * - off: the user or an admin turned it off.
 * - failed: the last renewal could not be charged after every retry.
 */
export const AUTO_RENEWAL_STATUSES = ["active", "off", "failed"] as const;
export type AutoRenewalStatus = (typeof AUTO_RENEWAL_STATUSES)[number];

/**
 * Why the last renewal did not go through, so it can be said in the user's
 * language; `lastFailure` is the raw reason, for admins.
 * - card: the saved card could not be charged.
 * - noCard: there was no saved card.
 * - product: it cannot be bought now, e.g. it or its variant is gone.
 * - ended: the time ended before a renewal was tried.
 */
export const AUTO_RENEWAL_FAILURE_KINDS = [
  "card",
  "noCard",
  "product",
  "ended",
] as const;
export type AutoRenewalFailureKind =
  (typeof AUTO_RENEWAL_FAILURE_KINDS)[number];

/**
 * A user's subscription product that renews itself on their saved card: one
 * per user and product, and per website for website products. Each renewal is a `Payment` with source "renewal"
 * that adds `quantity` periods of `variantId` after the user's last one.
 */
export interface AutoRenewalInterface {
  userId: Types.ObjectId;
  productId: Types.ObjectId;
  /** Which of the user's websites renews (see utils/slot); 0 otherwise. */
  slot?: number;
  status: AutoRenewalStatus;
  /** The variant the next renewal buys; null is the one the user is on. */
  variantId: string | null;
  /**
   * Periods the next renewal buys: those of the plan it was bought with,
   * else 1 (also when missing).
   */
  quantity?: number;
  /** When the scheduler next looks at it; null while not active. */
  nextAttemptAt: Date | null;
  /** Failed charges for the period being renewed now. */
  failures: number;
  lastFailure: string | null;
  lastFailureKind: AutoRenewalFailureKind | null;
  lastAttemptAt: Date | null;
  /** The last renewal payment whose outcome was counted here. */
  lastPaymentId: Types.ObjectId | null;
  /** Held while charging so two sweeps never charge twice. */
  claimedAt: Date | null;
  /** Who turned it off, when it is off. */
  turnedOffBy: "user" | "admin" | null;
  createdAt?: Date;
  updatedAt?: Date;
}
