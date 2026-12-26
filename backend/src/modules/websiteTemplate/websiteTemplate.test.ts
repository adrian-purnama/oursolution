import assert from "node:assert/strict";
import {
  after,
  afterEach,
  before,
  describe,
  it,
  type TestContext,
} from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose, { Types } from "mongoose";
import { env } from "../../environment/env";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import { DeploymentRunModel } from "../../models/deploymentRun/deploymentRun.model";
import { PaymentModel } from "../../models/payment/payment.model";
import { ProductModel } from "../../models/product/product.model";
import { PurchaseModel } from "../../models/purchase/purchase.model";
import { TemplateCategoryModel } from "../../models/templateCategory/templateCategory.model";
import { UserModel } from "../../models/user/user.model";
import { UserProductPeriodModel } from "../../models/userProductPeriod/userProductPeriod.model";
import { HIDDEN_FROM_SEARCH, readSiteBundle } from "../../utils/siteBundle";
import { siteBundle, siteManifest } from "../../utils/siteBundle.fixture";
import { parseCreateProductDto } from "../../validation/product";
import {
  parseCreateTemplateCategoryDto,
  parseUpdateTemplateCategoryDto,
  parseUseTemplateInDto,
} from "../../validation/template";
import { deploymentService } from "../deployment/deployment.service";
import { cloudflareService } from "../cloudflare/cloudflare.service";
import { dokployService } from "../dokploy/dokploy.service";
import { mailer } from "../mail/mail.service";
import { productService } from "../product/product.service";
import { InstaticRefusal, InstaticSite } from "../siteSetup/instaticSite";
import { templateCategoryService } from "../templateCategory/templateCategory.service";
import { templateDemoService } from "../templateDemo/templateDemo.service";
import { websiteTemplateService } from "./websiteTemplate.service";

const DAY = 24 * 60 * 60 * 1000;
let mongo: MongoMemoryServer;
const original = {
  applyTemplate: InstaticSite.prototype.applyTemplate,
  sendDeploymentFailure: mailer.sendDeploymentFailure,
  deploySecret: env.deploySecret,
  deployDomain: env.deployDomain,
  uptimeKumaUrl: env.uptimeKumaUrl,
};

before(async () => {
  templateDemoService.render = async () => [];
  mailer.sendDeploymentFailure = async () => true;
  Object.assign(env, {
    deploySecret: "s".repeat(40),
    deployDomain: "example.com",
    // Nothing here may make a real monitor.
    uptimeKumaUrl: null,
  });
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: "website-templates-test" });
  await Promise.all([
    DeploymentModel.init(),
    UserModel.init(),
    TemplateCategoryModel.init(),
  ]);
});

after(async () => {
  InstaticSite.prototype.applyTemplate = original.applyTemplate;
  mailer.sendDeploymentFailure = original.sendDeploymentFailure;
  Object.assign(env, {
    deploySecret: original.deploySecret,
    deployDomain: original.deployDomain,
    uptimeKumaUrl: original.uptimeKumaUrl,
  });
  await mongoose.disconnect();
  await mongo.stop();
});

afterEach(async () => {
  await Promise.all([
    DeploymentModel.deleteMany({}),
    DeploymentRunModel.deleteMany({}),
    PaymentModel.deleteMany({}),
    ProductModel.deleteMany({}),
    PurchaseModel.deleteMany({}),
    TemplateCategoryModel.deleteMany({}),
    UserProductPeriodModel.deleteMany({}),
    UserModel.collection.deleteMany({}),
  ]);
});

async function template(
  name: string,
  options: {
    categoryIds?: string[];
    onSale?: boolean;
    priceUsdCents?: number | null;
  } = {},
): Promise<string> {
  const { id } = await productService.create(
    parseCreateProductDto({
      name,
      kind: "oneTime",
      color: "#126b41",
      priceIdr: 150_000,
      priceUsdCents: options.priceUsdCents ?? null,
      template: { categoryIds: options.categoryIds ?? [], version: "" },
    }),
  );
  await productService.setTemplateFile(id, siteBundle(siteManifest()), "a.zip");
  if (options.onSale !== false) {
    await productService.update(id, { showOnPricingPage: true });
  }
  return id;
}

