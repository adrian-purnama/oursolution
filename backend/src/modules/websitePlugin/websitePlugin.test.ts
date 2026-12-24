import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { after, afterEach, before, describe, it } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose, { Types } from "mongoose";
import { WebsitePluginModel } from "../../models/websitePlugin/websitePlugin.model";
import { parsePluginZip } from "../../validation/websitePlugin";
import { deploymentService } from "../deployment/deployment.service";
import type { SitePluginDto } from "../../dto/websitePlugin.dto";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import { ProductModel } from "../../models/product/product.model";
import { InstaticRefusal, InstaticSite } from "../siteSetup/instaticSite";
import { isOlder } from "./pluginVersion";
import { websitePluginService, type SiteRef } from "./websitePlugin.service";
import { websitePluginSync } from "./websitePlugin.sync";

/** A ZIP of one packed file, as zip tools write it (checksums left out). */
function zipOf(name: string, content: string): Buffer {
  const packed = deflateRawSync(Buffer.from(content));
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(8, 8);
  local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(packed.length, 20);
  central.writeUInt32LE(content.length, 24);
  central.writeUInt16LE(name.length, 28);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(30 + name.length + packed.length, 16);
  const label = Buffer.from(name);
  return Buffer.concat([local, label, packed, central, label, end]);
}

const PERMISSIONS = ["cms.hooks", "frontend.assets"];

function plugin(version = "1.0.0", permissions = PERMISSIONS): Buffer {
  return zipOf(
    "plugin.json",
    JSON.stringify({
      id: "fedier.umami",
      name: "Website Analytics",
      version,
      permissions,
      networkAllowedHosts: ["gateway.umami.is", "cloud.umami.is"],
      frontend: { origins: { scripts: ["cloud.umami.is"] } },
      settings: [{ id: "trackingCode", label: "Code", type: "textarea" }],
    }),
  );
}

let mongo: MongoMemoryServer;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: "plugins-test" });
  await WebsitePluginModel.init();
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

afterEach(async () => {
  await websitePluginSync.settled();
  await mongoose.connection.db!.dropDatabase();
  await WebsitePluginModel.createIndexes();
});

function storedFiles(): Promise<number> {
  return mongoose.connection
    .db!.collection("websitePlugins.files")
    .countDocuments();
}

describe("reading a plugin ZIP", () => {
  it("shows what it is and asks for", () => {
    assert.deepEqual(parsePluginZip(plugin()), {
      key: "fedier.umami",
      name: "Website Analytics",
      description: "",
      version: "1.0.0",
      permissions: PERMISSIONS,
      hosts: ["cloud.umami.is", "gateway.umami.is"],
      hasSettings: true,
    });
  });

  it("refuses what is not a plugin", () => {
    const read = (zip: Buffer) => () => parsePluginZip(zip);
    assert.throws(read(Buffer.from("hello")), /not a ZIP/);
    assert.throws(read(Buffer.alloc(0)), /not a ZIP/);
    assert.throws(read(plugin().subarray(20)), /not a ZIP/);
    assert.throws(read(zipOf("site.json", "{}")), /no plugin.json/);
    assert.throws(read(zipOf("plugin.json", "{")), /could not be read/);
    assert.throws(read(zipOf("plugin.json", "{}")), /no valid id/);
  });
});

describe("the plugin catalog", () => {
  it("keeps one version, replaced by a newer one with its file", async () => {
    const first = await websitePluginService.upload(
      plugin(),
      "a.zip",
      PERMISSIONS,
    );
    const check = await websitePluginService.check(plugin("1.10.0"));
    assert.equal(check.currentVersion, "1.0.0");
    const next = await websitePluginService.upload(
      plugin("1.10.0"),
      "b.zip",
      PERMISSIONS,
    );
    assert.equal(next.id, first.id);
    assert.equal(next.version, "1.10.0");
    assert.equal(next.rolledOut, false, "websites wait for the go-ahead");
    assert.equal(await storedFiles(), 1);
    await assert.rejects(websitePluginService.check(plugin("1.9.0")), /older/);

    await websitePluginService.remove(first.id);
    assert.deepEqual(await websitePluginService.list(), []);
    assert.equal(await storedFiles(), 0);
  });

  it("keeps nothing that asks for more than was approved", async () => {
    await assert.rejects(
      websitePluginService.upload(plugin(), "a.zip", ["cms.hooks"]),
      /other permissions/,
    );
    assert.equal(await WebsitePluginModel.countDocuments(), 0);
    assert.equal(await storedFiles(), 0);
  });

  it("orders versions by number", () => {
    assert.equal(isOlder("1.9.0", "1.10.0"), true);
    assert.equal(isOlder("2.0.0", "1.10.0"), false);
    assert.equal(isOlder("1.0.0", "1.0.0"), false);
  });
});

