import assert from "node:assert/strict";
import { after, afterEach, before, describe, it } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose, { Types } from "mongoose";
import { ProductModel } from "../../models/product/product.model";
import { TemplateCategoryModel } from "../../models/templateCategory/templateCategory.model";
import { siteBundle, siteManifest } from "../../utils/siteBundle.fixture";
import {
  parseCreateProductDto,
  parseUpdateProductDto,
} from "../../validation/product";
import type { RenderedFile } from "../templateDemo/siteRenderer";
import { templateDemoService } from "../templateDemo/templateDemo.service";
import { productService } from "./product.service";

let mongo: MongoMemoryServer;

const page = (path: string, html: string): RenderedFile => ({
  path,
  contentType: "text/html; charset=utf-8",
  body: Buffer.from(html),
});
const SITE = [
  page("/", '<a href="/menu">Menu</a><img src="/uploads/mug.webp">'),
  page("/menu", "<h1>Menu</h1>"),
  page("404", "<h1>Gone</h1>"),
  {
    path: "/uploads/mug.webp",
    contentType: "image/webp",
    body: Buffer.from("mug"),
  },
];

/** What a visitor gets: the status and the text, or null. */
async function visit(slug: string, path: string) {
  const file = await templateDemoService.open(slug, path);
  if (!file) return null;
  const chunks: Buffer[] = [];
  for await (const chunk of file.stream) chunks.push(chunk as Buffer);
  return [file.status, Buffer.concat(chunks).toString()];
}

before(async () => {
  templateDemoService.render = async () => SITE;
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: "templates-test" });
  await TemplateCategoryModel.create({ _id: FOOD, name: "Food" });
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

afterEach(async () => {
  await ProductModel.deleteMany({});
  templateDemoService.render = async () => SITE;
  templateDemoService.publish = async () => null;
  for (const bucket of ["websiteTemplates", "templateDemos"]) {
    for (const name of ["files", "chunks"]) {
      await mongoose.connection
        .db!.collection(`${bucket}.${name}`)
        .deleteMany({});
    }
  }
});

const FOOD = "66f000000000000000000001";

const BODY = {
  name: "Kedai Blirik",
  kind: "oneTime",
  color: "#126b41",
  priceIdr: 250_000,
  template: {
    categoryIds: [FOOD, FOOD],
    version: " 1.0 ",
  },
};

const create = () => productService.create(parseCreateProductDto(BODY));

async function storedFiles(bucket = "websiteTemplates"): Promise<number> {
  return mongoose.connection.db!.collection(`${bucket}.files`).countDocuments();
}

describe("parsing a template", () => {
  it("keeps its details on a one-time product only", () => {
    assert.deepEqual(parseCreateProductDto(BODY).template, {
      categoryIds: [new Types.ObjectId(FOOD)],
      version: "1.0",
    });
    const plan = parseCreateProductDto({ ...BODY, kind: "subscription" });
    assert.equal(plan.template, null);
  });

  it("refuses a category that is not one", () => {
    assert.throws(() =>
      parseCreateProductDto({ ...BODY, template: { categoryIds: ["x"] } }),
    );
  });
});

describe("a template product", () => {
  it("can only be marked ready once it has its file", async () => {
    await assert.rejects(
      productService.create(
        parseCreateProductDto({ ...BODY, showOnPricingPage: true }),
      ),
      /Upload the template/,
    );
    const { id } = await create();
    const ready = parseUpdateProductDto({ showOnPricingPage: true }, "oneTime");
    await assert.rejects(
      productService.update(id, ready),
      /Upload the template/,
    );

    await productService.setTemplateFile(
      id,
      siteBundle(siteManifest()),
      "a.zip",
    );
    const saved = await productService.update(id, ready);
    assert.equal(saved.showOnPricingPage, true);
    assert.equal(saved.templateFile?.pageCount, 1);
  });

  it("stays out of the public shop", async () => {
    const { id } = await create();
    await productService.setTemplateFile(
      id,
      siteBundle(siteManifest()),
      "a.zip",
    );
    await productService.update(id, { showOnPricingPage: true });
    assert.deepEqual(await productService.listPricing(), []);
    await assert.rejects(productService.getPricing(id), /not found/);
  });

  it("keeps one file: replaced ones and a removed template's go", async () => {
    const { id } = await create();
    const first = siteBundle(siteManifest());
    await productService.setTemplateFile(id, first, "first.zip");
    const second = siteBundle({ ...siteManifest(), site: { name: "Kedai 2" } });
    const saved = await productService.setTemplateFile(
      id,
      second,
      "second.zip",
    );
    assert.equal(saved.templateFile?.siteName, "Kedai 2");
    assert.equal(await storedFiles(), 1);

    const { name, stream } = await productService.openTemplateFile(id);
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk as Buffer);
    assert.equal(name, "second.zip");
    assert.ok(Buffer.concat(chunks).equals(second));

    await productService.softDelete(id);
    await productService.deletePermanently(id);
    assert.equal(await storedFiles(), 0);
  });

  it("keeps the good file when a bad one is uploaded", async () => {
    const { id } = await create();
    await productService.setTemplateFile(
      id,
      siteBundle(siteManifest()),
      "a.zip",
    );
    await assert.rejects(
      productService.setTemplateFile(id, Buffer.from("no"), "b.zip"),
      /not a site export/,
    );
    const product = await productService.get(id);
    assert.equal(product.templateFile?.name, "a.zip");
    assert.equal(await storedFiles(), 1);
  });

  it("cannot turn into another product, or another product into it", async () => {
    const { id } = await create();
    await assert.rejects(
      productService.update(id, { template: null }),
      /cannot be changed/,
    );
    const other = await productService.create(
      parseCreateProductDto({ ...BODY, name: "Workflow", template: null }),
    );
    await assert.rejects(
      productService.update(other.id, {
        template: { categoryIds: [], version: "" },
      }),
      /cannot be changed/,
    );
    await assert.rejects(
      productService.setTemplateFile(
        other.id,
        siteBundle(siteManifest()),
        "a.zip",
      ),
      /not a template/,
    );
  });
});