async function user(): Promise<string> {
  const id = new Types.ObjectId();
  await UserModel.collection.insertOne({
    _id: id,
    email: "jane@example.com",
    deployUsername: "jane",
  });
  return id.toString();
}

const own = (userId: string, productId: string) =>
  PurchaseModel.create({ userId, productId, source: "checkout" });

async function website(userId: string): Promise<string> {
  const doc = await ProductModel.create({
    name: "Website",
    kind: "subscription",
    color: "#000000",
    priceIdr: 50_000,
    durationDays: 30,
    showOnPricingPage: true,
    deployment: {
      type: "dockerCompose",
      projectId: "project",
      name: "web-${SITE}",
      composeFile: "services:\n  site:\n    image: example/site:1",
      variables: [
        {
          key: "INSTATIC_MANAGER_TOKEN",
          value: "${SECRET}",
          visibility: "hidden",
        },
      ],
      domains: [{ serviceName: "site", subdomain: "web-${SITE}", port: 80 }],
      commands: [],
      siteSetup: "instatic",
    },
  });
  await deploymentService.startWebsite(userId);
  await UserProductPeriodModel.create({
    userId,
    productId: doc.id,
    slot: 0,
    startsAt: new Date(Date.now() - DAY),
    endsAt: new Date(Date.now() + 29 * DAY),
    source: "checkout",
  });
  return doc.id as string;
}

const turnedOn = (userId: string, productId: string) =>
  DeploymentModel.updateOne(
    { userId, productId },
    {
      $set: {
        state: "running",
        dokploy: {
          projectId: "p",
          environmentId: "e",
          composeId: "c",
          appName: "a",
        },
      },
    },
  );

