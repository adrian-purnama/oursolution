/**
 * What Hostinger said about one domain name, kept 30 days so the same
 * search does not ask again (see modules/domain/domain.rules).
 */
export interface DomainPriceInterface {
  /** Lower case, e.g. "kopisenja.com". */
  name: string;
  available: boolean;
  /** Sold at a special price we do not know: never offered. */
  premium: boolean;
  /** The supplier asks for legal documents: never offered. */
  needsDocuments: boolean;
  /** The real yearly price, the one a renewal costs. Null: not sold. */
  costIdr: number | null;
  /** The first year's offer, only to compare. */
  firstYearCostIdr: number | null;
  /** Set by an admin; null follows the markup. Kept when refreshed. */
  manualPriceIdr: number | null;
  /** When the cost was asked; good for 30 days. */
  pricedAt: Date;
  /** When it was last asked whether the name is free. */
  checkedAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
