import type { Types } from "mongoose";
import type { ProductKind } from "../product/product.interface";
import type {
  AppliedDiscount,
  PaymentCurrency,
} from "../payment/payment.interface";

/**
 * - draft: only admins see it.
 * - sent: its link works, and it can be accepted until `validUntil`.
 * - accepted: an invoice was made from it; it no longer changes. When that
 *   invoice ends unpaid, another can be made.
 * - declined: the customer said no.
 * A sent one past `validUntil` is expired; that is worked out, not stored.
 */
export const QUOTATION_STATUSES = [
  "draft",
  "sent",
  "accepted",
  "declined",
] as const;
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number];

/** The languages a quotation is written in, like invoices. */
export const QUOTATION_LANGS = ["en", "id"] as const;
export type QuotationLang = (typeof QUOTATION_LANGS)[number];

/** One line, at the price offered, in the quotation's currency. */
export interface QuotationLine {
  /** A store product, or "custom": work an admin wrote, granting nothing. */
  kind: ProductKind | "custom";
  /** Null for a custom line. */
  productId: Types.ObjectId | null;
  /** Subscription only: the variant offered. */
  variantId: string | null;
  /**
   * Website products only: which of the user's websites it pays for (see
   * utils/slot), and its name. Null or missing: a new one, or the one they
   * are setting up by then.
   */
  site?: { slot: number; name: string } | null;
  name: string;
  description: string | null;
  /** For one, before the discount. */
  unitPrice: number;
  /** Periods of a subscription; 1 for a one-time product. */
  quantity: number;
  /** Subscription only: days of one period. */
  durationDays: number | null;
  /** Off the whole line. */
  discount: AppliedDiscount | null;
  /** After the discount. */
  amount: number;
}

/** Who it is for, as written on it. Personal data: never logged. */
export interface QuotationCustomer {
  name: string | null;
  company: string | null;
  email: string | null;
  /** E.164, e.g. "+6281234567890". */
  phone: string | null;
}

/** An offer to a user, or to someone without an account yet. */
export interface QuotationInterface {
  /** e.g. "QUO-2026-000012". Unique. */
  number: string;
  /** Opens it without signing in: whoever has the link can read it. */
  token: string;
  status: QuotationStatus;
  /**
   * The only account that can accept it. Null for someone unknown: then
   * whoever signs in and accepts it is filled in here.
   */
  userId: Types.ObjectId | null;
  userEmail: string | null;
  customer: QuotationCustomer;
  lang: QuotationLang;
  /**
   * What every amount is in: whole rupiah, or US cents. The invoice of a
   * dollar one is charged in rupiah, at the rate of the day it is accepted.
   */
  currency: PaymentCurrency;
  lines: QuotationLine[];
  /** Total of the lines, their own discounts off. */
  subtotal: number;
  /** Off the subtotal. */
  discount: AppliedDiscount | null;
  /** What the customer pays. */
  amount: number;
  /** For the customer, under the total. */
  note: string | null;
  /** Days it can be accepted once sent. */
  validDays: number;
  /** Null until sent. */
  validUntil: Date | null;
  /** Days to pay the invoice once accepted. */
  dueDays: number;
  /**
   * Goes up when the offer changes, so nobody accepts one that is not what
   * is on their screen.
   */
  version: number;
  sentAt: Date | null;
  acceptedAt: Date | null;
  declinedAt: Date | null;
  /** Why, in the customer's words. */
  declineReason: string | null;
  /** The invoice made from it. */
  paymentId: Types.ObjectId | null;
  invoiceNumber: string | null;
  /** Held while the invoice is made, so two clicks do not make two. */
  claimedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}
