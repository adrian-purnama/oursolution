import type { EmailMonths } from "../models/emailDomain/emailDomain.interface";
import type { BillingRegion } from "../models/user/user.interface";
import type {
  AppliedDiscount,
  CheckoutPlacement,
  Discount,
  PaymentCurrency,
  PaymentItemKind,
  PaymentSource,
  PaymentStatus,
  SettlementKind,
  UsdQuote,
} from "../models/payment/payment.interface";
import type { VariantApplyMode } from "../models/userProductPeriod/userProductPeriod.interface";
import type { ProductSummaryDto } from "./product.dto";

/** One product the user means to buy. */
export interface CheckoutItemInDto {
  productId: string;
  quantity: number;
  /** Subscription only: the variant; null or missing is the base one. */
  variantId?: string | null;
  /** Subscription only: apply a change of variant by itself; default auto. */
  applyVariant?: VariantApplyMode;
  /** Subscription only: when its time starts; default after. */
  placement?: CheckoutPlacement;
  /** Subscription only: renew it on the card paid with, once paid. */
  autoRenew?: boolean;
  /**
   * Website products only: which of the user's websites it pays for (see
   * utils/slot); missing is the first.
   */
  slot?: number;
}

/** A change to one basket line; only the fields given change. */
export interface BasketLinePatchInDto {
  quantity?: number;
  /** Null is the base variant. */
  variantId?: string | null;
  applyVariant?: VariantApplyMode;
  placement?: CheckoutPlacement;
}

/** What switching now does, worked out when quoted (redone when paid). */
export interface CheckoutSwitchOutDto {
  /** What the time left is worth, in whole rupiah. */
  creditIdr: number;
  /** Days of the new variant that credit gives, on top of those bought. */
  bonusDays: number;
  /** When the new variant would run until. */
  endsAt: string;
}

/** A variant the line could be switched to, priced now. */
export interface CheckoutVariantOptionOutDto {
  id: string;
  name: string;
  specs: string;
  unitPrice: number;
  durationDays: number | null;
}

export interface CheckoutInDto {
  items: CheckoutItemInDto[];
  /** The domain chosen for one of the user's websites, bought too. */
  domainId?: string | null;
  /** How long to buy the domain for; 1 when missing. */
  domainYears?: number;
  /** The email shown with that domain, bought too; missing: without it. */
  emailId?: string | null;
  /** Remove the bought products from the basket once the invoice exists. */
  fromBasket: boolean;
  /** Charge the user's saved card at once instead of opening Snap. */
  payWithSavedCard?: boolean;
}

export interface CheckoutQuoteInDto {
  items: CheckoutItemInDto[];
  domainId?: string | null;
  domainYears?: number;
}

/** The domain on a checkout, priced now. */
export interface CheckoutDomainOutDto {
  id: string;
  name: string;
  years: number;
  /** How many years can be picked, fewest first. */
  yearOptions: number[];
  /** For one year. */
  unitPrice: number;
  amount: number;
  /** Why it cannot be bought now, or null. */
  problem: string | null;
}

/** The email chosen with the domain on a checkout, priced now. */
export interface CheckoutEmailOutDto {
  id: string;
  /** The domain it is for. */
  name: string;
  /** The website it is for. */
  productId: string;
  slot: number;
  storageGb: number;
  months: EmailMonths;
  amount: number;
  /** Why it cannot be bought now, or null. */
  problem: string | null;
}

/** One line of a basket or checkout, priced now. */
export interface CheckoutLineOutDto {
  product: ProductSummaryDto;
  /** For one, with the discount of `quantity` off. */
  unitPrice: number;
  /** For one, before that discount. */
  listPrice: number;
  /** Percent off for this many periods; 0 when there is none. */
  discountPercent: number;
  /** Subscription only: numbers of periods to pick from, fewest first; 0% when nothing is off. */
  plans: { periods: number; discountPercent: number }[];
  quantity: number;
  /** 1 for a one-time product. */
  maxQuantity: number;
  durationDays: number | null;
  amount: number;
  /** Subscription only: the variant this line buys; else null. */
  variant: { id: string; name: string } | null;
  /** Subscription only: every variant it could buy, the base first. */
  variants: CheckoutVariantOptionOutDto[];
  /** Subscription only: how a change of variant applies; else null. */
  applyVariant: VariantApplyMode | null;
  /** Subscription only: when its time starts; else null. */
  placement: CheckoutPlacement | null;
  /** Switching now: what it does. Null otherwise, or when it cannot. */
  switch: CheckoutSwitchOutDto | null;
  /**
   * Website products only: the website it pays for, by slot, and its
   * address, e.g. "web-jo". Null for other products.
   */
  site: { slot: number; name: string } | null;
  /** Why this line cannot be bought now, or null. */
  problem: string | null;
}

/** What it comes to, as shown at the bottom right (see payment/totals). */
export interface TotalsOutDto {
  /** Of the full prices. */
  total: number;
  /** What is taken off, each on its own row. */
  discounts: {
    /** The line it is for; null when it is off the total. */
    itemName: string | null;
    /** Null for a fixed amount. */
    percent: number | null;
    amount: number;
  }[];
  /** What is left to pay. */
  grandTotal: number;
}

/**
 * The basket, or what a checkout would charge. Every amount is in
 * `currency`: whole rupiah for IDR, cents for USD. Midtrans always charges
 * rupiah: for USD, `charge` says how much.
 */
