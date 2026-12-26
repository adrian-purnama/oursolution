import type {
  PluginSettingsDto,
  PluginSettingValue,
  SitePluginDto,
} from "../../dto/websitePlugin.dto";
import {
  toChangedPlugin,
  toPluginSettings,
  toSitePlugins,
} from "./instaticPlugins";

/**
 * Talks to one Instatic website's Manager API (`/_instatic/manager/v1`,
 * our fork's `server/manager/bootstrap.ts`) on its public address, with
 * the site's own token (`${SECRET}`, in INSTATIC_MANAGER_TOKEN). The same
 * from production and from a development machine.
 *
 * The answers hold invitation and sign-in links, which are credentials:
 * never log them or put them in an error.
 */

const API = "/_instatic/manager/v1";

/** The site, on its routed public address. */
export function instaticSiteUrl(host: string): string {
  return `https://${host}`;
}

export type InstaticCustomerState = "invited" | "pending" | "active";

/** The customer's account: `pending`/`expired` = invited, link live or not. */
export type InstaticAccountState =
  "none" | "pending" | "expired" | "active" | "suspended";

export interface InstaticCustomerStatus {
  siteCreated: boolean;
  customer: InstaticAccountState;
  invitationExpiresAt: string | null;
}

const ACCOUNT_STATES: readonly string[] = [
  "none",
  "pending",
  "expired",
  "active",
  "suspended",
];

export interface InstaticInvitation {
  /** Opens the site's admin to choose a password. A credential. */
  link: string;
  expiresAt: string;
}

export interface InstaticBootstrapResult {
  siteCreated: boolean;
  customer: InstaticCustomerState;
  /** Only when `customer` is "invited". */
  invitation: InstaticInvitation | null;
}

export interface InstaticLoginLink {
  /** A path on the site's public address; works once, for 60 seconds. */
  path: string;
  expiresAt: string;
}

/** The site refused, with its own code (e.g. "already-active"). */
export class InstaticRefusal extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "InstaticRefusal";
  }
}

export interface RetryOptions {
  /** Tries while the site does not answer or answers 5xx. */
  attempts: number;
  pauseMs: number;
  /** Per request. */
  timeoutMs: number;
}

/**
 * About two minutes: the container may still be starting, or the address
 * just routed may not reach it yet.
 */
