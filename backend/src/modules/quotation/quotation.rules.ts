/**
 * Pure quotation rules: what one comes to, how it stands and until when. No
 * database here, so they are easy to test.
 */
import type { QuotationState } from "../../dto/quotation.dto";
import type {
  AppliedDiscount,
  Discount,
} from "../../models/payment/payment.interface";
import type {
  QuotationInterface,
  QuotationLine,
} from "../../models/quotation/quotation.interface";
import { UserError } from "../../utils/userError";
import {
  applyDiscount,
  lineAmount,
  netLineAmount,
  totalAmount,
} from "../payment/checkout.rules";

const DAY_MS = 24 * 60 * 60_000;
/** Jakarta is UTC+7 all year. */
const JAKARTA_MS = 7 * 60 * 60_000;

/** A line before it is priced. */
export type UnpricedLine = Omit<QuotationLine, "discount" | "amount"> & {
  discount: Discount | null;
};

/** A discount of an amount above what it is off would quietly give less. */
function checked(
  gross: number,
  discount: Discount | null,
  what: string,
): AppliedDiscount | null {
  if (discount?.kind === "amount" && discount.value > gross) {
    throw new UserError(`${what}: the discount is more than the price`);
  }
  return applyDiscount(gross, discount);
}

/**
 * Prices the lines and the total. An invoice made from the result comes to
 * the same amount, since it is worked out by the same rules.
 */
export function priceQuotation(
  unpriced: UnpricedLine[],
  discount: Discount | null,
): Pick<QuotationInterface, "lines" | "subtotal" | "discount" | "amount"> {
  const lines = unpriced.map((line) => {
    const applied = checked(
      lineAmount(line.unitPrice, line.quantity),
      line.discount,
      line.name,
    );
    const priced = { ...line, discount: applied };
    return { ...priced, amount: netLineAmount(priced) };
  });
  const subtotal = totalAmount(lines);
  const applied = checked(subtotal, discount, "Total");
  return {
    lines,
    subtotal,
    discount: applied,
    amount: subtotal - (applied?.amount ?? 0),
  };
}

/**
 * A dollar quotation as the rupiah its invoice is charged in: Midtrans
 * takes nothing else. Prices round up and discounts down, by less than a
 * rupiah each, so it is never less than the dollars; what is free stays so.
 */
export function inRupiah(
  quotation: Pick<QuotationInterface, "lines" | "subtotal" | "discount">,
  rate: number,
): {
  lines: { unitPrice: number; discount: Discount | null }[];
  discount: Discount | null;
} {
  const converted = (
    discount: AppliedDiscount | null,
    cents: number,
    rupiah: number,
  ): Discount | null => {
    if (!discount || discount.kind === "percent") return discount;
    return {
      kind: "amount",
      value:
        discount.amount >= cents
          ? rupiah
          : Math.floor((discount.amount * rate) / 100),
    };
  };
  let subtotal = 0;
  const lines = quotation.lines.map((line) => {
    const unitPrice = Math.ceil((line.unitPrice * rate) / 100);
    const gross = lineAmount(unitPrice, line.quantity);
    const discount = converted(
      line.discount,
      lineAmount(line.unitPrice, line.quantity),
      gross,
    );
    subtotal += gross - (applyDiscount(gross, discount)?.amount ?? 0);
    return { unitPrice, discount };
  });
  return {
    lines,
    discount: converted(quotation.discount, quotation.subtotal, subtotal),
  };
}

/** The end of the day in Jakarta, `days` after `from`. */
export function validUntilOf(from: Date, days: number): Date {
  const local = from.getTime() + JAKARTA_MS + days * DAY_MS;
  return new Date(
    Math.floor(local / DAY_MS) * DAY_MS + DAY_MS - 1 - JAKARTA_MS,
  );
}

export function quotationStateOf(
  quotation: Pick<QuotationInterface, "status" | "validUntil">,
  now: Date = new Date(),
): QuotationState {
  return quotation.status === "sent" &&
    quotation.validUntil !== null &&
    quotation.validUntil.getTime() <= now.getTime()
    ? "expired"
    : quotation.status;
}

/** "QUO-2026-000012". */
export function formatQuotationNumber(year: number, seq: number): string {
  return `QUO-${year}-${String(seq).padStart(6, "0")}`;
}
