import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it, mock } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose, { Types } from "mongoose";
import { env } from "../../environment/env";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import { DomainModel } from "../../models/domain/domain.model";
import { EmailDomainModel } from "../../models/emailDomain/emailDomain.model";
import { UserModel } from "../../models/user/user.model";
import {
  parseCreateMailboxInDto,
  parseEmailSettingsInDto,
  parseLocalPart,
  parseMailboxPassword,
  parsePaidUntil,
  parseStartEmailInDto,
  parseUpdateMailboxInDto,
} from "../../validation/email";
import {
  cloudflareService,
  MailRecordConflictError,
} from "../cloudflare/cloudflare.service";
import { exchangeRates } from "../payment/exchangeRate";
import { paymentService } from "../payment/payment.service";
import type { InvoiceLine } from "../payment/sold/sold.types";
import { PaymentModel } from "../../models/payment/payment.model";
import {
  dropEmailOrder,
  emailPaid,
  emailPaidNow,
  monthsAfter,
  quoteEmail,
} from "./email.orders";
import { emailAdminService } from "./emailAdmin.service";
import { emailPriceService } from "./emailPrice.service";
import { notificationService } from "../notification/notification.service";
import { productService } from "../product/product.service";
import { emailService } from "./email.service";

const NAME = "kopisenja.com";
const START = {
  name: null,
  plan: "STARTER",
  months: 12,
  acceptTerms: true,
} as const;
const DAY_MS = 86_400_000;
const productId = new Types.ObjectId().toString();
const LIVE = "fvl_live_x";
const SANDBOX = "fvl_test_x";

let mongo: MongoMemoryServer;
let userId: string;
let websiteId: Types.ObjectId;
/** The pretend Faivelo: requests it got, its domains and mailboxes. */
let calls: string[];
let bodies: unknown[];
let domains: Set<string>;
/** Ids by address: it takes each address once. */
let customers: Map<string, string>;
let verified: boolean;
let boxes: string[];
/** Mailboxes that are off. */
let off: Set<string>;
/** Answers instead of the usual, by "METHOD path end". */
let refusal: { match: RegExp; status: number; body: object } | null;
let published: string[];
let titles: string[];
/** Whether invoices are paid the moment they are made. */
let pays: boolean;
/** What was billed: rupiah, and whether it was a renewal. */
let billed: { priceIdr: number; renewal: boolean }[];

const RECORDS = [{ type: "MX", name: NAME, value: "10 mx.faivelo.com" }];

function faivelo(method: string, path: string, body: Record<string, string>) {
  const tail = path.split("/").slice(2);
  const domain = tail[1] === "domains" ? tail[2] : undefined;
  const view = () => ({
    verified,
    dnsRecords: RECORDS.map((record) => ({ ...record, verified })),
    storage: { usedBytes: 5, limitBytes: 10, availableBytes: 5 },
  });
  if (path.startsWith("/customers") && !tail[1] && method === "GET") {
    return {
      customers: [...customers].map(([email, id]) => ({ email, id })),
      nextCursor: null,
    };
  }
  if (path === "/customers") {
    const id = `c${calls.length}`;
    customers.set(body.email!, id);
    return { id };
  }
  if (tail[3] === "plan") return {};
  if (tail[1] === "pause") {
    // As the real one does: resume leaves them off.
    for (const address of boxes) off.add(address);
    return {};
  }
  if (tail[1] === "resume") return {};
  if (tail[1] === "domains" && !domain) {
    domains.add(body.domain!);
    return view();
  }
  if (!domain || !domains.has(domain)) return null;
  if (tail.length === 3) {
    if (method === "DELETE") domains.delete(domain);
    return view();
  }
  const secrets = {
    imapServer: "mx.faivelo.com",
    imapPort: 993,
    smtpServer: "mx.faivelo.com",
    smtpPort: 587,
    username: "u",
    password: "made-up" as string | null,
  };
  if (tail.length === 4) {
    if (body.password) secrets.password = null;
    if (method === "GET") {
      return boxes.map((address) => ({ address, active: !off.has(address) }));
    }
    boxes.push(`${body.localPart}@${domain}`);
    return { credentials: secrets };
  }
  if (tail[5] === "reset-password") {
    return {
      credentials: { ...secrets, password: body.password ? null : "made-up" },
    };
  }
  if (tail.length === 5 && method === "PATCH" && "active" in body) {
    if (body.active) off.delete(tail[4]!);
    else off.add(tail[4]!);
  }
  if (tail[5] === "webmail-session") return { url: "https://mail.test/sso" };
  return {};
}

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: "email-test" });
  await EmailDomainModel.init();
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

async function addWebsite(owner: string): Promise<Types.ObjectId> {
  const { insertedId } = await DeploymentModel.collection.insertOne({
    userId: new Types.ObjectId(owner),
    productId: new Types.ObjectId(productId),
    slot: 0,
  });
  return insertedId as Types.ObjectId;
}

async function addUser(role = "user"): Promise<string> {
  const { insertedId } = await UserModel.collection.insertOne({
    email: `${new Types.ObjectId().toString()}@example.com`,
    username: new Types.ObjectId().toString(),
    fullName: "Sari Dewi",
    role,
  });
  return insertedId.toString();
}

async function addDomain(owner: string, deploymentId: Types.ObjectId) {
  await DomainModel.collection.insertOne({
    name: NAME,
    userId: new Types.ObjectId(owner),
    productId: new Types.ObjectId(productId),
    deploymentId,
    status: "active",
    held: true,
    current: true,
  });
}

