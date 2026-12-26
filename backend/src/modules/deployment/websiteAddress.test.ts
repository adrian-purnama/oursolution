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
import { ProductModel } from "../../models/product/product.model";
import { UserModel } from "../../models/user/user.model";
import { UserProductPeriodModel } from "../../models/userProductPeriod/userProductPeriod.model";
import { WebsiteAddressModel } from "../../models/websiteAddress/websiteAddress.model";
import {
  ADDRESS_COOLDOWN_MS,
  ADDRESS_HOLD_MS,
} from "../../utils/websiteAddress";
import { parseCreateProductDto } from "../../validation/product";
import { cloudflareService } from "../cloudflare/cloudflare.service";
import { dokployService } from "../dokploy/dokploy.service";
import { productService } from "../product/product.service";
import { InstaticSite } from "../siteSetup/instaticSite";
import { deploymentService } from "./deployment.service";
import { websiteNameOf } from "./websiteName";

const DAY = 24 * 60 * 60 * 1000;
const DOMAIN = "example.test";
let mongo: MongoMemoryServer;
/** Hosts the pretend Cloudflare has. */
let routed: Set<string>;
/** What the pretend Dokploy was last sent. */
let sent: { env: string; hosts: string[] };

before(async () => {
  // The .env may hold the real services: none of them is reached here.
  Object.assign(env, {
    deployDomain: DOMAIN,
    deploySecret: "s".repeat(40),
    uptimeKumaUrl: null,
    cloudflareAccountId: "a",
    cloudflareApiToken: "t",
    cloudflareTunnelId: "id",
  });
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: "addresses-test" });
  await Promise.all([
    DeploymentModel.init(),
    UserModel.init(),
    WebsiteAddressModel.init(),
  ]);
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(() => {
  routed = new Set();
  sent = { env: "", hosts: [] };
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
});

