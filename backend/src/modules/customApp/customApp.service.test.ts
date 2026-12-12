import assert from "node:assert/strict";
import { after, afterEach, before, describe, it } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose, { Types } from "mongoose";
import type { CustomAppResourceInDto } from "../../dto/customApp.dto";
import type { DokployResourceOutDto } from "../../dto/dokploy.dto";
import type { DokployResourceType } from "../../models/customApp/customApp.interface";
import { CustomAppModel } from "../../models/customApp/customApp.model";
import { ProductModel } from "../../models/product/product.model";
import { UserModel } from "../../models/user/user.model";
import { UserProductPeriodModel } from "../../models/userProductPeriod/userProductPeriod.model";
import { parseCreateCustomAppInDto } from "../../validation/customApp";
import { productService } from "../product/product.service";
import { userProductService } from "../userProduct/userProduct.service";
import { isOwnCustomApp, renewLink } from "./customApp.link";
import { CustomAppService } from "./customApp.service";

const DAY = 24 * 60 * 60 * 1000;
let mongo: MongoMemoryServer;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: "custom-app-test" });
  await CustomAppModel.init();
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

afterEach(async () => {
  await Promise.all([
    CustomAppModel.deleteMany({}),
    ProductModel.deleteMany({}),
    UserProductPeriodModel.deleteMany({}),
    UserModel.collection.deleteMany({}),
  ]);
});

/** A pretend Dokploy with one project: an app, an API and a database. */
function setup() {
  const state: Record<string, DokployResourceOutDto["state"]> = {
    fe: "on",
    be: "on",
    db: "on",
  };
  const types: Record<string, DokployResourceType> = {
    fe: "application",
    be: "application",
    db: "mongo",
  };
  const calls: string[] = [];
  const notified: string[] = [];
  const control = { down: false, failOn: "", kumaDown: false, kuma: true };
  /** A pretend Uptime Kuma: what each monitor checks, and if it is on. */
  const monitors = new Map<number, { name: string; url: string; on: boolean }>();
  let nextMonitor = 0;
  const service = new CustomAppService({
    dokploy: {
      async projectResources(projectId) {
        if (control.down) throw new Error("Could not reach Dokploy");
        return {
          id: projectId,
          name: "sumber kreasi",
          resources: Object.entries(state).map(([id, value]) => ({
            type: types[id],
            id,
            name: id.toUpperCase(),
            environment: "production",
            state: value,
          })),
        };
      },
      async setResource(type, id, on) {
        calls.push(`${type}.${on ? "start" : "stop"} ${id}`);
        if (control.failOn === id) throw new Error("secret Dokploy detail");
        state[id] = on ? "on" : "off";
      },
    },
    kuma: {
      get configured() {
        return control.kuma;
      },
      async ensureMonitor(name, monitorId, url) {
        if (control.kumaDown) throw new Error("Kuma is away");
        const known = monitorId === null ? undefined : monitors.get(monitorId);
        if (monitorId !== null && known) {
          known.on = true;
          return monitorId;
        }
        monitors.set(++nextMonitor, { name, url: url ?? "", on: true });
        return nextMonitor;
      },
      async pauseMonitor(monitorId) {
        monitors.get(monitorId)!.on = false;
      },
      async deleteMonitor(monitorId) {
        monitors.delete(monitorId);
      },
      async status() {
        return {
          state: "up" as const,
          uptime: 1,
          responseMs: 12,
          checkedAt: null,
          beats: [],
        };
      },
    },
    notifyStopped: async (_userId, _productId, name) => {
      notified.push(name);
    },
  });
  return { service, state, calls, notified, control, monitors };
}

async function user(): Promise<string> {
  const id = new Types.ObjectId();
  await UserModel.collection.insertOne({ _id: id, email: `${id}@example.com` });
  return id.toString();
}

function input(userId: string, graceDays = 0) {
  return {
    userId,
    projectId: "p1",
    resources: [
      { type: "application" as const, id: "fe", healthUrl: null },
      { type: "application" as const, id: "be", healthUrl: null },
    ] as CustomAppResourceInDto[],
    name: "SKC hosting",
    priceIdr: 500_000,
    durationDays: 30,
    graceDays,
  };
}

async function pay(userId: string, productId: string, days = 30) {
  await UserProductPeriodModel.create({
    userId,
    productId,
    startsAt: new Date(Date.now() - DAY),
    endsAt: new Date(Date.now() + days * DAY),
    source: "checkout",
  });
}

