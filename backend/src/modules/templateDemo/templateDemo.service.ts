import { Types } from "mongoose";
import {
  deleteDemoFiles,
  openDemoFile,
  saveDemoFile,
} from "../../buckets/templateDemoBucket";
import { env } from "../../environment/env";
import { logger } from "../../logger/logger";
import type { ProductTemplateDemo } from "../../models/product/product.interface";
import { ProductModel } from "../../models/product/product.model";
import { cleanPath, isAssetPath, kindOf, moveBelow } from "./demoFiles";
import {
  NOT_FOUND_PATH,
  publishSite,
  type RenderedFile,
  renderSite,
} from "./siteRenderer";

/** Where demos are served, on this API. */
export const DEMO_PATH = "/demo";

const SAVES_AT_ONCE = 8;

export function demoSlug(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "");
  return slug || "template";
}

async function renderWithOurs(zip: Buffer): Promise<RenderedFile[]> {
  const { templateRendererUrl: url, templateRendererPassword: password } = env;
  if (!url || !password) {
    throw new Error(
      "Demos are off: set TEMPLATE_RENDERER_URL and TEMPLATE_RENDERER_PASSWORD",
    );
  }
  return renderSite(zip, { url, password });
}

/** Null without a demo maker: the ZIP then stays as it is. */
async function publishWithOurs(
  zip: Buffer,
  entries: string[],
): Promise<Buffer | null> {
  const { templateRendererUrl: url, templateRendererPassword: password } = env;
  if (!url || !password) return null;
  return publishSite(zip, entries, { url, password });
}

export class TemplateDemoService {
  constructor(
    public render = renderWithOurs,
    public publish = publishWithOurs,
  ) {}

  /**
   * Makes the demo of a template's ZIP. A failure is kept on the product for
   * the admin instead of thrown: the ZIP itself is fine without a demo, and
   * the last demo that worked stays up.
   */
  async build(
    product: {
      _id: Types.ObjectId;
      name: string;
      templateDemo?: ProductTemplateDemo | null;
    },
    zip: Buffer,
  ): Promise<void> {
    const buildId = new Types.ObjectId();
    let demo: ProductTemplateDemo;
    try {
      const files = await this.render(zip);
      const slug = product.templateDemo?.slug ?? (await this.freeSlug(product));
      const base = `${DEMO_PATH}/${slug}`;
      for (let i = 0; i < files.length; i += SAVES_AT_ONCE) {
        await Promise.all(
          files.slice(i, i + SAVES_AT_ONCE).map((file) => {
            const kind = kindOf(file.contentType);
            return saveDemoFile({
              productId: product._id,
              buildId,
              path: file.path,
              contentType: file.contentType,
              body:
                kind === "other"
                  ? file.body
                  : Buffer.from(
                      moveBelow(file.body.toString("utf8"), kind, base),
                    ),
            });
          }),
        );
      }
      demo = { slug, buildId, builtAt: new Date(), error: null };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      logger.warn(message, "templateDemo.service", "build");
      await deleteDemoFiles({ buildId });
      demo = {
        slug: product.templateDemo?.slug ?? null,
        buildId: product.templateDemo?.buildId ?? null,
        builtAt: product.templateDemo?.builtAt ?? null,
        error: message,
      };
    }
    await ProductModel.updateOne(
      { _id: product._id },
      { $set: { templateDemo: demo } },
    ).exec();
    if (!demo.error) {
      await deleteDemoFiles({ productId: product._id, keep: buildId });
    }
  }

  /** The name in the address; it stays when the template is renamed. */
  private async freeSlug(product: {
    _id: Types.ObjectId;
    name: string;
  }): Promise<string> {
    const wanted = demoSlug(product.name);
    for (let n = 1; ; n += 1) {
      const slug = n === 1 ? wanted : `${wanted}-${n}`;
      const taken = await ProductModel.exists({
        "templateDemo.slug": slug,
        _id: { $ne: product._id },
      });
      if (!taken) return slug;
    }
  }

  private find(slug: string) {
    return ProductModel.findOne({
      "templateDemo.slug": slug,
      "templateDemo.buildId": { $ne: null },
      deletedAt: null,
    }).exec();
  }

  /** Public: what the demo page shows around the demo. */
  async info(slug: string): Promise<{ name: string } | null> {
    const product = await this.find(slug);
    return product ? { name: product.name } : null;
  }

  /** Public: a page or file of the demo, or its "page not found" page. */
  async open(slug: string, requested: string) {
    const buildId = (await this.find(slug))?.templateDemo?.buildId;
    const path = cleanPath(requested);
    if (!buildId || !path) return null;
    const file = await openDemoFile(buildId, path);
    if (file) return { ...file, status: 200, asset: isAssetPath(path) };
    if (isAssetPath(path)) return null;
    const missing = await openDemoFile(buildId, NOT_FOUND_PATH);
    return missing && { ...missing, status: 404, asset: false };
  }

  async remove(productId: Types.ObjectId): Promise<void> {
    await deleteDemoFiles({ productId });
  }
}

export const templateDemoService = new TemplateDemoService();