/** Waits for the background run to end. */
async function finished(userId: string, productId: string) {
  for (let i = 0; i < 100; i++) {
    const out = await deploymentService.get(userId, productId, "customer");
    if (out.runs[0]?.status !== "running" && out.state === "running") {
      return out;
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error("The run did not finish");
}

describe("template categories", () => {
  it("have one name each, whatever the case", async () => {
    await templateCategoryService.create({
      name: "Food",
      kind: "business",
      isActive: true,
    });
    await assert.rejects(
      templateCategoryService.create({
        name: "food",
        kind: "business",
        isActive: true,
      }),
      /already exists/,
    );
  });

  it("leave every template when deleted", async () => {
    const food = await templateCategoryService.create({
      name: "Food",
      kind: "business",
      isActive: true,
    });
    const shop = await templateCategoryService.create({
      name: "Shop",
      kind: "business",
      isActive: true,
    });
    const id = await template("Kedai", { categoryIds: [food.id, shop.id] });
    assert.equal((await templateCategoryService.list())[0]?.templateCount, 1);

    await templateCategoryService.remove(food.id);
    const saved = await productService.get(id);
    assert.deepEqual(saved.template?.categoryIds.map(String), [shop.id]);
    await assert.rejects(
      productService.update(id, {
        template: {
          categoryIds: [new Types.ObjectId(food.id)],
          version: "",
        },
      }),
      /was deleted/,
    );
  });
});

describe("the kind of a template category", () => {
  it("has to be a style or a line of business", () => {
    assert.throws(
      () => parseCreateTemplateCategoryDto({ name: "Modern" }),
      /style or line of business/,
    );
    assert.throws(
      () => parseUpdateTemplateCategoryDto({ kind: "color" }),
      /style or line of business/,
    );
    assert.deepEqual(
      parseCreateTemplateCategoryDto({ name: "Modern", kind: "style" }),
      { name: "Modern", kind: "style", isActive: true },
    );
  });

  it("can be changed", async () => {
    const modern = await templateCategoryService.create({
      name: "Modern",
      kind: "business",
      isActive: true,
    });
    const saved = await templateCategoryService.update(
      modern.id,
      parseUpdateTemplateCategoryDto({ kind: "style" }),
    );
    assert.equal(saved.kind, "style");
    assert.equal(saved.name, "Modern");
  });
});

describe("the template gallery", () => {
  it("shows what is on sale, and every active category", async () => {
    const food = await templateCategoryService.create({
      name: "Food",
      kind: "business",
      isActive: true,
    });
    const old = await templateCategoryService.create({
      name: "Old",
      kind: "business",
      isActive: false,
    });
    const unused = await templateCategoryService.create({
      name: "Unused",
      kind: "style",
      isActive: true,
    });
    const id = await template("Kedai", { categoryIds: [food.id, old.id] });
    await template("Draft", { categoryIds: [unused.id], onSale: false });

    const gallery = await websiteTemplateService.gallery(null, "ID");
    assert.deepEqual(gallery.categories, [
      { id: food.id, name: "Food", kind: "business" },
      { id: unused.id, name: "Unused", kind: "style" },
    ]);
    assert.deepEqual(
      gallery.templates.map((item) => [
        item.id,
        item.categoryIds,
        item.price,
        item.owned,
      ]),
      [[id, [food.id], 150_000, false]],
    );
  });

  it("prices abroad in dollars, leaving out what is not sold there", async () => {
    await template("Rupiah only");
    const id = await template("Everywhere", { priceUsdCents: 1_500 });
    const { templates } = await websiteTemplateService.gallery(null, "INTL");
    assert.deepEqual(
      templates.map((item) => [item.id, item.price, item.currency]),
      [[id, 1_500, "USD"]],
    );
  });

  it("keeps an owned template after it leaves the shop", async () => {
    const userId = await user();
    const id = await template("Kedai");
    await own(userId, id);
    await productService.softDelete(id);

    const mine = await websiteTemplateService.gallery(userId, "ID");
    assert.deepEqual(
      mine.templates.map((item) => [item.id, item.owned, item.price]),
      [[id, true, null]],
    );
    const { templates } = await websiteTemplateService.gallery(null, "ID");
    assert.deepEqual(templates, []);
  });
});

describe("a template hidden from Google", () => {
  it("cannot be sold", async () => {
    const manifest = siteManifest({ draft: { seo: { robots: "noindex" } } });
    assert.deepEqual(readSiteBundle(siteBundle(manifest)).warnings, [
      HIDDEN_FROM_SEARCH,
    ]);
    const id = await template("Kedai", { onSale: false });
    await productService.setTemplateFile(id, siteBundle(manifest), "b.zip");
    await assert.rejects(
      productService.update(id, { showOnPricingPage: true }),
      /hides itself from Google/,
    );
  });
});

describe("the template a new website starts with", () => {
  it("is chosen before the first deploy, and paid before it", async () => {
    const userId = await user();
    const productId = await website(userId);
    const id = await template("Kedai");

    const chosen = await deploymentService.setWebsiteTemplate(
      userId,
      productId,
      id,
    );
    assert.deepEqual(chosen.template, {
      id,
      name: "Kedai",
      status: "waiting",
      owned: false,
      locked: false,
      problem: null,
    });
    await assert.rejects(
      deploymentService.start(userId, productId, "deploy", userId, "customer"),
      /Get this template first/,
    );

    const blank = await deploymentService.setWebsiteTemplate(
      userId,
      productId,
      null,
    );
    assert.equal(blank.template, null);

    await turnedOn(userId, productId);
    await assert.rejects(
      deploymentService.setWebsiteTemplate(userId, productId, id),
      /before the website is first turned on/,
    );
  });

  it("cannot be one that is not sold and not owned", async () => {
    const userId = await user();
    const productId = await website(userId);
    const id = await template("Draft", { onSale: false });
    await assert.rejects(
      deploymentService.setWebsiteTemplate(userId, productId, id),
      /no longer available/,
    );
  });

  it("goes with the website when an unpaid invoice for both is cancelled", async () => {
    const userId = await user();
    const productId = await website(userId);
    await UserProductPeriodModel.deleteMany({});
    const id = await template("Kedai");
    const line = (product: string, kind: "oneTime" | "subscription") => ({
      productId: product,
      slot: kind === "subscription" ? 0 : null,
      name: "x",
      kind,
      unitPrice: 1,
      quantity: 1,
      amount: 1,
      durationDays: kind === "subscription" ? 30 : null,
    });
    await PaymentModel.create({
      userId,
      invoiceNumber: "INV-T-1",
      items: [line(id, "oneTime"), line(productId, "subscription")],
      amount: 2,
      provider: "test-provider",
      redirectUrl: "https://pay.example/x",
      expiresAt: new Date(Date.now() + DAY),
    });
    const { cancelledInvoices } = await deploymentService.cancelWebsiteDraft(
      userId,
      productId,
      0,
    );
    assert.deepEqual(cancelledInvoices, ["INV-T-1"]);
  });
});

describe("a template on a running website", () => {
  it("is refused to someone who does not own it", async () => {
    const userId = await user();
    const productId = await website(userId);
    await turnedOn(userId, productId);
    const id = await template("Kedai");
    await assert.rejects(
      deploymentService.useTemplate(
        userId,
        productId,
        { templateId: id, target: "branch" },
        userId,
      ),
      /Get this template first/,
    );
  });

  it("goes into a new branch", async () => {
    const userId = await user();
    const productId = await website(userId);
    await turnedOn(userId, productId);
    const id = await template("Kedai");
    await own(userId, id);
    const sent: { size: number; branchName: string | null }[] = [];
    InstaticSite.prototype.applyTemplate = async (zip, input) => {
      sent.push({ size: zip.length, branchName: input.branchName });
      return {
        target: "branch",
        branch: { id: "kedai", name: `${input.branchName ?? ""} (2)` },
      };
    };

    const started = await deploymentService.useTemplate(
      userId,
      productId,
      { templateId: id, target: "branch" },
      userId,
    );
    assert.equal(started.state, "applyingTemplate");
    const done = await finished(userId, productId);
    assert.equal(sent.length, 1);
    assert.equal(sent[0]?.size, siteBundle(siteManifest()).length);
    assert.match(sent[0]?.branchName ?? "", /^Kedai \d{4}-\d\d-\d\d$/);
    assert.equal(done.runs[0]?.status, "succeeded");
    assert.match(done.runs[0]?.template?.branchName ?? "", /\(2\)$/);
    assert.equal(done.template, null);
  });

  it("can be the blank site, without any template there or owned", async () => {
    const userId = await user();
    const productId = await website(userId);
    await turnedOn(userId, productId);
    const sent: { zip: Buffer; branchName: string | null }[] = [];
    InstaticSite.prototype.applyTemplate = async (zip, input) => {
      sent.push({ zip, branchName: input.branchName });
      return {
        target: "branch",
        branch: { id: "blank-site", name: input.branchName ?? "" },
      };
    };

    await deploymentService.useTemplate(
      userId,
      productId,
      parseUseTemplateInDto({ templateId: null, target: "branch" }),
      userId,
    );
    const done = await finished(userId, productId);
    assert.equal(sent.length, 1);
    assert.match(sent[0]?.branchName ?? "", /^Blank site \d{4}-\d\d-\d\d$/);
    const zip = sent[0]?.zip.toString("latin1") ?? "";
    assert.equal(zip.split('"tableId":"pages"').length - 1, 1);
    // Lists of these, even empty, could replace what the live site shares.
    assert.doesNotMatch(zip, /"(media|mediaFolders|redirects|publication)":/);
    assert.equal(done.runs[0]?.status, "succeeded");
    assert.equal(done.runs[0]?.template?.id, null);
    assert.equal(done.runs[0]?.template?.name, "Blank site");
    assert.equal(done.template, null);
  });

  it("never puts the blank site on the site itself", async () => {
    assert.throws(
      () => parseUseTemplateInDto({ templateId: null, target: "main" }),
      /only go into a branch/,
    );
    assert.throws(
      () => parseUseTemplateInDto({ target: "branch" }),
      /Choose a template/,
    );
    const userId = await user();
    const productId = await website(userId);
    await turnedOn(userId, productId);
    await assert.rejects(
      deploymentService.useTemplate(
        userId,
        productId,
        { templateId: null, target: "main" },
        userId,
      ),
      /only go into a branch/,
    );
  });

  it("tries the wizard's failed choice again with the same id", async () => {
    const userId = await user();
    const productId = await website(userId);
    const id = await template("Kedai");
    await own(userId, id);
    await deploymentService.setWebsiteTemplate(userId, productId, id);
    await turnedOn(userId, productId);
    const ids: string[] = [];
    InstaticSite.prototype.applyTemplate = async (_zip, input) => {
      ids.push(input.applyId);
      if (ids.length === 1) {
        throw new InstaticRefusal("unsupported", "HTTP 404", 404);
      }
      return { target: "main", branch: null };
    };
    const use = () =>
      deploymentService.useTemplate(
        userId,
        productId,
        { templateId: id, target: "main" },
        userId,
      );

    await use();
    const failed = await finished(userId, productId);
    assert.equal(failed.state, "running", "the website stays on");
    assert.equal(failed.template?.status, "failed");
    assert.match(failed.template?.problem ?? "", /needs an update/);

    await use();
    const done = await finished(userId, productId);
    assert.equal(done.template?.status, "applied");
    assert.equal(ids[0], ids[1]);
    await assert.rejects(use(), /already started from a template/);
  });
});

describe("turning a new website on", () => {
  /** Dokploy, Cloudflare and the site answer without being called. */
  function stub(t: TestContext) {
    t.mock.method(globalThis, "fetch", async () => new Response("ok"));
    t.mock.method(dokployService, "getEnvironment", async () => ({
      environmentId: "e",
      composes: [],
      elsewhere: [],
    }));
    t.mock.method(dokployService, "composeExists", async () => true);
    t.mock.method(dokployService, "createCompose", async () => ({
      composeId: "c",
      appName: "a",
    }));
    for (const name of [
      "updateCompose",
      "syncDomains",
      "deployAndWait",
    ] as const) {
      t.mock.method(dokployService, name, async () => undefined);
    }
    t.mock.method(cloudflareService, "checkAvailable", async () => undefined);
    t.mock.method(cloudflareService, "isHostInUse", async () => false);
    t.mock.method(cloudflareService, "addRoute", async () => undefined);
    t.mock.method(InstaticSite.prototype, "bootstrap", async () => ({
      siteCreated: true,
      customer: "active",
      invitation: null,
    }));
  }

  async function deployed(
    t: TestContext,
    apply: InstaticSite["applyTemplate"],
  ) {
    stub(t);
    InstaticSite.prototype.applyTemplate = apply;
    const userId = await user();
    const productId = await website(userId);
    const id = await template("Kedai");
    await own(userId, id);
    await deploymentService.setWebsiteTemplate(userId, productId, id);
    await deploymentService.start(
      userId,
      productId,
      "deploy",
      userId,
      "customer",
    );
    return finished(userId, productId);
  }

  it("puts the chosen template on the site itself", async (t) => {
    const targets: (string | null)[] = [];
    const out = await deployed(t, async (_zip, input) => {
      targets.push(input.branchName);
      return { target: "main", branch: null };
    });
    assert.deepEqual(targets, [null]);
    assert.equal(out.template?.status, "applied");
    assert.deepEqual(
      out.runs[0]?.steps.map((step) => step.key),
      ["check", "dokploy", "route", "siteSetup", "firstTemplate", "ready"],
    );
  });

  it("still finishes when the template cannot be added", async (t) => {
    const out = await deployed(t, async () => {
      throw new Error("The site did not answer");
    });
    assert.equal(out.runs[0]?.status, "succeeded");
    assert.equal(out.template?.status, "failed");
    assert.match(out.template?.problem ?? "", /Try again/);
    const run = await DeploymentRunModel.findOne().exec();
    const step = run?.steps.find((item) => item.key === "firstTemplate");
    assert.equal(step?.error, "The site did not answer");
  });
});
