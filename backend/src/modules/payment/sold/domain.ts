import { Types } from "mongoose";
import type { CheckoutDomainOutDto } from "../../../dto/payment.dto";
import type { PaymentDeps } from "../payment.types";
import {
  invoiceLine,
  rupiahPriceFor,
  type Buyer,
  type InvoiceLine,
  type Offer,
  type SoldItem,
} from "./sold.types";

export function domainLine(domain: {
  id: string;
  name: string;
  /** For one year. */
  priceIdr: number;
  years: number;
  description?: string;
}): InvoiceLine {
  return invoiceLine({
    kind: "domain",
    domainId: domain.id,
    name: domain.name,
    description: domain.description ?? null,
    unitPrice: domain.priceIdr,
    quantity: domain.years,
  });
}

/**
 * The domain a user chose, priced now; null when they chose no such one.
 * `websites`: those on the same checkout, as "productId:slot".
 */
export async function offerDomain(
  deps: PaymentDeps,
  buyer: Buyer,
  { id, years }: { id: string; years: number },
  websites: string[],
): Promise<Offer<CheckoutDomainOutDto> | null> {
  const quote = await deps.domains?.quote(
    buyer.userId,
    id,
    websites,
    buyer.now,
    years,
  );
  if (!quote) return null;
  const { price: unitPrice, problem } = rupiahPriceFor(buyer, quote.priceIdr);
  const { name, yearOptions } = quote;
  return {
    label: name,
    out: {
      id: quote.id,
      name,
      years: quote.years,
      yearOptions,
      unitPrice,
      amount: unitPrice * quote.years,
      problem: quote.problem ?? problem,
    },
    shown: { name, unitPrice, quantity: quote.years },
    line: domainLine(quote),
  };
}

/** Paid, it becomes work for the team: we buy or renew it by hand. */
export const domainName: SoldItem = {
  keyOf: (item) => `domain:${String(item.domainId)}`,
  chargeNameOf: (line) => `${line.name} (1 year)`,
  async grant(item, { deps, paymentId, userId, now }) {
    const note = await deps.domains?.paid(
      {
        userId,
        domainId: String(item.domainId),
        paymentId: new Types.ObjectId(paymentId),
        name: item.name,
        priceIdr: item.amount,
        years: item.quantity,
      },
      now,
    );
    return { item, note: note ?? null };
  },
  afterPaid: (item) =>
    `We are now taking care of ${item.name} and will tell you when it is done.`,
  goesWithWebsite: async () => true,
};
