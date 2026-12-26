import type {
  EmailDnsRecord,
  EmailMonths,
  EmailPlan,
  EmailServer,
  EmailStatus,
} from "../models/emailDomain/emailDomain.interface";
import type { EmailPlanSetting } from "../models/emailSetting/emailSetting.interface";
import type { PaymentCurrency } from "../models/payment/payment.interface";

/** Body of POST /me/email/website/:productId. */
export interface StartEmailInDto {
  /** Null: the domain the website runs on. */
  name: string | null;
  plan: EmailPlan;
  months: EmailMonths;
  acceptTerms: true;
}

/** Body of PUT /me/email/website/:productId/choice. */
export type ChooseEmailInDto = Omit<StartEmailInDto, "name">;

/** Email to be paid together with the domain chosen for a website. */
export interface EmailChoiceOutDto {
  domainId: string;
  /** The domain it is for. */
  name: string;
  plan: EmailPlan;
  storageGb: number;
  months: EmailMonths;
}

/** Why it is paused: what the customer can do about it differs. */
export type EmailPauseReason = "domain" | "payment" | "team";

/** A plan a customer can buy, for a month or a year. */
export interface EmailOfferOutDto {
  plan: EmailPlan;
  months: EmailMonths;
  storageGb: number;
  /** In the smallest unit of `currency`, as on invoices. */
  price: number;
  currency: PaymentCurrency;
}

export interface EmailDomainOutDto {
  name: string;
  status: EmailStatus;
  plan: EmailPlan;
  storageGb: number;
  /** We write the DNS records; else the customer does. */
  managed: boolean;
  /** Paid, but its domain does not work yet: it starts after that. */
  waitsForDomain: boolean;
  records: EmailDnsRecord[];
  /** Setup is stuck: we keep trying, and the team knows. */
  stuck: boolean;
  checkedAt: string | null;
  /** Null: free, or not paid yet. */
  paidUntil: string | null;
  pausedFor: EmailPauseReason | null;
  months: EmailMonths;
  /** The first or next period can be paid now. */
  canPay: boolean;
}

export interface WebsiteEmailOutDto {
  /** What this customer can buy; empty while email is not for sale. */
  offers: EmailOfferOutDto[];
  /** A sandbox key: nothing is sent or received. */
  testMode: boolean;
  /** The domain bought through us that email would run on. */
  ownDomain: string | null;
  /** One they bought here that does not work yet: email comes after it. */
  pendingDomain: string | null;
  /** Paid with their chosen domain, once they pay for that. */
  choice: EmailChoiceOutDto | null;
  email: EmailDomainOutDto | null;
}

/** In bytes. */
export interface EmailStorageOutDto {
  usedBytes: number;
  limitBytes: number;
}

export interface MailboxOutDto {
  address: string;
  /** Before the @; what the other calls take. */
  localPart: string;
  displayName: string;
  active: boolean;
  storage: EmailStorageOutDto | null;
}

export interface MailboxListOutDto {
  mailboxes: MailboxOutDto[];
  /** All mailboxes together. */
  storage: EmailStorageOutDto | null;
  /** For mail apps; null until the first mailbox is made. */
  server: EmailServer | null;
}

export interface CreateMailboxInDto {
  localPart: string;
  displayName: string | null;
  /** Null: Faivelo makes a strong one. */
  password: string | null;
}

export interface UpdateMailboxInDto {
  active?: boolean;
  displayName?: string;
}

/** Shown once and never stored: a password cannot be read again. */
export interface MailboxCredentialsOutDto extends EmailServer {
  address: string;
  /** Null when they chose it themselves. */
  password: string | null;
}

// ------------------------------------------------------------------- admin

export const EMAIL_GROUPS = [
  "all",
  "active",
  "setup",
  "unpaid",
  "paused",
] as const;
export type EmailGroup = (typeof EMAIL_GROUPS)[number];

/** One customer's email domain, for the team. */
export interface AdminEmailDomainOutDto extends EmailDomainOutDto {
  id: string;
  customer: { id: string; email: string };
  plan: EmailPlan;
  storageGb: number;
  /** What the last invoice was for. */
  priceIdr: number | null;
  /** The invoice that waits to be paid. */
  invoiceId: string | null;
  problem: string | null;
  /** Faivelo could not charge our card; the customer has paid us. */
  cardRefused: boolean;
  createdAt: string;
}

export interface AdminEmailListOutDto {
  items: AdminEmailDomainOutDto[];
  counts: Record<EmailGroup, number>;
  page: number;
  pageSize: number;
  total: number;
}

export interface EmailSettingsInDto {
  markupPercent: number | null;
  plans: EmailPlanSetting[];
}

export interface EmailPlanPriceOutDto extends EmailPlanSetting {
  storageGb: number;
  /** For a month and a year; in rupiah null when the rate is unknown. */
  costUsdCentsMonth: number;
  monthCostIdr: number | null;
  monthPriceIdr: number | null;
  costUsdCentsYear: number;
  costIdr: number | null;
  priceIdr: number | null;
}

export interface EmailSettingsOutDto {
  markupPercent: number | null;
  plans: EmailPlanPriceOutDto[];
  usdToIdr: number | null;
  /** The server has a Faivelo key. */
  configured: boolean;
  testMode: boolean;
  selling: boolean;
}
