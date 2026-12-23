import { cleanPath, isAssetPath, kindOf, linksIn } from "./demoFiles";

/**
 * Renders a site export with a private Instatic of our own (see
 * deploy/template-renderer): signs in, replaces its site with the export,
 * and reads every page and file a visitor could open. It holds one site at
 * a time, so renders wait for each other.
 */

export interface RendererSettings {
  url: string;
  /** Its owner's password; the account is made on the first render. */
  password: string;
}

export interface RenderedFile {
  /** Such as "/", "/menu" or "/uploads/mug.webp"; NOT_FOUND_PATH for 404. */
  path: string;
  contentType: string;
  body: Buffer;
}

/** Not a path a visitor can ask for, so it cannot clash with a page. */
export const NOT_FOUND_PATH = "404";

const OWNER_EMAIL = "templates@example.com";
const ADMIN = "/admin/api/cms";
const MAX_FILES = 1_000;
const MAX_TOTAL_BYTES = 200 * 1024 * 1024;
const AT_ONCE = 8;
const READ_TIMEOUT_MS = 20_000;
const IMPORT_TIMEOUT_MS = 120_000;

class Session {
  private cookie = "";

  constructor(private readonly settings: RendererSettings) {}

  async post(
    path: string,
    body: string | Uint8Array<ArrayBuffer>,
    timeoutMs = READ_TIMEOUT_MS,
  ): Promise<Response> {
    const response = await reach(`${this.settings.url}${ADMIN}${path}`, {
      method: "POST",
      headers: {
        origin: this.settings.url,
        cookie: this.cookie,
        "content-type":
          typeof body === "string" ? "application/json" : "application/zip",
      },
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
    // Signing in and confirming the password each start a new session.
    const cookies = response.headers.getSetCookie();
    if (cookies.length > 0) {
      this.cookie = cookies.map((item) => item.split(";")[0]).join("; ");
    }
    return response;
  }

  async signIn(): Promise<void> {
    const { password } = this.settings;
    // 409 when it is already set up. It forgets everything on a restart.
    const setup = await this.post(
      "/setup",
      JSON.stringify({ siteName: "Demo", email: OWNER_EMAIL, password }),
    );
    if (!setup.ok && setup.status !== 409) await refused("set up", setup);
    const login = await this.post(
      "/login",
      JSON.stringify({ email: OWNER_EMAIL, password }),
    );
    if (!login.ok) await refused("sign in", login);
    const confirm = await this.post(
      "/auth/step-up",
      JSON.stringify({ password }),
    );
    if (!confirm.ok) await refused("confirm the password", confirm);
  }
}

async function reach(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw new Error("The demo maker does not answer. Is it running?");
  }
}

async function refused(step: string, response: Response): Promise<never> {
  const body: unknown = await response.json().catch(() => null);
  const reason =
    typeof body === "object" && body !== null && "error" in body
      ? String(body.error)
      : `HTTP ${response.status}`;
  throw new Error(`The demo maker could not ${step}: ${reason}`);
}

async function read(url: string, path: string): Promise<RenderedFile | null> {
  const response = await reach(`${url}${path}`, {
    signal: AbortSignal.timeout(READ_TIMEOUT_MS),
  });
  const wanted = path === `/${NOT_FOUND_PATH}` ? 404 : 200;
  const contentType = response.headers.get("content-type") ?? "";
  const body = Buffer.from(await response.arrayBuffer());
  if (response.status !== wanted) return null;
  if (!isAssetPath(path) && kindOf(contentType) !== "html") return null;
  return {
    path: wanted === 404 ? NOT_FOUND_PATH : path,
    contentType: contentType || "application/octet-stream",
    // Links with the renderer's own address become ordinary root links.
    body:
      kindOf(contentType) === "other"
        ? body
        : Buffer.from(body.toString("utf8").replaceAll(`${url}/`, "/")),
  };
}

/** Follows links from the home page, as a visitor would. */
async function readSite(url: string): Promise<RenderedFile[]> {
  const files: RenderedFile[] = [];
  const waiting = ["/", `/${NOT_FOUND_PATH}`];
  const seen = new Set(waiting);
  let total = 0;
  while (waiting.length > 0) {
    const batch = await Promise.all(
      waiting.splice(0, AT_ONCE).map((path) => read(url, path)),
    );
    for (const file of batch) {
      if (!file) continue;
      files.push(file);
      total += file.body.length;
      if (files.length > MAX_FILES || total > MAX_TOTAL_BYTES) {
        throw new Error("The site is too large for a demo");
      }
      const kind = kindOf(file.contentType);
      if (kind === "other") continue;
      const from = file.path === NOT_FOUND_PATH ? "/" : file.path;
      for (const link of linksIn(file.body.toString("utf8"), kind, from)) {
        if (seen.has(link) || cleanPath(link) !== link) continue;
        if (link === "/admin" || link.startsWith("/admin/")) continue;
        seen.add(link);
        waiting.push(link);
      }
    }
  }
  if (!files.some((file) => file.path === "/")) {
    throw new Error(
      "The site has no published home page. Publish it in Instatic and export again",
    );
  }
  return files;
}

async function open(zip: Buffer, settings: RendererSettings): Promise<Session> {
  const session = new Session(settings);
  await session.signIn();
  const imported = await session.post(
    "/import/archive?strategy=replace",
    new Uint8Array(zip),
    IMPORT_TIMEOUT_MS,
  );
  if (!imported.ok) await refused("open this ZIP", imported);
  await imported.arrayBuffer();
  return session;
}

async function render(
  zip: Buffer,
  settings: RendererSettings,
): Promise<RenderedFile[]> {
  await open(zip, settings);
  return readSite(settings.url);
}

async function publish(
  zip: Buffer,
  entries: string[],
  settings: RendererSettings,
): Promise<Buffer> {
  const session = await open(zip, settings);
  const published = await session.post("/publish", "{}", IMPORT_TIMEOUT_MS);
  if (!published.ok) await refused("publish this site", published);
  await published.arrayBuffer();
  for (const id of entries) {
    const entry = await session.post(
      `/data/rows/${encodeURIComponent(id)}/publish`,
      "{}",
    );
    if (!entry.ok) await refused("publish a list entry", entry);
    await entry.arrayBuffer();
  }
  const exported = await session.post(
    "/export",
    JSON.stringify({ includeMedia: true }),
    IMPORT_TIMEOUT_MS,
  );
  if (!exported.ok) await refused("export this site", exported);
  return Buffer.from(await exported.arrayBuffer());
}

let last: Promise<unknown> = Promise.resolve();

function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const next = last.then(work);
  last = next.catch(() => undefined);
  return next;
}

export function renderSite(
  zip: Buffer,
  settings: RendererSettings,
): Promise<RenderedFile[]> {
  return inTurn(() => render(zip, settings));
}

/** The same export with its pages and these list entries published. */
export function publishSite(
  zip: Buffer,
  entries: string[],
  settings: RendererSettings,
): Promise<Buffer> {
  return inTurn(() => publish(zip, entries, settings));
}
