import type {
  EmailStorageOutDto,
  MailboxCredentialsOutDto,
  MailboxListOutDto,
  MailboxOutDto,
  UpdateMailboxInDto,
} from "../../dto/email.dto";
import { env } from "../../environment/env";
import { logger } from "../../logger/logger";
import type {
  EmailDnsRecord,
  EmailPlan,
} from "../../models/emailDomain/emailDomain.interface";
import { UserError } from "../../utils/userError";

const SOURCE = "modules/email/faivelo.service.ts";
const API = "https://faivelo.com/api/partner";
const TIMEOUT_MS = 20_000;
/** Customers in one page of their list, and how many pages at most. */
const PAGE_SIZE = 200;
const MAX_PAGES = 100;
const SANDBOX_KEY = /^fvl_test_/;

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function records(value: unknown): Json[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

/**
 * Faivelo refused or did not answer. `message` is for the customer; what
 * Faivelo said is in `detail`, for the team.
 */
export class FaiveloError extends UserError {
  constructor(
    message: string,
    status: number,
    /** Faivelo's own HTTP status; null when it did not answer. */
    readonly httpStatus: number | null,
    readonly code: string | null,
    readonly detail: string,
  ) {
    super(message, status);
  }

  /** Trying again changes nothing: the team has to do something. */
  get needsTeam(): boolean {
    const status = this.httpStatus ?? 0;
    return status >= 400 && status < 500 && status !== 429;
  }

  /**
   * Our card was not charged, or an invoice of ours is open: then our key
   * stops working. Faivelo does not document how it says so, so this goes by
   * the status made for it and by the words.
   */
  get cardRefused(): boolean {
    if (this.httpStatus === 402) return true;
    return (
      this.needsTeam &&
      this.httpStatus !== 404 &&
      /\bcard\b|payment|billing|invoice|insufficient.funds|past.due/i.test(
        this.detail,
      )
    );
  }
}

function errorFrom(status: number, body: unknown): FaiveloError {
  const code =
    isRecord(body) && typeof body.code === "string" ? body.code : null;
  const said =
    isRecord(body) && typeof body.error === "string" ? body.error : "";
  const make = (message: string, answer: number) =>
    new FaiveloError(
      message,
      answer,
      status,
      code,
      `${status}${code ? ` ${code}` : ""}${said ? `: ${said}` : ""}`,
    );
  if (code === "MAILBOX_DAY_CAP") {
    return make("Too many new mailboxes today. Try again tomorrow", 429);
  }
  if (status === 429) {
    return make("Email is busy right now. Try again in a minute", 429);
  }
  if (status === 404) return make("Not found. Load the page again", 404);
  // What they typed: a weak name, one that is taken, not enough storage.
  if (status === 400 || status === 409 || status === 422) {
    return make(said || "That is not possible right now", status);
  }
  return make("Email is not available right now. Try again later", 503);
}

export interface FaiveloDomain {
  verified: boolean;
  records: EmailDnsRecord[];
  storage: EmailStorageOutDto | null;
}

function toStorage(value: unknown): EmailStorageOutDto | null {
  if (
    !isRecord(value) ||
    typeof value.usedBytes !== "number" ||
    typeof value.limitBytes !== "number"
  ) {
    return null;
  }
  return { usedBytes: value.usedBytes, limitBytes: value.limitBytes };
}

function toDomain(value: unknown): FaiveloDomain {
  if (!isRecord(value)) throw unexpected("a domain");
  return {
    verified: value.verified === true,
    records: records(value.dnsRecords).map((record) => ({
      type: String(record.type).toUpperCase(),
      name: String(record.name),
      value: String(record.value),
      verified: record.verified === true,
    })),
    storage: toStorage(value.storage),
  };
}

function toMailbox(value: Json): MailboxOutDto {
  const address = String(value.address ?? value.fullAddress);
  return {
    address,
    localPart: address.slice(0, address.lastIndexOf("@")),
    displayName: typeof value.displayName === "string" ? value.displayName : "",
    active: value.active !== false,
    storage: toStorage(value.storage),
  };
}

function toCredentials(
  value: unknown,
  address: string,
): MailboxCredentialsOutDto {
  // Creating answers a mailbox with them inside; a reset may answer them bare.
  const found =
    isRecord(value) && isRecord(value.credentials) ? value.credentials : value;
  // Null when it was chosen: they have it already.
  if (
    !isRecord(found) ||
    (typeof found.password !== "string" && found.password !== null)
  ) {
    throw unexpected("the new password");
  }
  return {
    address,
    password: found.password,
    imapServer: String(found.imapServer),
    imapPort: Number(found.imapPort),
    smtpServer: String(found.smtpServer),
    smtpPort: Number(found.smtpPort),
  };
}

function unexpected(what: string): FaiveloError {
  return new FaiveloError(
    "Email gave an answer we did not expect. Load the page again",
    502,
    null,
    null,
    `The answer did not hold ${what}`,
  );
}

/**
 * Faivelo's partner API: our customers' email domains and mailboxes.
 * Passwords pass through and are never kept or logged.
 */
export class FaiveloService {
  get configured(): boolean {
    return Boolean(env.faiveloPartnerKey);
  }

  /** Nothing it makes is real, sent or billed. */
  get sandbox(): boolean {
    return SANDBOX_KEY.test(env.faiveloPartnerKey ?? "");
  }

  private async request(
    method: "GET" | "POST" | "PATCH" | "DELETE",
    path: string,
    payload?: Json,
  ): Promise<unknown> {
    let response: Response;
    let body: unknown = null;
    try {
      response = await fetch(`${API}${path}`, {
        method,
        headers: {
          authorization: `Bearer ${env.faiveloPartnerKey ?? ""}`,
          "content-type": "application/json",
        },
        body: payload ? JSON.stringify(payload) : undefined,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      body = await response.json().catch(() => null);
    } catch {
      throw new FaiveloError(
        "Email is not available right now. Try again in a minute",
        503,
        null,
        null,
        "Could not reach Faivelo",
      );
    }
    if (!response.ok || !isRecord(body) || body.success !== true) {
      const error = errorFrom(response.ok ? 502 : response.status, body);
      // 404 is how a domain is found not to be there yet.
      if (error.httpStatus !== 404) {
        logger.warn(`${method} refused: ${error.detail}`, SOURCE, "request");
      }
      throw error;
    }
    return body.data;
  }

  private domainPath(customerId: string, domain: string): string {
    return `/customers/${encodeURIComponent(customerId)}/domains/${encodeURIComponent(domain)}`;
  }

  private mailboxPath(
    customerId: string,
    domain: string,
    localPart: string,
  ): string {
    return `${this.domainPath(customerId, domain)}/mailboxes/${encodeURIComponent(`${localPart}@${domain}`)}`;
  }

  /**
   * Only for a customer who accepted the terms: this says they did. Faivelo
   * takes an address once, so `email` must be this domain's alone: then a
   * customer that is there already was made by a try that broke off.
   */
  async createCustomer(email: string, companyName: string): Promise<string> {
    let customer: unknown;
    try {
      customer = await this.request("POST", "/customers", {
        email,
        companyName,
        attestation: { firstPartyListsOnly: true, termsAcceptedOnBehalf: true },
      });
    } catch (error) {
      if (!(error instanceof FaiveloError) || error.httpStatus !== 409) {
        throw error;
      }
      customer = await this.findCustomer(email);
      if (!customer) throw error;
    }
    if (!isRecord(customer) || typeof customer.id !== "string") {
      throw unexpected("a customer");
    }
    return customer.id;
  }

  private async findCustomer(email: string): Promise<Json | null> {
    let cursor = "";
    for (let page = 0; page < MAX_PAGES; page += 1) {
      const list = await this.request(
        "GET",
        `/customers?limit=${PAGE_SIZE}${cursor}`,
      );
      if (!isRecord(list)) return null;
      const found = records(list.customers).find(
        (customer) => customer.email === email,
      );
      if (found) return found;
      if (typeof list.nextCursor !== "string") return null;
      cursor = `&cursor=${encodeURIComponent(list.nextCursor)}`;
    }
    return null;
  }

  /** The domain there, added when it is not yet. */
  async ensureDomain(
    customerId: string,
    domain: string,
    plan: EmailPlan,
  ): Promise<FaiveloDomain> {
    try {
      return await this.domain(customerId, domain, false);
    } catch (error) {
      if (!(error instanceof FaiveloError) || error.httpStatus !== 404) {
        throw error;
      }
    }
    return toDomain(
      await this.request(
        "POST",
        `/customers/${encodeURIComponent(customerId)}/domains`,
        { domain, brandName: domain, plan },
      ),
    );
  }

  /** `verify`: looks at its DNS now instead of the last result. */
  async domain(
    customerId: string,
    domain: string,
    verify: boolean,
  ): Promise<FaiveloDomain> {
    return toDomain(
      await this.request(
        "GET",
        `${this.domainPath(customerId, domain)}${verify ? "?verify=true" : ""}`,
      ),
    );
  }

  /** Refused when the domain stores more than a smaller plan holds. */
  async changePlan(
    customerId: string,
    domain: string,
    plan: EmailPlan,
  ): Promise<void> {
    await this.request("POST", `${this.domainPath(customerId, domain)}/plan`, {
      plan,
    });
  }

  /** Deletes its mailboxes and all their mail with it. */
  async removeDomain(customerId: string, domain: string): Promise<void> {
    try {
      await this.request("DELETE", this.domainPath(customerId, domain));
    } catch (error) {
      if (error instanceof FaiveloError && error.httpStatus === 404) return;
      throw error;
    }
  }

  async pause(customerId: string, reason: string): Promise<void> {
    await this.request(
      "POST",
      `/customers/${encodeURIComponent(customerId)}/pause`,
      { reason },
    );
  }

  async resume(customerId: string): Promise<void> {
    await this.request(
      "POST",
      `/customers/${encodeURIComponent(customerId)}/resume`,
    );
  }

  async mailboxes(
    customerId: string,
    domain: string,
  ): Promise<Omit<MailboxListOutDto, "server">> {
    const [list, { storage }] = await Promise.all([
      this.request("GET", `${this.domainPath(customerId, domain)}/mailboxes`),
      this.domain(customerId, domain, false),
    ]);
    return { mailboxes: records(list).map(toMailbox), storage };
  }

  async createMailbox(
    customerId: string,
    domain: string,
    localPart: string,
    displayName: string | null,
    password: string | null,
  ): Promise<MailboxCredentialsOutDto> {
    return toCredentials(
      await this.request(
        "POST",
        `${this.domainPath(customerId, domain)}/mailboxes`,
        {
          localPart,
          ...(displayName ? { displayName } : {}),
          ...(password ? { password } : {}),
        },
      ),
      `${localPart}@${domain}`,
    );
  }

  async updateMailbox(
    customerId: string,
    domain: string,
    localPart: string,
    change: UpdateMailboxInDto,
  ): Promise<void> {
    await this.request(
      "PATCH",
      this.mailboxPath(customerId, domain, localPart),
      { ...change },
    );
  }

  async removeMailbox(
    customerId: string,
    domain: string,
    localPart: string,
  ): Promise<void> {
    await this.request(
      "DELETE",
      this.mailboxPath(customerId, domain, localPart),
    );
  }

  async resetPassword(
    customerId: string,
    domain: string,
    localPart: string,
    password: string | null,
  ): Promise<MailboxCredentialsOutDto> {
    return toCredentials(
      await this.request(
        "POST",
        `${this.mailboxPath(customerId, domain, localPart)}/reset-password`,
        password ? { password } : undefined,
      ),
      `${localPart}@${domain}`,
    );
  }

  /** Signs them in. Works once, for two minutes: never keep or log it. */
  async webmailUrl(
    customerId: string,
    domain: string,
    localPart: string,
  ): Promise<string> {
    const session = await this.request(
      "POST",
      `${this.mailboxPath(customerId, domain, localPart)}/webmail-session`,
    );
    const url = isRecord(session) ? session.url : null;
    if (typeof url !== "string" || !url.startsWith("https://")) {
      throw unexpected("a webmail link");
    }
    return url;
  }
}

export const faiveloService = new FaiveloService();
