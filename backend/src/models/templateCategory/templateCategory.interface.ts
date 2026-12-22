/**
 * A label customers filter website templates by, such as "Restaurant".
 * Templates point at it by id (`ProductTemplate.categoryIds`).
 */
export interface TemplateCategoryInterface {
  /** Unique, whatever the case. */
  name: string;
  /** Customers only see active ones; templates keep it either way. */
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
