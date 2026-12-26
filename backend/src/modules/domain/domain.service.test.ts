import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  after,
  afterEach,
  before,
  beforeEach,
  describe,
  it,
  mock,
} from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose, { Types } from "mongoose";
import { env } from "../../environment/env";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import { DeploymentRunModel } from "../../models/deploymentRun/deploymentRun.model";
import { DomainModel } from "../../models/domain/domain.model";
import { DomainPriceModel } from "../../models/domainPrice/domainPrice.model";
import { DomainSettingModel } from "../../models/domainSetting/domainSetting.model";
import { PaymentModel } from "../../models/payment/payment.model";
import { ProductModel } from "../../models/product/product.model";
import { EmailDomainModel } from "../../models/emailDomain/emailDomain.model";
import { UserModel } from "../../models/user/user.model";
import { UserProductPeriodModel } from "../../models/userProductPeriod/userProductPeriod.model";
import { WebsiteAddressModel } from "../../models/websiteAddress/websiteAddress.model";
import { parseCreateProductDto } from "../../validation/product";
import { AuthService } from "../auth/auth.service";
import { cloudflareService, type Zone } from "../cloudflare/cloudflare.service";
import { deploymentService } from "../deployment/deployment.service";
import { dokployService } from "../dokploy/dokploy.service";
import { notificationService } from "../notification/notification.service";
import { paymentProvider, paymentService } from "../payment/payment.service";
import { productService } from "../product/product.service";
import { InstaticSite } from "../siteSetup/instaticSite";
import { domainPaid, quoteDomain } from "./domain.orders";
import { domainService } from "./domain.service";
import { domainPriceService } from "./domainPrice.service";
import { hostingerService } from "./hostinger.service";

const authService = new AuthService();
const DAY = 24 * 60 * 60 * 1000;
const NAME = "kopisenja.my.id";
const OWNER = {
  fullName: "Sari Dewi",
  email: "sari@example.com",
  phone: "+6281234567890",
  address: "Jl. Melati 5",
  city: "Bandung",
  province: "Jawa Barat",
  postalCode: "40111",
  country: "ID",
};
const inDays = (days: number) => new Date(Date.now() + days * DAY);

let mongo: MongoMemoryServer;
/** Hosts the pretend Cloudflare has, and what it says of the domain. */
let routed: Set<string>;
let zone: Zone;
/** What the pretend Dokploy was last sent. */
let sent: { env: string; hosts: string[] };
/** What the domain answers with. */
let answer: number | null;
/** Names someone else has registered. */
let taken: Set<string>;
let titles: string[];
/** Whether the pretend payment provider starts payments. */
let charging: boolean;

