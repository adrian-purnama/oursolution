import {
  EMAIL_GROUPS,
  type ChooseEmailInDto,
  type CreateMailboxInDto,
  type EmailGroup,
  type EmailSettingsInDto,
  type StartEmailInDto,
  type UpdateMailboxInDto,
} from "../dto/email.dto";
import {
  EMAIL_PERIODS,
  EMAIL_PLANS,
  type EmailMonths,
  type EmailPlan,
} from "../models/emailDomain/emailDomain.interface";
import { UserError } from "../utils/userError";
import {
  parseDomainName,
  parseManualPrice,
  parseMarkupPercent,
} from "./domain";

const LOCAL_PART = /^[a-z0-9](?:[a-z0-9._+-]{0,62}[a-z0-9])?$/;
const MAX_DISPLAY_NAME = 80;
/** Faivelo's own limits; it also refuses weak ones. */
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;

function asRecord(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new UserError("Invalid request body");
  }
  return body as Record<string, unknown>;
}

/** Body: `{ plan: "STARTER" }`. */
export function parseEmailPlan(body: unknown): EmailPlan {
  const { plan } = asRecord(body);
  if (!(EMAIL_PLANS as readonly unknown[]).includes(plan)) {
    throw new UserError("Choose a plan");
  }
  return plan as EmailPlan;
}

/** Body: `{ months: 1 }` or `{ months: 12 }`. */
export function parseEmailMonths(body: unknown): EmailMonths {
  const { months } = asRecord(body);
  if (!(EMAIL_PERIODS as readonly unknown[]).includes(months)) {
    throw new UserError("Choose monthly or yearly");
  }
  return months as EmailMonths;
}

/** Body: `{ plan: "STARTER", months: 1, acceptTerms: true }`. */
export function parseChooseEmailInDto(body: unknown): ChooseEmailInDto {
  const raw = asRecord(body);
  if (raw.acceptTerms !== true) {
    throw new UserError("Accept the email terms first");
  }
  return {
    plan: parseEmailPlan(raw),
    months: parseEmailMonths(raw),
    acceptTerms: true,
  };
}

/** Body: `{ name?: "kopisenja.com", plan, months: 1, acceptTerms: true }`. */
export function parseStartEmailInDto(body: unknown): StartEmailInDto {
  const raw = asRecord(body);
  return {
    ...parseChooseEmailInDto(raw),
    name:
      raw.name === undefined || raw.name === null ? null : parseDomainName(raw),
  };
}

/** The part before the @. */
export function parseLocalPart(value: unknown): string {
  const text = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!LOCAL_PART.test(text) || text.includes("..")) {
    throw new UserError(
      "Use letters, numbers, dots or dashes before the @, like hello",
    );
  }
  return text;
}

function parseDisplayName(value: unknown): string {
  // It goes into email headers: one line of plain text.
  const text =
    typeof value === "string"
      ? value
          .replace(/[\p{Cc}<>"]/gu, " ")
          .replace(/\s+/g, " ")
          .trim()
      : "";
  if (text.length > MAX_DISPLAY_NAME) {
    throw new UserError(`The name can have ${MAX_DISPLAY_NAME} letters`);
  }
  return text;
}

/** Body: `{ password?: "..." }`. Null when left empty: one is made. */
export function parseMailboxPassword(body: unknown): string | null {
  const { password } = asRecord(body ?? {});
  if (password === undefined || password === null || password === "") {
    return null;
  }
  if (
    typeof password !== "string" ||
    password.length < MIN_PASSWORD ||
    password.length > MAX_PASSWORD
  ) {
    throw new UserError(
      `The password must have ${MIN_PASSWORD} to ${MAX_PASSWORD} characters`,
    );
  }
  if (/\p{Cc}/u.test(password) || password !== password.trim()) {
    throw new UserError("The password cannot start or end with a space");
  }
  return password;
}

/** Body: `{ localPart: "hello", displayName?: "Kopi Senja", password? }`. */
export function parseCreateMailboxInDto(body: unknown): CreateMailboxInDto {
  const raw = asRecord(body);
  return {
    localPart: parseLocalPart(raw.localPart),
    displayName: parseDisplayName(raw.displayName) || null,
    password: parseMailboxPassword(raw),
  };
}

/** Body: `{ active?: false, displayName?: "Kopi Senja" }`. */
export function parseUpdateMailboxInDto(body: unknown): UpdateMailboxInDto {
  const raw = asRecord(body);
  const change: UpdateMailboxInDto = {
    ...(typeof raw.active === "boolean" ? { active: raw.active } : {}),
    ...(raw.displayName === undefined
      ? {}
      : { displayName: parseDisplayName(raw.displayName) }),
  };
  if (Object.keys(change).length === 0)
    throw new UserError("Nothing to change");
  return change;
}

export function parseEmailGroup(value: unknown): EmailGroup {
  return (EMAIL_GROUPS as readonly unknown[]).includes(value)
    ? (value as EmailGroup)
    : "all";
}

/** Body: `{ paused: true }`. */
export function parsePaused(body: unknown): boolean {
  const { paused } = asRecord(body);
  if (typeof paused !== "boolean") throw new UserError("Nothing to change");
  return paused;
}

/** Body: `{ paidUntil: "2027-12-26" }`, or null: free, without an end. */
export function parsePaidUntil(body: unknown): Date | null {
  const { paidUntil } = asRecord(body);
  if (paidUntil === null) return null;
  const date =
    typeof paidUntil === "string" && /^\d{4}-\d{2}-\d{2}$/.test(paidUntil)
      ? new Date(`${paidUntil}T00:00:00Z`)
      : new Date(Number.NaN);
  if (!(date.getTime() > Date.now())) {
    throw new UserError("Choose a day after today");
  }
  return date;
}

/**
 * Body: `{ markupPercent, plans: [{ plan, enabled, manualPriceIdr,
 * manualMonthPriceIdr }] }`.
 */
export function parseEmailSettingsInDto(body: unknown): EmailSettingsInDto {
  const raw = asRecord(body);
  const rows = Array.isArray(raw.plans) ? raw.plans : [];
  const plans = rows.map((row) => ({
    plan: parseEmailPlan(row),
    enabled: asRecord(row).enabled === true,
    manualPriceIdr: parseManualPrice(row),
    manualMonthPriceIdr: parseManualPrice({
      manualPriceIdr: asRecord(row).manualMonthPriceIdr,
    }),
  }));
  if (
    plans.length !== EMAIL_PLANS.length ||
    new Set(plans.map(({ plan }) => plan)).size !== EMAIL_PLANS.length
  ) {
    throw new UserError("Every plan must be there once");
  }
  return { markupPercent: parseMarkupPercent(raw.markupPercent), plans };
}
