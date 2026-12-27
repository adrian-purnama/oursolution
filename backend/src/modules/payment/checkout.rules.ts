/**
 * Pure checkout rules: how many of a product can be bought at once and what
 * a line costs. No database here, so they are easy to test.
 */
import type {
  PeriodPlan,
  ProductKind,
} from "../../models/product/product.interface";

/** Most periods of one subscription bought in one checkout. */
export const MAX_SUBSCRIPTION_QUANTITY = 12;
/** Most different products in one basket or checkout. */
export const MAX_CHECKOUT_LINES = 20;

export function maxQuantity(kind: ProductKind): number {
  return kind === "oneTime" ? 1 : MAX_SUBSCRIPTION_QUANTITY;
}

/** The quantity a line may have: a one-time product is always 1. */
export function clampQuantity(kind: ProductKind, quantity: number): number {
  const whole = Math.trunc(quantity);
  return Math.min(maxQuantity(kind), Math.max(1, whole));
}

/**
 * Percent off each period when this many are bought: that of the largest
 * discounted plan reached, so 7 periods never cost more each than 6 do.
 */
export function planDiscount(
  plans: PeriodPlan[] | undefined,
  quantity: number,
): number {
  return (
    (plans ?? [])
      .filter((plan) => plan.discountPercent > 0 && plan.periods <= quantity)
      .sort((a, b) => a.periods - b.periods)
      .at(-1)?.discountPercent ?? 0
  );
}

/**
 * The plans customers pick from, fewest periods first, each with what is
 * really off: one without its own discount keeps that of the plan before it.
 */
export function offeredPlans(plans: PeriodPlan[] | undefined): PeriodPlan[] {
  return (plans ?? [])
    .map(({ periods }) => ({
      periods,
      discountPercent: planDiscount(plans, periods),
    }))
    .sort((a, b) => a.periods - b.periods);
}

/**
 * A price with a discount off it, in whole rupiah or cents. Taken off each
 * unit, so a line's amount stays its unit price times its quantity.
 */
export function discounted(price: number, percent: number): number {
  return Math.round((price * (100 - percent)) / 100);
}

export function lineAmount(unitPrice: number, quantity: number): number {
  return unitPrice * quantity;
}

/** Sum of line amounts, in whole rupiah. */
export function totalAmount(
  lines: { unitPrice: number; quantity: number }[],
): number {
  return lines.reduce(
    (sum, line) => sum + lineAmount(line.unitPrice, line.quantity),
    0,
  );
}

/** "INV-2026-000042". */
export function formatInvoiceNumber(year: number, seq: number): string {
  return `INV-${year}-${String(seq).padStart(6, "0")}`;
}

/**
 * Same product (and website) twice in one request: merge, keeping the
 * larger quantity. Two websites of one product are two lines.
 */
export function mergeDuplicateItems<
  T extends { productId: string; quantity: number; slot?: number },
>(items: T[]): T[] {
  const byId = new Map<string, T>();
  for (const item of items) {
    const key = `${item.productId}:${item.slot ?? 0}`;
    const seen = byId.get(key);
    if (!seen || item.quantity > seen.quantity) byId.set(key, item);
  }
  return [...byId.values()];
}
