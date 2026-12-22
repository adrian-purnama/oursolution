import assert from "node:assert/strict";
import { after, afterEach, before, beforeEach, describe, it } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose, { Types } from "mongoose";
import { env } from "../../environment/env";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import { DeploymentRunModel } from "../../models/deploymentRun/deploymentRun.model";
import { PaymentModel } from "../../models/payment/payment.model";
import { ProductModel } from "../../models/product/product.model";
import { PurchaseModel } from "../../models/purchase/purchase.model";
import { UserModel } from "../../models/user/user.model";
import { UserProductPeriodModel } from "../../models/userProductPeriod/userProductPeriod.model";
import { siteBundle, siteManifest } from "../../utils/siteBundle.fixture";
import { parseCreateProductDto } from "../../validation/product";
import { deploymentService } from "../deployment/deployment.service";
import type {
  PaymentProvider,
  ProviderStatus,
} from "../payment/payment.provider";
import { paymentService, setAfterGrant } from "../payment/payment.service";
import { productService } from "../product/product.service";
import { templateDemoService } from "../templateDemo/templateDemo.service";

/**
 * Paying for a new website and its template: what may still change, and
 * what happens to invoices made for an earlier choice.
 */

let mongo: MongoMemoryServer;
let userId: string;
let productId: string;
/** What the provider says of a payment when asked; nothing: unpaid. */
const paidAtProvider = new Set<string>();
const closed: string[] = [];
let whileAsked: (() => Promise<void>) | null = null;

const status = (state: ProviderStatus["state"]): ProviderStatus => ({
  state,
  raw: state,
  reference: null,
  paymentType: "qris",
  amount: null,
  savedCard: null,
});
const provider: PaymentProvider = {
  name: "fake",
  async charge(request) {
    return {
      status: "pending",
      reference: `ref-${request.paymentId}`,
      redirectUrl: "https://pay.example/x",
      snapToken: "token",
    };
  },
  async fetchStatus(paymentId) {
    await whileAsked?.();
    return status(paidAtProvider.has(paymentId) ? "paid" : "pending");
  },
  async expire(paymentId) {
    closed.push(paymentId);
  },
};
// The app's own service, paying through the provider above.
const deps = (
  paymentService as unknown as { deps: { provider: PaymentProvider | null } }
).deps;
const original = {
  provider: deps.provider,
  deploySecret: env.deploySecret,
  deployDomain: env.deployDomain,
};

before(async () => {
  templateDemoService.render = async () => [];
  deps.provider = provider;
  Object.assign(env, {
    deploySecret: "s".repeat(40),
    deployDomain: "example.com",
  });
  setAfterGrant((id) => deploymentService.keepPaidTemplate(id));
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: "website-payment-test" });
  await Promise.all([
    DeploymentModel.init(),
    PaymentModel.init(),
    PurchaseModel.init(),
    UserModel.init(),
  ]);
});

after(async () => {
  deps.provider = original.provider;
  setAfterGrant(async () => {});
  Object.assign(env, {
    deploySecret: original.deploySecret,
    deployDomain: original.deployDomain,
  });
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  const id = new Types.ObjectId();
  userId = id.toString();
  await UserModel.collection.insertOne({
    _id: id,
    email: "jane@example.com",
    deployUsername: "jane",
  });
  const product = await ProductModel.create({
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
      variables: [],
      domains: [{ serviceName: "site", subdomain: "web-${SITE}", port: 80 }],
      commands: [],
      siteSetup: "instatic",
    },
  });
  productId = product.id as string;
  await deploymentService.startWebsite(userId);
});

afterEach(async () => {
  paidAtProvider.clear();
  closed.length = 0;
  whileAsked = null;
  await Promise.all([
    DeploymentModel.deleteMany({}),
    DeploymentRunModel.deleteMany({}),
    PaymentModel.deleteMany({}),
    ProductModel.deleteMany({}),
    PurchaseModel.deleteMany({}),
    UserProductPeriodModel.deleteMany({}),
    UserModel.collection.deleteMany({}),
  ]);
});

async function template(name: string): Promise<string> {
  const { id } = await productService.create(
    parseCreateProductDto({
      name,
      kind: "oneTime",
      color: "#126b41",
      priceIdr: 150_000,
      priceUsdCents: null,
      template: { categoryIds: [], version: "" },
    }),
  );
  await productService.setTemplateFile(id, siteBundle(siteManifest()), "a.zip");
  await productService.update(id, { showOnPricingPage: true });
  return id;
}

const choose = (templateId: string | null, slot = 0) =>
  deploymentService.setWebsiteTemplate(userId, productId, templateId, slot);
const site = () => deploymentService.get(userId, productId, "customer");
const own = (id: string) =>
  PurchaseModel.create({ userId, productId: id, source: "admin" });
