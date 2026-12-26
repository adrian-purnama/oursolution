import { env } from "../../environment/env";

const API = "https://api.cloudflare.com/client/v4";
const TIMEOUT_MS = 20_000;

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** One rule of a tunnel's ingress list. The last one has no hostname. */
export interface IngressRule extends Json {
  hostname?: string;
  service: string;
}

/** The ingress list with `hostname` routed to `service`, before the catch-all. */
export function withRoute(
  ingress: IngressRule[],
  hostname: string,
  service: string,
): IngressRule[] {
  const rules = ingress.filter((rule) => rule.hostname !== hostname);
  const catchAll = rules.findIndex((rule) => !rule.hostname);
  const route: IngressRule = { hostname, service, originRequest: {} };
  if (catchAll === -1) {
    return [...rules, route, { service: "http_status:404" }];
  }
  return [...rules.slice(0, catchAll), route, ...rules.slice(catchAll)];
}

export function withoutRoute(
  ingress: IngressRule[],
  hostname: string,
): IngressRule[] {
  return ingress.filter((rule) => rule.hostname !== hostname);
}

/** A domain in our Cloudflare account. */
export interface Zone {
  id: string;
  /** Its nameservers point to Cloudflare: its records count. */
  active: boolean;
  nameservers: string[];
}

function toZone(value: unknown): Zone | null {
  if (!isRecord(value) || typeof value.id !== "string") return null;
  return {
    id: value.id,
    active: value.status === "active",
    nameservers: Array.isArray(value.name_servers)
      ? value.name_servers.map(String)
      : [],
  };
}

interface DnsRecord {
  id: string;
  type: string;
  content: string;
  priority: number | null;
  comment: string;
}

/** A record email needs. MX and SRV values start with their numbers. */
export interface MailRecord {
  type: string;
  name: string;
  value: string;
}

/** Another email service's records are in the way: a person must decide. */
export class MailRecordConflictError extends Error {}

const MAIL_COMMENT = "Managed by the app: email";
/** What a website's own CNAME cannot stand next to on a bare domain. */
const ADDRESS_TYPES = ["A", "AAAA", "CNAME"];
/** Of these TXT records a name can have only one. */
const SINGLE_TXT = ["v=spf1", "v=dmarc1", "v=dkim1"];

/** Cloudflare may give a TXT value back in quotes, cut in pieces. */
function plainText(value: string): string {
  const text = value.trim();
  if (!text.startsWith('"') || !text.endsWith('"')) return text;
  return text.slice(1, -1).replace(/"\s+"/g, "").replace(/\\(.)/g, "$1");
}

const hostname = (value: string) => value.toLowerCase().replace(/\.$/, "");

/** A record as one text, the same however it was written. */
function signature(type: string, value: string): string {
  if (type === "TXT") return `TXT ${plainText(value)}`;
  return `${type} ${hostname(value.trim().split(/\s+/).join(" "))}`;
}

function signatureOf({ type, content, priority }: DnsRecord): string {
  const numbered = (type === "MX" || type === "SRV") && priority !== null;
  return signature(type, numbered ? `${priority} ${content}` : content);
}

/** Records with the same kind and name cannot both be right; null: they can. */
function singleKind(type: string, value: string): string | null {
  if (type === "MX" || type === "CNAME") return type;
  if (type !== "TXT") return null;
  const text = plainText(value).toLowerCase();
  return SINGLE_TXT.find((start) => text.startsWith(start)) ?? null;
}

/** "@", "mail" or "mail.kopisenja.com." as a whole name in `domain`. */
function fullName(name: string, domain: string): string {
  const host = hostname(name.trim());
  if (host === "@" || host === "" || host === domain) return domain;
  return host.endsWith(`.${domain}`) ? host : `${host}.${domain}`;
}

/**
 * Faivelo leaves an MX record's priority out; Cloudflare always has one.
 * Without it ours would look like another record, and be written again.
 */
function withPriority({ type, value }: MailRecord): string {
  const host = value.trim();
  return type.toUpperCase() === "MX" && !/\s/.test(host) ? `10 ${host}` : value;
}

/** A mail record as Cloudflare takes it. */
export function mailRecordPayload({ type, name, value }: MailRecord): Json {
  const parts = value.trim().split(/\s+/);
  const shared = { type, name, ttl: 1, comment: MAIL_COMMENT };
  if (type === "MX") {
    const [priority, host] = parts.length > 1 ? parts : ["10", parts[0]];
    return { ...shared, content: hostname(host!), priority: Number(priority) };
  }
  if (type === "SRV") {
    const [priority, weight, port, target] = parts;
    if (!target) throw new Error(`Not an SRV record: ${value}`);
    return {
      ...shared,
      data: {
        priority: Number(priority),
        weight: Number(weight),
        port: Number(port),
        target: hostname(target),
      },
    };
  }
  if (type === "TXT") return { ...shared, content: plainText(value) };
  if (type === "CNAME" || type === "A" || type === "AAAA") {
    // Mail apps talk to the mail server itself, never to Cloudflare.
    return { ...shared, content: hostname(value.trim()), proxied: false };
  }
  throw new Error(`Email asks for a ${type} record, which we cannot write`);
}