describe("an export of a branch", () => {
  const branch = siteBundle({ ...siteManifest(), publication: undefined });

  it("is published first, and that ZIP is kept", async () => {
    const { id } = await create();
    const live = siteBundle(siteManifest());
    templateDemoService.publish = async (zip) => {
      assert.deepEqual(zip, branch);
      return live;
    };
    const saved = await productService.setTemplateFile(id, branch, "a.zip");
    assert.deepEqual(saved.templateFile?.warnings, []);
    assert.deepEqual(await productService.readTemplateFile(id), live);
  });

  it("is refused with the reason when that fails", async () => {
    const { id } = await create();
    templateDemoService.publish = async () => {
      throw new Error("Script error");
    };
    await assert.rejects(
      productService.setTemplateFile(id, branch, "a.zip"),
      /Script error/,
    );
    assert.equal(await storedFiles("websiteTemplates"), 0);
  });

  it("stays as it is, with a warning, without a demo maker", async () => {
    const { id } = await create();
    const saved = await productService.setTemplateFile(id, branch, "a.zip");
    assert.match(saved.templateFile?.warnings.join() ?? "", /never published/);
  });
});

describe("a template's demo", () => {
  const upload = (id: string) =>
    productService.setTemplateFile(id, siteBundle(siteManifest()), "a.zip");

  it("is made from the ZIP and served below its name", async () => {
    const { id } = await create();
    const saved = await upload(id);
    assert.equal(saved.templateDemo?.slug, "kedai-blirik");
    assert.equal(saved.templateDemo?.error, null);

    assert.deepEqual(await visit("kedai-blirik", "/"), [
      200,
      '<a href="/demo/kedai-blirik/menu">Menu</a><img src="/demo/kedai-blirik/uploads/mug.webp">',
    ]);
    assert.deepEqual(await visit("kedai-blirik", "/menu/?a=1"), [
      200,
      "<h1>Menu</h1>",
    ]);
    assert.deepEqual(await visit("kedai-blirik", "/uploads/mug.webp"), [
      200,
      "mug",
    ]);
    assert.deepEqual(await visit("kedai-blirik", "/nope"), [
      404,
      "<h1>Gone</h1>",
    ]);
    assert.equal(await visit("kedai-blirik", "/uploads/nope.webp"), null);
    assert.equal(await visit("other", "/"), null);
    assert.deepEqual(await templateDemoService.info("kedai-blirik"), {
      name: "Kedai Blirik",
    });
  });

  it("keeps its address when renamed, and one address per template", async () => {
    const { id } = await create();
    await upload(id);
    await productService.update(id, { name: "Warung" });
    assert.equal((await upload(id)).templateDemo?.slug, "kedai-blirik");
    const other = await create();
    assert.equal((await upload(other.id)).templateDemo?.slug, "kedai-blirik-2");
  });

  it("is replaced as a whole, and goes with the template", async () => {
    const { id } = await create();
    await upload(id);
    templateDemoService.render = async () => [page("/", "new")];
    await productService.rebuildTemplateDemo(id);
    assert.deepEqual(await visit("kedai-blirik", "/"), [200, "new"]);
    assert.equal(await storedFiles("templateDemos"), 1);

    await productService.softDelete(id);
    assert.equal(await visit("kedai-blirik", "/"), null);
    await productService.deletePermanently(id);
    assert.equal(await storedFiles("templateDemos"), 0);
  });

  it("does not stop the upload when it fails, and keeps the last one", async () => {
    const { id } = await create();
    templateDemoService.render = async () => {
      throw new Error("The demo maker does not answer. Is it running?");
    };
    const first = await upload(id);
    assert.equal(first.templateFile?.name, "a.zip");
    assert.equal(first.templateDemo?.slug, null);
    assert.match(first.templateDemo?.error ?? "", /does not answer/);

    templateDemoService.render = async () => SITE;
    const fixed = await productService.rebuildTemplateDemo(id);
    assert.equal(fixed.templateDemo?.error, null);

    templateDemoService.render = async () => {
      throw new Error("no");
    };
    const failed = await upload(id);
    assert.equal(failed.templateDemo?.error, "no");
    assert.equal((await visit("kedai-blirik", "/menu"))?.[0], 200);
    assert.equal(await storedFiles("templateDemos"), SITE.length);
  });
});
