import type { Types } from "mongoose";

/**
 * - unpaid: chosen, and waiting for the first payment. Nothing at Faivelo.
 * - setup: at Faivelo, or on its way there; its DNS is not verified yet.
 * - active: verified, so mailboxes can be made.
 * - paused: the domain or the paid time ran out, or the team stopped it.
 *   Mail is kept, nothing can be sent.
 */
export const EMAIL_STATUSES = ["unpaid", "setup", "active", "paused"] as const;
export type EmailStatus = (typeof EMAIL_STATUSES)[number];

/** Faivelo's plans, smallest first: how much storage a domain has. */
export const EMAIL_PLANS = ["STARTER", "GROWTH", "PRO", "BUSINESS"] as const;
export type EmailPlan = (typeof EMAIL_PLANS)[number];

/** Months one payment is for: by the month or by the year. */
export const EMAIL_PERIODS = [1, 12] as const;
export type EmailMonths = (typeof EMAIL_PERIODS)[number];

/** One DNS record email needs, as Faivelo gives it. */
export interface EmailDnsRecord {
  type: string;
  name: string;
  /** With the priority in front for MX, e.g. "10 mx.faivelo.com". */
  value: string;
  verified: boolean;
}

/** What mail apps connect to. The same for every mailbox of a domain. */
export interface EmailServer {
  imapServer: string;
  imapPort: number;
  smtpServer: string;
  smtpPort: number;
}

/** Email on a website's domain. Its mailboxes live at Faivelo only. */
export interface EmailDomainInterface {
  /** Lower case, e.g. "kopisenja.com". */
  name: string;
  userId: Types.ObjectId;
  productId: Types.ObjectId;
  /** The website it was turned on for. */
  deploymentId: Types.ObjectId;
  status: EmailStatus;
  plan: EmailPlan;
  /** How they pay: 1 by the month, 12 by the year. */
  months: EmailMonths;
  /** Null: free, without an end. */
  paidUntil: Date | null;
  /** Rupiah the last invoice was for. */
  priceIdr: number | null;
  /** The invoice waiting for the first or next period. */
  invoiceId: Types.ObjectId | null;
  /** Days before the end a reminder was sent for this invoice. */
  remindersSent: number[];
  /** Payments that already added their time. */
  paidWith: Types.ObjectId[];
  /** An admin stopped it; only an admin starts it again. */
  pausedByTeam: boolean;
  /**
   * Mailboxes that were on before a pause, by the part before the @. Faivelo
   * turns them all off and leaves them off. Null: not paused.
   */
  mailboxesOn: string[] | null;
  /** Bought through us, so we write its DNS; else the customer does. */
  managed: boolean;
  /** Made with a sandbox key: nothing of it is real. */
  sandbox: boolean;
  /** When they accepted the email terms, which Faivelo asks us to record. */
  termsAcceptedAt: Date;
  /** Faivelo's. One for each domain, so pausing one pauses no other. */
  customerId: string | null;
  records: EmailDnsRecord[];
  /** Null until the first mailbox: Faivelo tells it with a password. */
  server: EmailServer | null;
  /** Why it does not go on, for the team. */
  problem: string | null;
  /** That problem is our own card at Faivelo; the customer has paid us. */
  cardRefused: boolean;
  checkedAt: Date | null;
  verifiedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}