/**
 * Publishes hosts on the Cloudflare tunnel set by CLOUDFLARE_TUNNEL_ID: a
 * route in the tunnel's ingress and a proxied CNAME to the tunnel. Hosts
 * are in the DEPLOY_DOMAIN zone or, for customers' own domains, in theirs.
 */
export class CloudflareService {
  /** Ids of the zones found, by domain. */
  private readonly zoneIds = new Map<string, string>();
  /** The ingress list is replaced whole, so changes go one at a time. */
  private queue: Promise<unknown> = Promise.resolve();

  /** Whether the .env has everything needed to ask Cloudflare. */
  get configured(): boolean {
    return Boolean(
      env.cloudflareAccountId &&
      env.cloudflareApiToken &&
      env.cloudflareTunnelId &&
      env.deployDomain,
    );
  }

  private config() {
    const { cloudflareAccountId, cloudflareApiToken, cloudflareTunnelId } = env;
    if (
      !cloudflareAccountId ||
      !cloudflareApiToken ||
      !cloudflareTunnelId ||
      !env.deployDomain
    ) {
      throw new Error(
        "Cloudflare is not set up. Add DEPLOY_DOMAIN, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN and CLOUDFLARE_TUNNEL_ID to the backend .env and restart it",
      );
    }
    return {
      accountId: cloudflareAccountId,
      token: cloudflareApiToken,
      tunnelId: cloudflareTunnelId,
      domain: env.deployDomain,
    };
  }

