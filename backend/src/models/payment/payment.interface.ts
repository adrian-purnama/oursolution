import type { EmailMonths } from "../emailDomain/emailDomain.interface";
import { Types } from "mongoose";
import type { ProductKind } from "../product/product.interface";
import type { VariantApplyMode } from "../userProductPeriod/userProductPeriod.interface";

/**
 * - pending: waiting for the user to pay (until `expiresAt`).
 * - paid: the money is in; what was bought is granted.
 * - failed / expired / cancelled: nothing was charged, nothing granted.
 * - refunded: was paid, then refunded or charged back; handled by hand.
 */
export const PAYMENT_STATUSES = [
  "pending",
  "paid",
  "failed",
  "expired",
  "cancelled",
  "refunded",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/**
 * A store product, "custom" (a line an admin wrote, granting nothing),
 * "domain": a domain name, or "email": mailboxes on one, by the month or year.
 */
export const PAYMENT_ITEM_KINDS = [
  "subscription",
  "oneTime",
  "custom",
  "domain",
  "email",
] as const;
export type PaymentItemKind = ProductKind | "custom" | "domain" | "email";

/**
 * When a subscription line's time starts:
 * - "after": after everything the user already has of the product;
 * - "now": a switch of variant that starts at once, the time left turned
 *   into days of the new variant by what it was worth.
 */
export const CHECKOUT_PLACEMENTS = ["after", "now"] as const;
export type CheckoutPlacement = (typeof CHECKOUT_PLACEMENTS)[number];

/**
 * Where the invoice came from:
 * - checkout: the user is buying something;
 * - admin: an admin made it, or a quotation was accepted;
 * - renewal: something they have goes on: charged to their saved card, or for
 *   a domain or email an invoice to pay. (Older ones for a domain or email
 *   say "admin", and the oldest "renewal" ones are Paddle's.)
 */
export const PAYMENT_SOURCES = ["checkout", "admin", "renewal"] as const;
export type PaymentSource = (typeof PAYMENT_SOURCES)[number];

/**
 * What an invoice is charged in. Every amount on it (`amount`,
 * `unitPrice`, ...) is in this currency's smallest unit used here: whole
 * rupiah for IDR, cents for USD. New invoices are all IDR; USD ones are
 * history from Paddle.
 */
export const PAYMENT_CURRENCIES = ["IDR", "USD"] as const;
export type PaymentCurrency = (typeof PAYMENT_CURRENCIES)[number];

/**
 * A checkout outside Indonesia: the dollar total the customer was shown,
 * and the rupiah per dollar used to charge it.
 */
export interface UsdQuote {
  amountCents: number;
  rate: number;
}

/**
 * - percent: `value` is 1 to 100.
 * - amount: `value` is whole rupiah, or US cents on a dollar quotation.
 */
export const DISCOUNT_KINDS = ["percent", "amount"] as const;
export type DiscountKind = (typeof DISCOUNT_KINDS)[number];

/** Something off a line or a total, as an admin wrote it. */
export interface Discount {
  kind: DiscountKind;
  value: number;
}

/** A discount, and what it took off in whole rupiah when it was priced. */
export interface AppliedDiscount extends Discount {
  amount: number;
}

/** One line on an invoice, priced as it was when the invoice was made. */
export interface PaymentItem {
  /** Null for a custom, domain or email line. */
  productId: Types.ObjectId | null;
  /** Domain lines only: which one (see models/domain). */
  domainId?: Types.ObjectId | null;
  /** Email lines only: which one (see models/emailDomain). */
  emailId?: Types.ObjectId | null;
  /** Email lines only: months it pays for. Missing on older lines: 12. */
  months?: EmailMonths | null;
  name: string;
  /** Extra detail shown under the name; custom lines mostly. */
  description: string | null;
  kind: PaymentItemKind;
  /** What each unit costs, with `discountPercent` already off. */
  unitPrice: number;
  /** Before `discountPercent`. Missing without one, and on older lines. */
  listPrice?: number | null;
  /** Subscription only: off for buying several periods; missing is none. */
  discountPercent?: number | null;
  /**
   * From a quotation: off the whole line. `unitPrice` is before it, `amount`
   * after it. Missing is none.
   */
  discount?: AppliedDiscount | null;
  /**
   * Always 1 for a one-time product; periods to add for a subscription;
   * years for a domain.
   */
  quantity: number;
  /** Subscription only: days one period adds. */
  durationDays: number | null;
  /**
   * Subscription only: the variant bought, priced as it was. Null for other
   * lines, and on subscription lines made before variants: the base.
   */
  variantId: string | null;
  /** Subscription only: how the periods it grants apply their variant. */
  applyVariant: VariantApplyMode | null;
  /** Subscription only: when its time starts; null (older lines) is after. */
  placement: CheckoutPlacement | null;
  /**
   * Subscription only: once paid, renew this product on the saved card.
   * Missing on older lines: no.
   */
  autoRenew?: boolean | null;
  /**
   * Subscription only: which of the user's websites the time is for (see
   * utils/slot). Null or missing on other lines: the first.
   */
  slot?: number | null;
  amount: number;
  /** History: the Paddle price id of lines Paddle charged. */
  providerPriceId?: string | null;
  /** What was granted once paid. */
  periodIds: Types.ObjectId[];
  purchaseId: Types.ObjectId | null;
}

/**
 * - paid: the money came another way, e.g. cash or a direct transfer.
 * - waived: given for free, nothing was paid.
 */
export const SETTLEMENT_KINDS = ["paid", "waived"] as const;
export type SettlementKind = (typeof SETTLEMENT_KINDS)[number];

/** An admin closed an unpaid invoice by hand, and its products were given. */
export interface PaymentSettlement {
  kind: SettlementKind;
  /** Why, in the admin's words. Never shown to the customer. */
  reason: string;
  at: Date;
  /** The admin; the email as it was then. */
  by: { id: Types.ObjectId; email: string };
}

/**
 * One checkout by one user, and its invoice: one or more products paid for
 * together, whatever provider handled it.
 */
export interface PaymentInterface {
  userId: Types.ObjectId;
  /** e.g. "INV-2026-000042". Unique. */
  invoiceNumber: string;
  items: PaymentItem[];
  /**
   * What is paid: the total of the items, less `discount`, in `currency`
   * (see PAYMENT_CURRENCIES).
   */
  amount: number;
  /** From a quotation: off the total of the items. Missing is none. */
  discount?: AppliedDiscount | null;
  /** The quotation it was made from, if any (see models/quotation). */
  quotationId?: Types.ObjectId | null;
  /** Missing on invoices made before other currencies: IDR. */
  currency?: PaymentCurrency;
  /** Checkouts outside Indonesia: the dollar price it was charged for. */
  usdQuote?: UsdQuote | null;
  status: PaymentStatus;
  source: PaymentSource;
  /** Which provider handled it, e.g. "midtrans", "allow-all", "free". */
  provider: string;
  /** The provider's transaction id, once it has one. */
  reference: string | null;
  /** History: the Paddle subscription this payment started or renewed. */
  subscriptionRef?: string | null;
  /** Where the user pays, while pending. */
  redirectUrl: string | null;
  /** Snap token, to show the payment form inside our page. */
  snapToken: string | null;
  /**
   * When that page closes, if before the invoice does: a new one is made in
   * time (see PaymentService.refresh). Missing: open as long as the invoice.
   */
  pageExpiresAt?: Date | null;
  /** How the user paid, e.g. "bank_transfer", "qris". */
  paymentType: string | null;
  /** The provider's last raw status, e.g. "settlement". */
  providerStatus: string | null;
  failureReason: string | null;
  expiresAt: Date;
  paidAt: Date | null;
  /** Set when an admin closed it by hand; its status is then "paid". */
  settlement?: PaymentSettlement | null;
  /** When the products were granted. Null until then. */
  grantedAt: Date | null;
  /** Held while granting so two confirmations do not grant twice. */
  grantClaimedAt: Date | null;
  /** Last time the provider was asked for the status. */
  checkedAt: Date | null;
  /** Something did not add up (amount, already owned): an admin should look. */
  needsReview: boolean;
  reviewNote: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}
