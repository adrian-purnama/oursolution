import { Types, type HydratedDocument } from "mongoose";
import {
  deletePublicFile,
  publicFileUrl,
  updatePublicFile,
} from "../../buckets/publicBucket";
import {
  deleteTemplateFile,
  openTemplateDownload,
  uploadTemplateFile,
} from "../../buckets/templateBucket";
import { templateDemoService } from "../templateDemo/templateDemo.service";
import type {
  CreateProductDto,
  PricingProductOutDto,
  ProductImageOutDto,
  AdminProductOutDto,
  ProductOutDto,
  ProductSummaryDto,
  UpdateProductDto,
} from "../../dto/product.dto";
import {
  MAX_PRODUCT_IMAGES,
  type DeploymentCommand,
  type DeploymentDomain,
  type DeploymentVariable,
  type ProductInterface,
  type ProductNotice,
  type ProductTemplateFile,
  type ProductVariant,
} from "../../models/product/product.interface";
import { ProductModel } from "../../models/product/product.model";
import { PaymentModel } from "../../models/payment/payment.model";
import { PurchaseModel } from "../../models/purchase/purchase.model";
import { UserProductPeriodModel } from "../../models/userProductPeriod/userProductPeriod.model";
import { env } from "../../environment/env";
import { normalizeImage } from "../../utils/image";
import {
  draftEntries,
  dropUnusedMedia,
  HIDDEN_FROM_SEARCH,
  readSiteBundle,
} from "../../utils/siteBundle";
import { CustomAppModel } from "../../models/customApp/customApp.model";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import { RedeemCodeModel } from "../../models/redeemCode/redeemCode.model";
import type { BillingRegion } from "../../models/user/user.interface";
import {
  fitVariants,
  removedVariantIds,
  variantsOf,
  type VariantHost,
} from "./product.variants";
import { UserError } from "../../utils/userError";
import { templateCategoryService } from "../templateCategory/templateCategory.service";

export type ProductDoc = HydratedDocument<ProductInterface>;

export class ProductNotFoundError extends UserError {
  constructor() {
    super("Product not found", 404);
  }
}

/** Only one product hosts websites: the one the website wizard sells. */
export class WebsiteHostingTakenError extends UserError {
  constructor(holder: string) {
    super(
      `Only one product can host websites, and "${holder}" already does. Turn website hosting off there first.`,
      409,
    );
  }
}

/** Products that host websites and are not deleted. */
const WEBSITE_HOSTING = {
  "deployment.siteSetup": { $ne: null },
  deletedAt: null,
} as const;

/** Plain copies: products saved before notices existed have none. */
export function noticesOf(product: ProductDoc): ProductNotice[] {
  return (product.notices ?? []).map(({ tone, text }) => ({ tone, text }));
}

/** The product's images in display order. */
export function imagesOf(product: ProductDoc): ProductImageOutDto[] {
  return (product.images ?? []).map((id) => ({
    id: id.toString(),
    url: publicFileUrl(id) as string,
  }));
}

/** The cover image: the first one. */
function coverUrl(product: ProductDoc): string | null {
  return publicFileUrl(product.images?.[0] ?? null);
}

/**
 * The current image ids in the order given. `ids` must name every current
 * image exactly once, so a stale page cannot drop or duplicate one.
 */
export function reorderImageIds(current: string[], ids: string[]): string[] {
  const same =
    ids.length === current.length &&
    new Set(ids).size === ids.length &&
    ids.every((id) => current.includes(id));
  if (!same) {
    throw new Error(
      "The images changed since the page loaded; reload and try again",
    );
  }
  return ids;
}

/**
 * The public shape: no deployment or access link, and only the prices of
 * the visitor's region. Indonesia sees rupiah and the admin's pricing
 * texts; everyone else sees US dollars (their pricing texts are rupiah, so
 * they are left empty) and only what has a dollar price.
 */
