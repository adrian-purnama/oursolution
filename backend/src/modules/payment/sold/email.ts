import { Types } from "mongoose";
import type { CheckoutEmailOutDto } from "../../../dto/payment.dto";
import type { EmailMonths } from "../../../models/emailDomain/emailDomain.interface";
import { storageLabel } from "../../email/emailPrice.service";
import type { PaymentDeps } from "../payment.types";
import {
  invoiceLine,
  rupiahPriceFor,
  type Buyer,
  type InvoiceLine,
  type Offer,
  type SoldItem,
} from "./sold.types";

export function emailLine(email: {
  id: string;
  /** The domain it is on. */
  name: string;
  storageGb: number;
  /** For all of `months`. */
  priceIdr: number;
  months: EmailMonths;
  renewal?: boolean;
}): InvoiceLine {
  const storage = storageLabel(email.storageGb);
  return invoiceLine({
    kind: "email",
    emailId: email.id,
    months: email.months,
    name: email.name,
    description: email.renewal ? `${storage}, renewal` : storage,
    unitPrice: email.priceIdr,
    quantity: 1,
  });
}

/** The email chosen with a domain that is not paid yet, priced now. */
export async function offerEmail(
  deps: PaymentDeps,
  buyer: Buyer,
  domainId: string,
): Promise<Offer<CheckoutEmailOutDto> | null> {
  const quote = await deps.emails?.quote(buyer.userId, domainId);
  if (!quote) return null;
  const { price: amount, problem } = rupiahPriceFor(buyer, quote.priceIdr);
  const { id, name, productId, slot, storageGb, months } = quote;
  return {
    label: `Email for ${name}`,
    out: {
      id,
      name,
      productId,
      slot,
      storageGb,
      months,
      amount,
      problem: quote.problem ?? problem,
    },
    shown: { name, unitPrice: amount, quantity: 1 },
    line: emailLine(quote),
  };
}

/** Paid, its time is added and it is set up or woken by itself. */
export const emailMailboxes: SoldItem = {
  keyOf: (item) => `email:${String(item.emailId)}`,
  chargeNameOf: (line) =>
    `Email ${line.name} (${line.months === 1 ? "1 month" : "1 year"})`,
  async grant(item, { deps, paymentId, userId, now }) {
    const note = await deps.emails?.paid(
      {
        userId,
        emailId: String(item.emailId),
        paymentId: new Types.ObjectId(paymentId),
        name: item.name,
        priceIdr: item.amount,
        months: item.months === 1 ? 1 : 12,
      },
      now,
    );
    return { item, note: note ?? null };
  },
  afterPaid: (item) =>
    `Email for ${item.name} is paid. If it is new, we are setting it up and will tell you when it is ready.`,
  goesWithWebsite: async () => true,
};