beforeEach(async () => {
  mock.restoreAll();
  await mongoose.connection.db!.dropDatabase();
  await EmailDomainModel.createIndexes();
  Object.assign(env, {
    deployDomain: "example.test",
    faiveloPartnerKey: SANDBOX,
  });
  calls = [];
  bodies = [];
  domains = new Set();
  customers = new Map();
  pays = true;
  billed = [];
  verified = true;
  boxes = [];
  off = new Set();
  refusal = null;
  published = [];
  titles = [];
  mock.method(
    globalThis,
    "fetch",
    async (input: string, init: { method: string; body?: string }) => {
      const url = new URL(input);
      assert.equal(url.host, "faivelo.com");
      const path = decodeURIComponent(url.pathname.replace("/api/partner", ""));
      const call = `${init.method} ${path}${url.search}`;
      calls.push(call);
      const body = JSON.parse(init.body ?? "{}");
      bodies.push(body);
      if (refusal?.match.test(call)) {
        return Response.json(
          { success: false, ...refusal.body },
          { status: refusal.status },
        );
      }
      if (call === "POST /customers" && customers.has(body.email)) {
        return Response.json(
          { success: false, code: "conflict", error: "Already exists" },
          { status: 409 },
        );
      }
      const data = faivelo(init.method, path, body);
      return data
        ? Response.json({ success: true, data })
        : Response.json({ success: false, error: "No" }, { status: 404 });
    },
  );
  mock.method(cloudflareService, "publishMailRecords", async (name: string) => {
    published.push(name);
  });
  mock.method(cloudflareService, "removeMailRecords", async () => {});
  mock.method(productService, "get", async () => ({
    deployment: { siteSetup: "instatic" },
  }));
  mock.method(
    notificationService,
    "send",
    async ({ title }: { title: string }) => {
      titles.push(title);
    },
  );
  mock.method(exchangeRates, "usdToIdr", async () => 16_000);
  mock.method(paymentService, "refresh", async () => {});
  mock.method(
    paymentService,
    "cancelOrder",
    async (_user: string, _kind: "email", emailId: string) => {
      await PaymentModel.collection.updateMany(
        { "items.emailId": new Types.ObjectId(emailId), status: "pending" },
        { $set: { status: "cancelled" } },
      );
      return [];
    },
  );
  mock.method(
    paymentService,
    "issueOrder",
    async (
      owner: string,
      line: InvoiceLine,
      order: { isRenewal: boolean; expiresAt: Date },
      now: Date,
    ) => {
      const emailId = line.emailId!;
      const months = line.months!;
      const { isRenewal, expiresAt } = order;
      billed.push({ priceIdr: line.amount, renewal: isRenewal });
      const { insertedId } = await PaymentModel.collection.insertOne({
        userId: new Types.ObjectId(owner),
        items: [{ emailId: new Types.ObjectId(emailId), months }],
        status: pays ? "paid" : "pending",
        expiresAt,
        createdAt: now,
      });
      if (pays)
        await payFor(owner, emailId, insertedId as Types.ObjectId, now, months);
      return { paymentId: insertedId.toString() };
    },
  );
  await emailPriceService.saveSettings(prices(50));
  userId = await addUser();
  websiteId = await addWebsite(userId);
});

function prices(markupPercent: number | null) {
  return parseEmailSettingsInDto({
    markupPercent,
    plans: ["STARTER", "GROWTH", "PRO", "BUSINESS"].map((plan) => ({
      plan,
      enabled: plan !== "BUSINESS",
      manualPriceIdr: plan === "PRO" ? 3_000_000 : null,
      manualMonthPriceIdr: null,
    })),
  });
}

function payFor(
  owner: string,
  emailId: string,
  paymentId: Types.ObjectId,
  now = new Date(),
  months: 1 | 12 = 12,
) {
  return emailPaid(
    {
      userId: owner,
      emailId,
      paymentId,
      name: NAME,
      priceIdr: 864_000,
      months,
    },
    now,
  );
}

async function goLive() {
  env.faiveloPartnerKey = LIVE;
}

const start = (input: { name: string | null; acceptTerms: true } = START) =>
  emailService.start(userId, productId, 0, { ...START, ...input });

const saved = async () => (await EmailDomainModel.findOne().exec())!;

