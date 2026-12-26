/**
 * What a category says about a template: how it looks ("Modern"), or who it
 * is for ("Coffee Shop"). Customers combine one with the other.
 */
export const TEMPLATE_CATEGORY_KINDS = ["style", "business"] as const;
export type TemplateCategoryKind = (typeof TEMPLATE_CATEGORY_KINDS)[number];

/**
 * A label customers filter website templates by, such as "Restaurant".
 * Templates point at it by id (`ProductTemplate.categoryIds`).
 */
export interface TemplateCategoryInterface {
  /** Unique, whatever the case. */
  name: string;
  kind: TemplateCategoryKind;
  /** Customers only see active ones; templates keep it either way. */
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
