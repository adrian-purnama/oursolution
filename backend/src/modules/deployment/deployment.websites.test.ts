import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, afterEach, before, describe, it } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose, { Types } from "mongoose";
import { env } from "../../environment/env";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import { DeploymentRunModel } from "../../models/deploymentRun/deploymentRun.model";
import { PaymentModel } from "../../models/payment/payment.model";
import { ProductModel } from "../../models/product/product.model";
import { UserModel } from "../../models/user/user.model";
import { UserProductPeriodModel } from "../../models/userProductPeriod/userProductPeriod.model";
import {
  parseCreateProductDto,
  websiteSetupProblem,
} from "../../validation/product";
import { variantOf } from "../product/product.variants";
import { entitlementService } from "../entitlement/entitlement.service";
import { productService } from "../product/product.service";
import { deploymentService, WEBSITE_DRAFT_DAYS } from "./deployment.service";
import { websiteNameOf } from "./websiteName";

const DAY = 24 * 60 * 60 * 1000;
let mongo: MongoMemoryServer;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: "websites-test" });
  await Promise.all([DeploymentModel.init(), UserModel.init()]);
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

afterEach(async () => {
  await Promise.all([
    DeploymentModel.deleteMany({}),
    DeploymentRunModel.deleteMany({}),
    PaymentModel.deleteMany({}),
    ProductModel.deleteMany({}),
    UserProductPeriodModel.deleteMany({}),
    UserModel.collection.deleteMany({}),
  ]);
});

const COMPOSE = [
  "services:",
  "  site:",
  "    image: example/site:1",
  "    volumes:",
  "      - /mnt/sites/${SITE}:/data",
].join("\n");

async function websiteProduct() {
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
      composeFile: COMPOSE,
      variables: [],
      domains: [{ serviceName: "site", subdomain: "web-${SITE}", port: 80 }],
      commands: [],
      siteSetup: "instatic",
    },
  });
  return doc.id as string;
}

async function user(email = "jane@example.com") {
  const id = new Types.ObjectId();
  await UserModel.collection.insertOne({ _id: id, email });
  return id.toString();
}

async function paidPeriod(userId: string, productId: string, slot: number) {
  const now = Date.now();
  await UserProductPeriodModel.create({
    userId,
    productId,
    slot,
    startsAt: new Date(now - DAY),
    endsAt: new Date(now + 29 * DAY),
    source: "checkout",
  });
}

/** The real website product, as an admin would create it. */
async function realProduct() {
  const raw: unknown = JSON.parse(
    readFileSync(
      join(__dirname, "../../../../deploy/instatic/product.json"),
      "utf8",
    ),
  );
  const product = await productService.create(parseCreateProductDto(raw));
  return product.id;
}

describe("starting a website", () => {
  it("makes a first draft named after the user, then resumes it", async () => {
    const productId = await websiteProduct();
    const userId = await user();

    const first = await deploymentService.startWebsite(userId);
    assert.equal(first.slot, 0);
    assert.deepEqual(first.site, {
      slot: 0,
      name: "jane",
      draft: true,
      address: "web-jane",
      defaultAddress: "web-jane",
      domain: env.deployDomain ?? "",
      customDomain: null,
      // This product's domain is web-${SITE}, not ${ADDRESS}.
      canChooseAddress: false,
      nextAddressChangeAt: null,
    });
    assert.equal(first.product.id, productId);

    const again = await deploymentService.startWebsite(userId);
    assert.equal(again.slot, 0, "an unfinished website is resumed");
    assert.equal(await DeploymentModel.countDocuments({ userId }), 1);
  });

  it("makes the next website once the first is set up", async () => {
    const productId = await websiteProduct();
    const userId = await user();
    await deploymentService.startWebsite(userId);
    // The first one was turned on.
    await DeploymentModel.updateOne(
      { userId, productId },
      { $set: { state: "running" } },
    );

    const second = await deploymentService.startWebsite(userId);
    assert.equal(second.slot, 1);
    assert.equal(second.site?.name, "jane-2");
    assert.equal(second.site?.draft, true);
  });

  it("gives time bought before slots its own website first", async () => {
    const productId = await websiteProduct();
    const userId = await user();
    await paidPeriod(userId, productId, 0);

    const site = await deploymentService.startWebsite(userId);
    assert.equal(site.slot, 0);
    assert.equal(site.entitled, true);
  });

  it("refuses when no product hosts websites", async () => {
    const userId = await user();
    await assert.rejects(
      deploymentService.startWebsite(userId),
      /not sold right now/,
    );
  });
});

