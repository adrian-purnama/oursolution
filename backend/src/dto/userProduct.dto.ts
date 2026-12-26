import type { ProductSummaryDto } from "./product.dto";

/** One stored stretch of time during which a product is active for a user. */
export interface ProductPeriodOutDto {
  periodId: string;
  startsAt: string;
  /** null means no end. */
  endsAt: string | null;
  isCurrent: boolean;
  source: string;
  /** The product variant it pays for; "default" is the product's own. */
  variantId: string;
}

/**
 * One product's row in a user's plan (one per website for website products): its periods, oldest first. A one-time
 * product the user owns has a single period from its purchase with no end.
 */
export interface UserProductRowOutDto {
  product: ProductSummaryDto;
  /** Deleted by an admin: it can no longer be extended. */
  productDeleted: boolean;
  /** Which of the user's websites; 0 for every other product. */
  slot: number;
  /** True when a period covers now. */
  active: boolean;
  /** Recent finished periods, then the running one, then scheduled ones. */
  periods: ProductPeriodOutDto[];
}

/** A user's plan: subscriptions they have, had recently or will have, plus owned one-time products. */
export interface UserPlanOutDto {
  /** Server time the plan was read at, so the client draws "now" consistently. */
  now: string;
  /** Active products first, then by name. */
  rows: UserProductRowOutDto[];
}

/** How long a newly assigned period lasts. */
export type PeriodEndSpec =
  | { kind: "none" }
  | { kind: "days"; days: number }
  | { kind: "date"; at: Date }
  | { kind: "currentEnd" };

export interface AssignProductDto {
  productId: string;
  end: PeriodEndSpec;
  /** The variant to give; null is the base one. */
  variantId: string | null;
  /** Which of the user's websites gets the time; 0 for other products. */
  slot?: number;
}
