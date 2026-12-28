import type {
  PaymentItem,
  PaymentItemKind,
} from "../../../models/payment/payment.interface";
import { customWork } from "./custom";
import { domainName } from "./domain";
import { emailMailboxes } from "./email";
import { storeProduct } from "./product";
import type { SoldItem } from "./sold.types";

/** Everything we sell. The payment path asks here, and nowhere else. */
const SOLD: Record<PaymentItemKind, SoldItem> = {
  subscription: storeProduct,
  oneTime: storeProduct,
  domain: domainName,
  email: emailMailboxes,
  custom: customWork,
};

export function soldAs(kind: PaymentItemKind): SoldItem {
  return SOLD[kind];
}

/** The same thing on two invoices has the same key. Null: never the same. */
export function keyOf(item: PaymentItem): string | null {
  return soldAs(item.kind).keyOf(item);
}

/** What happens now that an invoice is paid: only what is true of its lines. */
export function afterPaidText(items: PaymentItem[]): string {
  const texts = items.flatMap(
    (item) => soldAs(item.kind).afterPaid(item) ?? [],
  );
  return [...new Set(texts)].join(" ");
}