describe("mapping a project", () => {
  it("makes a hidden product that only its customer may buy", async () => {
    const { service } = setup();
    const userId = await user();
    const app = await service.create(input(userId));

    const product = await ProductModel.findById(app.productId);
    assert.equal(product?.showOnPricingPage, false);
    assert.equal(product?.deployment, null);
    assert.equal(product?.priceIdr, 500_000);
    assert.equal(await isOwnCustomApp(userId, app.productId), true);
    assert.equal(await isOwnCustomApp(await user(), app.productId), false);
    assert.equal(
      await renewLink(app.productId),
      `/checkout?productId=${app.productId}`,
    );
  });

  it("refuses a resource that is gone or already mapped, leaving no product", async () => {
    const { service } = setup();
    await service.create(input(await user()));
    await assert.rejects(
      service.create({ ...input(await user()), name: "Other" }),
      /already in another custom app/,
    );
    await assert.rejects(
      service.create({
        ...input(await user()),
        name: "Third",
        resources: [{ type: "application", id: "nope", healthUrl: null }],
      }),
      /not in/,
    );
    assert.equal(await ProductModel.countDocuments(), 1);
  });

  it("lets an admin add time for its customer, and for nobody else", async () => {
    const { service } = setup();
    const [userId, other, admin] = [await user(), await user(), await user()];
    const app = await service.create(input(userId));
    const listed = await productService.list();
    assert.equal(listed[0].customAppUserId, userId);

    const add = (to: string) =>
      userProductService.scheduleNext(
        to,
        {
          productId: app.productId,
          variantId: null,
          end: { kind: "days", days: 10 },
        },
        admin,
      );
    await assert.rejects(add(other), /belongs to another user/);
    await add(userId);
    const [mine] = await service.listFor(userId);
    assert.equal(mine.paid, true);
    assert.ok(mine.paidUntil);
  });

  it("is unmapped only without paid time, and never touches Dokploy", async () => {
    const { service, calls } = setup();
    const userId = await user();
    const app = await service.create(input(userId));
    await pay(userId, app.productId);
    await assert.rejects(service.remove(app.id), /still has paid time/);
    // Its product cannot be deleted from under it either.
    await UserProductPeriodModel.deleteMany({});
    await assert.rejects(
      productService.softDelete(app.productId),
      /Custom apps/,
    );
    await service.remove(app.id);
    assert.equal(await CustomAppModel.countDocuments(), 0);
    assert.equal(await ProductModel.countDocuments(), 0);
    assert.deepEqual(calls, []);
  });
});

describe("switching a resource", () => {
  it("turns on only while paid, and off at any time", async () => {
    const { service, calls } = setup();
    const userId = await user();
    const app = await service.create(input(userId, 7));

    await service.setResource(userId, app.id, "fe", false);
    await assert.rejects(
      service.setResource(userId, app.id, "fe", true),
      /Pay for this app/,
    );
    await pay(userId, app.productId);
    const out = await service.setResource(userId, app.id, "fe", true);
    assert.equal(out.paid, true);
    assert.equal(out.resources[0].state, "on");
    assert.deepEqual(calls, ["application.stop fe", "application.start fe"]);
  });

  it("refuses other users' apps and resources that are not theirs", async () => {
    const { service, calls } = setup();
    const userId = await user();
    const app = await service.create(input(userId));
    await pay(userId, app.productId);
    await assert.rejects(
      service.setResource(await user(), app.id, "fe", false),
      /not found/,
    );
    // In the project, but not ticked for the customer.
    await assert.rejects(
      service.setResource(userId, app.id, "db", false),
      /not found/,
    );
    assert.deepEqual(calls, []);
  });

  it("does not show customers Dokploy's own error", async () => {
    const { service, control } = setup();
    const userId = await user();
    const app = await service.create(input(userId));
    control.failOn = "fe";
    await assert.rejects(
      service.setResource(userId, app.id, "fe", false),
      (error: Error) => !error.message.includes("secret"),
    );
  });
});