describe("turning email on", () => {
  it("does it all for a domain bought through us", async () => {
    await goLive();
    await addDomain(userId, websiteId);
    const { email, ownDomain } = await start();
    assert.equal(ownDomain, NAME);
    assert.equal(email?.status, "active");
    assert.equal(email.managed, true);
    assert.deepEqual(email.records, [{ ...RECORDS[0], verified: true }]);
    assert.deepEqual(published, [NAME]);
    assert.deepEqual((bodies[0] as { attestation: object }).attestation, {
      firstPartyListsOnly: true,
      termsAcceptedOnBehalf: true,
    });
    assert.deepEqual(titles, [`Email for ${NAME} is ready`]);
  });

  it("never writes a sandbox's records to Cloudflare", async () => {
    await addDomain(userId, websiteId);
    const { email, testMode } = await start();
    assert.equal(testMode, true);
    assert.equal(email?.status, "active");
    assert.deepEqual(published, []);
  });

  it("shows the records of their own domain and waits for them", async () => {
    verified = false;
    const { email } = await start({ name: "mine.com", acceptTerms: true });
    assert.equal(email?.status, "setup");
    assert.equal(email.managed, false);
    assert.equal(email.stuck, false);
    assert.equal(email.records.length, 1);
    verified = true;
    const checked = await emailService.check(userId, productId, 0);
    assert.equal(checked.email?.status, "active");
    assert.equal(calls.filter((call) => call === "POST /customers").length, 1);
    assert.deepEqual(published, []);
  });

  it("refuses names that are not theirs", async () => {
    await addDomain(await addUser(), new Types.ObjectId());
    await assert.rejects(
      start({ name: NAME, acceptTerms: true }),
      /another customer/,
    );
    await assert.rejects(
      start({ name: "web-jane.example.test", acceptTerms: true }),
      /domain of your own/,
    );
    await assert.rejects(start(), /Enter your domain/);
    assert.deepEqual(calls, []);
  });

  it("lets the owner take a name someone else only claimed", async () => {
    await addUser("admin");
    verified = false;
    const other = await addUser();
    await addWebsite(other);
    await emailService.start(other, productId, 0, { ...START, name: NAME });
    await assert.rejects(
      start({ name: NAME, acceptTerms: true }),
      /already on/,
    );
    await addDomain(userId, websiteId);
    assert.equal((await start()).email?.name, NAME);
    assert.equal(await EmailDomainModel.countDocuments(), 1);
    // The other one had paid.
    assert.ok(titles.includes(`Refund email for ${NAME}`));
  });

  it("is not sold without a price or a key", async () => {
    await emailPriceService.saveSettings({
      ...prices(null),
      plans: prices(null).plans.map((plan) => ({
        ...plan,
        manualPriceIdr: null,
      })),
    });
    await assert.rejects(start({ ...START, name: "mine.com" }), /not for sale/);
    env.faiveloPartnerKey = null;
    const state = await emailService.forWebsite(userId, productId, 0);
    assert.deepEqual([state.offers, state.email], [[], null]);
    assert.deepEqual(calls, []);
  });

  it("gives each domain its own address at Faivelo", async () => {
    await start({ ...START, name: "mine.com" });
    const { id } = await saved();
    assert.deepEqual([...customers.keys()], [`customer-${id}@mine.com`]);
  });

  it("finds the customer again when a try broke off", async () => {
    refusal = { match: /^GET .*domains/, status: 500, body: {} };
    await start({ ...START, name: "mine.com" });
    const { customerId } = await saved();
    await EmailDomainModel.updateOne({}, { $set: { customerId: null } });
    refusal = null;
    await emailService.sweep();
    assert.equal((await saved()).customerId, customerId);
    assert.equal((await saved()).status, "active");
  });

  it("starts again with a live key after a sandbox try", async () => {
    await addDomain(userId, websiteId);
    await start();
    await goLive();
    domains.clear();
    const before = await emailService.forWebsite(userId, productId, 0);
    assert.equal(before.email, null);
    assert.equal((await start()).email?.status, "active");
    assert.equal((await saved()).sandbox, false);
  });
});

describe("setup that gets stuck", () => {
  it("tells the team once about records in the way, and goes on", async () => {
    await goLive();
    await addUser("admin");
    await addDomain(userId, websiteId);
    let blocked = true;
    mock.method(cloudflareService, "publishMailRecords", async () => {
      if (blocked) throw new MailRecordConflictError("another MX");
    });
    const { email } = await start();
    assert.deepEqual([email?.status, email?.stuck], ["setup", true]);
    await emailService.sweep();
    assert.deepEqual(titles, [`Email for ${NAME} needs you`]);
    blocked = false;
    await emailService.sweep();
    assert.equal((await EmailDomainModel.findOne())?.status, "active");
  });

  it("keeps the customer it made when adding the domain fails", async () => {
    refusal = {
      match: /^POST .*domains$/,
      status: 403,
      body: { code: "PARTNER_DOMAIN_LIMIT", error: "Limit" },
    };
    await addUser("admin");
    const { email } = await start({ name: "mine.com", acceptTerms: true });
    assert.equal(email?.stuck, true);
    assert.deepEqual(titles, ["Email for mine.com needs you"]);
    refusal = null;
    await emailService.sweep();
    assert.equal((await EmailDomainModel.findOne())?.status, "active");
    assert.equal(calls.filter((call) => call === "POST /customers").length, 1);
  });

  it("tells the team what only they can solve", async () => {
    refusal = {
      match: /^POST .customers$/,
      status: 409,
      body: { code: "conflict", error: "Already exists" },
    };
    await addUser("admin");
    await start({ ...START, name: "mine.com" });
    assert.deepEqual(titles, ["Email for mine.com needs you"]);
  });

  it("can move to another domain, and what was paid stays", async () => {
    verified = false;
    await start({ ...START, name: "wrong.com" });
    const { paidUntil } = await saved();
    // Two months pass before they find the mistake.
    await EmailDomainModel.updateOne(
      {},
      { $set: { paidUntil: new Date(+paidUntil! - 61 * 24 * 60 * 60_000) } },
    );
    await assert.rejects(
      emailService.cancel(userId, productId, 0),
      /already paid/,
    );
    verified = true;
    const { email } = await emailService.changeDomain(
      userId,
      productId,
      0,
      "right.com",
    );
    assert.deepEqual([email?.name, email?.status], ["right.com", "active"]);
    assert.deepEqual([...domains], ["right.com"]);
    // The year starts now that it works.
    assert.ok((await saved()).paidUntil! >= paidUntil!);
    assert.equal(billed.length, 1);
    await assert.rejects(
      emailService.changeDomain(userId, productId, 0, "third.com"),
      /already working/,
    );
  });
});