  private async request(
    method: "GET" | "POST" | "PUT" | "DELETE",
    path: string,
    payload?: Json,
  ): Promise<unknown> {
    const { token } = this.config();
    let response: Response;
    try {
      response = await fetch(`${API}${path}`, {
        method,
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: payload ? JSON.stringify(payload) : undefined,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new Error("Could not reach the Cloudflare API");
    }
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      // Reported below with the status.
    }
    if (!response.ok || !isRecord(body) || body.success !== true) {
      const errors =
        isRecord(body) && Array.isArray(body.errors)
          ? body.errors
              .filter(isRecord)
              .map((item) => `${String(item.message)} (${String(item.code)})`)
              .join("; ")
          : "";
      throw new Error(
        `Cloudflare ${method} ${path.split("?")[0]} failed (${response.status})${errors ? `: ${errors}` : ""}`,
      );
    }
    return body.result;
  }

  private serialized<T>(task: () => Promise<T>): Promise<T> {
    const next = this.queue.then(task, task);
    this.queue = next.catch(() => undefined);
    return next;
  }

  /** A domain in our account by its exact name, or null. */
  async zoneNamed(domain: string): Promise<Zone | null> {
    const zones = await this.request(
      "GET",
      `/zones?name=${encodeURIComponent(domain)}`,
    );
    const zone = toZone(Array.isArray(zones) ? zones[0] : null);
    if (zone) this.zoneIds.set(domain, zone.id);
    else this.zoneIds.delete(domain);
    return zone;
  }

  /** Adds a customer's domain to our account. Idempotent. */
  async ensureZone(domain: string): Promise<Zone> {
    const existing = await this.zoneNamed(domain);
    if (existing) return existing;
    const zone = toZone(
      await this.request("POST", "/zones", {
        name: domain,
        account: { id: this.config().accountId },
        type: "full",
      }),
    );
    if (!zone) throw new Error(`Cloudflare did not add ${domain}`);
    this.zoneIds.set(domain, zone.id);
    return zone;
  }

  /** Asks Cloudflare to look at a domain's nameservers again soon. */
  async recheckZone(zoneId: string): Promise<void> {
    await this.request("PUT", `/zones/${zoneId}/activation_check`);
  }

  /** The id of the zone `host` is in, or null when we have none. */
  private async findZoneId(host: string): Promise<string | null> {
    const { domain } = this.config();
    if (host === domain || host.endsWith(`.${domain}`)) {
      return this.getZoneId();
    }
    // A customer's own: the host itself, or what is after "www.".
    for (const name of [host, host.slice(host.indexOf(".") + 1)]) {
      if (!name.includes(".")) continue;
      const known = this.zoneIds.get(name) ?? (await this.zoneNamed(name))?.id;
      if (known) return known;
    }
    return null;
  }

  private async getZoneId(): Promise<string> {
    const { domain } = this.config();
    const known = this.zoneIds.get(domain);
    if (known) return known;
    const zone = await this.zoneNamed(domain);
    if (!zone) {
      throw new Error(
        `The Cloudflare account has no zone named ${domain} (DEPLOY_DOMAIN), or the token cannot read it`,
      );
    }
    return zone.id;
  }

  private async getIngress(): Promise<{
    config: Json;
    ingress: IngressRule[];
  }> {
    const { accountId, tunnelId } = this.config();
    const result = await this.request(
      "GET",
      `/accounts/${accountId}/cfd_tunnel/${tunnelId}/configurations`,
    );
    const config =
      isRecord(result) && isRecord(result.config) ? result.config : {};
    const ingress = Array.isArray(config.ingress)
      ? config.ingress.filter(
          (rule): rule is IngressRule =>
            isRecord(rule) && typeof rule.service === "string",
        )
      : [];
    return { config, ingress };
  }

  private async putIngress(config: Json, ingress: IngressRule[]) {
    const { accountId, tunnelId } = this.config();
    await this.request(
      "PUT",
      `/accounts/${accountId}/cfd_tunnel/${tunnelId}/configurations`,
      { config: { ...config, ingress } },
    );
  }

  /** A host's records; none when its domain is not in our account. */
  private async dnsRecords(host: string): Promise<DnsRecord[]> {
    const zoneId = await this.findZoneId(host);
    return zoneId ? this.zoneRecords(zoneId, host) : [];
  }

  /** A zone's records: all of them, or one name's. */
  private async zoneRecords(
    zoneId: string,
    host?: string,
  ): Promise<DnsRecord[]> {
    const records = await this.request(
      "GET",
      `/zones/${zoneId}/dns_records?${host ? `name=${encodeURIComponent(host)}` : "per_page=1000"}`,
    );
    return (Array.isArray(records) ? records : [])
      .filter(isRecord)
      .map((record) => ({
        id: String(record.id),
        type: String(record.type),
        content: String(record.content),
        priority: typeof record.priority === "number" ? record.priority : null,
        comment: typeof record.comment === "string" ? record.comment : "",
      }));
  }

  /**
   * The records that keep a website off a host. On a customer's bare domain
   * the CNAME stands next to email's MX and TXT; on any other name a CNAME
   * must be alone.
   */
  private async recordsInTheWay(host: string): Promise<DnsRecord[]> {
    const records = await this.dnsRecords(host);
    const bareDomain = host !== this.config().domain && this.zoneIds.has(host);
    return bareDomain
      ? records.filter(({ type }) => ADDRESS_TYPES.includes(type))
      : records;
  }

  /**
   * Writes the DNS records email needs on a customer's domain. All or
   * nothing: throws a MailRecordConflictError when another email service's
   * are there. Only ever replaces its own. Idempotent.
   */
  async publishMailRecords(
    domain: string,
    needed: MailRecord[],
  ): Promise<void> {
    const zoneId = await this.findZoneId(domain);
    if (!zoneId) {
      throw new Error(`The Cloudflare account has no domain ${domain}`);
    }
    const wanted = needed.map((record) => ({
      ...record,
      type: record.type.toUpperCase(),
      name: fullName(record.name, domain),
      value: withPriority(record),
    }));
    const names = [...new Set(wanted.map(({ name }) => name))];
    const missing: Json[] = [];
    const outdated = new Set<string>();
    for (const name of names) {
      const here = wanted.filter((record) => record.name === name);
      const right = new Set(here.map((r) => signature(r.type, r.value)));
      const existing = await this.zoneRecords(zoneId, name);
      const found = new Set(existing.map(signatureOf));
      for (const record of here) {
        if (found.has(signature(record.type, record.value))) continue;
        const kind = singleKind(record.type, record.value);
        for (const other of existing) {
          if (right.has(signatureOf(other))) continue;
          const clashes =
            (kind !== null && singleKind(other.type, other.content) === kind) ||
            (record.type === "CNAME" && name !== domain) ||
            (other.type === "CNAME" && name !== domain);
          if (!clashes) continue;
          if (other.comment !== MAIL_COMMENT) {
            throw new MailRecordConflictError(
              `${name} already has another ${other.type} record: ${other.content}`,
            );
          }
          outdated.add(other.id);
        }
        missing.push(mailRecordPayload(record));
      }
    }
    for (const id of outdated) {
      await this.request("DELETE", `/zones/${zoneId}/dns_records/${id}`);
    }
    for (const payload of missing) {
      await this.request("POST", `/zones/${zoneId}/dns_records`, payload);
    }
  }

  /** Takes the records publishMailRecords wrote away again. */
  async removeMailRecords(domain: string): Promise<void> {
    const zoneId = await this.findZoneId(domain);
    if (!zoneId) return;
    for (const record of await this.zoneRecords(zoneId)) {
      if (record.comment !== MAIL_COMMENT) continue;
      await this.request("DELETE", `/zones/${zoneId}/dns_records/${record.id}`);
    }
  }

  private tunnelTarget(): string {
    return `${this.config().tunnelId}.cfargotunnel.com`;
  }

  /** Throws unless Cloudflare is set up and reachable with the token. */
  async checkAvailable(): Promise<void> {
    await this.getZoneId();
    await this.getIngress();
  }

  /** Whether a host already has a tunnel route or a record in its way. */
  async isHostInUse(host: string): Promise<boolean> {
    const [{ ingress }, records] = await Promise.all([
      this.getIngress(),
      this.recordsInTheWay(host),
    ]);
    return ingress.some((rule) => rule.hostname === host) || records.length > 0;
  }

  /** The hostnames the tunnel routes right now. */
  async routedHostnames(): Promise<Set<string>> {
    const { ingress } = await this.getIngress();
    return new Set(ingress.flatMap((rule) => rule.hostname ?? []));
  }

  /** Whether `host` has the DNS record that points it to the tunnel. */
  async pointsToTunnel(host: string): Promise<boolean> {
    const target = this.tunnelTarget();
    const records = await this.dnsRecords(host);
    return records.some(
      (record) => record.type === "CNAME" && record.content === target,
    );
  }

  /** Routes `host` through the tunnel to Dokploy's Traefik. Idempotent. */
  async addRoute(host: string): Promise<void> {
    const zoneId = await this.findZoneId(host);
    if (!zoneId) {
      throw new Error(`The Cloudflare account has no domain for ${host}`);
    }
    const target = this.tunnelTarget();
    const records = await this.recordsInTheWay(host);
    const ours = records.find(
      (record) => record.type === "CNAME" && record.content === target,
    );
    if (!ours) {
      if (records.length > 0) {
        throw new Error(
          `${host} already has a DNS record that does not point to the tunnel`,
        );
      }
      await this.request("POST", `/zones/${zoneId}/dns_records`, {
        type: "CNAME",
        name: host,
        content: target,
        proxied: true,
        comment: "Managed by the app's deployments",
      });
    }

    await this.serialized(async () => {
      const { config, ingress } = await this.getIngress();
      await this.putIngress(
        config,
        withRoute(ingress, host, env.cloudflareTunnelService),
      );
    });
  }

  /**
   * Sends www.<domain> to <domain>. Leaves a domain that has redirects or a
   * www record already as it is. Idempotent.
   */
  async redirectWww(domain: string, zoneId: string): Promise<void> {
    const www = `www.${domain}`;
    const phase = `/zones/${zoneId}/rulesets/phases/http_request_dynamic_redirect/entrypoint`;
    const existing = await this.request("GET", phase).catch(
      (error: unknown) => {
        // 404: the domain has no redirects yet.
        if (error instanceof Error && error.message.includes("(404)")) {
          return null;
        }
        throw error;
      },
    );
    if (
      isRecord(existing) &&
      Array.isArray(existing.rules) &&
      existing.rules.length > 0
    ) {
      return;
    }
    if ((await this.dnsRecords(www)).length === 0) {
      await this.request("POST", `/zones/${zoneId}/dns_records`, {
        // Never reached: Cloudflare redirects before asking it.
        type: "A",
        name: www,
        content: "192.0.2.1",
        proxied: true,
        comment: "Managed by the app: redirects to the domain",
      });
    }
    await this.request("PUT", phase, {
      rules: [
        {
          description: "www to the domain (managed by the app)",
          expression: `http.host eq "${www}"`,
          action: "redirect",
          action_parameters: {
            from_value: {
              status_code: 301,
              target_url: {
                expression: `concat("https://${domain}", http.request.uri.path)`,
              },
              preserve_query_string: true,
            },
          },
        },
      ],
    });
  }

  /** Removes `host`'s tunnel route and its CNAME to the tunnel. Idempotent. */
  async removeRoute(host: string): Promise<void> {
    await this.serialized(async () => {
      const { config, ingress } = await this.getIngress();
      if (ingress.some((rule) => rule.hostname === host)) {
        await this.putIngress(config, withoutRoute(ingress, host));
      }
    });

    const zoneId = await this.findZoneId(host);
    // Its domain left our account, and its records with it.
    if (!zoneId) return;
    const target = this.tunnelTarget();
    for (const record of await this.dnsRecords(host)) {
      if (record.type === "CNAME" && record.content === target) {
        await this.request(
          "DELETE",
          `/zones/${zoneId}/dns_records/${record.id}`,
        );
      }
    }
  }
}

export const cloudflareService = new CloudflareService();
