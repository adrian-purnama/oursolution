import type { HydratedDocument } from "mongoose";
import type {
  GalleryTemplateOutDto,
  TemplateGalleryOutDto,
} from "../../dto/template.dto";
import type { ProductInterface } from "../../models/product/product.interface";
import { ProductModel } from "../../models/product/product.model";
import { TemplateCategoryModel } from "../../models/templateCategory/templateCategory.model";
import type { BillingRegion } from "../../models/user/user.interface";
import { UserError } from "../../utils/userError";
import { imagesOf } from "../product/product.service";
import { purchaseService } from "../purchase/purchase.service";

type ProductDoc = HydratedDocument<ProductInterface>;

/** Templates customers may buy: marked ready, with a file, not deleted. */
const ON_SALE = {
  showOnPricingPage: true,
  deletedAt: null,
  template: { $ne: null },
  templateFile: { $ne: null },
} as const;

function isOnSale(product: ProductDoc): boolean {
  return product.showOnPricingPage && !product.deletedAt;
}

/** Website templates as customers find, own and use them. */
export class WebsiteTemplateService {
  /**
   * The templates a visitor can pick: those sold in their region and, for
   * a signed-in user, those they own, on sale or not.
   */
  async gallery(
    userId: string | null,
    region: BillingRegion,
  ): Promise<TemplateGalleryOutDto> {
    const [ownedIds, categories] = await Promise.all([
      userId ? purchaseService.ownedProductIds(userId) : [],
      TemplateCategoryModel.find({ isActive: true })
        .collation({ locale: "en", strength: 2 })
        .sort({ name: 1 })
        .exec(),
    ]);
    const products = await ProductModel.find({
      $or: [
        ON_SALE,
        {
          _id: { $in: ownedIds },
          template: { $ne: null },
          templateFile: { $ne: null },
        },
      ],
    })
      .sort({ createdAt: -1 })
      .exec();

    const owned = new Set(ownedIds.map(String));
    const active = new Set(categories.map((category) => String(category._id)));
    const templates = products
      .map((product) => toGalleryOut(product, region, owned, active))
      .filter((template) => template.owned || template.price !== null);
    return {
      categories: categories.map((category) => ({
        id: String(category._id),
        name: category.name,
        kind: category.kind,
      })),
      templates,
    };
  }

  /** A template the user may pick for a new website: on sale, or theirs. */
  async pickable(userId: string, templateId: string): Promise<ProductDoc> {
    const product = await this.find(templateId);
    if (
      !isOnSale(product) &&
      !(await purchaseService.owns(userId, templateId))
    ) {
      throw new UserError("This template is no longer available", 404);
    }
    return product;
  }

  /** A template the user may put on a website now: only one they own. */
  async usable(userId: string, templateId: string): Promise<ProductDoc> {
    const product = await this.find(templateId);
    if (!(await purchaseService.owns(userId, templateId))) {
      throw new UserError("Get this template first, then use it", 403);
    }
    return product;
  }

  private async find(templateId: string): Promise<ProductDoc> {
    const product = await ProductModel.findById(templateId).exec();
    if (!product?.template || !product.templateFile) {
      throw new UserError("This template is no longer available", 404);
    }
    return product;
  }
}

function toGalleryOut(
  product: ProductDoc,
  region: BillingRegion,
  owned: ReadonlySet<string>,
  activeCategories: ReadonlySet<string>,
): GalleryTemplateOutDto {
  const intl = region === "INTL";
  const price = intl ? (product.priceUsdCents ?? null) : product.priceIdr;
  return {
    id: product.id as string,
    name: product.name,
    description: product.description,
    color: product.color,
    images: imagesOf(product),
    demoSlug: product.templateDemo?.buildId ? product.templateDemo.slug : null,
    pageCount: product.templateFile?.pageCount ?? 0,
    categoryIds: (product.template?.categoryIds ?? [])
      .map(String)
      .filter((id) => activeCategories.has(id)),
    currency: intl ? "USD" : "IDR",
    price: isOnSale(product) ? price : null,
    owned: owned.has(product.id as string),
  };
}

export const websiteTemplateService = new WebsiteTemplateService();