/** What tests watch on a pretend website. */
class PretendSite {
  plugins: SitePluginDto[] = [];
  answers = true;
  refuses: string | null = null;
  calls: string[] = [];

  readonly api = {
    plugins: async () => {
      this.reach();
      return this.plugins.map((item) => ({ ...item }));
    },
    installPlugin: async (zip: Buffer) => {
      this.reach();
      this.calls.push("install");
      if (this.refuses) {
        throw new InstaticRefusal("plugin-refused", this.refuses, 400);
      }
      const { key, name, version } = parsePluginZip(zip);
      this.plugins = this.plugins.filter((item) => item.key !== key);
      // As Instatic does: on, whatever it was before.
      this.plugins.push({ key, name, version, enabled: true, problem: null });
    },
    setPluginEnabled: async (key: string, enabled: boolean) => {
      this.reach();
      this.calls.push(enabled ? "on" : "off");
      this.plugins.find((item) => item.key === key)!.enabled = enabled;
    },
    removePlugin: async (key: string, force: boolean) => {
      this.reach();
      this.calls.push(force ? "force-remove" : "remove");
      if (this.refuses && !force) {
        throw new InstaticRefusal("plugin-refused", this.refuses, 400);
      }
      this.plugins = this.plugins.filter((item) => item.key !== key);
    },
  } as unknown as InstaticSite;

  private reach() {
    if (!this.answers) throw new Error("no answer");
  }
}

/** `count` running websites, each one customer's. */
async function websites(count: number) {
  const productId = new Types.ObjectId();
  await ProductModel.collection.insertOne({
    _id: productId,
    deployment: { siteSetup: "instatic" },
  });
  const sites = new Map<string, { id: Types.ObjectId; site: PretendSite }>();
  const refs: SiteRef[] = [];
  for (let index = 0; index < count; index += 1) {
    const userId = new Types.ObjectId();
    const id = new Types.ObjectId();
    await DeploymentModel.collection.insertOne({
      _id: id,
      userId,
      productId,
      slot: 0,
      state: "running",
      dokploy: { composeId: "c" },
    });
    sites.set(String(userId), { id, site: new PretendSite() });
    refs.push({
      view: "admin",
      userId: String(userId),
      productId: String(productId),
      slot: 0,
    });
  }
  deploymentService.websiteSite = async (userId) => {
    const { id, site } = sites.get(userId)!;
    return { deploymentId: id, site: site.api };
  };
  return { refs, sites: [...sites.values()].map(({ site }) => site) };
}

const enabled = (site: PretendSite) => site.plugins.map((item) => item.enabled);

