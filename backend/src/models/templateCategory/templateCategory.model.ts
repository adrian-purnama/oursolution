import { model, Schema } from "mongoose";
import {
  TEMPLATE_CATEGORY_KINDS,
  type TemplateCategoryInterface,
} from "./templateCategory.interface";

const templateCategorySchema = new Schema<TemplateCategoryInterface>(
  {
    name: { type: String, required: true },
    // Ones saved before kinds existed read as a line of business.
    kind: { type: String, enum: TEMPLATE_CATEGORY_KINDS, default: "business" },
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