let invoiceSeq = 0;

/** An unpaid invoice; its provider is not the app's, so nothing is called. */
async function unpaidInvoice(
  userId: string,
  items: { productId: string | null; slot: number | null }[],
  redirectUrl: string | null = "https://pay.example/x",
) {
  const doc = await PaymentModel.create({
    userId,
    invoiceNumber: `INV-TEST-${++invoiceSeq}`,
    items: items.map((item) => ({
      productId: item.productId,
      slot: item.slot,
      name: "Website",
      kind: item.productId ? "subscription" : "custom",
      unitPrice: 50_000,
      quantity: 1,
      amount: 50_000,
      durationDays: item.productId ? 30 : null,
    })),
    amount: 50_000 * items.length,
    provider: "test-provider",
    redirectUrl,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });
  return doc.id as string;
}

async function statusOf(paymentId: string) {
  return (await PaymentModel.findById(paymentId).lean().exec())?.status;
}

describe("cancelling a website still being set up", () => {
  it("deletes the draft and cancels only its own unpaid invoices", async () => {
    const productId = await websiteProduct();
    const userId = await user();
    await deploymentService.startWebsite(userId);
    await DeploymentModel.updateOne(
      { userId, productId },
      { $set: { state: "running" } },
    );
    const second = await deploymentService.startWebsite(userId);
    assert.equal(second.slot, 1);
    const forSecond = await unpaidInvoice(userId, [{ productId, slot: 1 }]);
    const forFirst = await unpaidInvoice(userId, [{ productId, slot: 0 }]);

    const result = await deploymentService.cancelWebsiteDraft(
      userId,
      productId,
      1,
    );

    assert.equal(result.cancelledInvoices.length, 1);
    assert.equal(await statusOf(forSecond), "cancelled");
    assert.equal(await statusOf(forFirst), "pending", "website 1 untouched");
    assert.equal(
      await DeploymentModel.exists({ userId, productId, slot: 1 }),
      null,
    );
    const next = await deploymentService.startWebsite(userId);
    assert.equal(next.slot, 1, "the name is free again");
  });

  it("changes nothing when an invoice also pays for something else", async () => {
    const productId = await websiteProduct();
    const userId = await user();
    await deploymentService.startWebsite(userId);
    const mixed = await unpaidInvoice(userId, [
      { productId, slot: 0 },
      { productId: null, slot: null },
    ]);
    const alone = await unpaidInvoice(userId, [{ productId, slot: 0 }]);

    await assert.rejects(
      deploymentService.cancelWebsiteDraft(userId, productId, 0),
      /also pays for other things/,
    );
    assert.equal(await statusOf(mixed), "pending");
    assert.equal(await statusOf(alone), "pending");
    assert.ok(await DeploymentModel.exists({ userId, productId, slot: 0 }));
  });

  it("waits for a saved card that may be charging", async () => {
    const productId = await websiteProduct();
    const userId = await user();
    await deploymentService.startWebsite(userId);
    await unpaidInvoice(userId, [{ productId, slot: 0 }], null);
    await assert.rejects(
      deploymentService.cancelWebsiteDraft(userId, productId, 0),
      /saved card/,
    );
    assert.ok(await DeploymentModel.exists({ userId, productId, slot: 0 }));
  });

  it("refuses a paid website and one that was turned on", async () => {
    const productId = await websiteProduct();
    const userId = await user();
    await deploymentService.startWebsite(userId);
    await paidPeriod(userId, productId, 0);
    await assert.rejects(
      deploymentService.cancelWebsiteDraft(userId, productId, 0),
      /already paid for/,
    );

    const other = await user("ann@example.com");
    await deploymentService.startWebsite(other);
    await DeploymentModel.updateOne(
      { userId: other, productId },
      { $set: { state: "running" } },
    );
    await assert.rejects(
      deploymentService.cancelWebsiteDraft(other, productId, 0),
      /already turned on/,
    );
  });

  it("gives time paid late after a cancel its website back", async () => {
    const productId = await websiteProduct();
    const userId = await user();
    await deploymentService.startWebsite(userId);
    await DeploymentModel.updateOne(
      { userId, productId },
      { $set: { state: "running" } },
    );
    await deploymentService.startWebsite(userId);
    await deploymentService.cancelWebsiteDraft(userId, productId, 1);
    // The cancelled invoice was paid anyway: website 2 got its time.
    await paidPeriod(userId, productId, 1);

    const back = await deploymentService.startWebsite(userId);
    assert.equal(back.slot, 1);
    assert.equal(back.entitled, true);
  });
});