describe("catalog changes on every website", () => {
  async function installed(count: number) {
    const { id } = await websitePluginService.upload(
      plugin(),
      "a.zip",
      PERMISSIONS,
    );
    const all = await websites(count);
    for (const ref of all.refs) await websitePluginService.install(ref, id);
    return { id, ...all };
  }

  it("turns it off while inactive, and on again only where it was on", async () => {
    const { id, refs, sites } = await installed(3);
    await websitePluginService.setEnabled(refs[1], "fedier.umami", false);

    await websitePluginService.update(id, { isActive: false });
    await websitePluginSync.settled();
    assert.deepEqual(sites.map(enabled), [[false], [false], [false]]);
    await assert.rejects(
      websitePluginService.setEnabled(refs[0], "fedier.umami", true),
      /not available/,
    );
    await assert.rejects(
      websitePluginService.install(refs[0], id),
      /not available/,
    );

    await websitePluginService.update(id, { isActive: true });
    await websitePluginSync.settled();
    assert.deepEqual(sites.map(enabled), [[true], [false], [true]]);
  });

  it("tries a website that did not answer again", async () => {
    const { id, sites } = await installed(2);
    sites[0].answers = false;
    await websitePluginService.update(id, { isActive: false });
    await websitePluginSync.settled();
    assert.deepEqual(sites.map(enabled), [[true], [false]]);
    assert.equal((await websitePluginService.list())[0].waiting, 1);

    sites[0].answers = true;
    await websitePluginSync.settled(true);
    assert.deepEqual(sites.map(enabled), [[false], [false]]);
    assert.equal((await websitePluginService.list())[0].waiting, 0);

    // Nothing left to do: websites are not asked again.
    const calls = sites[1].calls.length;
    await websitePluginSync.settled(true);
    assert.equal(sites[1].calls.length, calls);
  });

  it("deletes it for good, also when its own cleanup fails", async () => {
    const { id, sites } = await installed(2);
    sites[1].refuses = "cleanup failed";
    await websitePluginService.remove(id);
    await websitePluginSync.settled();
    assert.deepEqual(sites.map(enabled), [[], []]);
    assert.equal(sites[1].calls.at(-1), "force-remove");
    assert.deepEqual(await websitePluginService.list(), []);
    assert.equal(await storedFiles(), 0);

    // Uploading it again starts over, and touches no website.
    const again = await websitePluginService.upload(
      plugin(),
      "a.zip",
      PERMISSIONS,
    );
    await websitePluginSync.settled(true);
    assert.equal(again.websites, 0);
    assert.deepEqual(sites.map(enabled), [[], []]);
  });

  it("updates websites only when rolled out, keeping one off that was off", async () => {
    const { id, refs, sites } = await installed(3);
    await websitePluginService.setEnabled(refs[1], "fedier.umami", false);
    sites[2].refuses = "Upgrade failed";
    await websitePluginService.upload(plugin("1.1.0"), "b.zip", PERMISSIONS);
    await websitePluginSync.settled(true);
    const versions = () => sites.map((site) => site.plugins[0].version);
    assert.deepEqual(versions(), ["1.0.0", "1.0.0", "1.0.0"]);

    await websitePluginService.rollOut(id);
    await websitePluginSync.settled();
    assert.deepEqual(versions(), ["1.1.0", "1.1.0", "1.0.0"]);
    assert.deepEqual(sites.map(enabled), [[true], [false], [true]]);
    const [out] = await websitePluginService.list();
    assert.deepEqual(
      [out.websites, out.failed, out.waiting, out.rolledOut],
      [3, 1, 0, true],
    );
  });

  it("keeps our own name and text when a newer version comes", async () => {
    const { id } = await websitePluginService.upload(
      plugin(),
      "a.zip",
      PERMISSIONS,
    );
    await websitePluginService.update(id, {
      name: "Umami Website Analytics",
      description: "Counts visits",
    });
    const next = await websitePluginService.upload(
      plugin("1.1.0"),
      "b.zip",
      PERMISSIONS,
    );
    assert.equal(next.name, "Umami Website Analytics");
    assert.equal(next.description, "Counts visits");
  });
});

describe("what a customer sees", () => {
  it("shows the catalog, even when the website does not answer", async () => {
    const { id } = await websitePluginService.upload(
      plugin(),
      "a.zip",
      PERMISSIONS,
    );
    const { refs, sites } = await websites(1);
    const ref: SiteRef = { ...refs[0], view: "customer" };
    const fresh = await websitePluginService.onSite(ref);
    assert.equal(fresh.problem, null);
    assert.equal(fresh.plugins[0].installed, null);

    await websitePluginService.install(ref, id);
    const after = await websitePluginService.onSite(ref);
    assert.equal(after.plugins[0].installed?.enabled, true);

    sites[0].answers = false;
    const silent = await websitePluginService.onSite(ref);
    assert.equal(silent.plugins.length, 1);
    assert.match(silent.problem ?? "", /did not answer/);
  });

  it("hides inactive plugins the website does not have", async () => {
    const { id } = await websitePluginService.upload(
      plugin(),
      "a.zip",
      PERMISSIONS,
    );
    const { refs } = await websites(1);
    await websitePluginService.update(id, { isActive: false });
    assert.deepEqual((await websitePluginService.onSite(refs[0])).plugins, []);
  });

  it("shows a private plugin only where an admin assigned it", async () => {
    const { id } = await websitePluginService.upload(
      plugin(),
      "a.zip",
      PERMISSIONS,
    );
    const { refs } = await websites(2);
    const [first, second] = refs.map((ref): SiteRef => ({
      ...ref,
      view: "customer",
    }));
    const seen = async (ref: SiteRef) =>
      (await websitePluginService.onSite(ref)).plugins.map(({ key }) => key);
    const key = "fedier.umami";
    await assert.rejects(
      websitePluginService.assign(refs[0], key, true),
      /not private/,
    );

    await websitePluginService.update(id, { isPrivate: true });
    assert.deepEqual(await seen(first), []);
    await assert.rejects(websitePluginService.install(first, id), /not found/);
    const [forAdmin] = (await websitePluginService.onSite(refs[0])).plugins;
    assert.equal(forAdmin.assigned, false);

    await websitePluginService.assign(refs[0], key, true);
    assert.deepEqual(await seen(first), [key]);
    assert.deepEqual(await seen(second), []);
    await assert.rejects(websitePluginService.install(second, id), /not found/);
    await websitePluginService.install(first, id);

    await websitePluginService.assign(refs[0], key, false);
    assert.deepEqual(await seen(first), [key], "what it has stays");
    await websitePluginService.uninstall(first, key);
    assert.deepEqual(await seen(first), []);

    await websitePluginService.update(id, { isPrivate: false });
    assert.deepEqual(await seen(second), [key]);
  });
});

