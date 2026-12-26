import assert from "node:assert/strict";
import { beforeEach, describe, it, mock } from "node:test";
import { env } from "../../environment/env";
import {
  CloudflareService,
  MailRecordConflictError,
} from "./cloudflare.service";

const DOMAIN = "kopisenja.com";
const TUNNEL = "id.cfargotunnel.com";
const NEEDED = [
  { type: "MX", name: DOMAIN, value: "10 mx.faivelo.com" },
  { type: "TXT", name: "@", value: "v=spf1 include:amazonses.com -all" },
  {
    type: "TXT",
    name: "sel._domainkey",
    value: `v=DKIM1; p=${"A".repeat(300)}`,
  },
  { type: "TXT", name: `_dmarc.${DOMAIN}.`, value: "v=DMARC1; p=quarantine" },
  { type: "SRV", name: "_imaps._tcp", value: "0 1 993 mx.faivelo.com" },
  { type: "CNAME", name: "autoconfig", value: "mx.faivelo.com." },
];

type Row = Record<string, unknown> & { id: string; name: string; type: string };
/** The pretend Cloudflare's records, and what was asked of it. */
let rows: Row[];
let writes: string[];
let service: CloudflareService;

/** Stores a record and gives it back the way Cloudflare does. */
function store(body: Record<string, unknown>): Row {
  const data = body.data as Record<string, unknown> | undefined;
  let content = String(body.content ?? "");
  if (data) content = `${data.weight}\t${data.port}\t${data.target}`;
  if (body.type === "TXT") {
    content = `"${(content.match(/.{1,255}/g) ?? []).join('" "')}"`;
  }
  const row = {
    ...body,
    id: String(rows.length + 1 + writes.length),
    content,
    priority: data?.priority ?? body.priority,
  } as unknown as Row;
  rows.push(row);
  return row;
}

beforeEach(() => {
  Object.assign(env, {
    deployDomain: "example.test",
    cloudflareAccountId: "a",
    cloudflareApiToken: "t",
    cloudflareTunnelId: "id",
  });
  rows = [];
  writes = [];
  service = new CloudflareService();
  mock.restoreAll();
  mock.method(
    globalThis,
    "fetch",
    async (input: string, init: { method: string; body?: string }) => {
      const url = new URL(input);
      const answer = (result: unknown) =>
        Response.json({ success: true, result });
      if (url.pathname.endsWith("/zones")) {
        const name = url.searchParams.get("name");
        const known = name === DOMAIN || name === "example.test";
        return answer(known ? [{ id: name, status: "active" }] : []);
      }
      if (url.pathname.endsWith("/configurations")) {
        return answer({ config: { ingress: [] } });
      }
      if (init.method === "GET") {
        const name = url.searchParams.get("name");
        return answer(rows.filter((row) => !name || row.name === name));
      }
      writes.push(`${init.method} ${url.pathname.split("/").at(-1)}`);
      if (init.method === "DELETE") {
        rows = rows.filter(({ id }) => id !== url.pathname.split("/").at(-1));
        return answer({});
      }
      return answer(store(JSON.parse(init.body ?? "{}")));
    },
  );
});

describe("email records in Cloudflare", () => {
  it("writes them unproxied with whole names, once", async () => {
    await service.publishMailRecords(DOMAIN, NEEDED);
    assert.deepEqual(
      rows.map(({ type, name }) => `${type} ${name}`),
      [
        `MX ${DOMAIN}`,
        `TXT ${DOMAIN}`,
        `TXT sel._domainkey.${DOMAIN}`,
        `TXT _dmarc.${DOMAIN}`,
        `SRV _imaps._tcp.${DOMAIN}`,
        `CNAME autoconfig.${DOMAIN}`,
      ],
    );
    assert.equal(rows[0]?.content, "mx.faivelo.com");
    assert.equal(rows[0]?.priority, 10);
    assert.equal(rows[5]?.proxied, false);
    writes = [];
    await service.publishMailRecords(DOMAIN, NEEDED);
    assert.deepEqual(writes, []);
  });

  it("does not write an MX without a priority again and again", async () => {
    const plain = [{ type: "MX", name: DOMAIN, value: "mx.faivelo.com" }];
    await service.publishMailRecords(DOMAIN, plain);
    assert.equal(rows[0]?.priority, 10);
    writes = [];
    await service.publishMailRecords(DOMAIN, plain);
    assert.deepEqual(writes, []);
  });

  for (const other of [
    { type: "MX", content: "mx1.other.test", priority: 5 },
    { type: "TXT", content: "v=spf1 include:other.test ~all" },
  ]) {
    it(`writes nothing next to another service's ${other.type}`, async () => {
      store({ name: DOMAIN, ...other });
      await assert.rejects(
        service.publishMailRecords(DOMAIN, NEEDED),
        MailRecordConflictError,
      );
      assert.deepEqual(writes, []);
    });
  }

  it("keeps other TXT records and replaces only its own", async () => {
    store({ name: DOMAIN, type: "TXT", content: "google-site-verification=x" });
    await service.publishMailRecords(DOMAIN, NEEDED);
    const changed = NEEDED.map((record) =>
      record.name === "@"
        ? { ...record, value: "v=spf1 include:new.test -all" }
        : record,
    );
    await service.publishMailRecords(DOMAIN, changed);
    const texts = rows
      .filter(({ name, type }) => name === DOMAIN && type === "TXT")
      .map(({ content }) => content);
    assert.deepEqual(texts, [
      '"google-site-verification=x"',
      '"v=spf1 include:new.test -all"',
    ]);
    await service.removeMailRecords(DOMAIN);
    assert.equal(rows.length, 1);
  });
});

describe("a website next to email", () => {
  it("connects a bare domain that has only email records", async () => {
    await service.publishMailRecords(DOMAIN, NEEDED);
    assert.equal(await service.isHostInUse(DOMAIN), false);
    await service.addRoute(DOMAIN);
    assert.equal(await service.pointsToTunnel(DOMAIN), true);
    // And email's records can be written again after it.
    writes = [];
    await service.publishMailRecords(DOMAIN, NEEDED);
    assert.deepEqual(writes, []);
  });

  it("still refuses a bare domain that points somewhere else", async () => {
    store({ name: DOMAIN, type: "A", content: "192.0.2.9" });
    assert.equal(await service.isHostInUse(DOMAIN), true);
    await assert.rejects(service.addRoute(DOMAIN), /already has a DNS record/);
  });

  it("still counts any record on our own names", async () => {
    for (const name of ["example.test", "web-jane.example.test"]) {
      store({ name, type: "TXT", content: "x" });
      assert.equal(await service.isHostInUse(name), true, name);
    }
    assert.equal(
      rows.some(({ content }) => content === TUNNEL),
      false,
    );
  });
});