describe("naming a website to pay for", () => {
  it("names only websites the user has", async () => {
    const productId = await websiteProduct();
    const userId = await user();
    assert.equal(await websiteNameOf(userId, productId, 1), null);

    await deploymentService.startWebsite(userId);
    assert.equal(await websiteNameOf(userId, productId, 0), "web-jane");
    assert.equal(await websiteNameOf(userId, productId, 1), null);
  });
});

describe("old website drafts", () => {
  async function ageDraft(userId: string, days: number) {
    await DeploymentModel.collection.updateMany(
      { userId: new Types.ObjectId(userId) },
      { $set: { createdAt: new Date(Date.now() - days * DAY) } },
    );
  }

  it("deletes unpaid drafts after the limit and frees the slot", async () => {
    await websiteProduct();
    const userId = await user();
    await deploymentService.startWebsite(userId);

    await ageDraft(userId, WEBSITE_DRAFT_DAYS - 1);
    assert.equal(await deploymentService.deleteOldWebsiteDrafts(), 0);

    await ageDraft(userId, WEBSITE_DRAFT_DAYS + 1);
    assert.equal(await deploymentService.deleteOldWebsiteDrafts(), 1);
    assert.equal(await DeploymentModel.countDocuments({ userId }), 0);
  });

  it("keeps an old draft that was paid for", async () => {
    const productId = await websiteProduct();
    const userId = await user();
    await deploymentService.startWebsite(userId);
    await paidPeriod(userId, productId, 0);
    await ageDraft(userId, WEBSITE_DRAFT_DAYS + 1);

    assert.equal(await deploymentService.deleteOldWebsiteDrafts(), 0);
    assert.equal(await DeploymentModel.countDocuments({ userId }), 1);
  });

  it("keeps an old draft that an open invoice pays for", async () => {
    const productId = await websiteProduct();
    const userId = await user();
    await deploymentService.startWebsite(userId);
    const invoice = await unpaidInvoice(userId, [{ productId, slot: 0 }]);
    await ageDraft(userId, WEBSITE_DRAFT_DAYS + 1);

    assert.equal(await deploymentService.deleteOldWebsiteDrafts(), 0);
    await PaymentModel.updateOne({ _id: invoice }, { status: "expired" });
    assert.equal(await deploymentService.deleteOldWebsiteDrafts(), 1);
  });

  it("keeps a website that was turned on", async () => {
    await websiteProduct();
    const userId = await user();
    const site = await deploymentService.startWebsite(userId);
    const record = await DeploymentModel.findOne({ userId, slot: site.slot });
    await DeploymentModel.updateOne(
      { _id: record?._id },
      { $set: { state: "stopped" } },
    );
    await ageDraft(userId, WEBSITE_DRAFT_DAYS + 1);

    assert.equal(await deploymentService.deleteOldWebsiteDrafts(), 0);
  });
});