export function toPricingProductOut(
  product: ProductDoc,
  region: BillingRegion = "ID",
): PricingProductOutDto {
  const intl = region === "INTL";
  const isSubscription = product.kind === "subscription";
  const variants = isSubscription
    ? variantsOf(product).flatMap((variant) => {
        const price = intl ? variant.priceUsdCents : variant.priceIdr;
        if (price === null) return [];
        return [
          {
            id: variant.id,
            name: variant.name,
            specs: variant.specs,
            pricingText: intl ? "" : variant.pricingText,
            description: variant.description,
            price,
            durationDays: variant.durationDays,
          },
        ];
      })
    : [];
  const ownPrice = intl ? (product.priceUsdCents ?? null) : product.priceIdr;
  const prices = isSubscription
    ? variants.map((variant) => variant.price)
    : ownPrice === null
      ? []
      : [ownPrice];
  return {
    id: product.id,
    name: product.name,
    kind: product.kind,
    color: product.color,
    imageUrl: coverUrl(product),
    images: imagesOf(product),
    pricingText: intl ? "" : product.pricingText,
    description: product.description,
    notices: noticesOf(product),
    durationDays: product.durationDays,
    currency: intl ? "USD" : "IDR",
    price: prices.length > 0 ? Math.min(...prices) : null,
    variants,
    website: isWebsite(product),
  };
}

function deploymentListsOf(deployment: {
  variables: DeploymentVariable[];
  domains: DeploymentDomain[];
  commands?: DeploymentCommand[];
}) {
  return {
    variables: deployment.variables.map(({ key, value, visibility }) => ({
      key,
      value,
      visibility,
    })),
    domains: deployment.domains.map(({ serviceName, subdomain, port }) => ({
      serviceName,
      subdomain,
      port,
    })),
    commands: (deployment.commands ?? []).map(
      ({ id, label, serviceName, command }) => ({
        id,
        label,
        serviceName,
        command,
      }),
    ),
  };
}

/** Plain copies: products saved before variants existed have none. */
function variantListOf(product: ProductDoc): ProductVariant[] {
  return (product.variants ?? []).map(
    ({
      id,
      name,
      specs,
      pricingText,
      description,
      priceIdr,
      priceUsdCents,
      durationDays,
      deployment,
      composeFile,
    }) => ({
      id,
      name,
      specs,
      pricingText: pricingText ?? "",
      description: description ?? "",
      priceIdr,
      priceUsdCents: priceUsdCents ?? null,
      durationDays,
      deployment: deployment
        ? {
            composeFile: deployment.composeFile,
            ...deploymentListsOf(deployment),
          }
        : null,
      composeFile: composeFile ?? null,
    }),
  );
}

export function toProductOut(product: ProductDoc): ProductOutDto {
  return {
    id: product.id,
    name: product.name,
    kind: product.kind,
    color: product.color,
    imageUrl: coverUrl(product),
    images: imagesOf(product),
    pricingText: product.pricingText,
    description: product.description,
    notices: noticesOf(product),
    priceIdr: product.priceIdr,
    priceUsdCents: product.priceUsdCents ?? null,
    durationDays: product.durationDays,
    deployment: product.deployment
      ? {
          type: product.deployment.type,
          projectId: product.deployment.projectId,
          name: product.deployment.name,
          composeFile: product.deployment.composeFile,
          ...deploymentListsOf(product.deployment),
          siteSetup: product.deployment.siteSetup ?? null,
        }
      : null,
    variantName: product.variantName ?? "",
    variantSpecs: product.variantSpecs ?? "",
    variants: variantListOf(product),
    periodPlans: (product.periodPlans ?? []).map(
      ({ periods, discountPercent }) => ({ periods, discountPercent }),
    ),
    accessUrl: product.accessUrl,
    template: product.template
      ? {
          categoryIds: (product.template.categoryIds ?? []).map(String),
          version: product.template.version,
        }
      : null,
    templateFile: product.templateFile
      ? {
          name: product.templateFile.name,
          sizeBytes: product.templateFile.sizeBytes,
          uploadedAt: product.templateFile.uploadedAt.toISOString(),
          siteName: product.templateFile.siteName,
          pageCount: product.templateFile.pageCount,
          pictureCount: product.templateFile.pictureCount,
          warnings: [...product.templateFile.warnings],
        }
      : null,
    templateDemo: product.templateDemo
      ? {
          slug: product.templateDemo.slug,
          builtAt: product.templateDemo.builtAt?.toISOString() ?? null,
          error: product.templateDemo.error,
        }
      : null,
    showOnPricingPage: product.showOnPricingPage,
    deletedAt: product.deletedAt?.toISOString() ?? null,
  };
}

