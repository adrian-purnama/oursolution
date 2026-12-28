import type { AdminInvoiceLineInDto } from "../../../dto/payment.dto";
import { invoiceLine, type InvoiceLine, type SoldItem } from "./sold.types";

/** Work an admin wrote on an invoice, e.g. building something. */
export function customLine(
  line: Extract<AdminInvoiceLineInDto, { type: "custom" }>,
): InvoiceLine {
  return invoiceLine({
    kind: "custom",
    name: line.name,
    description: line.description,
    unitPrice: line.unitPriceIdr,
    quantity: line.quantity,
    discount: line.discount,
  });
}

/** Billed, but the team does it: nothing is given by itself. */
export const customWork: SoldItem = {
  keyOf: () => null,
  chargeNameOf: (line) => line.name,
  grant: async (item) => ({ item, note: null }),
  afterPaid: () => null,
  goesWithWebsite: async () => false,
};
