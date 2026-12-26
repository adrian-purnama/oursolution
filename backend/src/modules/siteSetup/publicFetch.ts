import { lookup as systemLookup, Resolver } from "node:dns";
import type { LookupAddress, LookupOptions } from "node:dns";
import { request } from "node:https";

/**
 * Fetch for a site whose address was routed seconds ago.
 *
 * The routing step creates the host's DNS record just before we call it. A
 * resolver that asked a moment too early (a router, the server's own) keeps
 * the "no such name" answer for up to 30 minutes, and the call fails with
 * ENOTFOUND although the site is up. So the host is looked up at
 * Cloudflare's resolver, which answers from the zone itself; the system
 * lookup is the fallback when that resolver cannot be reached.
 */

type LookupCallback = (
  error: NodeJS.ErrnoException | null,
  address: string | LookupAddress[],
  family?: number,
) => void;

type Resolve4 = (
  hostname: string,
  callback: (error: NodeJS.ErrnoException | null, addresses: string[]) => void,
) => void;

type Fallback = (
  hostname: string,
  options: LookupOptions,
  callback: LookupCallback,
) => void;

/** A `lookup` for `https.request` that asks `resolve4` first. */
export function lookupVia(resolve4: Resolve4, fallback: Fallback) {
  return (
    hostname: string,
    options: LookupOptions,
    callback: LookupCallback,
  ): void => {
    resolve4(hostname, (error, addresses) => {
      if (error || addresses.length === 0) {
        fallback(hostname, options, callback);
        return;
      }
      if (options.all) {
        callback(
          null,
          addresses.map((address) => ({ address, family: 4 })),
        );
      } else {
        callback(null, addresses[0], 4);
      }
    });
  };
}

const cloudflare = new Resolver({ timeout: 2_000, tries: 1 });
cloudflare.setServers(["1.1.1.1", "1.0.0.1"]);

const publicLookup = lookupVia(
  (hostname, callback) => cloudflare.resolve4(hostname, callback),
  (hostname, options, callback) =>
    systemLookup(hostname, options, callback as never),
);

/** The part of `fetch` the site client uses, over HTTPS with that lookup. */
export const publicFetch: typeof fetch = (input, init = {}) =>
  new Promise<Response>((resolve, reject) => {
    const url = new URL(String(input));
    const headers = new Headers(init.headers);
    const outgoing = request(
      url,
      {
        method: init.method ?? "GET",
        headers: Object.fromEntries(headers.entries()),
        lookup: publicLookup as never,
        signal: init.signal ?? undefined,
      },
      (response) => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => chunks.push(chunk));
        response.on("error", reject);
        response.on("end", () => {
          const answer = new Headers();
          for (const [name, value] of Object.entries(response.headers)) {
            if (value === undefined) continue;
            answer.set(name, Array.isArray(value) ? value.join(", ") : value);
          }
          const status = response.statusCode ?? 502;
          const empty = status === 204 || status === 304;
          resolve(
            new Response(empty ? null : Buffer.concat(chunks), {
              status,
              headers: answer,
            }),
          );
        });
      },
    );
    outgoing.on("error", reject);
    // A known length, so a large body is not sent in chunks.
    if (typeof init.body === "string" || init.body instanceof Uint8Array) {
      const body = Buffer.from(init.body);
      outgoing.setHeader("content-length", body.length);
      outgoing.write(body);
    }
    outgoing.end();
  });
