import type {
  PaymentCurrency,
  PaymentInterface,
  PaymentSource,
  PaymentStatus,
} from "../../models/payment/payment.interface";
import type { BillingRegion } from "../../models/user/user.interface";
import type { Slot } from "../../utils/slot";
import type { DomainQuote, PaidDomain } from "../domain/domain.orders";
import type { EmailQuote, PaidEmail } from "../email/email.orders";
import type { productService } from "../product/product.service";
import type { purchaseService } from "../purchase/purchase.service";
import type { userProductService } from "../userProduct/userProduct.service";
import type { PaymentProvider, SavedCardInfo } from "./payment.provider";

/** A payment as the service works with it. */
export type PaymentRecord = PaymentInterface & { id: string };

/** How an auto-renewal charge went. */
export type RenewalResult =
  | { status: "paid" | "pending"; paymentId: string }
  /** `paymentId` is null when nothing was charged, e.g. no saved card. */
  | { status: "failed"; paymentId: string | null; reason: string };

/** The card each user saved for auto-renewal. */
export interface SavedCards {
  /** Who the user is to the provider; made on first use. */
  customerRefOf(userId: string): Promise<string>;
  /** The token to charge, or null when no card is saved. */
  tokenOf(userId: string): Promise<string | null>;
  /** Keep the card saved with this payment, replacing any earlier one. */
  save(userId: string, paymentId: string, card: SavedCardInfo): Promise<void>;
}

/** How an invoice is charged, beyond the default Snap payment. */
export type ChargeMode = {
  /** Save the card paid with, for auto-renewal. */
  saveCard?: boolean;
  /** Charge this saved card at once. */
  savedCardToken?: string | null;
};

/**
 * The currency a billing region sees prices in. Outside Indonesia prices
 * are in US dollars, but Midtrans charges their rupiah worth.
 */
export function currencyOf(region: BillingRegion): PaymentCurrency {
  return region === "INTL" ? "USD" : "IDR";
}

/**
 * Where payments are stored. A small seam so the checkout and grant rules
 * can be tested without MongoDB; `mongoPaymentStore` is the real one.
 */
export interface PaymentStore {
  create(
    doc: Omit<PaymentInterface, "createdAt" | "updatedAt">,
  ): Promise<string>;
  get(id: string): Promise<PaymentRecord | null>;
  /** Set fields; with `onlyIf`, only while the payment has one of these statuses. Returns whether it changed. */
  update(
    id: string,
    set: Partial<PaymentInterface>,
    onlyIf?: PaymentStatus[],
  ): Promise<boolean>;
  /**
   * Take the right to make a new page for an unpaid payment, whose page
   * closes at `closesAt`: a page closes the one before it, so only one may be
   * made. `until`: when someone may try again if this fails.
   */
  claimPage(id: string, closesAt: Date, until: Date): Promise<boolean>;
  /** Take the right to grant a paid payment. Null when granted or someone else holds it. */
  claimGrant(id: string, now: Date): Promise<PaymentRecord | null>;
  /**
   * Unpaid, unexpired invoices of this user that hold one of these
   * products; with `sources`, only invoices made that way.
   */
  pendingHolding(
    userId: string,
    productIds: string[],
    now: Date,
    sources?: PaymentSource[],
  ): Promise<{ invoiceNumber: string; productId: string }[]>;
  /** The user's unpaid invoices from their own checkouts. */
  pendingCheckouts(userId: string): Promise<PaymentRecord[]>;
  /** Every unpaid invoice of this user that pays for this website, made any way. */
  pendingForWebsite(
    userId: string,
    productId: string,
    slot: Slot,
  ): Promise<PaymentRecord[]>;
  /** Periods this payment already created for a product (and website). */
  periodIdsFrom(
    paymentId: string,
    productId: string,
    slot?: Slot,
  ): Promise<string[]>;
  purchaseOf(
    userId: string,
    productId: string,
  ): Promise<{ id: string; paymentId: string | null } | null>;
  /** The payment a provider knows by this transaction id. */
  findByReference(
    provider: string,
    reference: string,
  ): Promise<PaymentRecord | null>;
}

/** Where a user is billed, and whether that can still change. */
export interface BillingProfiles {
  regionOf(userId: string): Promise<{ region: BillingRegion; locked: boolean }>;
  /** Fix the region once the user has checked out in it. */
  lockRegion(userId: string, region: BillingRegion): Promise<void>;
}

/** Everyone is billed in Indonesia: for tests. */
export const indonesiaOnly: BillingProfiles = {
  regionOf: async () => ({ region: "ID", locked: false }),
  lockRegion: async () => {},
};

/** What the payment service works with; tests give their own. */
export type PaymentDeps = {
  /** Charges every invoice, in rupiah. Null when none is set up: checkout is refused. */
  provider: PaymentProvider | null;
  /** Missing: everyone is billed in Indonesia. */
  billing?: BillingProfiles;
  /** Rupiah per US dollar, for prices shown in dollars; null when unknown. */
  usdToIdr(): Promise<number | null>;
  products: Pick<typeof productService, "get">;
  userProducts: Pick<
    typeof userProductService,
    | "planAppendFor"
    | "grant"
    | "hasHadPeriod"
    | "planSwitchFor"
    | "switchNow"
    | "latestVariantOf"
  >;
  purchases: Pick<typeof purchaseService, "owns" | "grant">;
  store: PaymentStore;
  /** Missing: cards cannot be saved, so nothing renews by itself. */
  cards?: SavedCards;
  /** Missing: no one has a custom app. Its hidden product is open to them. */
  isOwnCustomApp?(userId: string, productId: string): Promise<boolean>;
  /**
   * The name of one of the user's websites (see utils/slot), or null when
   * they have no such website. Missing: no one has a website.
   */
  websiteName?(
    userId: string,
    productId: string,
    slot: Slot,
  ): Promise<string | null>;
  /**
   * The website they are setting up, made when there is none: what an
   * invoice pays for that does not say which of their websites.
   */
  reserveWebsite?(userId: string, productId: string): Promise<Slot>;
  /**
   * The template a website that was never turned on is to start with (null
   * inside: blank), or null for any other website. Missing: none is new.
   */
  newWebsiteTemplate?(
    userId: string,
    productId: string,
    slot: Slot,
  ): Promise<{ templateId: string | null } | null>;
  /** Missing: no domains are sold. */
  domains?: {
    /** `websites`: those on the same checkout, as "productId:slot". */
    quote(
      userId: string,
      domainId: string,
      websites: string[],
      now: Date,
      years: number,
    ): Promise<DomainQuote | null>;
    /** What an admin must look at, or null. Safe to call again. */
    paid(line: PaidDomain, now: Date): Promise<string | null>;
  };
  /** As for domains. Missing: no email is sold. */
  emails?: {
    /** The email chosen with a domain that is not paid yet, if any. */
    quote(userId: string, domainId: string): Promise<EmailQuote | null>;
    paid(line: PaidEmail, now: Date): Promise<string | null>;
  };
  customerEmail(userId: string): Promise<string>;
  nextInvoiceNumber(now: Date): Promise<string>;
  /** After products are granted: e.g. email the invoice. Errors are logged. */
  onGranted(paymentId: string): Promise<void>;
  finishUrl(paymentId: string): string;
};