before(async () => {
  // The .env may hold the real services: none of them is reached here.
  Object.assign(env, {
    deployDomain: "example.test",
    deploySecret: "s".repeat(40),
    uptimeKumaUrl: null,
    cloudflareAccountId: "a",
    cloudflareApiToken: "t",
    cloudflareTunnelId: "id",
    hostingerApiKey: "h",
  });
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: "domains-test" });
  await Promise.all([
    DeploymentModel.init(),
    DomainModel.init(),
    DomainPriceModel.init(),
    PaymentModel.init(),
    UserModel.init(),
  ]);
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  routed = new Set(["web-jane.example.test"]);
  zone = { id: "z", active: false, nameservers: ["a.ns.test", "b.ns.test"] };
  sent = { env: "", hosts: [] };
  answer = null;
  taken = new Set();
  titles = [];
  charging = true;
  assert.ok(paymentProvider);
  mock.method(paymentProvider, "charge", async () =>
    charging
      ? {
          status: "pending",
          reference: null,
          redirectUrl: "https://pay.test",
          snapToken: null,
        }
      : { status: "failed", reason: "Down" },
  );
  mock.method(paymentProvider, "fetchStatus", async () => null);
  mock.method(globalThis, "fetch", async () => new Response("ok"));
  mock.method(cloudflareService, "checkAvailable", async () => {});
  mock.method(cloudflareService, "isHostInUse", async (host: string) =>
    routed.has(host),
  );
  mock.method(cloudflareService, "addRoute", async (host: string) => {
    routed.add(host);
  });
  mock.method(cloudflareService, "removeRoute", async (host: string) => {
    routed.delete(host);
  });
  mock.method(cloudflareService, "ensureZone", async () => zone);
  mock.method(cloudflareService, "recheckZone", async () => {});
  mock.method(cloudflareService, "redirectWww", async () => {});
  mock.method(domainService, "probe", async () => answer);
  mock.method(
    hostingerService,
    "availability",
    async (label: string, endings: string[]) =>
      endings.map((ending) => ({
        name: `${label}.${ending}`,
        available: !taken.has(`${label}.${ending}`),
        premium: false,
        needsDocuments: ending === "co.id",
      })),
  );
  mock.method(
    hostingerService,
    "prices",
    async () =>
      new Map([
        [
          "com",
          {
            yearlyIdr: 209_900,
            firstYearIdr: 159_900,
            periods: [{ years: 1, firstIdr: 159_900 }],
          },
        ],
        [
          "my.id",
          {
            yearlyIdr: 29_900,
            firstYearIdr: 21_900,
            periods: [
              { years: 1, firstIdr: 21_900 },
              { years: 2, firstIdr: 51_700 },
              { years: 3, firstIdr: 81_500 },
            ],
          },
        ],
        [
          "co.id",
          {
            yearlyIdr: 300_000,
            firstYearIdr: 300_000,
            periods: [{ years: 1, firstIdr: 300_000 }],
          },
        ],
      ]),
  );
  mock.method(
    notificationService,
    "send",
    async ({ title }: { title: string }) => {
      titles.push(title);
    },
  );
  mock.method(dokployService, "outsideStage", async () => null);
  mock.method(dokployService, "composeExists", async () => true);
  mock.method(dokployService, "getEnvironment", async () => ({
    environmentId: "e",
    composes: [],
    elsewhere: [],
  }));
  mock.method(
    dokployService,
    "updateCompose",
    async (_id: string, input: { env: string }) => {
      sent.env = input.env;
    },
  );
  mock.method(
    dokployService,
    "syncDomains",
    async (_id: string, domains: { host: string }[]) => {
      sent.hosts = domains.map(({ host }) => host);
    },
  );
  mock.method(dokployService, "deployAndWait", async () => {});
  mock.method(InstaticSite.prototype, "bootstrap", async () => ({
    invitation: null,
  }));
  await domainPriceService.saveSettings({
    markupPercent: 20,
    endings: ["com", "my.id"],
  });
  await UserModel.collection.insertOne({
    _id: new Types.ObjectId(),
    email: "admin@example.com",
    role: "admin",
  });
});

afterEach(async () => {
  mock.restoreAll();
  await Promise.all([
    DeploymentModel.deleteMany({}),
    DeploymentRunModel.deleteMany({}),
    DomainModel.deleteMany({}),
    DomainPriceModel.deleteMany({}),
    DomainSettingModel.deleteMany({}),
    EmailDomainModel.deleteMany({}),
    PaymentModel.collection.deleteMany({}),
    ProductModel.deleteMany({}),
    UserProductPeriodModel.deleteMany({}),
    WebsiteAddressModel.deleteMany({}),
    UserModel.collection.deleteMany({}),
  ]);
});

async function websiteProduct() {
  const raw: unknown = JSON.parse(
    readFileSync(
      join(__dirname, "../../../../deploy/instatic/product.json"),
      "utf8",
    ),
  );
  return (await productService.create(parseCreateProductDto(raw))).id;
}

/** A website that is paid, on and routed at its default address. */
async function live(productId: string, name = "jane") {
  const id = new Types.ObjectId();
  await UserModel.collection.insertOne({
    _id: id,
    email: `${name}@example.com`,
  });
  const userId = id.toString();
  await deploymentService.startWebsite(userId);
  await UserProductPeriodModel.create({
    userId,
    productId,
    slot: 0,
    startsAt: inDays(-1),
    endsAt: inDays(300),
    source: "checkout",
  });
  await DeploymentModel.updateOne(
    { userId },
    {
      $set: {
        state: "running",
        name: `web-${name}`,
        routedHosts: [`web-${name}.example.test`],
        deployedVariantId: "default",
        dokploy: {
          projectId: "p",
          environmentId: "e",
          composeId: "c",
          appName: "a",
        },
      },
    },
  );
  return userId;
}