/** A template customers may buy must have the site they pay for. */
function assertTemplateReady(
  product: Pick<ProductInterface, "template" | "showOnPricingPage">,
  file: Pick<ProductTemplateFile, "warnings"> | null,
): void {
  if (!product.template || !product.showOnPricingPage) return;
  if (!file) {
    throw new Error("Upload the template's ZIP before marking it ready");
  }
  // Every site made from it would stay out of Google too.
  if (file.warnings.includes(HIDDEN_FROM_SEARCH)) {
    throw new Error(
      "This template hides itself from Google, and so would every site made from it. Remove noindex, publish, export again and upload the new ZIP",
    );
  }
}

/** A website: a product whose deploys set up an Instatic site. */
export function isWebsite(product: Pick<ProductDoc, "deployment">): boolean {
  return product.deployment?.siteSetup === "instatic";
}

export function toProductSummary(product: ProductDoc): ProductSummaryDto {
  return {
    id: product.id,
    name: product.name,
    kind: product.kind,
    color: product.color,
    imageUrl: coverUrl(product),
    website: isWebsite(product),
    websiteTemplate: Boolean(product.template),
  };
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === 11000
  );
}

function rethrowDuplicate(error: unknown): never {
  if (isDuplicateKeyError(error)) {
    throw new Error(
      "A product with this name already exists (it may be deleted: restore or rename it)",
    );
  }
  throw error;
}

/**
 * Why a product cannot be soft deleted right now, or null when it can.
 * A subscription must not be running or scheduled for anyone; a one-time
 * product can always go, since owners keep it.
 */
export function softDeleteBlocker(
  kind: ProductInterface["kind"],
  livePeriods: number,
): string | null {
  if (kind === "subscription" && livePeriods > 0) {
    return `${livePeriods} running or scheduled period(s) still use this subscription. Stop or delete them on the users' plans first.`;
  }
  return null;
}

/** Running or scheduled at `now`. */
function liveFilter(now: Date) {
  return { $or: [{ endsAt: null }, { endsAt: { $gt: now } }] };
}

/**
 * The subdomain part of a full host saved before domains were split:
 * "n8n-${USERNAME}.example.com" gives "n8n-${USERNAME}" when the deploy
 * domain is example.com, else everything before the first dot.
 */
export function subdomainFromHost(host: string, domain: string | null): string {
  const value = host.trim();
  if (domain && value.endsWith(`.${domain}`)) {
    return value.slice(0, -(domain.length + 1));
  }
  return value.split(".")[0] ?? "";
}

export class ProductService {
  /**
   * Products saved when a domain held a full `host` get a `subdomain`
   * instead. Runs at startup; returns how many products it changed.
   */
  async migrateLegacyDomains(): Promise<number> {
    type LegacyDomain = {
      serviceName?: string;
      host?: string;
      subdomain?: string;
      port?: number;
    };
    const legacy = await ProductModel.collection
      .find<{ _id: Types.ObjectId; deployment: { domains: LegacyDomain[] } }>({
        "deployment.domains.host": { $exists: true },
      })
      .toArray();
    for (const product of legacy) {
      const domains = product.deployment.domains.map((item) => ({
        serviceName: item.serviceName ?? "",
        subdomain:
          item.subdomain ??
          subdomainFromHost(item.host ?? "", env.deployDomain),
        port: item.port ?? 0,
      }));
      await ProductModel.collection.updateOne(
        { _id: product._id },
        { $set: { "deployment.domains": domains } },
      );
    }
    return legacy.length;
  }

  /**
   * Products saved with a single `image` get it as the first of `images`.
   * Runs at startup; returns how many products it changed.
   */
  async migrateLegacyImages(): Promise<number> {
    const legacy = await ProductModel.collection
      .find<{
        _id: Types.ObjectId;
        image: Types.ObjectId | null;
        images?: Types.ObjectId[];
      }>({ image: { $exists: true } })
      .toArray();
    for (const product of legacy) {
      const images = product.images ?? [];
      const old = product.image;
      if (old && !images.some((id) => id.equals(old))) images.unshift(old);
      await ProductModel.collection.updateOne(
        { _id: product._id },
        { $set: { images }, $unset: { image: "" } },
      );
    }
    return legacy.length;
  }

