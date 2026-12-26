import { scanTemplate } from "./deployment";

/** How long after a change of a live website's address until the next one. */
export const ADDRESS_COOLDOWN_MS = 24 * 60 * 60 * 1000;
/** How long an address a live website left stays its customer's to retake. */
export const ADDRESS_HOLD_MS = 7 * 24 * 60 * 60 * 1000;

export const MIN_ADDRESS_LENGTH = 3;
export const MAX_ADDRESS_LENGTH = 40;

/** Why a name cannot be a website's address. */
export type AddressProblem =
  "tooShort" | "tooLong" | "invalid" | "reserved" | "taken";

const LABEL = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

/**
 * Names that are ours, that mail and browsers give a meaning, or that
 * would let a customer's site pass for a page of ours.
 */
const RESERVED = new Set(
  `www www1 www2 web website websites site sites app apps api admin
  administrator root system server host hosting localhost dashboard panel
  console portal account accounts login signin signup register auth oauth sso
  id security secure verify billing pay payment payments invoice checkout
  shop store support help helpdesk contact status blog news docs about legal
  mail email webmail smtp imap pop pop3 mx ftp sftp ssh vpn dns ns ns1 ns2 ns3
  ns4 autoconfig autodiscover mta-sts cdn static assets media files images
  uploads dev development stage staging test testing beta demo demos preview
  prod production git ci monitor monitoring uptime metrics grafana dokploy
  traefik cloudflare tunnel n8n instatic fedier oursolution our-solution
  official abuse postmaster hostmaster webmaster noreply no-reply`.split(/\s+/),
);

/** As it is saved: hosts have no capitals. */
export function normalizeAddress(raw: string): string {
  return raw.trim().toLowerCase();
}

/** What is wrong with the name itself, or null; not whether it is free. */
export function addressProblem(name: string): AddressProblem | null {
  if (name.length < MIN_ADDRESS_LENGTH) return "tooShort";
  if (name.length > MAX_ADDRESS_LENGTH) return "tooLong";
  if (!LABEL.test(name)) return "invalid";
  // "xn--…" shows as other letters in a browser: a look-alike of any name.
  if (name.slice(2, 4) === "--") return "invalid";
  // "web-…" is every website's default address.
  if (RESERVED.has(name) || name.startsWith("web-")) return "reserved";
  return null;
}

/**
 * Whether `name` could be an address a product's subdomain template gives
 * some customer: "n8n-jo" for "n8n-${USERNAME}". A template with no text of
 * its own matches nothing: it would match every name.
 */
export function matchesSubdomain(template: string, name: string): boolean {
  if (scanTemplate(template).error) return false;
  const parts = template.trim().split(/\$\{[^}]+\}/);
  if (!parts.some((part) => /[a-z0-9]/i.test(part))) return false;
  const escaped = parts.map((part) =>
    part.toLowerCase().replace(/[^a-z0-9]/g, "\\$&"),
  );
  return new RegExp(`^${escaped.join("[a-z0-9-]*")}$`).test(name);
}

/** When a live website's address may change again; null when it may now. */
export function nextAddressChange(
  changedAt: Date | null | undefined,
  now: Date = new Date(),
): Date | null {
  if (!changedAt) return null;
  const next = new Date(changedAt.getTime() + ADDRESS_COOLDOWN_MS);
  return next > now ? next : null;
}
