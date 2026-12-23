import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, describe, it } from "node:test";
import { publishSite, renderSite } from "./siteRenderer";

/** Stands in for Instatic: the same calls, cookies and refusals. */
const PASSWORD = "a-made-up-password";
let server: Server;
let url: string;
let isSetUp: boolean;
let imported: string | null;
let calls: string[];
let busy: number;
let mostAtOnce: number;

const PAGES: Record<string, [string, string]> = {
  "/": [
    "text/html",
    '<a href="/menu">m</a><a href="/gone">g</a><a href="/admin/site">a</a>',
  ],
  "/menu": ["text/html", '<img src="/uploads/a.jpg"><p>SITE</p>'],
  "/uploads/a.jpg": ["image/jpeg", "jpg"],
};

before(async () => {
  server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      const body = Buffer.concat(chunks).toString();
      const path = req.url ?? "";
      const reply = (status: number, value: object, cookie?: string) => {
        if (cookie) res.setHeader("set-cookie", `s=${cookie}; HttpOnly`);
        res.writeHead(status, { "content-type": "application/json" });
        res.end(JSON.stringify(value));
      };
      if (path.startsWith("/admin/")) {
        if (req.headers.origin !== url) return reply(403, { error: "origin" });
        if (path.endsWith("/setup")) {
          const fresh = !isSetUp;
          isSetUp = true;
          return reply(fresh ? 201 : 409, {});
        }
        if (path.endsWith("/login")) {
          return JSON.parse(body).password === PASSWORD
            ? reply(200, {}, "signed-in")
            : reply(401, { error: "Wrong password" });
        }
        if (path.endsWith("/step-up")) {
          return req.headers.cookie === "s=signed-in"
            ? reply(200, {}, "confirmed")
            : reply(401, { error: "Unauthorized" });
        }
        if (req.headers.cookie !== "s=confirmed") {
          return reply(401, { error: "step_up_required" });
        }
        if (!path.includes("/import/")) {
          calls.push(path.replace("/admin/api/cms", ""));
          if (path.endsWith("/export")) {
            res.writeHead(200, { "content-type": "application/zip" });
            return res.end(`${imported} ${body}`);
          }
          return imported === "broken"
            ? reply(422, { error: "Script error" })
            : reply(200, {});
        }
        if (body === "bad") return reply(400, { error: "Invalid archive" });
        imported = body;
        busy += 1;
        mostAtOnce = Math.max(mostAtOnce, busy);
        return reply(200, {});
      }
      const page = imported && imported !== "empty" ? PAGES[path] : undefined;
      if (path === "/menu") busy -= 1;
      if (!page) return reply(404, { error: "Not found" });
      res.writeHead(200, { "content-type": page[0] });
      res.end(
        page[1].replace("SITE", `${imported} <a href="${url}/menu">self</a>`),
      );
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => server.close());

beforeEach(() => {
  isSetUp = false;
  imported = null;
  calls = [];
  busy = 0;
  mostAtOnce = 0;
});

const render = (zip: string, password = PASSWORD) =>
  renderSite(Buffer.from(zip), { url, password });

describe("rendering a site export", () => {
  it("reads every page and file a visitor can reach", async () => {
    const files = await render("one");
    assert.deepEqual(files.map((file) => file.path).sort(), [
      "/",
      "/menu",
      "/uploads/a.jpg",
    ]);
    const menu = files.find((file) => file.path === "/menu");
    // Its own address is gone, so it can be moved.
    assert.match(String(menu?.body), /one <a href="\/menu">/);
  });

  it("does one site at a time, and signs in again each time", async () => {
    const [one, two] = await Promise.all([render("one"), render("two")]);
    const text = (files: typeof one) =>
      String(files.find((file) => file.path === "/menu")?.body);
    assert.match(text(one), /one/);
    assert.match(text(two), /two/);
    assert.equal(mostAtOnce, 1);
  });

  it("says why it failed, and the next one still works", async () => {
    await assert.rejects(render("bad"), /open this ZIP: Invalid archive/);
    await assert.rejects(render("empty"), /no published home page/);
    await assert.rejects(render("one", "wrong"), /sign in: Wrong password/);
    await assert.rejects(
      renderSite(Buffer.from("x"), {
        url: "http://127.0.0.1:1",
        password: PASSWORD,
      }),
      /does not answer/,
    );
    assert.equal((await render("one")).length, 3);
  });
});

describe("publishing a site export", () => {
  const publish = (zip: string, entries: string[]) =>
    publishSite(Buffer.from(zip), entries, { url, password: PASSWORD });

  it("publishes the pages, then the entries, and exports with pictures", async () => {
    const zip = await publish("one", ["tea", "a/b"]);
    assert.equal(String(zip), 'one {"includeMedia":true}');
    assert.deepEqual(calls, [
      "/publish",
      "/data/rows/tea/publish",
      "/data/rows/a%2Fb/publish",
      "/export",
    ]);
  });

  it("says why it could not", async () => {
    await assert.rejects(
      publish("broken", []),
      /publish this site: Script error/,
    );
  });
});