  async list(): Promise<AdminProductOutDto[]> {
    const [products, customApps] = await Promise.all([
      ProductModel.find().sort({ priceIdr: 1, name: 1 }).exec(),
      CustomAppModel.find().select("productId userId").lean().exec(),
    ]);
    const customerOf = new Map(
      customApps.map((app) => [String(app.productId), String(app.userId)]),
    );
    return products.map((product) => ({
      ...toProductOut(product),
      customAppUserId: customerOf.get(product.id) ?? null,
    }));
  }

  /** The shop in a region: products it cannot be sold in are left out. */
  async listPricing(
    region: BillingRegion = "ID",
  ): Promise<PricingProductOutDto[]> {
    const products = await ProductModel.find({
      showOnPricingPage: true,
      deletedAt: null,
      // Templates are not hosting: they get their own gallery.
      template: null,
    })
      .sort({ priceIdr: 1, name: 1 })
      .exec();
    return products
      .map((product) => toPricingProductOut(product, region))
      .filter((product) => product.price !== null)
      .sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
  }

  /** Public: one product, only while it is published and not deleted. */
  async getPricing(
    id: string,
    region: BillingRegion = "ID",
  ): Promise<PricingProductOutDto> {
    const product = await ProductModel.findOne({
      _id: id,
      showOnPricingPage: true,
      deletedAt: null,
      template: null,
    }).exec();
    if (!product) throw new ProductNotFoundError();
    return toPricingProductOut(product, region);
  }

  /**
   * Public: the website hosting product, as the website wizard sells it.
   * Null when no product hosts websites.
   */
  async getWebsite(
    region: BillingRegion = "ID",
  ): Promise<PricingProductOutDto | null> {
    const product = await ProductModel.findOne(WEBSITE_HOSTING).exec();
    return product ? toPricingProductOut(product, region) : null;
  }

  /** Refuses a second website hosting product. */
  private async assertOnlyWebsite(
    product: Pick<ProductDoc, "deployment">,
    id?: string,
  ): Promise<void> {
    if (!isWebsite(product)) return;
    const holder = await ProductModel.findOne({
      ...WEBSITE_HOSTING,
      ...(id ? { _id: { $ne: id } } : {}),
    })
      .select("name")
      .exec();
    if (holder) throw new WebsiteHostingTakenError(holder.name);
  }

  async get(id: string): Promise<ProductDoc> {
    const product = await ProductModel.findById(id).exec();
    if (!product) throw new Error("Product not found");
    return product;
  }

  /** A product that is not deleted, for checkout and admin assignment. */
  async getAvailable(id: string): Promise<ProductDoc> {
    const product = await this.get(id);
    if (product.deletedAt) throw new Error("This product has been deleted");
    return product;
  }

  async create(input: CreateProductDto): Promise<ProductOutDto> {
    const variants = fitVariants(input, env.deployDomain ?? undefined);
    await this.assertOnlyWebsite(input);
    assertTemplateReady(input, null);
    await templateCategoryService.assertExist(
      input.template?.categoryIds ?? [],
    );
    let product: ProductDoc;
    try {
      product = await ProductModel.create({ ...input, variants });
    } catch (error) {
      rethrowDuplicate(error);
    }
    return toProductOut(product);
  }

  async update(id: string, patch: UpdateProductDto): Promise<ProductOutDto> {
    const product = await this.get(id);
    const before = variantListOf(product);
    if (
      patch.template !== undefined &&
      Boolean(patch.template) !== Boolean(product.template)
    ) {
      throw new Error("Whether a product is a template cannot be changed");
    }
    if (patch.template) {
      await templateCategoryService.assertExist(patch.template.categoryIds);
    }
    product.set(patch);
    // Only when it matters, so an old template on sale can still be renamed.
    if (patch.showOnPricingPage) {
      assertTemplateReady(product, product.templateFile);
    }
    if (!product.deletedAt) await this.assertOnlyWebsite(product, product.id);
    const variants = variantListOf(product);
    const host: VariantHost = {
      kind: product.kind,
      name: product.name,
      priceIdr: product.priceIdr,
      priceUsdCents: product.priceUsdCents ?? null,
      durationDays: product.durationDays,
      pricingText: product.pricingText,
      description: product.description,
      deployment: product.deployment,
      variantName: product.variantName ?? "",
      variantSpecs: product.variantSpecs ?? "",
      variants,
    };
    // Checked on every save: a new compose file for the product must still
    // mount what its variants mount.
    product.variants = fitVariants(host, env.deployDomain ?? undefined);
    await this.assertVariantsUnused(
      product,
      removedVariantIds(before, product.variants),
    );
    try {
      await product.save();
    } catch (error) {
      rethrowDuplicate(error);
    }
    return toProductOut(product);
  }

