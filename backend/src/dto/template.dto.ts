import type { PaymentCurrency } from "../models/payment/payment.interface";
import type { TemplateCategoryKind } from "../models/templateCategory/templateCategory.interface";
import type { ProductImageOutDto } from "./product.dto";

/** A template category, for admins. */
export interface TemplateCategoryOutDto {
  id: string;
  name: string;
  kind: TemplateCategoryKind;
  /** Customers only see active ones. */
  isActive: boolean;
  /** Templates in it, deleted ones left out. */
  templateCount: number;
}

export interface CreateTemplateCategoryDto {
  name: string;
  kind: TemplateCategoryKind;
  isActive: boolean;
}

export type UpdateTemplateCategoryDto = Partial<CreateTemplateCategoryDto>;

/** One website template as customers see it; never its file. */
export interface GalleryTemplateOutDto {
  id: string;
  name: string;
  /** Markdown. */
  description: string;
  color: string;
  /** In display order; the first is the cover. */
  images: ProductImageOutDto[];
  /** The demo page is /demo/<slug>; null when there is none. */
  demoSlug: string | null;
  pageCount: number;
  /** Active categories only. */
  categoryIds: string[];
  currency: PaymentCurrency;
  /**
   * Whole rupiah, or US cents; 0 is free. Null when it cannot be bought
   * (any more, or in this region): only its owners see it.
   */
  price: number | null;
  /** The signed-in user owns it, so using it costs nothing. */
  owned: boolean;
}

export interface TemplateGalleryOutDto {
  /** Every active one, by name, whether or not a template is in it. */
  categories: { id: string; name: string; kind: TemplateCategoryKind }[];
  templates: GalleryTemplateOutDto[];
}