const DEFAULT_RETRY: RetryOptions = {
  attempts: 24,
  pauseMs: 5_000,
  timeoutMs: 15_000,
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isInvitation(value: unknown): value is InstaticInvitation {
  return (
    isRecord(value) &&
    typeof value.link === "string" &&
    typeof value.expiresAt === "string"
  );
}

function isBootstrapResult(value: unknown): value is InstaticBootstrapResult {
  return (
    isRecord(value) &&
    typeof value.siteCreated === "boolean" &&
    (value.customer === "invited" ||
      value.customer === "pending" ||
      value.customer === "active") &&
    (value.invitation === null || isInvitation(value.invitation))
  );
}

function isCustomerStatus(value: unknown): value is InstaticCustomerStatus {
  return (
    isRecord(value) &&
    typeof value.siteCreated === "boolean" &&
    typeof value.customer === "string" &&
    ACCOUNT_STATES.includes(value.customer) &&
    (value.invitationExpiresAt === null ||
      typeof value.invitationExpiresAt === "string")
  );
}

/** A dashboard asks while someone waits: once, briefly. */
const ONE_TRY: RetryOptions = { attempts: 1, pauseMs: 0, timeoutMs: 8_000 };

function isLoginLink(value: unknown): value is InstaticLoginLink {
  return (
    isRecord(value) &&
    typeof value.path === "string" &&
    value.path.startsWith(`${API}/login/`) &&
    typeof value.expiresAt === "string"
  );
}

/** Where a template went: a new branch, or the site itself. */
export interface InstaticTemplateResult {
  target: "main" | "branch";
  branch: { id: string; name: string } | null;
}

function isTemplateResult(value: unknown): value is InstaticTemplateResult {
  if (!isRecord(value)) return false;
  if (value.target === "main") return value.branch === null;
  return (
    value.target === "branch" &&
    isRecord(value.branch) &&
    typeof value.branch.id === "string" &&
    typeof value.branch.name === "string"
  );
}

/**
 * A template can be 50 MB with many pictures to store. A try that was cut
 * off may still be going on ("busy"); asking again with the same id then
 * gives its result.
 */
const TEMPLATE_RETRY: RetryOptions = {
  attempts: 5,
  pauseMs: 15_000,
  timeoutMs: 180_000,
};

/** An admin waits for it; installing unpacks and starts the plugin. */
const PLUGIN_TRY: RetryOptions = {
  attempts: 1,
  pauseMs: 0,
  timeoutMs: 90_000,
};

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface SendOptions {
  method?: Method;
  retry: RetryOptions;
  /** The site is known to answer, so 404 means it is too old for the call. */
  mustExist?: boolean;
}

interface Content {
  type: string;
  body: string | Uint8Array<ArrayBuffer>;
}

function jsonContent(payload: unknown): Content {
  return { type: "application/json", body: JSON.stringify(payload) };
}

export class InstaticSite {
  constructor(
    private readonly baseUrl: string,
    private readonly token: string,
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly retry: RetryOptions = DEFAULT_RETRY,
    private readonly templateRetry: RetryOptions = TEMPLATE_RETRY,
  ) {}

  /** Creates what is missing; safe after every deploy. */
  async bootstrap(input: {
    siteName: string;
    ownerEmail: string;
    customerEmail: string;
  }): Promise<InstaticBootstrapResult> {
    const body = await this.post("/bootstrap", input);
    if (!isBootstrapResult(body)) {
      throw new Error("The site gave an unexpected answer to bootstrap");
    }
    return body;
  }

  /** A new link for a customer who has not accepted; the old one stops. */
  async reissueInvitation(email: string): Promise<InstaticInvitation> {
    const body = await this.post("/invitations", { email });
    if (!isInvitation(body)) {
      throw new Error("The site gave an unexpected answer to the invitation");
    }
    return body;
  }

  /**
   * A one-time link (one hour) for the customer to choose a new password
   * when they forgot theirs. Asked while someone waits: once, briefly.
   * Sites older than this call answer 404.
   */
  async passwordResetLink(email: string): Promise<InstaticInvitation> {
    const body = await this.post("/password-resets", { email }, ONE_TRY);
    if (!isInvitation(body)) {
      throw new Error("The site gave an unexpected answer to the reset link");
    }
    return body;
  }

  /** Whether the customer has chosen their password. Read-only. */
  async customerStatus(email: string): Promise<InstaticCustomerStatus> {
    const body = await this.post("/customer-status", { email }, ONE_TRY);
    if (!isCustomerStatus(body)) {
      throw new Error("The site gave an unexpected answer to the status");
    }
    return body;
  }

  /** A one-time sign-in link to the site's admin as its owner (us). */
  async loginLink(): Promise<InstaticLoginLink> {
    const body = await this.post("/login-links", undefined);
    if (!isLoginLink(body)) {
      throw new Error("The site gave an unexpected answer to the sign-in link");
    }
    return body;
  }

  /**
   * Imports a site export: into a new branch, or into the site itself, which
   * refuses ("site-in-use") once it has content. Once per `applyId`. Sites
   * older than this call are refused with "unsupported".
   */
  async applyTemplate(
    zip: Buffer,
    input: { applyId: string; branchName: string | null },
  ): Promise<InstaticTemplateResult> {
    const query = new URLSearchParams({
      applyId: input.applyId,
      target: input.branchName === null ? "main" : "branch",
      ...(input.branchName === null ? {} : { name: input.branchName }),
    });
    const body = await this.send(
      `/site-templates?${query.toString()}`,
      { type: "application/zip", body: new Uint8Array(zip) },
      { retry: this.templateRetry, mustExist: true },
    );
    if (!isTemplateResult(body)) {
      throw new Error("The site gave an unexpected answer to the template");
    }
    return body;
  }

  // ------------------------------------------------------------------ plugins
  // Sites older than these calls are refused with "unsupported".

  async plugins(): Promise<SitePluginDto[]> {
    return toSitePlugins(await this.plugin("GET", ""));
  }

  /**
   * Installs a plugin ZIP, or updates to it. The site refuses one that asks
   * for anything but `permissions`, and one that is older than what it has.
   */
  async installPlugin(
    zip: Buffer,
    permissions: string[],
  ): Promise<SitePluginDto> {
    const form = new FormData();
    form.set(
      "file",
      new Blob([new Uint8Array(zip)], { type: "application/zip" }),
      "plugin.zip",
    );
    form.set("grantedPermissions", JSON.stringify(permissions));
    // As bytes: the site's fetch sends only those.
    const encoded = new Response(form);
    return toChangedPlugin(
      await this.plugin("POST", "", {
        type: encoded.headers.get("content-type") ?? "",
        body: new Uint8Array(await encoded.arrayBuffer()),
      }),
    );
  }

  async setPluginEnabled(
    key: string,
    enabled: boolean,
  ): Promise<SitePluginDto> {
    return toChangedPlugin(
      await this.plugin("PATCH", `/${key}`, jsonContent({ enabled })),
    );
  }

  async pluginSettings(key: string): Promise<PluginSettingsDto> {
    return toPluginSettings(await this.plugin("GET", `/${key}/settings`));
  }

  /** Replaces them all. A secret sent as "***" stays as it is. */
  async savePluginSettings(
    key: string,
    settings: Record<string, PluginSettingValue>,
  ): Promise<void> {
    await this.plugin("PUT", `/${key}/settings`, jsonContent({ settings }));
  }

  /**
   * Removes the plugin and its data from the site. `force` skips the
   * plugin's own cleanup, for when that is what fails.
   */
  async removePlugin(key: string, force = false): Promise<void> {
    await this.plugin("DELETE", `/${key}${force ? "?force=true" : ""}`);
  }

  private plugin(
    method: Method,
    path: string,
    content: Content | null = null,
  ): Promise<unknown> {
    return this.send(`/plugins${path}`, content, {
      method,
      retry: PLUGIN_TRY,
      mustExist: true,
    });
  }

  private post(
    path: string,
    payload: unknown,
    retry: RetryOptions = this.retry,
  ): Promise<unknown> {
    const content = payload === undefined ? null : jsonContent(payload);
    return this.send(path, content, { retry });
  }

  private async send(
    path: string,
    content: Content | null,
    { method = "POST", retry, mustExist = false }: SendOptions,
  ): Promise<unknown> {
    let lastProblem = "no answer";
    for (let attempt = 1; attempt <= retry.attempts; attempt += 1) {
      if (attempt > 1) await sleep(retry.pauseMs);
      let response: Response;
      try {
        response = await this.fetchImpl(`${this.baseUrl}${API}${path}`, {
          method,
          headers: {
            authorization: `Bearer ${this.token}`,
            ...(content ? { "content-type": content.type } : {}),
          },
          body: content?.body,
          signal: AbortSignal.timeout(retry.timeoutMs),
        });
      } catch (error) {
        lastProblem = error instanceof Error ? error.message : String(error);
        continue;
      }
      if (response.status >= 500) {
        lastProblem = `HTTP ${response.status}`;
        continue;
      }
      // A wrong token, or an address that does not reach the site yet.
      if (response.status === 404) {
        if (mustExist) {
          const answer: unknown = await response.json().catch(() => null);
          if (isRecord(answer) && answer.error === "unknown-plugin") {
            throw new InstaticRefusal(
              "unknown-plugin",
              "This plugin is not on the website any more",
              404,
            );
          }
          throw new InstaticRefusal(
            "unsupported",
            "The site answers 404 to this call: its Instatic image is older than it. Redeploy it with the current one",
            404,
          );
        }
        lastProblem = "HTTP 404";
        continue;
      }
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        // Not JSON: something in front of the site answered, not Instatic.
        if (!isRecord(body)) {
          throw new InstaticRefusal(
            `http-${response.status}`,
            `HTTP ${response.status} from something in front of the site, not the site itself: Cloudflare may be blocking server requests to /_instatic/manager`,
            response.status,
          );
        }
        const code =
          typeof body.error === "string"
            ? body.error
            : `http-${response.status}`;
        const message =
          typeof body.message === "string"
            ? body.message
            : `HTTP ${response.status}`;
        if (code === "busy" && attempt < retry.attempts) {
          lastProblem = message;
          continue;
        }
        throw new InstaticRefusal(code, message, response.status);
      }
      return body;
    }
    if (lastProblem === "HTTP 404") {
      throw new Error(
        "The site's Manager API kept answering 404: the address does not reach the site, or INSTATIC_MANAGER_TOKEN on the site differs from ${SECRET}",
      );
    }
    throw new Error(
      `The site did not answer after ${retry.attempts} tries (${lastProblem})`,
    );
  }
}
