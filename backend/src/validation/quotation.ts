import { Types } from "mongoose";
import type { QuotationInDto, QuotationLineInDto } from "../dto/quotation.dto";
import {
  PAYMENT_CURRENCIES,
  type PaymentCurrency,
} from "../models/payment/payment.interface";
import {
  QUOTATION_LANGS,
  type QuotationCustomer,
} from "../models/quotation/quotation.interface";
import { MAX_CHECKOUT_LINES } from "../modules/payment/checkout.rules";
import { normalizeEmail } from "../utils/email";
import {
  asRecord,
  parseAmount,
  parseDiscount,
  parseInvoiceLine,
  parseOptionalText,
} from "./payment";
import { normalizePhone } from "./personalDetails";

const MAX_NAME = 120;
const MAX_NOTE = 2000;
const MAX_REASON = 500;
const MAX_DAYS = 90;
function parseLine(
  value: unknown,
  currency: PaymentCurrency,
): QuotationLineInDto {
  const raw = asRecord(value);
  // The same lines as an invoice's, but for the currency of the price.
  const line = parseInvoiceLine({ ...raw, unitPriceIdr: 0, discount: null });
  const discount = parseDiscount(raw.discount, currency);
  const price = (unitPrice: unknown) =>
    parseAmount(unitPrice, currency, "A price");
  if (line.type === "custom") {
    const { unitPriceIdr: _none, ...rest } = line;
    return { ...rest, unitPrice: price(raw.unitPrice), discount };
  }
  const { unitPriceIdr: _none, ...rest } = line;
  const unitPrice = raw.unitPrice ?? null;
  return {
    ...rest,
    unitPrice: unitPrice === null ? null : price(unitPrice),
    discount,
  };
}

function parseDays(value: unknown, fallback: number, field: string): number {
  if (value === undefined) return fallback;
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > MAX_DAYS
  ) {
    throw new Error(`${field} must be a whole number from 1 to ${MAX_DAYS}`);
  }
  return value;
}

/** Blank is fine; anything else must be a real email or phone number. */
function parseCustomer(value: unknown): QuotationCustomer {
  const raw = asRecord(value ?? {});
  const email = parseOptionalText(raw.email, 254, "email");
  const phone = parseOptionalText(raw.phone, 40, "phone");
  const customer = {
    name: parseOptionalText(raw.name, MAX_NAME, "name"),
    company: parseOptionalText(raw.company, MAX_NAME, "company"),
    email: email && normalizeEmail(email),
    phone: phone && normalizePhone(phone),
  };
  if (email && !customer.email) throw new Error("The email is not valid");
  if (phone && !customer.phone) {
    throw new Error("The phone number is not valid, e.g. 0812 3456 7890");
  }
  return customer;
}

/** Body of making or changing a quotation (see QuotationInDto). */
export function parseQuotationInDto(body: unknown): QuotationInDto {
  const raw = asRecord(body);
  const userId = raw.userId ?? null;
  if (
    userId !== null &&
    (typeof userId !== "string" || !Types.ObjectId.isValid(userId))
  ) {
    throw new Error("userId is not valid");
  }
  const customer = parseCustomer(raw.customer);
  if (!userId && !Object.values(customer).some(Boolean)) {
    throw new Error(
      "Say who it is for: a name, company, email or phone number",
    );
  }
  if (!Array.isArray(raw.lines) || raw.lines.length === 0) {
    throw new Error("Add at least one line");
  }
  if (raw.lines.length > MAX_CHECKOUT_LINES) {
    throw new Error(`At most ${MAX_CHECKOUT_LINES} lines per quotation`);
  }
  const lang = QUOTATION_LANGS.find((known) => known === raw.lang);
  if (!lang) {
    throw new Error(`lang must be one of ${QUOTATION_LANGS.join(", ")}`);
  }
  const currency = PAYMENT_CURRENCIES.find(
    (known) => known === (raw.currency ?? "IDR"),
  );
  if (!currency) {
    throw new Error(`currency must be one of ${PAYMENT_CURRENCIES.join(", ")}`);
  }
  return {
    userId,
    customer,
    lang,
    currency,
    lines: raw.lines.map((line) => parseLine(line, currency)),
    discount: parseDiscount(raw.discount, currency),
    note: parseOptionalText(raw.note, MAX_NOTE, "The note"),
    validDays: parseDays(raw.validDays, 14, "Days valid"),
    dueDays: parseDays(raw.dueDays, 7, "Days to pay"),
  };
}

/** Body: `{ version }`: the one on the customer's screen. */
export function parseAcceptedVersion(body: unknown): number {
  const { version } = asRecord(body);
  if (typeof version !== "number" || !Number.isInteger(version)) {
    throw new Error("version is required");
  }
  return version;
}

/** Body: `{ userId? }`: whose invoice it becomes, for someone unknown. */
export function parseAcceptForUser(body: unknown): string | null {
  const { userId } = asRecord(body ?? {});
  if (userId === undefined || userId === null) return null;
  if (typeof userId !== "string" || !Types.ObjectId.isValid(userId)) {
    throw new Error("userId is not valid");
  }
  return userId;
}

/** Body: `{ reason? }`. */
export function parseDeclineReason(body: unknown): string | null {
  return parseOptionalText(asRecord(body ?? {}).reason, MAX_REASON, "reason");
}