export interface CheckoutQuoteOutDto {
  lines: CheckoutLineOutDto[];
  /** The domain bought with them; null when there is none. */
  domain: CheckoutDomainOutDto | null;
  /** The email chosen with that domain; null when there is none. */
  email: CheckoutEmailOutDto | null;
  /** Total of the lines without a problem. */
  total: number;
  totals: TotalsOutDto;
  /** True when there are lines and none has a problem. */
  canCheckout: boolean;
  currency: PaymentCurrency;
  /**
   * USD prices only: the rupiah actually charged for `total`, and the rate
   * used. The customer's bank turns it back into their own currency.
   */
  charge: { currency: "IDR"; total: number; usdToIdr: number } | null;
  /** Where the user is billed: decides the currency prices are shown in. */
  region: BillingRegion;
  /** True once the user has checked out: only an admin can change it. */
  regionLocked: boolean;
}

export interface CheckoutOutDto {
  paymentId: string;
  invoiceNumber: string;
  status: PaymentStatus;
  /** "midtrans", "free", ... */
  provider: string;
  /** Where to send the user to pay, for providers that need it. */
  redirectUrl: string | null;
  /** Snap token, to pay inside the page. */
  snapToken: string | null;
}

/** Body of PUT /me/billing-region. */
export interface BillingRegionInDto {
  region: BillingRegion;
}

export interface BillingRegionOutDto {
  region: BillingRegion;
  locked: boolean;
}

/** One line of an invoice an admin makes for a user. */
export type AdminInvoiceLineInDto =
  | {
      type: "product";
      productId: string;
      quantity: number;
      /** Subscription only: the variant; null or missing is the base one. */
      variantId?: string | null;
      /**
       * Website products only: which of the user's websites it pays for (see
       * utils/slot). Null or missing: the one they are setting up, or a new
       * one when there is none.
       */
      slot?: number | null;
      /** Overrides the store price; null keeps it. */
      unitPriceIdr: number | null;
      /** Extra detail on the invoice line. */
      description: string | null;
      /** Off the whole line. */
      discount?: Discount | null;
      /** From a quotation: the name and days it promised, not today's. */
      promised?: { name: string; durationDays: number | null };
    }
  | {
      type: "custom";
      name: string;
      description: string | null;
      unitPriceIdr: number;
      quantity: number;
      /** Off the whole line. */
      discount?: Discount | null;
    };

/** An invoice an admin makes for a user: products at any price, or custom work. */
export interface AdminInvoiceInDto {
  lines: AdminInvoiceLineInDto[];
  /** Off the total of the lines. */
  discount?: Discount | null;
  /** The quotation it is made from. */
  quotationId?: string;
  /**
   * From a quotation in dollars: what it said, and the rate the rupiah
   * prices here were worked out with.
   */
  usdQuote?: UsdQuote | null;
  /** Days the user has to pay. */
  dueDays: number;
  /** Email the user that the invoice is waiting. */
  notify: boolean;
}

/** Body of POST /admin/payments/:paymentId/settle. */
export interface SettlePaymentInDto {
  kind: SettlementKind;
  reason: string;
}

export interface PaymentItemOutDto {
  /** Null for a custom, domain or email line. */
  productId: string | null;
  name: string;
  description: string | null;
  kind: PaymentItemKind;
  unitPrice: number;
  /** For one, before anything is taken off. */
  listPrice: number;
  /** Percent already off `unitPrice`; 0 when there is none. */
  discountPercent: number;
  /** Off the whole line: `unitPrice` is before it, `amount` after it. */
  discount: AppliedDiscount | null;
  quantity: number;
  durationDays: number | null;
  /** Email lines: months it pays for; null otherwise. */
  months: number | null;
  variantId: string | null;
  /** Website lines: which of the user's websites; null otherwise. */
  slot: number | null;
  amount: number;
}

/** A payment and its invoice. */
export interface PaymentOutDto {
  id: string;
  invoiceNumber: string;
  status: PaymentStatus;
  source: PaymentSource;
  /** Every amount on the invoice is in it: whole rupiah, or US cents. */
  currency: PaymentCurrency;
  amount: number;
  /** Off the total of the items; `amount` is after it. */
  discount: AppliedDiscount | null;
  totals: TotalsOutDto;
  items: PaymentItemOutDto[];
  provider: string;
  paymentType: string | null;
  /** Where to pay; only while pending and not past its expiry. */
  redirectUrl: string | null;
  /** Snap token for the inline payment form; same rule as redirectUrl. */
  snapToken: string | null;
  /** Checkouts outside Indonesia: the dollar price it was charged for. */
  usdQuote: UsdQuote | null;
  expiresAt: string;
  paidAt: string | null;
  /** An admin closed it by hand; null when paid online or not paid. */
  settlement: {
    kind: SettlementKind;
    at: string;
    /** Filled for admins only, like `by`. */
    reason: string | null;
    /** The admin's email. */
    by: string | null;
  } | null;
  grantedAt: string | null;
  needsReview: boolean;
  reviewNote: string | null;
  failureReason: string | null;
  createdAt: string;
  /** Who paid. Filled for admins. */
  user: { id: string; email: string } | null;
}

export interface PaymentListOutDto {
  items: PaymentOutDto[];
  page: number;
  pageSize: number;
  total: number;
}

/** Admin: every payment, with how many fall in each status group. */
export interface AdminPaymentListOutDto extends PaymentListOutDto {
  counts: {
    all: number;
    /** Without the waived ones. */
    paid: number;
    waived: number;
    pending: number;
    closed: number;
    refunded: number;
  };
}

/** What the browser needs to show the payment form inline. */
export interface PaymentConfigOutDto {
  provider: string | null;
  /** Midtrans Snap: script URL and public client key, or null. */
  snap: { scriptUrl: string; clientKey: string } | null;
}