describe("calls to one website", () => {
  const ref: SiteRef = {
    view: "admin",
    userId: String(new Types.ObjectId()),
    productId: String(new Types.ObjectId()),
    slot: 0,
  };
  const ON_SITE = {
    id: "fedier.umami",
    name: "Website Analytics",
    version: "1.0.0",
    enabled: true,
    status: "active",
    error: null,
  };

  /** The website answers with these, in order. */
  function answering(...answers: [number, unknown][]) {
    const calls: { method: string; url: string; init: RequestInit }[] = [];
    const site = new InstaticSite("http://site", "t".repeat(32), (async (
      url: string,
      init: RequestInit,
    ) => {
      calls.push({ method: init.method ?? "", url, init });
      const [status, body] = answers.shift()!;
      return new Response(JSON.stringify(body), { status });
    }) as typeof fetch);
    const deploymentId = new Types.ObjectId();
    deploymentService.websiteSite = async () => ({ deploymentId, site });
    return calls;
  }

  it("sends the stored ZIP with the approved permissions", async () => {
    const zip = plugin();
    const { id } = await websitePluginService.upload(zip, "a.zip", PERMISSIONS);
    const all = answering([200, { plugins: [] }], [201, { plugin: ON_SITE }]);
    await websitePluginService.install(ref, id);
    const calls = all.slice(1);
    assert.equal(calls[0].method, "POST");
    assert.equal(calls[0].url, "http://site/_instatic/manager/v1/plugins");
    const form = await new Response(calls[0].init.body, {
      headers: calls[0].init.headers,
    }).formData();
    assert.equal(form.get("grantedPermissions"), JSON.stringify(PERMISSIONS));
    const sent = form.get("file") as File;
    assert.deepEqual(Buffer.from(await sent.arrayBuffer()), zip);
  });

  it("controls it, with the right calls", async () => {
    const calls = answering(
      [200, { plugins: [{ ...ON_SITE, status: "error", error: "Boom" }] }],
      [200, { plugin: { ...ON_SITE, enabled: false } }],
      [
        200,
        {
          schema: [{ id: "code", label: "Code", type: "textarea" }],
          settings: { code: "x" },
        },
      ],
      [200, { plugin: ON_SITE }],
      [200, { plugin: null }],
    );
    const key = "fedier.umami";
    const { plugins } = await websitePluginService.onSite(ref);
    assert.equal(plugins[0].installed?.problem, "Boom");
    await websitePluginService.setEnabled(ref, key, false);
    const settings = await websitePluginService.settings(ref, key);
    assert.deepEqual(settings.values, { code: "x" });
    assert.equal(settings.fields[0].type, "textarea");
    await websitePluginService.saveSettings(ref, key, { code: "y" });
    await websitePluginService.uninstall(ref, key);
    const base = "http://site/_instatic/manager/v1/plugins";
    assert.deepEqual(
      calls.map(({ method, url }) => `${method} ${url.replace(base, "")}`),
      [
        "GET ",
        `PATCH /${key}`,
        `GET /${key}/settings`,
        `PUT /${key}/settings`,
        `DELETE /${key}`,
      ],
    );
    assert.equal(calls[3].init.body, '{"settings":{"code":"y"}}');
  });

  it("says why a website refuses", async () => {
    answering([404, { error: "Not found" }]);
    const old = await websitePluginService.onSite(ref);
    assert.match(old.problem ?? "", /without plugin/);
    answering([404, { error: "unknown-plugin", message: "x" }]);
    await assert.rejects(
      websitePluginService.uninstall(ref, "fedier.umami"),
      /not on the website/,
    );
    answering([422, { error: "plugin-failed", message: "no start" }]);
    await assert.rejects(
      websitePluginService.setEnabled(ref, "fedier.umami", true),
      { message: "no start", status: 409 },
    );
  });
});
