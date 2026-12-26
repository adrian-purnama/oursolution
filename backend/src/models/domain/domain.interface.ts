import { Types } from "mongoose";
import type { PostalAddress } from "../user/user.interface";

/**
 * Where a customer's domain stands:
 * - chosen: picked for a website, not paid. Deleted when they change it.
 * - buy: paid; the team buys it at the supplier.
 * - connect: bought; the team points its nameservers to our Cloudflare.
 * - activating: the app waits for it to work, then moves the website to it.
 * - active: the website runs on it.
 * - expired: not renewed; the website is back on its free address.
 * - cancelled: paid but could not be bought; refunded by hand.
 */
export const DOMAIN_STATUSES = [
  "chosen",
  "buy",
  "connect",
  "activating",
  "active",
  "expired",
  "cancelled",
] as const;
export type DomainStatus = (typeof DOMAIN_STATUSES)[number];

/**
 * Who the domain is registered to, as registrars ask it. Personal data:
 * never logged.
 */
export interface DomainOwner extends PostalAddress {
  fullName: string;
  email: string;
  /** E.164, e.g. "+6281234567890". */
  phone: string;
}

/** The renewal being asked for; null outside the last 30 days. */
export interface DomainRenewal {
  paymentId: Types.ObjectId;
  priceIdr: number;
  /** What it adds, usually 1. */
  years: number;
  /** Days before expiry whose reminder went out. */
  remindersSent: number[];
  /** Set once paid: the team has to renew it at the supplier. */
  paidAt: Date | null;
  /** When the team was warned that it is still open. */
  warnedAt: Date | null;
}

/** A domain a customer chose or owns, for one of their websites. */
export interface DomainInterface {
  /** Lower case, e.g. "kopisenja.com". */
  name: string;
  userId: Types.ObjectId;
  /** The website it is for. */
  productId: Types.ObjectId;
  deploymentId: Types.ObjectId;
  status: DomainStatus;
  /** Paid for and ours to look after: one record per name. */
  held: boolean;
  /** The website's domain now: one record per website. */
  current: boolean;
  /** Null until the customer gives it; always there once paid. */
  owner: DomainOwner | null;
  /** Where the team bought it. */
  supplier: string;
  /** How long the customer last paid for at once. */
  years: number;
  /** What the customer last paid, for `years`. */
  priceIdr: number | null;
  /** What we last paid the supplier. */
  costIdr: number | null;
  /** The invoice that bought it. */
  paymentId: Types.ObjectId | null;
  paidAt: Date | null;
  purchasedAt: Date | null;
  expiresAt: Date | null;
  /** Cloudflare's, for the team to enter at the supplier. */
  nameservers: string[];
  /** Why the current step is not done yet, for the team. */
  problem: string | null;
  activatedAt: Date | null;
  renewal: DomainRenewal | null;
  createdAt?: Date;
  updatedAt?: Date;
}
