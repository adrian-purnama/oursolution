import { model, Schema } from "mongoose";
import type { TemplateCategoryInterface } from "./templateCategory.interface";

const templateCategorySchema = new Schema<TemplateCategoryInterface>(
  {
    name: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// "Food" and "food" are the same category.
templateCategorySchema.index(
  { name: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);

export const TemplateCategoryModel = model<TemplateCategoryInterface>(
  "TemplateCategory",
  templateCategorySchema,
);