  /**
   * A variant that someone is on, or will be, or that a service runs,
   * cannot be removed: nothing would say what they have.
   */
  private async assertVariantsUnused(
    product: ProductDoc,
    ids: string[],
    now: Date = new Date(),
  ): Promise<void> {
    if (ids.length === 0) return;
    const [periods, deployments, invoices, codes] = await Promise.all([
      UserProductPeriodModel.countDocuments({
        productId: product._id,
        variantId: { $in: ids },
        ...liveFilter(now),
      }).exec(),
      DeploymentModel.countDocuments({
        productId: product._id,
        deployedVariantId: { $in: ids },
      }).exec(),
      // Paying one later would grant a variant that no longer exists.
      PaymentModel.countDocuments({
        status: "pending",
        expiresAt: { $gt: now },
        items: {
          $elemMatch: { productId: product._id, variantId: { $in: ids } },
        },
      }).exec(),
      RedeemCodeModel.countDocuments({
        productId: product._id,
        variantId: { $in: ids },
        redeemedAt: null,
        $or: [{ validUntil: null }, { validUntil: { $gt: now } }],
      }).exec(),
    ]);
    if (periods + deployments + invoices + codes > 0) {
      throw new Error(
        `A removed variant is still used by ${periods} running or scheduled period(s), ${deployments} service(s), ${invoices} unpaid invoice(s) and ${codes} unused redeem code(s). Move or let them finish first.`,
      );
    }
  }

  /** Add an image after the others; the first one stays the cover. */
  async addImage(id: string, buffer: Buffer): Promise<ProductOutDto> {
    const product = await this.get(id);
    const full = `A product can have at most ${MAX_PRODUCT_IMAGES} images`;
    if (product.images.length >= MAX_PRODUCT_IMAGES) throw new Error(full);
    // Re-encoding strips anything that is not pixel data (scripts in SVG,
    // polyglot files) and ignores the client-supplied content type.
    const image = await normalizeImage(buffer, {
      screenshot: Boolean(product.template),
    });

    await updatePublicFile({
      buffer: image.buffer,
      filename: `product-${product.id}.${image.contentType.split("/")[1]}`,
      contentType: image.contentType,
      metadata: { kind: "productImage", productId: product.id },
      onReplace: async (newId, session) => {
        // Checked again here so two uploads at once cannot pass the limit.
        const result = await ProductModel.updateOne(
          {
            _id: product._id,
            [`images.${MAX_PRODUCT_IMAGES - 1}`]: { $exists: false },
          },
          { $push: { images: newId } },
          { session },
        );
        if (result.modifiedCount === 0) throw new Error(full);
      },
    });

    return toProductOut(await this.get(id));
  }

  /** Put the images in a new order; the first becomes the cover. */
  async reorderImages(id: string, ids: string[]): Promise<ProductOutDto> {
    const product = await this.get(id);
    const order = reorderImageIds(
      product.images.map((image) => image.toString()),
      ids,
    );
    product.images = order.map((image) => new Types.ObjectId(image));
    await product.save();
    return toProductOut(product);
  }

  /** Remove one image and its file. */
  async removeImage(id: string, imageId: string): Promise<ProductOutDto> {
    const product = await this.get(id);
    const image = product.images.find((item) => item.toString() === imageId);
    if (!image) throw new Error("Image not found");

    await ProductModel.updateOne(
      { _id: product._id },
      { $pull: { images: image } },
    );
    await deletePublicFile(image);
    return toProductOut(await this.get(id));
  }