async function settled(userId: string) {
  for (let i = 0; i < 300; i++) {
    const [run, record] = await Promise.all([
      DeploymentRunModel.findOne({ userId }).sort({ _id: -1 }).exec(),
      DeploymentModel.findOne({ userId }).exec(),
    ]);
    if (
      run &&
      run.status !== "running" &&
      ["running", "failed"].includes(record?.state ?? "")
    ) {
      return record!;
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error("The run did not finish");
}

const choose = (userId: string, productId: string, name = NAME) =>
  domainService.choose(userId, productId, 0, { name, owner: OWNER });

const pay = (userId: string, domainId: string, name = NAME, years = 1) =>
  domainPaid(
    {
      userId,
      domainId,
      name,
      paymentId: new Types.ObjectId(),
      priceIdr: 36_000 * years,
      years,
    },
    new Date(),
  );

const statusOf = async (id: string) =>
  (await DomainModel.findById(id).exec())?.status;

/** A domain that is bought, connected and has its website. */
async function active(productId: string, expiresAt = inDays(365)) {
  const userId = await live(productId);
  const id = (await choose(userId, productId)).domain!.id;
  await pay(userId, id);
  await domainService.saveBought(id, { expiresAt, costIdr: 21_900 });
  zone = { ...zone, active: true };
  answer = 404;
  await domainService.activate(id);
  await settled(userId);
  answer = 200;
  await domainService.advanceAll();
  assert.equal(await statusOf(id), "active");
  titles = [];
  return { userId, id };
}

describe("choosing a domain", () => {
  it("shows the yearly price with the markup, and only what can be sold", async () => {
    const userId = await live(await websiteProduct());
    taken.add("kopisenja.com");
    const { currency, results } = await domainService.search(
      userId,
      "Kopi Senja",
    );
    assert.equal(currency, "IDR");
    const byName = Object.fromEntries(results.map((r) => [r.name, r]));
    assert.equal(byName["kopisenja.com"]?.available, false);
    // 29,900 a year (not the 21,900 offer) + 20%, rounded up.
    assert.equal(byName[NAME]?.price, 36_000);
    assert.equal(results.length, 2);
  });

  it("sells nothing until a markup is set", async () => {
    const productId = await websiteProduct();
    const userId = await live(productId);
    await domainPriceService.saveSettings({
      markupPercent: null,
      endings: ["my.id"],
    });
    await assert.rejects(domainService.search(userId, "kopisenja"));
    await assert.rejects(choose(userId, productId));
  });

  it("can change until it is paid", async () => {
    const productId = await websiteProduct();
    const userId = await live(productId);
    const first = (await choose(userId, productId)).domain!;
    const second = (await choose(userId, productId, "kopisenja.com")).domain!;
    assert.notEqual(first.id, second.id);
    assert.equal(await DomainModel.countDocuments(), 1);
    // The old invoice, paid late, buys nothing and is flagged.
    assert.match((await pay(userId, first.id)) ?? "", /Refund/);

    await pay(userId, second.id, "kopisenja.com");
    await assert.rejects(choose(userId, productId), /already has a domain/);
    await assert.rejects(domainService.unchoose(userId, productId, 0));
  });

  it("keeps the owner on the profile, and fills it in next time", async () => {
    const productId = await websiteProduct();
    const userId = await live(productId);
    await choose(userId, productId);
    const saved = await UserModel.findById(userId);
    assert.equal(saved?.address?.city, OWNER.city);
    assert.equal(saved?.fullName, OWNER.fullName);
    assert.equal(saved?.phone, OWNER.phone);

    // Editing the profile wins over what the last domain had.
    const contact = { fullName: "Jane Doe", phone: "+6281234567890" };
    await authService.updateContact(userId, {
      ...contact,
      address: { ...OWNER, city: "Denpasar" },
    });
    await domainService.unchoose(userId, productId, 0);
    const { suggestedOwner } = await domainService.forWebsite(
      userId,
      productId,
      0,
    );
    assert.equal(suggestedOwner.city, "Denpasar");

    // Not sent: kept. Half an address: refused. Null: removed.
    await authService.updateContact(userId, contact);
    assert.equal((await UserModel.findById(userId))?.address?.city, "Denpasar");
    await assert.rejects(
      authService.updateContact(userId, {
        ...contact,
        address: { city: "Denpasar", country: "ID" },
      }),
    );
    await authService.updateContact(userId, { ...contact, address: null });
    assert.equal((await UserModel.findById(userId))?.address, null);
  });

  it("can get its owner later, but is not paid for without one", async () => {
    const productId = await websiteProduct();
    const userId = await live(productId);
    const picked = await domainService.choose(userId, productId, 0, {
      name: NAME,
      owner: null,
    });
    const id = picked.domain!.id;
    assert.equal(picked.domain!.owner, null);
    const quote = () => quoteDomain(userId, id, [], new Date());
    assert.match((await quote())?.problem ?? "", /who owns it/);

    const owned = await choose(userId, productId);
    assert.equal(owned.domain!.id, id);
    assert.equal((await quote())?.problem, null);
    // Picking it again without an owner keeps the one it has.
    const again = await domainService.choose(userId, productId, 0, {
      name: NAME,
      owner: null,
    });
    assert.equal(again.domain!.owner?.city, OWNER.city);
  });

  it("is bought for as many years as were paid", async () => {
    const productId = await websiteProduct();
    const userId = await live(productId);
    const id = (await choose(userId, productId)).domain!.id;
    const quote = (years: number) =>
      quoteDomain(userId, id, [], new Date(), years);
    const three = await quote(3);
    assert.deepEqual(three?.yearOptions, [1, 2, 3]);
    assert.equal(three?.priceIdr, 36_000);
    assert.equal(three?.problem, null);
    assert.match((await quote(5))?.problem ?? "", /Not sold for 5 years/);

    assert.equal(await pay(userId, id, NAME, 3), null);
    const { items } = await domainService.list("tasks", "", 1, 10);
    const task = items.find((item) => item.id === id);
    assert.equal(task?.years, 3);
    assert.equal(task?.priceIdr, 108_000);
    assert.equal(task?.expectedCostIdr, 81_500);
  });

  it("is checked again right before it is paid", async () => {
    const productId = await websiteProduct();
    const userId = await live(productId);
    const { id } = (await choose(userId, productId)).domain!;
    await DomainPriceModel.updateOne(
      { name: NAME },
      { $set: { checkedAt: inDays(-1) } },
    );
    taken.add(NAME);
    const quote = await quoteDomain(userId, id, [], new Date());
    assert.match(quote?.problem ?? "", /No longer available/);
  });

  it("gives a name two customers paid for to the first", async () => {
    const productId = await websiteProduct();
    const [jane, joko] = [await live(productId), await live(productId, "joko")];
    const a = (await choose(jane, productId)).domain!.id;
    const b = (await choose(joko, productId)).domain!.id;
    assert.equal(await pay(jane, a), null);
    assert.match((await pay(joko, b)) ?? "", /Refund/);
    assert.deepEqual(
      [await statusOf(a), await statusOf(b)],
      ["buy", "cancelled"],
    );
  });
});

describe("from paid to live", () => {
  it("moves the website only once the domain opens", async () => {
    const productId = await websiteProduct();
    const userId = await live(productId);
    const { id } = (await choose(userId, productId)).domain!;
    await pay(userId, id);
    assert.deepEqual(titles, [`Buy ${NAME}`]);
    let list = await domainService.list("tasks", "", 1, 20);
    assert.equal(list.items[0]?.task, "buy");
    assert.equal(list.items[0]?.expectedCostIdr, 21_900);

    const bought = await domainService.saveBought(id, {
      expiresAt: inDays(365),
      costIdr: 21_900,
    });
    assert.equal(bought.task, "connect");
    assert.deepEqual(bought.nameservers, zone.nameservers);

    // The nameservers are not known yet: nothing moves.
    const waiting = await domainService.activate(id);
    assert.equal(waiting.task, "wait");
    assert.match(waiting.problem ?? "", /nameservers/);
    assert.equal(routed.has(NAME), false);

    // Cloudflare has it, but its certificate is not there yet.
    zone = { ...zone, active: true };
    await domainService.advanceAll();
    assert.equal(routed.has(NAME), true);
    assert.equal(
      (await DeploymentModel.findOne({ userId }))?.customDomain,
      null,
    );

    // Our router answers 404 on it: now the website moves.
    answer = 404;
    await domainService.advanceAll();
    const website = await settled(userId);
    assert.equal(website.state, "running");
    assert.equal(website.customDomain, NAME);
    // The free address keeps working next to it, sign-ins included.
    const free = "web-jane.example.test";
    assert.deepEqual(sent.hosts, [NAME, free]);
    assert.ok(sent.env.includes(`https://${NAME},https://${free}`));
    assert.match(sent.env, /ADDRESS=("?)kopisenja\1/);
    assert.deepEqual([...routed].sort(), [NAME, free].sort());

    await domainService.advanceAll();
    assert.equal(await statusOf(id), "activating", "404 is not the website");
    answer = 200;
    await domainService.advanceAll();
    assert.equal(await statusOf(id), "active");
    assert.ok(titles.includes(`${NAME} is ready`));
    assert.ok(!titles.some((title) => title.includes("switched")));

    const out = await deploymentService.get(userId, productId, "customer");
    assert.equal(out.site?.customDomain, NAME);
    assert.equal(out.site?.address, "web-jane");
    assert.deepEqual(out.hosts, [NAME, free]);
    list = await domainService.list("active", "kopi", 1, 20);
    assert.equal(list.total, 1);
    assert.equal(list.counts.tasks, 0);
  });

  it("waits for a website that is off", async () => {
    const productId = await websiteProduct();
    const userId = await live(productId);
    const { id } = (await choose(userId, productId)).domain!;
    await pay(userId, id);
    await domainService.saveBought(id, {
      expiresAt: inDays(365),
      costIdr: 21_900,
    });
    await DeploymentModel.updateOne({ userId }, { $set: { state: "stopped" } });
    zone = { ...zone, active: true };
    answer = 404;
    const out = await domainService.activate(id);
    assert.equal(out.status, "activating");
    assert.match(out.problem ?? "", /website to be on/);
  });

  it("frees the website when the domain cannot be bought", async () => {
    const productId = await websiteProduct();
    const userId = await live(productId);
    const { id } = (await choose(userId, productId)).domain!;
    await pay(userId, id);
    await domainService.cancelOrder(id);
    assert.equal(await statusOf(id), "cancelled");
    await choose(userId, productId, "kopisenja.com");
  });

  it("can get another name until it is bought, even one that is taken", async () => {
    const productId = await websiteProduct();
    const userId = await live(productId);
    const { id } = (await choose(userId, productId)).domain!;
    await assert.rejects(domainService.changeName(id, "ours.com"), /not found/);
    await pay(userId, id);

    taken.add("ours.com");
    const changed = await domainService.changeName(id, "ours.com");
    assert.equal(changed.name, "ours.com");
    assert.equal(changed.task, "buy");

    // Never over something that runs, or another customer's.
    routed.add("shop.com");
    await assert.rejects(
      domainService.changeName(id, "shop.com"),
      /already used/,
    );
    await assert.rejects(
      domainService.changeName(id, env.deployDomain!),
      /our own addresses/,
    );
    const other = await live(productId, "joe");
    const second = (await choose(other, productId)).domain!.id;
    await pay(other, second);
    await assert.rejects(
      domainService.changeName(second, "ours.com"),
      /another website/,
    );

    await domainService.saveBought(id, {
      expiresAt: inDays(200),
      costIdr: 0,
    });
    await assert.rejects(
      domainService.changeName(id, "late.com"),
      /not bought yet/,
    );
  });
});

describe("email chosen with a domain", () => {
  async function withEmail() {
    const productId = await websiteProduct();
    const userId = await live(productId);
    const { id } = (await choose(userId, productId)).domain!;
    const { deploymentId } = (await DomainModel.findById(id).exec())!;
    const email = await EmailDomainModel.create({
      name: NAME,
      userId,
      productId,
      deploymentId,
      status: "unpaid",
      plan: "STARTER",
      months: 1,
      managed: true,
      sandbox: true,
      termsAcceptedAt: new Date(),
    });
    return { productId, userId, id, emailId: email.id as string };
  }
  const emails = async () =>
    (await EmailDomainModel.find().exec()).map(({ name }) => name);

  it("follows to another domain, and goes when there is none", async () => {
    const { productId, userId, emailId } = await withEmail();
    await choose(userId, productId, "kopisenja.com");
    assert.deepEqual(await emails(), ["kopisenja.com"]);
    // A new one: an old invoice paid late must not buy it.
    assert.equal(await EmailDomainModel.findById(emailId).exec(), null);
    await domainService.unchoose(userId, productId, 0);
    assert.deepEqual(await emails(), []);
  });

  it("follows the name the team buys, and is refunded with it", async () => {
    const { userId, id, emailId } = await withEmail();
    await pay(userId, id);
    const { insertedId } = await PaymentModel.collection.insertOne({
      userId: new Types.ObjectId(userId),
      items: [],
      status: "paid",
    });
    await EmailDomainModel.updateOne(
      { _id: emailId },
      { $set: { status: "setup", paidWith: [insertedId] } },
    );
    await domainService.changeName(id, "ours.com");
    assert.deepEqual(await emails(), ["ours.com"]);
    await domainService.cancelOrder(id);
    assert.deepEqual(await emails(), []);
    const payment = await PaymentModel.findById(insertedId).lean().exec();
    assert.match(payment?.reviewNote ?? "", /refund its email/);
  });
});

describe("renewing", () => {
  it("invoices, asks the team once paid, and starts over", async () => {
    const { userId, id } = await active(await websiteProduct(), inDays(29));
    await domainService.sweepRenewals();
    await domainService.sweepRenewals();
    const payments = await PaymentModel.find({ userId }).exec();
    assert.equal(payments.length, 1, "one invoice, not one per sweep");
    assert.equal(payments[0]?.amount, 36_000);
    assert.equal(titles.filter((t) => t.includes("expires in")).length, 1);
    assert.equal(
      await domainService.renewalPayment(userId, id),
      payments[0]?.id,
    );

    await domainPaid(
      {
        userId,
        domainId: id,
        name: NAME,
        paymentId: payments[0]!._id,
        priceIdr: 36_000,
        years: 1,
      },
      new Date(),
    );
    const [task] = (await domainService.list("tasks", "", 1, 20)).items;
    assert.equal(task?.task, "renew");
    await assert.rejects(
      domainService.saveRenewed(id, { expiresAt: inDays(10), costIdr: 29_900 }),
      /after the old one/,
    );
    const renewed = await domainService.saveRenewed(id, {
      expiresAt: inDays(394),
      costIdr: 29_900,
    });
    assert.equal(renewed.task, null);
    assert.equal(renewed.renewal, null);
    await domainService.sweepRenewals();
    assert.equal(await PaymentModel.countDocuments({ userId }), 1);
  });

  it("does not pile up invoices while payments are down", async () => {
    const { userId } = await active(await websiteProduct(), inDays(20));
    charging = false;
    await domainService.sweepRenewals();
    await domainService.sweepRenewals();
    assert.equal(await PaymentModel.countDocuments({ userId }), 1);
    assert.deepEqual(titles, []);
  });

  it("makes a new invoice when the customer cancelled the last", async () => {
    const { userId, id } = await active(await websiteProduct(), inDays(20));
    const first = await domainService.renewalPayment(userId, id);
    await paymentService.cancel(userId, first);
    const second = await domainService.renewalPayment(userId, id);
    assert.notEqual(first, second);
  });

  it("goes back to the free address when it is never paid", async () => {
    const { userId, id } = await active(await websiteProduct(), inDays(2));
    await DomainModel.updateOne(
      { _id: id },
      { $set: { expiresAt: inDays(-0.1) } },
    );
    await domainService.sweepRenewals();
    const website = await settled(userId);
    assert.equal(await statusOf(id), "expired");
    assert.equal(website.customDomain, null);
    assert.deepEqual(sent.hosts, ["web-jane.example.test"]);
    assert.deepEqual([...routed], ["web-jane.example.test"]);
    assert.ok(titles.includes(`${NAME} has expired`));
  });
});