describe("paying for email", () => {
  it("sets nothing up before the first year is paid", async () => {
    pays = false;
    const { offers, email } = await start({ ...START, name: "mine.com" });
    // $36 at 16.000 is 576.000, with 50% more.
    assert.deepEqual(
      offers.map(({ plan, months, price }) => [plan, months, price]),
      [
        ["STARTER", 1, 72_000],
        ["STARTER", 12, 864_000],
        ["GROWTH", 1, 144_000],
        ["GROWTH", 12, 1_728_000],
        ["PRO", 1, 288_000],
        ["PRO", 12, 3_000_000],
      ],
    );
    assert.deepEqual([email?.status, email?.canPay], ["unpaid", true]);
    await emailService.sweep();
    assert.deepEqual(calls, []);
    const { id, invoiceId } = await saved();
    assert.equal(
      await emailService.pay(userId, productId, 0),
      invoiceId?.toString(),
    );
    assert.equal(billed.length, 1);
    await payFor(userId, id, invoiceId!);
    await payFor(userId, id, invoiceId!);
    await emailService.sweep();
    const after = await saved();
    assert.equal(after.status, "active");
    const days = (after.paidUntil!.getTime() - Date.now()) / DAY_MS;
    assert.ok(days > 364 && days < 367, String(days));
  });

  it("lets go of a name nobody pays for", async () => {
    pays = false;
    const other = await addUser();
    await addWebsite(other);
    const order = { ...START, name: "mine.com" };
    await emailService.start(other, productId, 0, order);
    await assert.rejects(start(order), /already on/);
    await PaymentModel.updateMany({}, { $set: { expiresAt: new Date(0) } });
    await start(order);
    assert.equal(String((await saved()).userId), userId);
    const late = await payFor(
      other,
      new Types.ObjectId().toString(),
      new Types.ObjectId(),
    );
    assert.match(late ?? "", /Refund/);
    const { email } = await emailService.cancel(userId, productId, 0);
    assert.equal(email, null);
  });

  it("keeps no order when there is nothing to pay with", async () => {
    mock.method(paymentService, "issueOrder", async () => {
      throw new Error("Payments are not set up yet");
    });
    await assert.rejects(start({ ...START, name: "mine.com" }), /not set up/);
    assert.equal(await EmailDomainModel.countDocuments(), 0);
  });

  it("bills the next year, reminds, pauses, and wakes once paid", async () => {
    await start({ ...START, name: "mine.com" });
    pays = false;
    titles = [];
    const end = (await saved()).paidUntil!.getTime();
    const at = (days: number) => new Date(end - days * DAY_MS);
    await emailService.sweepRenewals(at(40));
    assert.equal(billed.length, 1);
    for (const days of [29, 28, 13, 12, 6, 1]) {
      await emailService.sweepRenewals(at(days));
    }
    assert.deepEqual(billed.slice(1), [{ priceIdr: 864_000, renewal: true }]);
    assert.deepEqual(titles, [
      "Email for mine.com ends in 29 days",
      "Email for mine.com ends in 13 days",
      "Email for mine.com ends in 6 days",
    ]);
    const { id, invoiceId } = await saved();
    await emailService.sweep(at(-1));
    assert.equal((await saved()).status, "paused");
    assert.ok(calls.at(-1)?.endsWith("/pause"));
    await payFor(userId, id, invoiceId!, at(-2));
    await emailService.sweep(at(-2));
    const woken = await saved();
    assert.equal(woken.status, "active");
    assert.ok(woken.paidUntil!.getTime() > end + 360 * DAY_MS);
    assert.ok(calls.at(-1)?.endsWith("/resume"));
  });
});