describe("two websites of one customer, end to end", () => {
  /** Pretends the website was deployed, so its addresses are shown. */
  async function markRunning(userId: string, slot: number) {
    await DeploymentModel.updateOne(
      { userId, slot },
      {
        $set: {
          state: "running",
          deployedVariantId: "default",
          dokploy: {
            projectId: "p",
            environmentId: "e",
            composeId: `c${slot}`,
            appName: `a${slot}`,
          },
        },
      },
    );
  }

  it("gives each its own name, address, folders and token", async () => {
    const productId = await realProduct();
    const userId = await user("jane@example.com");

    const first = await deploymentService.startWebsite(userId);
    await paidPeriod(userId, productId, first.slot);
    await markRunning(userId, first.slot);
    const second = await deploymentService.startWebsite(userId);
    await paidPeriod(userId, productId, second.slot);
    await markRunning(userId, second.slot);
    assert.deepEqual([first.slot, second.slot], [0, 1]);

    const [a, b] = await Promise.all([
      deploymentService.get(userId, productId, "admin", 0),
      deploymentService.get(userId, productId, "admin", 1),
    ]);

    // Names in Dokploy.
    assert.equal(a.internal?.name, "web-jane");
    assert.equal(b.internal?.name, "web-jane-2");
    assert.equal(a.site?.name, "jane");
    assert.equal(b.site?.name, "jane-2");

    // Addresses: each its own subdomain.
    if (env.deployDomain) {
      assert.deepEqual(a.hosts, [`web-jane.${env.deployDomain}`]);
      assert.deepEqual(b.hosts, [`web-jane-2.${env.deployDomain}`]);
    }

    // Data folders on the NAS: no folder of one is inside the other's.
    const foldersA = a.internal?.resetFolders ?? [];
    const foldersB = b.internal?.resetFolders ?? [];
    assert.ok(foldersA.length > 0 && foldersB.length > 0);
    for (const folder of foldersA)
      assert.match(folder, /\/instatic\/jane(\/|$)/);
    for (const folder of foldersB)
      assert.match(folder, /\/instatic\/jane-2(\/|$)/);
    for (const x of foldersA) {
      for (const y of foldersB) {
        assert.ok(!x.startsWith(`${y}/`) && !y.startsWith(`${x}/`) && x !== y);
      }
    }

    // The site's manager token: one per website, never shared.
    const token = (out: typeof a) =>
      out.internal?.overrides.env.find(
        (item) => item.key === "INSTATIC_MANAGER_TOKEN",
      )?.productValue;
    if (env.deploySecret) {
      assert.ok(token(a) && token(b));
      assert.notEqual(token(a), token(b));
    }
  });

  it("pays each website on its own", async () => {
    const productId = await realProduct();
    const userId = await user("jane@example.com");
    await deploymentService.startWebsite(userId);
    await markRunning(userId, 0);
    await deploymentService.startWebsite(userId);
    await paidPeriod(userId, productId, 1);

    const now = new Date();
    assert.equal(
      await entitlementService.canRunService(userId, productId, now, 0),
      false,
    );
    assert.equal(
      await entitlementService.canRunService(userId, productId, now, 1),
      true,
    );
  });
});

describe("the deploy check for a second website", () => {
  it("reads the stored product's settings, not a copy that lost them", async () => {
    const productId = await realProduct();
    const stored = await ProductModel.findById(productId).exec();
    assert.ok(stored?.deployment?.siteSetup);
    const variant = variantOf(stored, null);
    assert.ok(variant);
    const settings = variant.deployment ?? stored.deployment;
    assert.equal(
      websiteSetupProblem(
        stored.deployment.siteSetup,
        settings,
        variant.composeFile,
      ),
      null,
    );
  });

  it("refuses a stored product still set up per customer", async () => {
    const productId = await realProduct();
    await ProductModel.collection.updateOne(
      { _id: new Types.ObjectId(productId) },
      {
        $set: {
          "deployment.name": "web-${USERNAME}",
          "deployment.domains.0.subdomain": "web-${USERNAME}",
        },
      },
    );
    const stored = await ProductModel.findById(productId).exec();
    assert.ok(stored?.deployment?.siteSetup);
    const variant = variantOf(stored, null);
    assert.ok(variant);
    assert.match(
      websiteSetupProblem(
        stored.deployment.siteSetup,
        variant.deployment ?? stored.deployment,
        variant.composeFile,
      ) ?? "",
      /\$\{SITE\}/,
    );
  });
});