describe("health checks", () => {
  const URL_A = "https://api.example.com/health?key=secret";

  function checked(userId: string, healthUrl: string | null = URL_A) {
    const base = input(userId, 7);
    base.resources[1].healthUrl = healthUrl;
    return base;
  }

  it("checks the pasted link, and shows customers only its host", async () => {
    const { service, monitors } = setup();
    const userId = await user();
    const app = await service.create(checked(userId));
    await service.syncMonitors(app.id);
    assert.deepEqual([...monitors.values()], [
      { name: "sumber kreasi - BE", url: URL_A, on: true },
    ]);
    const mine = await service.getFor(userId, app.id);
    assert.equal(mine.resources[0].monitored, false);
    assert.equal(mine.resources[0].health, null);
    assert.equal(mine.resources[1].health?.host, "api.example.com");
    assert.ok(!JSON.stringify(mine).includes("secret"));
    assert.equal((await service.listAll())[0].resources[1].healthUrl, URL_A);
    await assert.rejects(service.getFor(await user(), app.id), /not found/);
  });

  it("pauses while off and goes on with the same monitor", async () => {
    const { service, monitors } = setup();
    const userId = await user();
    const app = await service.create(checked(userId));
    await pay(userId, app.productId);
    await service.syncMonitors(app.id);
    const off = await service.setResource(userId, app.id, "be", false);
    assert.equal(off.resources[1].health, null);
    await service.syncMonitors(app.id);
    assert.equal(monitors.get(1)?.on, false);
    await service.setResource(userId, app.id, "be", true);
    await service.syncMonitors(app.id);
    assert.equal(monitors.get(1)?.on, true);
    assert.equal(monitors.size, 1);
  });

  it("keeps the monitor of an unchanged link and replaces a changed one", async () => {
    const { service, monitors } = setup();
    const userId = await user();
    const app = await service.create(checked(userId));
    await service.syncMonitors(app.id);
    await service.update(app.id, { ...checked(userId), name: "Renamed" });
    await service.syncMonitors(app.id);
    assert.deepEqual([...monitors.keys()], [1]);
    await service.update(app.id, checked(userId, "https://other.example.com/"));
    await service.syncMonitors(app.id);
    assert.deepEqual([...monitors.keys()], [2]);
    await service.update(app.id, checked(userId, null));
    await service.syncMonitors(app.id);
    assert.equal(monitors.size, 0);
  });

  it("makes one monitor however often it syncs, also after Kuma was away", async () => {
    const { service, monitors, control } = setup();
    control.kumaDown = true;
    const app = await service.create(checked(await user()));
    await service.syncMonitors(app.id);
    assert.equal(monitors.size, 0);
    control.kumaDown = false;
    await service.turnOffUnpaid();
    await Promise.all([
      service.syncMonitors(app.id),
      service.syncMonitors(app.id),
    ]);
    assert.equal(monitors.size, 1);
    await service.remove(app.id);
    await new Promise((done) => setImmediate(done));
    assert.equal(monitors.size, 0);
  });

  it("refuses a health check when Uptime Kuma is not set up", async () => {
    const { service, control } = setup();
    control.kuma = false;
    await assert.rejects(
      service.create(checked(await user())),
      /Uptime Kuma is not set up/,
    );
  });

  it("takes only plain http(s) links", () => {
    const body = (healthUrl: unknown) => ({
      ...input("6b1cc6a3362a278b01ef7145"),
      resources: [{ type: "application", id: "fe", healthUrl }],
    });
    const parsed = (healthUrl: unknown) =>
      parseCreateCustomAppInDto(body(healthUrl)).resources[0].healthUrl;
    assert.equal(parsed(" https://a.id/health "), "https://a.id/health");
    assert.equal(parsed(""), null);
    assert.equal(parsed(undefined), null);
    for (const bad of ["a.id/health", "ftp://a.id", "https://u:p@a.id", 5]) {
      assert.throws(() => parsed(bad), /health check/);
    }
  });
});

describe("turning off what is not paid", () => {
  it("turns off only mapped resources, and tells the owner once", async () => {
    const { service, state, notified } = setup();
    await service.create(input(await user()));
    assert.equal(await service.turnOffUnpaid(), 2);
    assert.deepEqual(state, { fe: "off", be: "off", db: "on" });
    assert.equal(await service.turnOffUnpaid(), 0);
    // Started again by hand or by a deploy: off again, without a new message.
    state.be = "on";
    assert.equal(await service.turnOffUnpaid(), 1);
    assert.deepEqual(notified, ["SKC hosting"]);
  });

  it("leaves paid apps, and those still within their first days, alone", async () => {
    const { service, calls } = setup();
    const userId = await user();
    const app = await service.create(input(userId, 7));
    assert.equal(await service.turnOffUnpaid(), 0);
    const later = new Date(Date.now() + 8 * DAY);
    await pay(userId, app.productId);
    assert.equal(await service.turnOffUnpaid(later), 0);
    assert.deepEqual(calls, []);
    // Once the paid time is over, nothing holds it any more.
    const expired = new Date(Date.now() + 31 * DAY);
    await UserProductPeriodModel.updateMany(
      {},
      { $set: { endsAt: new Date(Date.now() - 1000) } },
    );
    assert.equal(await service.turnOffUnpaid(expired), 2);
  });

  it("waits for a deploy to finish, and survives Dokploy being down", async () => {
    const { service, state, control, notified } = setup();
    await service.create(input(await user()));
    state.fe = "busy";
    assert.equal(await service.turnOffUnpaid(), 1);
    assert.deepEqual(notified, []);
    control.down = true;
    assert.equal(await service.turnOffUnpaid(), 0);
    control.down = false;
    state.fe = "on";
    assert.equal(await service.turnOffUnpaid(), 1);
    assert.equal(notified.length, 1);
  });

  it("lists apps as unknown while Dokploy is down", async () => {
    const { service, control } = setup();
    const userId = await user();
    await service.create(input(userId));
    control.down = true;
    const [app] = await service.listFor(userId);
    assert.deepEqual(
      app.resources.map((item) => [item.name, item.state]),
      [
        ["FE", "unknown"],
        ["BE", "unknown"],
      ],
    );
  });
});