describe("email chosen with a domain", () => {
  const CHOICE = { plan: "STARTER", months: 1, acceptTerms: true } as const;
  let domainId: Types.ObjectId;

  beforeEach(async () => {
    await addDomain(userId, websiteId);
    domainId = (await DomainModel.findOne().exec())!._id;
    await setDomain("chosen");
  });

  const setDomain = (status: "chosen" | "buy" | "active") =>
    DomainModel.updateOne(
      { _id: domainId },
      { $set: { status, held: status !== "chosen" } },
    ).exec();
  const choose = (input: object = {}) =>
    emailService.choose(userId, productId, 0, { ...CHOICE, ...input });
  const quote = () => quoteEmail(userId, domainId.toString());

  it("goes on the domain's invoice, and waits for the domain", async () => {
    const { choice, email } = await choose();
    assert.equal(email, null);
    assert.deepEqual(choice, {
      domainId: domainId.toString(),
      name: NAME,
      plan: "STARTER",
      storageGb: 10,
      months: 1,
    });
    assert.equal(billed.length, 0);
    const line = (await quote())!;
    assert.deepEqual(
      [line.name, line.months, line.priceIdr, line.problem],
      [NAME, 1, 72_000, null],
    );
    // Never on an invoice of its own.
    await assert.rejects(emailService.pay(userId, productId, 0), /nothing/);

    // Paid on 1 January, and the domain takes until today.
    await setDomain("buy");
    const paidAt = new Date("2026-01-01T00:00:00Z");
    const id = new Types.ObjectId();
    assert.equal(await payFor(userId, line.id, id, paidAt, 1), null);
    await emailService.sweep();
    assert.deepEqual(calls, []);
    const waiting = await emailService.forWebsite(userId, productId, 0);
    assert.equal(waiting.email?.status, "setup");
    assert.equal(waiting.email.waitsForDomain, true);
    assert.equal(waiting.email.stuck, false);
    await emailService.sweepRenewals();
    assert.equal(billed.length, 0);

    await setDomain("active");
    await emailService.sweep();
    const { status, paidUntil } = await saved();
    assert.equal(status, "active");
    assert.ok(paidUntil! > new Date(Date.now() + 27 * 24 * 60 * 60_000));
  });

  it("can change or go before it is paid", async () => {
    await choose();
    const first = (await quote())!.id;
    await choose();
    assert.equal((await quote())!.id, first);
    await choose({ months: 12 });
    const second = (await quote())!;
    assert.notEqual(second.id, first);
    assert.equal(second.months, 12);
    // An invoice for the first one is paid late.
    assert.match(
      (await payFor(userId, first, new Types.ObjectId())) ?? "",
      /Refund/,
    );
    const state = await emailService.cancel(userId, productId, 0);
    assert.equal(state.choice, null);
    assert.equal(await quote(), null);
  });

  it("needs a domain that is chosen, and a plan that is sold", async () => {
    await assert.rejects(choose({ plan: "BUSINESS" }), /not sold/);
    await choose();
    await emailPriceService.saveSettings({
      ...prices(50),
      plans: prices(50).plans.map((plan) => ({ ...plan, enabled: false })),
    });
    assert.match((await quote())?.problem ?? "", /No longer sold/);
    await emailPriceService.saveSettings(prices(50));
    await setDomain("active");
    await assert.rejects(choose(), /Choose a domain first/);
  });

  it("is refunded when they do not get the domain", async () => {
    await choose();
    const { id } = (await quote())!;
    assert.match(
      (await payFor(userId, id, new Types.ObjectId())) ?? "",
      /did not get this domain/,
    );
    assert.equal(await EmailDomainModel.countDocuments(), 0);
  });

  it("gives way to a customer who is paying for the same name", async () => {
    await choose();
    const { id } = (await quote())!;
    const other = await addUser();
    const theirs = await addWebsite(other);
    await addDomain(other, theirs);
    await DomainModel.updateOne(
      { deploymentId: theirs },
      { $set: { status: "chosen", held: false } },
    );
    await PaymentModel.collection.insertOne({
      userId: new Types.ObjectId(userId),
      items: [{ emailId: new Types.ObjectId(id) }],
      status: "pending",
      expiresAt: new Date(Date.now() + 60_000),
    });
    await assert.rejects(
      emailService.choose(other, productId, 0, CHOICE),
      /right now/,
    );
    await PaymentModel.updateMany({}, { $set: { status: "cancelled" } });
    await emailService.choose(other, productId, 0, CHOICE);
    assert.equal(await quote(), null);
  });
});

describe("paying by the month", () => {
  const monthly = { ...START, name: "mine.com", months: 1 } as const;
  const order = () => emailService.start(userId, productId, 0, monthly);

  it("adds a month, never more than a month has", async () => {
    const { email } = await order();
    assert.deepEqual([email?.months, email?.canPay], [1, false]);
    assert.deepEqual(billed, [{ priceIdr: 72_000, renewal: false }]);
    const days = ((await saved()).paidUntil!.getTime() - Date.now()) / DAY_MS;
    assert.ok(days > 27 && days < 32, String(days));
    const after = (from: string, months: number) =>
      monthsAfter(new Date(from), months).toISOString().slice(0, 10);
    assert.equal(after("2027-01-31T05:00:00Z", 1), "2027-02-28");
    assert.equal(after("2027-12-15T05:00:00Z", 1), "2028-01-15");
    assert.equal(after("2028-02-29T05:00:00Z", 12), "2029-02-28");
  });

  it("bills the next month a week before, not a month", async () => {
    await order();
    pays = false;
    titles = [];
    const end = (await saved()).paidUntil!.getTime();
    for (const days of [20, 8, 7, 5, 3, 2, 1]) {
      await emailService.sweepRenewals(new Date(end - days * DAY_MS));
    }
    assert.equal(billed.length, 2);
    assert.deepEqual(titles, [
      "Email for mine.com ends in 7 days",
      "Email for mine.com ends in 3 days",
      "Email for mine.com ends in 1 day",
    ]);
  });

  it("can go yearly at the next payment, with one open invoice", async () => {
    pays = false;
    await order();
    const cancelled: string[] = [];
    mock.method(paymentService, "cancel", async (_: string, id: string) => {
      cancelled.push(id);
    });
    const first = (await saved()).invoiceId!.toString();
    assert.equal(await emailService.pay(userId, productId, 0, 1), first);
    const second = await emailService.pay(userId, productId, 0, 12);
    assert.deepEqual(cancelled, [first]);
    assert.notEqual(second, first);
    const now = await saved();
    assert.deepEqual([now.months, now.priceIdr], [12, 864_000]);
  });
});