  /** Upload or replace a template's site export, and make its demo. */
  async setTemplateFile(
    id: string,
    uploaded: Buffer,
    originalName: string,
  ): Promise<ProductOutDto> {
    const product = await this.get(id);
    if (!product.template) throw new Error("This product is not a template");
    let buffer = uploaded;
    let summary = readSiteBundle(buffer);
    assertTemplateReady(product, summary);
    // A branch's export is all drafts, which a new site would not show.
    const entries = draftEntries(buffer);
    const published =
      entries && (await templateDemoService.publish(buffer, entries));
    buffer = dropUnusedMedia(published || buffer);
    summary = readSiteBundle(buffer);
    assertTemplateReady(product, summary);
    const name = originalName.slice(-120);

    const { id: fileId } = await uploadTemplateFile({
      buffer,
      filename: name,
      productId: product._id,
    });
    let before: ProductDoc | null;
    try {
      // The old product back, so its file goes even when two uploads race.
      before = await ProductModel.findOneAndUpdate(
        { _id: product._id },
        {
          $set: {
            templateFile: {
              fileId,
              name,
              sizeBytes: buffer.length,
              uploadedAt: new Date(),
              ...summary,
            },
          },
        },
        { returnDocument: "before" },
      ).exec();
      if (!before) throw new ProductNotFoundError();
    } catch (error) {
      await deleteTemplateFile(fileId);
      throw error;
    }
    if (before.templateFile) {
      await deleteTemplateFile(before.templateFile.fileId);
    }
    await templateDemoService.build(await this.get(id), buffer);
    return toProductOut(await this.get(id));
  }

  /** Make the demo again from the stored file, e.g. after it failed. */
  async rebuildTemplateDemo(id: string): Promise<ProductOutDto> {
    const zip = await this.readTemplateFile(id);
    await templateDemoService.build(await this.get(id), zip);
    return toProductOut(await this.get(id));
  }

  /** A template's site export, for an admin to download. */
  async openTemplateFile(id: string) {
    const { templateFile } = await this.get(id);
    if (!templateFile) throw new UserError("No file uploaded yet", 404);
    return {
      name: templateFile.name,
      stream: openTemplateDownload(templateFile.fileId),
    };
  }

  /** The whole export, to put on a site or in a demo. */
  async readTemplateFile(id: string): Promise<Buffer> {
    const { stream } = await this.openTemplateFile(id);
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk as Buffer);
    return Buffer.concat(chunks);
  }

  /** Hide a product everywhere new; existing owners keep it. Can be restored. */
  async softDelete(id: string, now: Date = new Date()): Promise<ProductOutDto> {
    const product = await this.get(id);
    if (product.deletedAt) return toProductOut(product);
    if (await CustomAppModel.exists({ productId: product._id })) {
      throw new Error(
        "A custom app is paid with this product. Remove it under Custom apps instead",
      );
    }

    const livePeriods = await UserProductPeriodModel.countDocuments({
      productId: product._id,
      ...liveFilter(now),
    }).exec();
    const blocker = softDeleteBlocker(product.kind, livePeriods);
    if (blocker) throw new Error(blocker);

    product.deletedAt = now;
    await product.save();
    return toProductOut(product);
  }

  async restore(id: string): Promise<ProductOutDto> {
    const product = await this.get(id);
    await this.assertOnlyWebsite(product, product.id);
    product.deletedAt = null;
    await product.save();
    return toProductOut(product);
  }

  /** Remove a deleted product for good, only when nothing refers to it. */
  async deletePermanently(id: string): Promise<void> {
    const product = await this.get(id);
    if (!product.deletedAt) {
      throw new Error(
        "Delete the product first; only deleted products can be removed for good",
      );
    }

    const [periods, purchases, payments] = await Promise.all([
      UserProductPeriodModel.countDocuments({ productId: product._id }).exec(),
      PurchaseModel.countDocuments({ productId: product._id }).exec(),
      PaymentModel.countDocuments({
        "items.productId": product._id,
      }).exec(),
    ]);
    if (periods + purchases + payments > 0) {
      throw new Error(
        `Still referenced by ${periods} period(s), ${purchases} purchase(s) and ${payments} payment(s), so it can only stay deleted, not be removed for good.`,
      );
    }

    await product.deleteOne();
    for (const image of product.images) await deletePublicFile(image);
    if (product.templateFile) {
      await deleteTemplateFile(product.templateFile.fileId);
    }
    if (product.templateDemo) await templateDemoService.remove(product._id);
  }
}

export const productService = new ProductService();