const items = (...templateIds: string[]) => [
  ...templateIds.map((id) => ({ productId: id, quantity: 1 })),
  { productId, quantity: 1, slot: 0 },
];
const checkout = (...templateIds: string[]) =>
  paymentService.checkout(userId, {
    items: items(...templateIds),
    fromBasket: false,
  });
const statusOf = async (id: string) =>
  (await PaymentModel.findById(id).exec())?.status;
const pay = (id: string) =>
  paymentService.applyProviderStatus(id, status("paid"), "notification");
const periods = () => UserProductPeriodModel.countDocuments({ userId });

describe("changing the template before paying", () => {
  it("cancels the open invoice, and the next one has the new choice", async () => {
    const [a, b] = [await template("Kedai"), await template("Klinik")];
    assert.deepEqual((await choose(a)).cancelledInvoices, []);
    const first = await checkout(a);

    const changed = await choose(b);
    assert.deepEqual(changed.cancelledInvoices, [first.invoiceNumber]);
    assert.equal(changed.template?.id, b);
    assert.equal(await statusOf(first.paymentId), "cancelled");
    assert.deepEqual(closed, [first.paymentId]);

    const second = await checkout(b);
    const invoice = await PaymentModel.findById(second.paymentId).exec();
    assert.deepEqual(
      invoice?.items.map((item) => String(item.productId)),
      [b, productId],
    );
  });

  it("keeps the invoice when the same template is chosen again", async () => {
    const a = await template("Kedai");
    await choose(a);
    const { paymentId } = await checkout(a);
    assert.deepEqual((await choose(a)).cancelledInvoices, []);
    assert.equal(await statusOf(paymentId), "pending");
  });

  it("cancels an invoice for only the old template too", async () => {
    const [a, b] = [await template("Kedai"), await template("Klinik")];
    await choose(null);
    await pay((await checkout()).paymentId);
    await choose(a);
    const only = await paymentService.checkout(userId, {
      items: [{ productId: a, quantity: 1 }],
      fromBasket: false,
    });
    assert.deepEqual((await choose(b)).cancelledInvoices, [only.invoiceNumber]);
  });

  it("leaves invoices an admin made alone", async () => {
    const [a, b] = [await template("Kedai"), await template("Klinik")];
    await choose(a);
    const { paymentId } = await checkout(a);
    await PaymentModel.updateOne({ _id: paymentId }, { source: "admin" });
    assert.deepEqual((await choose(b)).cancelledInvoices, []);
    assert.equal(await statusOf(paymentId), "pending");
  });

  it("waits while a saved card may already be charged", async () => {
    const [a, b] = [await template("Kedai"), await template("Klinik")];
    await choose(a);
    const { paymentId } = await checkout(a);
    await PaymentModel.updateOne({ _id: paymentId }, { redirectUrl: null });
    await assert.rejects(choose(b), /being paid right now/);
    assert.equal((await site()).template?.id, a);
    assert.equal(await statusOf(paymentId), "pending");
  });

  it("refuses a checkout page still open with the old choice", async () => {
    const [a, b] = [await template("Kedai"), await template("Klinik")];
    await choose(b);
    await assert.rejects(checkout(a), /Not the template chosen/);
    await assert.rejects(checkout(a, b), /Not the template chosen/);
    await choose(null);
    await assert.rejects(checkout(b), /Not the template chosen/);
    assert.equal(await PaymentModel.countDocuments({}), 0);
  });
});

describe("a paid website and template", () => {
  it("are locked together", async () => {
    const [a, b] = [await template("Kedai"), await template("Klinik")];
    await own(b);
    await choose(a);
    assert.equal((await site()).template?.locked, false);
    await pay((await checkout(a)).paymentId);

    assert.equal((await site()).template?.locked, true);
    await assert.rejects(choose(b), /are paid for/);
    await assert.rejects(choose(null), /are paid for/);
    // Choosing it again changes nothing, so it is no error.
    assert.equal((await choose(a)).template?.id, a);
  });

  it("stay free to change while only one of them is paid", async () => {
    const [a, b] = [await template("Kedai"), await template("Klinik")];
    // Owned from before, the website not paid yet.
    await own(a);
    await choose(a);
    assert.equal((await choose(b)).template?.id, b);
    await choose(a);
    await choose(null);
    // The website paid while blank: a template can still be added.
    await pay((await checkout()).paymentId);
    const out = await choose(b);
    assert.equal(out.entitled, true);
    assert.equal(out.template?.locked, false);
    assert.equal((await choose(null)).template, null);
  });

  it("are not locked by a template that can no longer be used", async () => {
    const a = await template("Kedai");
    await choose(a);
    await pay((await checkout(a)).paymentId);
    await ProductModel.updateOne({ _id: a }, { templateFile: null });
    assert.equal((await site()).template?.locked, false);
    assert.equal((await choose(null)).template, null);
  });

  it("are not locked once the website was turned on", async () => {
    const [a, b] = [await template("Kedai"), await template("Klinik")];
    await own(b);
    await choose(a);
    await pay((await checkout(a)).paymentId);
    const record = await DeploymentModel.findOne({ userId }).exec();
    await DeploymentRunModel.collection.insertOne({
      deploymentId: record!._id,
      action: "erase",
      status: "succeeded",
      steps: [],
      startedAt: new Date(),
      finishedAt: new Date(),
    });
    assert.equal((await choose(b)).template?.id, b);
  });
});

