import type {
  AutoRenewalFailureKind,
  AutoRenewalStatus,
} from "../models/autoRenewal/autoRenewal.interface";
import type { PaymentCurrency } from "../models/payment/payment.interface";

/** The user's saved card, as shown: never the token. */
export interface SavedCardOutDto {
  /** e.g. "481111-1114". */
  maskedCard: string | null;
  expiresAt: string | null;
}

/** One product that renews on the saved card. */
export interface AutoRenewalOutDto {
  id: string;
  productId: string;
  /** Which of the user's websites; 0 for every other product. */
  slot: number;
  /** Null when the product is gone. */
  productName: string | null;
  status: AutoRenewalStatus;
  /** The variant the next renewal buys; null keeps the one the user is on. */
  variantId: string | null;
  variantName: string | null;
  /** Periods bought at once, when that still costs less; else one. */
  quantity: number;
  /**
   * When the scheduler next looks at it, which is not always a charge: see
   * `SubscriptionRenewalOutDto.chargeAt`. Null when not active.
   */
  nextAttemptAt: string | null;
  failures: number;
  /** The provider's own words: for admins. */
  lastFailure: string | null;
  lastFailureKind: AutoRenewalFailureKind | null;
  lastAttemptAt: string | null;
  turnedOffBy: "user" | "admin" | null;
}

/** A subscription the user has now, and how it renews. */
export interface SubscriptionRenewalOutDto {
  productId: string;
  /** Which of the user's websites; 0 for every other product. */
  slot: number;
  /** Website products: the website, by slot and name; else null. */
  site: { slot: number; name: string } | null;
  name: string;
  /** When the paid time ends; null when it never does. */
  paidUntil: string | null;
  /** Null: never turned on. */
  renewal: AutoRenewalOutDto | null;
  /**
   * When the card is charged, or would be if it were turned on. May be in
   * the past: then within minutes. Null when the time never ends.
   */
  chargeAt: string | null;
  /** The last charge is being confirmed: nothing else is charged meanwhile. */
  confirming: boolean;
  /** What the next renewal costs today; null when it cannot be bought. */
  price: {
    /** Whole rupiah, or US cents. */
    amount: number;
    currency: PaymentCurrency;
    /** Periods it buys. */
    quantity: number;
    /** Days all of them last. */
    durationDays: number | null;
  } | null;
  /**
   * What it could renew with, the base first; empty when unknown. Priced
   * for as many periods as `price` is.
   */
  variants: {
    id: string;
    name: string;
    price: number;
    durationDays: number | null;
  }[];
}

/** The signed-in user's subscriptions and the card that renews them. */
export interface MyAutoRenewalsOutDto {
  card: SavedCardOutDto | null;
  subscriptions: SubscriptionRenewalOutDto[];
}

/**
 * Body of PATCH /me/auto-renewals/:productId (?slot= for a website other
 * than the first); only the fields given change.
 */
export interface AutoRenewalPatchInDto {
  active?: boolean;
  /** Null keeps the variant the user is on. */
  variantId?: string | null;
}

/** Admin: one user's auto-renewals, ended ones too, and their card. */
export interface AdminUserAutoRenewalsOutDto {
  card: SavedCardOutDto | null;
  renewals: AutoRenewalOutDto[];
}

/** Admin: every auto-renewal, newest first. */
export interface AdminAutoRenewalListOutDto {
  items: (AutoRenewalOutDto & { user: { id: string; email: string } | null })[];
  page: number;
  pageSize: number;
  total: number;
  counts: { all: number; active: number; off: number; failed: number };
}
