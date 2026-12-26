import type {
  DomainOwner,
  DomainStatus,
} from "../models/domain/domain.interface";

export interface DomainSettingsInDto {
  markupPercent: number | null;
  /** Without the first dot, e.g. "my.id". */
  endings: string[];
}

export interface DomainSettingsOutDto extends DomainSettingsInDto {
  /** Hostinger can be asked and the markup is set. */
  selling: boolean;
}

/** One name in a customer's search. Prices are for one year. */
export interface DomainResultOutDto {
  name: string;
  /** In `currency`'s smallest unit; null when it is not for sale. */
  price: number | null;
  available: boolean;
}

export interface DomainSearchOutDto {
  currency: "IDR" | "USD";
  results: DomainResultOutDto[];
  /** The ending they typed that we do not sell, e.g. ".co.id". */
  unsupported: string | null;
}

/** Body of PUT /me/domains/website/:productId. */
export interface ChooseDomainInDto {
  name: string;
  owner: DomainOwner | null;
}

/** A website's domain, as its customer sees it. */
export interface WebsiteDomainOutDto {
  id: string;
  name: string;
  status: DomainStatus;
  owner: DomainOwner | null;
  expiresAt: string | null;
  /** An unpaid renewal; ask for its invoice to pay it. */
  renewalDue: boolean;
  /** Paid, and being renewed by the team. */
  renewalPaid: boolean;
}

export interface WebsiteDomainsOutDto {
  /** New domains can be bought. */
  selling: boolean;
  domain: WebsiteDomainOutDto | null;
  /** To fill in the form: from their last domain, or their account. */
  suggestedOwner: Partial<DomainOwner>;
}

/** What the team has to do for a domain now. */
export type DomainTask = "buy" | "connect" | "wait" | "renew";

export const DOMAIN_GROUPS = [
  "tasks",
  "active",
  "expiring",
  "expired",
  "all",
] as const;
export type DomainGroup = (typeof DOMAIN_GROUPS)[number];

export interface AdminDomainOutDto {
  id: string;
  name: string;
  customer: { id: string; email: string };
  /** The website's page for admins: which product and slot. */
  website: { productId: string; slot: number; address: string | null };
  status: DomainStatus;
  expiringSoon: boolean;
  task: DomainTask | null;
  owner: DomainOwner | null;
  supplier: string;
  /** How long the customer last paid for: buy it for as long. */
  years: number;
  /** What they paid for that. */
  priceIdr: number | null;
  costIdr: number | null;
  /** What Hostinger said it costs, to compare when buying. */
  expectedCostIdr: number | null;
  paymentId: string | null;
  paidAt: string | null;
  purchasedAt: string | null;
  expiresAt: string | null;
  nameservers: string[];
  problem: string | null;
  activatedAt: string | null;
  renewal: {
    paymentId: string;
    priceIdr: number;
    years: number;
    paidAt: string | null;
  } | null;
}

export interface AdminDomainListOutDto {
  items: AdminDomainOutDto[];
  counts: Record<DomainGroup, number>;
  page: number;
  pageSize: number;
  total: number;
}

/** Bought at the supplier, or renewed there. */
export interface DomainBoughtInDto {
  expiresAt: Date;
  costIdr: number;
}

export interface DomainPriceOutDto {
  id: string;
  name: string;
  available: boolean;
  premium: boolean;
  needsDocuments: boolean;
  costIdr: number | null;
  firstYearCostIdr: number | null;
  manualPriceIdr: number | null;
  /** What it sells for now; null when nothing says. */
  priceIdr: number | null;
  pricedAt: string;
  freshUntil: string;
}

export interface DomainPriceListOutDto {
  items: DomainPriceOutDto[];
  page: number;
  pageSize: number;
  total: number;
}