describe("an old invoice paid anyway", () => {
  it("found paid while changing the template: the paid one stays", async () => {
    const [a, b] = [await template("Kedai"), await template("Klinik")];
    await choose(a);
    const { paymentId } = await checkout(a);
    // The provider was asked a moment ago, before it was paid.
    await paymentService.refresh(paymentId);
    paidAtProvider.add(paymentId);

    await assert.rejects(choose(b), /are paid for/);
    assert.equal(await statusOf(paymentId), "paid");
    const out = await site();
    assert.equal(out.template?.id, a);
    assert.equal(out.template?.locked, true);
  });

  it("paid late: its template returns and the newer invoice is closed", async () => {
    const [a, b] = [await template("Kedai"), await template("Klinik")];
    await choose(a);
    const old = await checkout(a);
    await choose(b);
    const newer = await checkout(b);

    await pay(old.paymentId);
    assert.equal(await statusOf(old.paymentId), "paid");
    assert.equal(await statusOf(newer.paymentId), "cancelled");
    const out = await site();
    assert.equal(out.template?.id, a);
    assert.equal(out.template?.locked, true);
    assert.equal(await periods(), 1);
  });

  it("paid late after both were paid: the later choice stays", async () => {
    const [a, b] = [await template("Kedai"), await template("Klinik")];
    await choose(a);
    const old = await checkout(a);
    await choose(b);
    await pay((await checkout(b)).paymentId);
    await pay(old.paymentId);
    assert.equal((await site()).template?.id, b);
  });

  it("told twice: nothing is granted twice", async () => {
    const a = await template("Kedai");
    await choose(a);
    const { paymentId } = await checkout(a);
    await Promise.all([pay(paymentId), pay(paymentId)]);
    await pay(paymentId);
    assert.equal(await periods(), 1);
    assert.equal(await PurchaseModel.countDocuments({ userId }), 1);
  });

  it("two changes at once: one choice, and it is one of them", async () => {
    const [a, b, c] = [
      await template("Kedai"),
      await template("Klinik"),
      await template("Bengkel"),
    ];
    await choose(a);
    const { paymentId } = await checkout(a);
    const results = await Promise.allSettled([choose(b), choose(c)]);
    const done = results.filter((result) => result.status === "fulfilled");
    assert.ok(done.length >= 1);
    assert.ok([b, c].includes((await site()).template?.id ?? ""));
    assert.equal(await statusOf(paymentId), "cancelled");
  });

  it("paid at the very moment of the change: never the wrong one", async () => {
    const [a, b] = [await template("Kedai"), await template("Klinik")];
    for (let round = 0; round < 8; round++) {
      await Promise.all([
        PaymentModel.deleteMany({}),
        PurchaseModel.deleteMany({}),
        UserProductPeriodModel.deleteMany({}),
        DeploymentModel.updateMany({}, { template: null }),
      ]);
      await choose(a);
      const { paymentId } = await checkout(a);
      const wait = round * 3;
      await Promise.allSettled([
        choose(b),
        new Promise((resolve) => setTimeout(resolve, wait)).then(() =>
          pay(paymentId),
        ),
      ]);
      const out = await site();
      assert.equal(await statusOf(paymentId), "paid", `round ${round}`);
      assert.equal(out.template?.id, a, `round ${round}`);
      assert.equal(out.template?.locked, true, `round ${round}`);
    }
  });
});

describe("what was paid for a website", () => {
  it("lists its invoices and the one its template was bought with", async () => {
    const a = await template("Kedai");
    const bought = await paymentService.checkout(userId, {
      items: [{ productId: a, quantity: 1 }],
      fromBasket: false,
    });
    await pay(bought.paymentId);
    await choose(a);
    assert.deepEqual(
      (await deploymentService.websiteInvoices(userId, productId)).map(
        (invoice) => invoice.id,
      ),
      [bought.paymentId],
    );
    const website = await checkout();
    const list = () => deploymentService.websiteInvoices(userId, productId);
    assert.equal((await list()).length, 1);
    await pay(website.paymentId);
    assert.deepEqual(
      new Set((await list()).map((invoice) => invoice.id)),
      new Set([bought.paymentId, website.paymentId]),
    );
  });

  it("shows no one else's, nor another website's", async () => {
    const a = await template("Kedai");
    await choose(a);
    await pay((await checkout(a)).paymentId);
    const other = new Types.ObjectId().toString();
    assert.deepEqual(
      await deploymentService.websiteInvoices(other, productId),
      [],
    );
    assert.deepEqual(
      await deploymentService.websiteInvoices(userId, productId, 1),
      [],
    );
  });
});