describe("from paid to working", () => {
  const order = { ...START, name: "mine.com" };
  const line = async () => {
    const { id, invoiceId } = await saved();
    return {
      userId,
      emailId: id as string,
      paymentId: invoiceId!,
      name: "mine.com",
      priceIdr: 864_000,
      months: 12,
    } as const;
  };
  const until = async (status: string) => {
    for (let i = 0; i < 100; i += 1) {
      if ((await saved()).status === status) return;
      await new Promise((done) => setTimeout(done, 20));
    }
    assert.fail(`never ${status}: ${(await saved()).status}`);
  };

  it("starts right after payment, without a sweep", async () => {
    pays = false;
    await start(order);
    assert.deepEqual(calls, []);
    await emailPaidNow(await line(), new Date());
    await until("active");
    assert.equal(calls.filter((call) => call === "POST /customers").length, 1);
    assert.deepEqual(titles, ["Email for mine.com is ready"]);
  });

  it("asks whether it is paid when the customer comes back", async () => {
    pays = false;
    await start(order);
    mock.method(paymentService, "refresh", async () => {
      await emailPaid(await line(), new Date());
    });
    const { email } = await emailService.forWebsite(userId, productId, 0);
    assert.equal(email?.status, "setup");
  });

  it("waits for a domain bought here that does not work yet", async () => {
    await addDomain(userId, websiteId);
    await DomainModel.updateMany({}, { $set: { status: "activating" } });
    const before = await emailService.forWebsite(userId, productId, 0);
    assert.deepEqual([before.ownDomain, before.pendingDomain], [null, NAME]);
    await assert.rejects(start(), /still being set up/);
    await DomainModel.updateMany({}, { $set: { status: "active" } });
    const after = await emailService.forWebsite(userId, productId, 0);
    assert.deepEqual([after.ownDomain, after.pendingDomain], [NAME, null]);
    assert.equal((await start()).email?.status, "active");
  });

  it("lets them choose again once the invoice is cancelled", async () => {
    pays = false;
    const { email } = await start({ ...START, name: "mine.com" });
    assert.equal(email?.status, "unpaid");
    await PaymentModel.updateMany({}, { $set: { status: "cancelled" } });
    const state = await emailService.forWebsite(userId, productId, 0);
    assert.equal(state.email, null);
    assert.ok(state.offers.length > 0);
    const { total, counts } = await emailAdminService.list("all", "", 1, 20);
    assert.deepEqual([total, counts.unpaid], [0, 0]);
    const again = await start({ ...START, name: "mine.com" });
    assert.equal(again.email?.status, "unpaid");
    assert.equal(await EmailDomainModel.countDocuments(), 1);
    const open = await emailAdminService.list("unpaid", "", 1, 20);
    assert.deepEqual([open.total, open.items.length], [1, 1]);
  });

  it("goes with a deleted website draft only while unpaid", async () => {
    const cancel = (user: string, id: string) =>
      paymentService.cancelOrder(user, "email", id);
    assert.equal(await dropEmailOrder(websiteId, cancel), true);
    pays = false;
    await start(order);
    assert.equal(await dropEmailOrder(websiteId, cancel), true);
    assert.equal(await EmailDomainModel.countDocuments(), 0);
    assert.equal((await PaymentModel.findOne())?.status, "cancelled");
    pays = true;
    await start(order);
    assert.equal(await dropEmailOrder(websiteId, cancel), false);
    assert.equal((await saved()).status, "active");
  });
});

describe("our card at Faivelo is refused", () => {
  const declined = {
    status: 402,
    body: { code: "PAYMENT_REQUIRED", error: "Your card was declined" },
  };
  const HOUR_MS = 60 * 60_000;

  it("tells the team, rests the card, and activates on a retry", async () => {
    refusal = { match: /^POST .*domains$/, ...declined };
    const { email } = await start({ ...START, name: "mine.com" });
    assert.deepEqual([email?.status, email?.stuck], ["setup", true]);
    const { id } = await saved();
    const tries = () =>
      calls.filter((call) => /^POST .*domains$/.test(call)).length;
    assert.equal(tries(), 1);
    // Neither the sweep nor the customer tries the card again so soon.
    await emailService.sweep();
    await emailService.check(userId, productId, 0);
    assert.equal(tries(), 1);
    await emailService.sweep(new Date(Date.now() + HOUR_MS + 1000));
    assert.equal(tries(), 2);
    // The team can, at once.
    const again = await emailAdminService.check(id as string);
    assert.deepEqual([again.status, again.cardRefused], ["setup", true]);
    assert.match(again.problem!, /declined/);
    assert.equal(tries(), 3);
    refusal = null;
    const done = await emailAdminService.check(id as string);
    assert.deepEqual(
      [done.status, done.cardRefused, done.problem],
      ["active", false, null],
    );
    assert.equal(billed.length, 1);
  });

  it("also when a paused customer has paid again", async () => {
    await start({ ...START, name: "mine.com" });
    const { id } = await saved();
    boxes = ["a@mine.com"];
    const past = new Date(Date.now() - 1000);
    await EmailDomainModel.updateOne({}, { $set: { paidUntil: past } });
    await emailService.sweep();
    const next = new Date(Date.now() + DAY_MS);
    await EmailDomainModel.updateOne({}, { $set: { paidUntil: next } });
    refusal = { match: /resume$/, ...declined };
    const tries = () => calls.filter((call) => /resume$/.test(call)).length;
    await emailService.sweep();
    await emailService.sweep();
    assert.equal(tries(), 1);
    const held = await emailAdminService.get(id as string);
    assert.deepEqual(
      [held.status, held.pausedFor, held.cardRefused],
      ["paused", null, true],
    );
    refusal = null;
    const done = await emailAdminService.check(id as string);
    assert.deepEqual([done.status, done.problem], ["active", null]);
    assert.equal(off.size, 0);
  });

  it("says so when more storage cannot be charged", async () => {
    await start({ ...START, name: "mine.com" });
    const { id } = await saved();
    refusal = { match: /plan$/, ...declined };
    await assert.rejects(
      emailAdminService.setPlan(id as string, "GROWTH"),
      /could not charge our card/,
    );
    assert.equal((await saved()).plan, "STARTER");
  });

  it("takes an open invoice of ours, which blocks the key, the same", async () => {
    refusal = {
      match: /^POST .*customers$/,
      status: 403,
      body: {
        error: "Partner keys stop working while the invoice is open.",
      },
    };
    const { email } = await start({ ...START, name: "mine.com" });
    assert.deepEqual([email?.status, email?.stuck], ["setup", true]);
    const { id } = await saved();
    const held = await emailAdminService.get(id as string);
    assert.deepEqual([held.status, held.cardRefused], ["setup", true]);
    refusal = null;
    const done = await emailAdminService.check(id as string);
    assert.deepEqual(
      [done.status, done.cardRefused, done.problem],
      ["active", false, null],
    );
  });

  it("does not take other refusals for the card", async () => {
    refusal = {
      match: /^POST .*domains$/,
      status: 403,
      body: { code: "PARTNER_DOMAIN_LIMIT", error: "Domain limit reached" },
    };
    await start({ ...START, name: "mine.com" });
    const { problem, cardRefused } = await saved();
    assert.match(problem!, /DOMAIN_LIMIT/);
    assert.equal(cardRefused, false);
  });
});

