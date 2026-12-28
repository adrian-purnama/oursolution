import type {
  Discount,
  PaymentItem,
  PaymentItemKind,
} from "../../../models/payment/payment.interface";
import type { BillingRegion } from "../../../models/user/user.interface";
import { applyDiscount, lineAmount, netLineAmount } from "../checkout.rules";
import { idrToUsdCents, NO_DOLLAR_RATE } from "../exchangeRate";
import type { PaymentDeps } from "../payment.types";

/** Who buys, and what prices look like to them. */
export interface Buyer {
  userId: string;
  region: BillingRegion;
  /** Rupiah per dollar; null in Indonesia, and when it is not known. */
  rate: number | null;
  now: Date;
}

/** A line about to go on an invoice, in rupiah. */
export type InvoiceLine = Omit<
  PaymentItem,
  "productId" | "domainId" | "emailId" | "periodIds" | "purchaseId"
> & {
  productId: string | null;
  domainId?: string | null;
  emailId?: string | null;
};

/** Something priced for a checkout. */
export interface Offer<Out extends { problem: string | null }> {
  /** What an error calls it. */
  label: string;
  /** As the checkout page gets it, with why it cannot be bought, if so. */
  out: Out;
  /** In the currency the buyer sees. */
  shown: Pick<
    PaymentItem,
    "name" | "unitPrice" | "listPrice" | "discountPercent" | "quantity"
  >;
  /** As it goes on the invoice, in rupiah. */
  line: InvoiceLine;
}

/** An invoice line being given to the customer who paid it. */
export interface Grant {
  deps: PaymentDeps;
  paymentId: string;
  userId: string;
  now: Date;
}

/**
 * Everything the payment path must know about one kind of thing we sell. To
 * sell something new: add its kind to PAYMENT_ITEM_KINDS, write one file like
 * the others here, and add it to `SOLD` in index.ts. Making the invoice,
 * charging it, giving what was paid for and telling the customer is then the
 * same for all of them (see payment.service.ts).
 */
export interface SoldItem {
  /** The same thing on two invoices has the same key. Null: never the same. */
  keyOf(item: PaymentItem): string | null;
  /** What the payment provider shows for it. */
  chargeNameOf(line: InvoiceLine): string;
  /**
   * Gives what was paid for. Safe to call again for the same payment. `item`:
   * the line with what was given written on it; `note`: what an admin must
   * look at, if anything.
   */
  grant(
    item: PaymentItem,
    grant: Grant,
  ): Promise<{ item: PaymentItem; note: string | null }>;
  /** What the customer can count on once it is paid. Null: nothing to say. */
  afterPaid(item: PaymentItem): string | null;
  /** Whether it is only bought for a website: cancelled along with it. */
  goesWithWebsite(item: PaymentItem, deps: PaymentDeps): Promise<boolean>;
}

/** Fills in an invoice line: what it comes to, and what it has none of. */
export function invoiceLine(
  line: {
    kind: PaymentItemKind;
    name: string;
    unitPrice: number;
    quantity: number;
    discount?: Discount | null;
  } & Partial<Omit<InvoiceLine, "discount" | "amount">>,
): InvoiceLine {
  const { discount, ...given } = line;
  const applied = applyDiscount(
    lineAmount(line.unitPrice, line.quantity),
    discount,
  );
  return {
    productId: null,
    description: null,
    durationDays: null,
    variantId: null,
    applyVariant: null,
    placement: null,
    ...given,
    discount: applied,
    amount: netLineAmount({ ...line, discount: applied }),
  };
}

/**
 * A price we only have in rupiah, as the buyer sees it: abroad, in dollars
 * at today's rate. `problem` when that rate is not known.
 */
export function rupiahPriceFor(
  buyer: Buyer,
  priceIdr: number,
): { price: number; problem: string | null } {
  if (buyer.region !== "INTL") return { price: priceIdr, problem: null };
  return buyer.rate
    ? { price: idrToUsdCents(priceIdr, buyer.rate), problem: null }
    : { price: priceIdr, problem: NO_DOLLAR_RATE };
}
