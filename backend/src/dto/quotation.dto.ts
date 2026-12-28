import type { TotalsOutDto } from "./payment.dto";
import type {
  AppliedDiscount,
  Discount,
  PaymentCurrency,
} from "../models/payment/payment.interface";
import type {
  QuotationCustomer,
  QuotationLang,
  QuotationLine,
  QuotationStatus,
} from "../models/quotation/quotation.interface";
import type { AdminInvoiceLineInDto } from "./payment.dto";

/**
 * A line of an invoice, priced in the quotation's currency. Null keeps the
 * store price in that currency.
 */
export type QuotationLineInDto =
  | (Omit<
      Extract<AdminInvoiceLineInDto, { type: "product" }>,
      "unitPriceIdr" | "promised"
    > & { unitPrice: number | null })
  | (Omit<
      Extract<AdminInvoiceLineInDto, { type: "custom" }>,
      "unitPriceIdr"
    > & { unitPrice: number });

/** Body of POST /admin/quotations and PUT /admin/quotations/:id. */
export interface QuotationInDto {
  /** Null for someone without an account: `customer` then says something. */
  userId: string | null;
  /** The email of a user is always their account's. */
  customer: QuotationCustomer;
  lang: QuotationLang;
  /** Every price and rupiah-or-dollar discount is in it: cents for USD. */
  currency: PaymentCurrency;
  lines: QuotationLineInDto[];
  /** Off the total of the lines. */
  discount: Discount | null;
  note: string | null;
  validDays: number;
  dueDays: number;
}

/** As stored, or "expired": sent, and past its last day. */
export type QuotationState = QuotationStatus | "expired";

export type QuotationLineOutDto = Omit<QuotationLine, "productId"> & {
  productId: string | null;
};

/** What the customer sees from the link. */
export interface PublicQuotationOutDto {
  number: string;
  status: QuotationState;
  version: number;
  customer: QuotationCustomer;
  /** Set when only this account can accept it. */
  userEmail: string | null;
  lang: QuotationLang;
  /** Every amount is in it: whole rupiah, or US cents. */
  currency: PaymentCurrency;
  lines: QuotationLineOutDto[];
  discount: AppliedDiscount | null;
  amount: number;
  totals: TotalsOutDto;
  note: string | null;
  sentAt: string | null;
  validUntil: string | null;
  dueDays: number;
  /** Once accepted: the invoice, for the account that accepted it. */
  paymentId: string | null;
  /** That invoice was cancelled, failed or ran out: it can be made again. */
  invoiceEnded: boolean;
}

export interface QuotationOutDto extends PublicQuotationOutDto {
  id: string;
  userId: string | null;
  validDays: number;
  /** The customer's link. Works once sent. */
  url: string;
  acceptedAt: string | null;
  declinedAt: string | null;
  declineReason: string | null;
  invoiceNumber: string | null;
  createdAt: string;
}

export interface QuotationListOutDto {
  items: QuotationOutDto[];
  page: number;
  pageSize: number;
  total: number;
  /** How many match the search, by state. */
  counts: Record<"all" | QuotationState, number>;
}

/** What sending did: the email is only tried when asked for. */
export interface SendQuotationOutDto {
  quotation: QuotationOutDto;
  emailed: boolean;
}

/** The invoice made by accepting. */
export interface AcceptQuotationOutDto {
  paymentId: string;
  invoiceNumber: string;
}