describe("the team", () => {
  it("lists every domain and finds it by customer", async () => {
    await start({ ...START, name: "mine.com" });
    const { email } = (await UserModel.findById(userId))!;
    const list = await emailAdminService.list("active", email, 1, 20);
    assert.deepEqual([list.total, list.counts.unpaid], [1, 0]);
    assert.equal(list.items[0]?.customer.email, email);
    assert.equal(list.items[0]?.storageGb, 10);
    assert.equal((await emailAdminService.list("all", "zz", 1, 20)).total, 0);
  });

  it("pauses, changes the plan, and manages mailboxes", async () => {
    await start({ ...START, name: "mine.com" });
    const { id } = await saved();
    const paused = await emailAdminService.setPaused(id, true);
    assert.deepEqual([paused.status, paused.pausedFor], ["paused", "team"]);
    await emailService.sweep();
    assert.equal((await saved()).status, "paused");
    assert.equal(
      (await emailAdminService.setPaused(id, false)).status,
      "active",
    );
    assert.equal((await emailAdminService.setPlan(id, "GROWTH")).storageGb, 50);
    assert.deepEqual(bodies.at(-1), { plan: "GROWTH" });
    const place = await emailAdminService.placeOf(id);
    assert.deepEqual(place, [userId, productId, 0]);
    assert.deepEqual((await emailService.mailboxes(...place)).mailboxes, []);
  });

  it("can give email for free, also before it is paid", async () => {
    pays = false;
    await start({ ...START, name: "mine.com" });
    const { id } = await saved();
    await assert.rejects(emailAdminService.setPlan(id, "PRO"), /not paid/);
    const free = await emailAdminService.setPaidUntil(id, null);
    assert.deepEqual(
      [free.status, free.paidUntil, free.canPay],
      ["active", null, false],
    );
  });

  it("does not see what the other kind of key made", async () => {
    await start({ ...START, name: "mine.com" });
    const { id } = await saved();
    await goLive();
    assert.equal((await emailAdminService.list("all", "", 1, 20)).total, 0);
    await assert.rejects(emailAdminService.get(id), /not found/);
  });
});

describe("a domain that runs out", () => {
  it("pauses email, deletes nothing, and resumes it", async () => {
    await goLive();
    await addDomain(userId, websiteId);
    await start();
    calls = [];
    await emailService.sweep();
    assert.equal(calls.length, 0);
    await DomainModel.updateOne(
      {},
      { $set: { status: "expired", held: false } },
    );
    await emailService.sweep();
    await emailService.sweep();
    assert.equal((await EmailDomainModel.findOne())?.status, "paused");
    await assert.rejects(
      emailService.mailboxes(userId, productId, 0),
      /paused/,
    );
    await DomainModel.updateOne({}, { $set: { status: "active", held: true } });
    await emailService.sweep();
    assert.equal((await EmailDomainModel.findOne())?.status, "active");
    assert.deepEqual(
      calls.map((call) => call.replace(/c\d+/, "c")),
      [
        "GET /customers/c/domains/kopisenja.com/mailboxes",
        "GET /customers/c/domains/kopisenja.com",
        "POST /customers/c/pause",
        "POST /customers/c/resume",
      ],
    );
  });

  it("turns the mailboxes that were on back on, also after a failure", async () => {
    await start({ ...START, name: "mine.com" });
    const { id } = await saved();
    boxes = ["a@mine.com", "b@mine.com", "c@mine.com"];
    off = new Set(["b@mine.com"]);
    await emailAdminService.setPaused(id, true);
    assert.equal(off.size, 3);
    refusal = { match: /^PATCH .*c(@|%40)mine\.com$/, status: 500, body: {} };
    const stuck = await emailAdminService.setPaused(id, false);
    assert.deepEqual([stuck.status, stuck.pausedFor], ["paused", null]);
    assert.match(stuck.problem!, /500/);
    assert.equal(stuck.cardRefused, false);
    refusal = null;
    await emailService.sweep();
    const woken = await saved();
    assert.deepEqual([woken.status, woken.mailboxesOn], ["active", null]);
    assert.deepEqual([...off], ["b@mine.com"]);
  });

  it("wakes without a mailbox that is gone", async () => {
    await start({ ...START, name: "mine.com" });
    const { id } = await saved();
    boxes = ["a@mine.com"];
    await emailAdminService.setPaused(id, true);
    refusal = { match: /^PATCH /, status: 404, body: {} };
    assert.equal(
      (await emailAdminService.setPaused(id, false)).status,
      "active",
    );
  });
});

