/**
 * What an invoice, a checkout or a quotation comes to: the full prices, what
 * is taken off, and what is left to pay. Every page, PDF and email shows
 * these, so they always agree. No database here, so it is easy to test.
 */
import type { TotalsOutDto } from "../../dto/payment.dto";
import type {
  AppliedDiscount,
  PaymentItem,
} from "../../models/payment/payment.interface";
import { lineAmount } from "./checkout.rules";

type TotalsLine = Pick<
  PaymentItem,
  "name" | "unitPrice" | "listPrice" | "quantity" | "discountPercent"
> & { discount?: AppliedDiscount | null };

/** For one, before anything is taken off. */
export function fullPriceOf(
  line: Pick<PaymentItem, "unitPrice" | "listPrice">,
): number {
  return line.listPrice ?? line.unitPrice;
}

/** For the whole line, before anything is taken off. */
export function fullAmountOf(
  line: Pick<PaymentItem, "unitPrice" | "listPrice" | "quantity">,
): number {
  return lineAmount(fullPriceOf(line), line.quantity);
}

export function totalsOf(input: {
  lines: TotalsLine[];
  /** Off the total of the lines. */
  discount?: AppliedDiscount | null;
  /** What is left to pay, as it was priced. */
  amount: number;
}): TotalsOutDto {
  const discounts: TotalsOutDto["discounts"] = [];
  const add = (itemName: string | null, percent: number | null, off: number) =>
    off > 0 && discounts.push({ itemName, percent, amount: off });
  const addApplied = (
    itemName: string | null,
    discount: AppliedDiscount | null | undefined,
  ) =>
    discount &&
    add(
      itemName,
      discount.kind === "percent" ? discount.value : null,
      discount.amount,
    );

  for (const line of input.lines) {
    // For buying several periods at once.
    add(
      line.name,
      line.discountPercent ?? null,
      fullAmountOf(line) - lineAmount(line.unitPrice, line.quantity),
    );
    addApplied(line.name, line.discount);
  }
  addApplied(null, input.discount);
  return {
    total: input.lines.reduce((sum, line) => sum + fullAmountOf(line), 0),
    discounts,
    grandTotal: input.amount,
  };
}
