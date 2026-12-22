import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { InstaticRefusal, InstaticSite, instaticSiteUrl } from "./instaticSite";

const TOKEN = "t".repeat(64);
const RESULT = {
  siteCreated: true,
  customer: "invited",
  invitation: {
    link: "https://web-jane.example.com/admin/invitation#invite=abc",
    expiresAt: "2027-01-01T00:00:00.000Z",
  },
};

interface Call {
  url: string;
  init: RequestInit;
}

function fakeFetch(responses: (Response | Error)[]) {
  const calls: Call[] = [];
  const fetch = async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    const next = responses.shift();
    if (!next) throw new Error("no more responses");
    if (next instanceof Error) throw next;
    return next;
  };
  return { fetch: fetch as typeof globalThis.fetch, calls };
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const quick = { attempts: 3, pauseMs: 0, timeoutMs: 1000 };

describe("instaticSiteUrl", () => {
  it("is the site's public address", () => {
    assert.equal(
      instaticSiteUrl("web-jane.example.com"),
      "https://web-jane.example.com",
    );
  });
});

describe("InstaticSite", () => {
  it("bootstraps with the bearer token and returns the result", async () => {
    const { fetch, calls } = fakeFetch([json(201, RESULT)]);
    const site = new InstaticSite("http://site:3001", TOKEN, fetch, quick);
    const result = await site.bootstrap({
      siteName: "Jane",
      ownerEmail: "sites@example.com",
      customerEmail: "jane@example.com",
    });
    assert.deepEqual(result, RESULT);
    assert.equal(
      calls[0].url,
      "http://site:3001/_instatic/manager/v1/bootstrap",
    );
    assert.equal(calls[0].init.method, "POST");
    const headers = new Headers(calls[0].init.headers);
    assert.equal(headers.get("authorization"), `Bearer ${TOKEN}`);
    assert.deepEqual(JSON.parse(String(calls[0].init.body)), {
      siteName: "Jane",
      ownerEmail: "sites@example.com",
      customerEmail: "jane@example.com",
    });
  });

  it("waits for a site that is still starting", async () => {
    const { fetch, calls } = fakeFetch([
      new TypeError("fetch failed"),
      json(503, { error: "starting" }),
      json(200, { ...RESULT, siteCreated: false }),
    ]);
    const site = new InstaticSite("http://site:3001", TOKEN, fetch, quick);
    const result = await site.bootstrap({
      siteName: "Jane",
      ownerEmail: "sites@example.com",
      customerEmail: "jane@example.com",
    });
    assert.equal(result.siteCreated, false);
    assert.equal(calls.length, 3);
  });

  it("gives up after its attempts", async () => {
    const { fetch } = fakeFetch([
      new TypeError("fetch failed"),
      new TypeError("fetch failed"),
      new TypeError("fetch failed"),
    ]);
    const site = new InstaticSite("http://site:3001", TOKEN, fetch, quick);
    await assert.rejects(
      site.bootstrap({
        siteName: "Jane",
        ownerEmail: "sites@example.com",
        customerEmail: "jane@example.com",
      }),
      /did not answer/,
    );
  });

  it("waits for an address that does not reach the site yet", async () => {
    const { fetch, calls } = fakeFetch([
      new Response("Not Found", { status: 404 }),
      json(201, RESULT),
    ]);
    const site = new InstaticSite("https://site", TOKEN, fetch, quick);
    const result = await site.bootstrap({
      siteName: "Jane",
      ownerEmail: "sites@example.com",
      customerEmail: "jane@example.com",
    });
    assert.equal(result.customer, "invited");
    assert.equal(calls.length, 2);
  });

  it("explains a 404 that lasts: the address or the token is wrong", async () => {
    const { fetch, calls } = fakeFetch([
      new Response("Not Found", { status: 404 }),
      new Response("Not Found", { status: 404 }),
      new Response("Not Found", { status: 404 }),
    ]);
    const site = new InstaticSite("https://site", TOKEN, fetch, quick);
    await assert.rejects(site.loginLink(), /kept answering 404/);
    assert.equal(calls.length, 3);
  });

  it("says when something in front of the site refused, not the site", async () => {
    const { fetch, calls } = fakeFetch([
      new Response("<html>Just a moment...</html>", { status: 403 }),
    ]);
    const site = new InstaticSite("https://site", TOKEN, fetch, quick);
    await assert.rejects(site.loginLink(), /Cloudflare may be blocking/);
    assert.equal(calls.length, 1);
  });

  it("passes the site's own refusal on, without retrying", async () => {
    const { fetch, calls } = fakeFetch([
      json(409, { error: "already-active", message: "Accepted already." }),
    ]);
    const site = new InstaticSite("http://site:3001", TOKEN, fetch, quick);
    await assert.rejects(
      site.reissueInvitation("jane@example.com"),
      (error: unknown) =>
        error instanceof Error &&
        "code" in error &&
        error.code === "already-active",
    );
    assert.equal(calls.length, 1);
  });

  it("asks once for a reset link, and says when the site is too old for it", async () => {
    const reset = {
      link: "https://web-jane.example/admin/reset-password?token=abc",
      expiresAt: "2030-01-01T00:00:00.000Z",
    };
    const ok = fakeFetch([json(201, reset)]);
    const site = new InstaticSite("http://site:3001", TOKEN, ok.fetch, quick);
    assert.deepEqual(await site.passwordResetLink("jane@example.com"), reset);
    assert.equal(ok.calls.length, 1);
    assert.match(String(ok.calls[0]?.url), /\/password-resets$/);

    const old = fakeFetch([new Response("Not Found", { status: 404 })]);
    const oldSite = new InstaticSite(
      "http://site:3001",
      TOKEN,
      old.fetch,
      quick,
    );
    await assert.rejects(oldSite.passwordResetLink("jane@example.com"), /404/);
    assert.equal(old.calls.length, 1);
  });

  it("refuses an answer that is not what bootstrap returns", async () => {
    const { fetch } = fakeFetch([json(201, { siteCreated: "yes" })]);
    const site = new InstaticSite("http://site:3001", TOKEN, fetch, quick);
    await assert.rejects(
      site.bootstrap({
        siteName: "Jane",
        ownerEmail: "sites@example.com",
        customerEmail: "jane@example.com",
      }),
      /unexpected/,
    );
  });

  it("makes an owner sign-in link on the site's public address", async () => {
    const { fetch } = fakeFetch([
      json(201, {
        path: "/_instatic/manager/v1/login/xyz",
        expiresAt: "2027-01-01T00:00:00.000Z",
      }),
    ]);
    const site = new InstaticSite("http://site:3001", TOKEN, fetch, quick);
    const link = await site.loginLink();
    assert.equal(link.path, "/_instatic/manager/v1/login/xyz");
  });

  it("reads the customer's status once, without waiting", async () => {
    const { fetch, calls } = fakeFetch([
      json(200, {
        siteCreated: true,
        customer: "pending",
        invitationExpiresAt: "2027-01-01T00:00:00.000Z",
      }),
    ]);
    const site = new InstaticSite("https://site", TOKEN, fetch);
    const status = await site.customerStatus("jane@example.com");
    assert.equal(status.customer, "pending");
    assert.equal(
      calls[0].url,
      "https://site/_instatic/manager/v1/customer-status",
    );
    assert.equal(
      calls[0].init.body,
      JSON.stringify({ email: "jane@example.com" }),
    );
  });

  it("gives up on the status after one try", async () => {
    const { fetch, calls } = fakeFetch([new Error("ENOTFOUND"), json(200, {})]);
    const site = new InstaticSite("https://site", TOKEN, fetch);
    await assert.rejects(site.customerStatus("jane@example.com"), /1 tries/);
    assert.equal(calls.length, 1);
  });

  it("refuses a status it does not know", async () => {
    const { fetch } = fakeFetch([
      json(200, {
        siteCreated: true,
        customer: "maybe",
        invitationExpiresAt: null,
      }),
    ]);
    const site = new InstaticSite("https://site", TOKEN, fetch);
    await assert.rejects(
      site.customerStatus("jane@example.com"),
      /unexpected answer/,
    );
  });

  it("sends a template as it is, and waits while the site is busy", async () => {
    const result = {
      target: "branch",
      branch: { id: "kedai", name: "Kedai" },
    };
    const { fetch, calls } = fakeFetch([
      json(409, { error: "busy", message: "Busy" }),
      json(200, result),
    ]);
    const site = new InstaticSite("https://site", TOKEN, fetch, quick, quick);
    const zip = Buffer.from("zip");
    assert.deepEqual(
      await site.applyTemplate(zip, {
        applyId: "abcd1234",
        branchName: "Kedai & co",
      }),
      result,
    );
    assert.equal(
      calls[1].url,
      "https://site/_instatic/manager/v1/site-templates?applyId=abcd1234&target=branch&name=Kedai+%26+co",
    );
    assert.deepEqual(calls[1].init.body, new Uint8Array(zip));
  });

  it("says at once that a site is too old for templates", async () => {
    const { fetch, calls } = fakeFetch([json(404, {}), json(404, {})]);
    const site = new InstaticSite("https://site", TOKEN, fetch, quick, quick);
    await assert.rejects(
      site.applyTemplate(Buffer.from("zip"), {
        applyId: "abcd1234",
        branchName: null,
      }),
      (error: unknown) =>
        error instanceof InstaticRefusal && error.code === "unsupported",
    );
    assert.equal(calls.length, 1);
  });
});