describe("mailboxes", () => {
  it("are made, listed with storage, and changed", async () => {
    await start({ name: "mine.com", acceptTerms: true });
    const made = await emailService.createMailbox(userId, productId, 0, {
      localPart: "hello",
      displayName: null,
      password: null,
    });
    assert.equal(made.password, "made-up");
    assert.equal(made.address, "hello@mine.com");
    const list = await emailService.mailboxes(userId, productId, 0);
    assert.deepEqual(list.storage, { usedBytes: 5, limitBytes: 10 });
    assert.equal(list.mailboxes[0]?.localPart, "hello");
    assert.equal(list.server?.smtpPort, 587);
    calls = [];
    await emailService.updateMailbox(userId, productId, 0, "hello", {
      active: false,
    });
    await emailService.resetPassword(userId, productId, 0, "hello");
    await emailService.removeMailbox(userId, productId, 0, "hello");
    assert.deepEqual(
      calls.map((call) => call.replace(/c\d+/, "c")),
      [
        "PATCH /customers/c/domains/mine.com/mailboxes/hello@mine.com",
        "POST /customers/c/domains/mine.com/mailboxes/hello@mine.com/reset-password",
        "DELETE /customers/c/domains/mine.com/mailboxes/hello@mine.com",
      ],
    );
    const kept = JSON.stringify(await EmailDomainModel.find().lean());
    assert.equal(kept.includes("made-up"), false);
  });

  it("take a password they choose, and keep it nowhere", async () => {
    await start({ ...START, name: "mine.com" });
    const chosen = "Kopi-Senja-2026";
    const made = await emailService.createMailbox(userId, productId, 0, {
      localPart: "hello",
      displayName: null,
      password: chosen,
    });
    assert.deepEqual([made.password, made.imapPort], [null, 993]);
    assert.deepEqual(bodies.at(-1), { localPart: "hello", password: chosen });
    const reset = await emailService.resetPassword(
      userId,
      productId,
      0,
      "hello",
      chosen,
    );
    assert.equal(reset.password, null);
    assert.deepEqual(bodies.at(-1), { password: chosen });
    const kept = JSON.stringify(await EmailDomainModel.find().lean());
    assert.equal(kept.includes(chosen), false);
  });

  it("wait until email works, and belong to one customer", async () => {
    verified = false;
    await start({ name: "mine.com", acceptTerms: true });
    await assert.rejects(
      emailService.mailboxes(userId, productId, 0),
      /not ready/,
    );
    await assert.rejects(
      emailService.mailboxes(await addUser(), productId, 0),
      /Website not found/,
    );
  });

  it("open webmail, but not in a sandbox", async () => {
    await start({ name: "mine.com", acceptTerms: true });
    await assert.rejects(
      emailService.webmailUrl(userId, productId, 0, "hello"),
      /test mode/,
    );
    await goLive();
    await start({ name: "mine.com", acceptTerms: true });
    assert.equal(
      await emailService.webmailUrl(userId, productId, 0, "hello"),
      "https://mail.test/sso",
    );
  });

  it("pass on what the customer can fix, never what we must", async () => {
    await start({ name: "mine.com", acceptTerms: true });
    const make = () =>
      emailService.createMailbox(userId, productId, 0, {
        localPart: "hello",
        displayName: null,
        password: null,
      });
    refusal = { match: /mailboxes$/, status: 409, body: { error: "Taken" } };
    await assert.rejects(make(), { message: "Taken", status: 409 });
    refusal = { match: /mailboxes$/, status: 401, body: { error: "Bad key" } };
    await assert.rejects(make(), { status: 503, message: /not available/ });
    refusal = {
      match: /mailboxes$/,
      status: 429,
      body: { code: "MAILBOX_DAY_CAP" },
    };
    await assert.rejects(make(), { status: 429, message: /tomorrow/ });
  });
});

describe("what customers send", () => {
  it("needs the terms accepted", () => {
    assert.throws(() => parseStartEmailInDto({}), /terms/);
    assert.throws(() => parseStartEmailInDto({ acceptTerms: true }), /plan/);
    assert.deepEqual(
      parseStartEmailInDto({ plan: "STARTER", months: 12, acceptTerms: true }),
      START,
    );
  });

  it("and admins, is checked", () => {
    assert.equal(parsePaidUntil({ paidUntil: null }), null);
    for (const paidUntil of ["2020-01-01", "soon", "", 5]) {
      assert.throws(() => parsePaidUntil({ paidUntil }), /after today/);
    }
    assert.throws(
      () => parseStartEmailInDto({ plan: "PRO", months: 6, acceptTerms: true }),
      /monthly or yearly/,
    );
    assert.throws(
      () => parseEmailSettingsInDto({ markupPercent: 10, plans: [] }),
      /Every plan/,
    );
  });

  it("checks a chosen password, and may leave it out", () => {
    for (const body of [undefined, {}, { password: "" }, { password: null }]) {
      assert.equal(parseMailboxPassword(body), null);
    }
    assert.equal(
      parseMailboxPassword({ password: "a good one" }),
      "a good one",
    );
    for (const password of ["short", "x".repeat(129), 12345678]) {
      assert.throws(() => parseMailboxPassword({ password }), /8 to 128/);
    }
    assert.throws(
      () => parseMailboxPassword({ password: " spaced1 " }),
      /space/,
    );
  });

  it("takes only plain mailbox names", () => {
    assert.equal(parseLocalPart(" Hello.You "), "hello.you");
    for (const bad of ["", "a b", "a@b.com", ".a", "a..b", "../x", "a/b", 5]) {
      assert.throws(() => parseLocalPart(bad), /before the @/, String(bad));
    }
    assert.deepEqual(
      parseCreateMailboxInDto({ localPart: "a", displayName: "A\r\nBcc: <x>" }),
      { localPart: "a", displayName: "A Bcc: x", password: null },
    );
    assert.throws(() => parseUpdateMailboxInDto({}), /Nothing/);
  });
});