afterEach(async () => {
  mock.restoreAll();
  await Promise.all([
    DeploymentModel.deleteMany({}),
    DeploymentRunModel.deleteMany({}),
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

async function draft(email: string) {
  const id = new Types.ObjectId();
  await UserModel.collection.insertOne({ _id: id, email });
  const userId = id.toString();
  await deploymentService.startWebsite(userId);
  return userId;
}

/** A website that is paid, on and routed at its default address. */
async function live(productId: string, email: string) {
  const userId = await draft(email);
  const host = `web-${email.split("@")[0]}.${DOMAIN}`;
  routed.add(host);
  await UserProductPeriodModel.create({
    userId,
    productId,
    slot: 0,
    startsAt: new Date(Date.now() - DAY),
    endsAt: new Date(Date.now() + 29 * DAY),
    source: "checkout",
  });
  await DeploymentModel.updateOne(
    { userId },
    {
      $set: {
        state: "running",
        name: `web-${email.split("@")[0]}`,
        routedHosts: [host],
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

const change = (
  userId: string,
  productId: string,
  name: string | null,
  view: "customer" | "admin" = "customer",
) =>
  deploymentService.changeWebsiteAddress(userId, productId, name, userId, view);

const check = (userId: string, productId: string, name: string) =>
  deploymentService.checkWebsiteAddress(userId, productId, name);

/** Waits until no run is going, and gives the last one. */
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
      return run;
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error("The run did not finish");
}

describe("an address while setting a website up", () => {
  it("starts as the default and changes freely", async () => {
    const productId = await websiteProduct();
    const userId = await draft("jane@example.com");
    const first = await deploymentService.get(userId, productId, "customer");
    assert.equal(first.site?.address, "web-jane");
    assert.equal(first.site?.canChooseAddress, true);

    const a = await change(userId, productId, " KopiSenja ");
    assert.equal(a.site?.address, "kopisenja");
    assert.deepEqual(a.hosts, [`kopisenja.${DOMAIN}`]);
    assert.equal(a.site?.nextAddressChangeAt, null, "no cooldown yet");
    assert.equal(await websiteNameOf(userId, productId, 0), "kopisenja");

    await change(userId, productId, "kopipagi");
    // A name never used by a live website is free at once.
    assert.equal(await WebsiteAddressModel.exists({ name: "kopisenja" }), null);
    const back = await change(userId, productId, null);
    assert.equal(back.site?.address, "web-jane");
    assert.equal(await WebsiteAddressModel.countDocuments(), 0);
    assert.equal(await DeploymentRunModel.countDocuments(), 0);
  });

  it("is one customer's only, even when two ask at once", async () => {
    const productId = await websiteProduct();
    const jane = await draft("jane@example.com");
    const ann = await draft("ann@example.com");
    const results = await Promise.allSettled([
      change(jane, productId, "kopisenja"),
      change(ann, productId, "kopisenja"),
    ]);
    assert.deepEqual(results.map(({ status }) => status).sort(), [
      "fulfilled",
      "rejected",
    ]);
    assert.equal(
      await DeploymentModel.countDocuments({ address: "kopisenja" }),
      1,
    );
    const loser = results[0].status === "rejected" ? jane : ann;
    assert.equal((await check(loser, productId, "kopisenja")).problem, "taken");
  });

  it("frees the name when the draft is cancelled", async () => {
    const productId = await websiteProduct();
    const jane = await draft("jane@example.com");
    await change(jane, productId, "kopisenja");
    await deploymentService.cancelWebsiteDraft(jane, productId, 0);
    const ann = await draft("ann@example.com");
    assert.equal((await check(ann, productId, "kopisenja")).available, true);
  });

  it("refuses names that are ours, another product's or in Cloudflare", async () => {
    const productId = await websiteProduct();
    await ProductModel.create({
      name: "Flows",
      kind: "subscription",
      color: "#000000",
      priceIdr: 1,
      durationDays: 30,
      deployment: {
        type: "dockerCompose",
        projectId: "p",
        name: "flow-${USERNAME}",
        composeFile: "services:\n  app:\n    image: example/app:1",
        variables: [],
        domains: [
          { serviceName: "app", subdomain: "flow-${USERNAME}", port: 80 },
        ],
        commands: [],
      },
    });
    routed.add(`handmade.${DOMAIN}`);
    const userId = await draft("jane@example.com");
    const problem = async (name: string) =>
      (await check(userId, productId, name)).problem;
    assert.equal(await problem("admin"), "reserved");
    assert.equal(await problem("web-ann"), "reserved");
    assert.equal(await problem("flow-ann"), "reserved");
    assert.equal(await problem("handmade"), "taken");
    assert.equal(await problem("a b"), "invalid");
    assert.equal(await problem("web-jane"), null, "their own default");
    await assert.rejects(change(userId, productId, "handmade"), /taken/);
  });

  it("says so when Cloudflare cannot be asked", async () => {
    const productId = await websiteProduct();
    const userId = await draft("jane@example.com");
    mock.method(cloudflareService, "isHostInUse", async () => {
      throw new Error("down");
    });
    await assert.rejects(check(userId, productId, "kopisenja"), /right now/);
  });

  it("cannot change on a product without ${ADDRESS}", async () => {
    const productId = await websiteProduct();
    await ProductModel.updateOne(
      { _id: productId },
      { $set: { "deployment.domains.0.subdomain": "web-${SITE}" } },
    );
    const userId = await draft("jane@example.com");
    const out = await deploymentService.get(userId, productId, "customer");
    assert.equal(out.site?.canChooseAddress, false);
    await assert.rejects(change(userId, productId, "kopisenja"), /right now/);
  });
});

describe("the address of a live website", () => {
  it("moves the site, its origin and its route, but not its data", async () => {
    const productId = await websiteProduct();
    const userId = await live(productId, "jane@example.com");
    const before = await deploymentService.get(userId, productId, "admin");

    const out = await change(userId, productId, "kopisenja");
    assert.equal(out.state, "deploying");
    assert.ok(out.site?.nextAddressChangeAt);
    assert.equal((await settled(userId)).status, "succeeded");

    assert.deepEqual(sent.hosts, [`kopisenja.${DOMAIN}`]);
    assert.match(sent.env, /^ADDRESS=kopisenja$/m);
    assert.match(sent.env, /^SITE=jane$/m);
    assert.deepEqual([...routed], [`kopisenja.${DOMAIN}`]);

    const now = await deploymentService.get(userId, productId, "admin");
    assert.equal(now.state, "running");
    assert.equal(now.internal?.name, "web-jane");
    assert.deepEqual(now.internal?.resetFolders, before.internal?.resetFolders);
    assert.deepEqual(now.internal?.routedHosts, [`kopisenja.${DOMAIN}`]);
  });

  it("changes once a day for the customer, any time for an admin", async () => {
    const productId = await websiteProduct();
    const userId = await live(productId, "jane@example.com");
    await change(userId, productId, "kopisenja");
    await settled(userId);
    await assert.rejects(change(userId, productId, "kopipagi"), /once a day/);

    const at = (await DeploymentModel.findOne({ userId }))?.addressChangedAt;
    await change(userId, productId, "kopimalam", "admin");
    await settled(userId);
    const record = await DeploymentModel.findOne({ userId });
    assert.equal(record?.address, "kopimalam");
    assert.deepEqual(
      record?.addressChangedAt,
      at,
      "their day is not restarted",
    );

    await DeploymentModel.updateOne(
      { userId },
      {
        $set: { addressChangedAt: new Date(Date.now() - ADDRESS_COOLDOWN_MS) },
      },
    );
    await change(userId, productId, "kopipagi");
    assert.equal((await settled(userId)).status, "succeeded");
  });

  it("holds the old address for its customer for 7 days", async () => {
    const productId = await websiteProduct();
    const jane = await live(productId, "jane@example.com");
    const ann = await draft("ann@example.com");
    await change(jane, productId, "kopisenja", "admin");
    await settled(jane);
    await change(jane, productId, "kopipagi", "admin");
    await settled(jane);

    assert.equal((await check(ann, productId, "kopisenja")).problem, "taken");
    assert.equal((await check(jane, productId, "kopisenja")).available, true);
    const held = await WebsiteAddressModel.findOne({ name: "kopisenja" });
    const left = (held?.heldUntil?.getTime() ?? 0) - Date.now();
    assert.ok(left > ADDRESS_HOLD_MS - 60_000 && left <= ADDRESS_HOLD_MS);

    await WebsiteAddressModel.updateOne(
      { name: "kopisenja" },
      { $set: { heldUntil: new Date(Date.now() - 1) } },
    );
    await change(ann, productId, "kopisenja");
    assert.equal((await check(jane, productId, "kopisenja")).problem, "taken");
  });

  it("keeps its address when the redeploy cannot start", async () => {
    const productId = await websiteProduct();
    const userId = await live(productId, "jane@example.com");
    mock.method(dokployService, "outsideStage", async () => "production");
    await assert.rejects(change(userId, productId, "kopisenja"));
    const record = await DeploymentModel.findOne({ userId });
    assert.equal(record?.address, null);
    assert.equal(record?.addressChangedAt, null);
    assert.equal(record?.state, "running");
    assert.equal(await WebsiteAddressModel.countDocuments(), 0);
  });

  it("only saves it while the website is off", async () => {
    const productId = await websiteProduct();
    const userId = await live(productId, "jane@example.com");
    await DeploymentModel.updateOne({ userId }, { $set: { state: "stopped" } });
    const out = await change(userId, productId, "kopisenja");
    assert.equal(out.state, "stopped");
    assert.equal(out.site?.address, "kopisenja");
    assert.ok(out.site?.nextAddressChangeAt);
    assert.equal(await DeploymentRunModel.countDocuments(), 0);
  });

  it("does not change while something is in progress", async () => {
    const productId = await websiteProduct();
    const userId = await live(productId, "jane@example.com");
    await DeploymentModel.updateOne(
      { userId },
      { $set: { state: "stopping" } },
    );
    await assert.rejects(change(userId, productId, "kopisenja"), /in progress/);
  });
});
