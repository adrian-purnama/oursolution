import {
  DOMAIN_GROUPS,
  type ChooseDomainInDto,
  type DomainBoughtInDto,
  type DomainGroup,
  type DomainSettingsInDto,
} from "../dto/domain.dto";
import type { DomainOwner } from "../models/domain/domain.interface";
import {
  MAX_MARKUP_PERCENT,
  normalizeEnding,
  parseDomainSearch,
} from "../modules/domain/domain.rules";
import { UserError } from "../utils/userError";
import {
  normalizeFullName,
  normalizePhone,
  parsePostalAddress,
  parseText,
} from "./personalDetails";

const MAX_ENDINGS = 20;
const MAX_PRICE_IDR = 1_000_000_000;
/** A free domain would be granted without paying: a typing mistake. */
const MIN_PRICE_IDR = 1000;
/** Registrars sell at most ten years. */
const MAX_YEARS = 10;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function asRecord(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new UserError("Invalid request body");
  }
  return body as Record<string, unknown>;
}

function parseOwner(value: unknown): DomainOwner {
  const raw = asRecord(value);
  const fullName = normalizeFullName(raw.fullName);
  if (!fullName) throw new UserError("Enter the owner's full name");
  const phone = normalizePhone(raw.phone);
  if (!phone) throw new UserError("Enter a valid phone number");
  const email = parseText(raw.email, "Email", 5, 200).toLowerCase();
  if (!EMAIL.test(email)) throw new UserError("Enter a valid email");
  return { fullName, email, phone, ...parsePostalAddress(raw) };
}

/** Body: `{ name }`, a whole domain like "kopisenja.com". */
export function parseDomainName(body: unknown): string {
  const { name } = asRecord(body);
  const parsed = typeof name === "string" ? parseDomainSearch(name) : null;
  if (!parsed?.ending) {
    throw new UserError("Enter a whole domain, like kopisenja.com");
  }
  return `${parsed.label}.${parsed.ending}`;
}

/** Body: `{ name, owner: {...} }`; the owner may follow later. */
export function parseChooseDomainInDto(body: unknown): ChooseDomainInDto {
  const raw = asRecord(body);
  return {
    name: parseDomainName(raw),
    owner:
      raw.owner === undefined || raw.owner === null
        ? null
        : parseOwner(raw.owner),
  };
}

/** Null: nothing is sold yet. */
export function parseMarkupPercent(markup: unknown): number | null {
  if (markup === null) return null;
  if (
    typeof markup !== "number" ||
    !Number.isInteger(markup) ||
    markup < 0 ||
    markup > MAX_MARKUP_PERCENT
  ) {
    throw new UserError(
      `The markup must be a whole number from 0 to ${MAX_MARKUP_PERCENT}`,
    );
  }
  return markup;
}

/** Body: `{ markupPercent: 20 | null, endings: ["com"] }`. */
export function parseDomainSettingsInDto(body: unknown): DomainSettingsInDto {
  const raw = asRecord(body);
  const markup = parseMarkupPercent(raw.markupPercent);
  if (!Array.isArray(raw.endings)) throw new UserError("Choose the endings");
  const endings = [
    ...new Set(
      raw.endings.map((value) => {
        const ending =
          typeof value === "string" ? normalizeEnding(value) : null;
        if (!ending) throw new UserError(`"${String(value)}" is not an ending`);
        return ending;
      }),
    ),
  ];
  if (endings.length === 0 || endings.length > MAX_ENDINGS) {
    throw new UserError(`Choose 1 to ${MAX_ENDINGS} endings`);
  }
  return { markupPercent: markup, endings };
}

/** Body: `{ expiresAt: "2027-12-25", costIdr }`. */
export function parseDomainBoughtInDto(
  body: unknown,
  now: Date = new Date(),
): DomainBoughtInDto {
  const raw = asRecord(body);
  const text = typeof raw.expiresAt === "string" ? raw.expiresAt : "";
  const expiresAt = new Date(`${text.slice(0, 10)}T00:00:00.000Z`);
  const latest = new Date(now);
  latest.setUTCFullYear(latest.getUTCFullYear() + MAX_YEARS + 1);
  if (Number.isNaN(expiresAt.getTime())) {
    throw new UserError("Enter the expiry date");
  }
  if (expiresAt <= now || expiresAt > latest) {
    throw new UserError("The expiry date must be in the future");
  }
  const cost = raw.costIdr;
  if (
    typeof cost !== "number" ||
    !Number.isInteger(cost) ||
    cost < 0 ||
    cost > MAX_PRICE_IDR
  ) {
    throw new UserError("Enter what it cost, in whole rupiah");
  }
  return { expiresAt, costIdr: cost };
}

/** Body: `{ manualPriceIdr: 250000 | null }`. */
export function parseManualPrice(body: unknown): number | null {
  const value = asRecord(body).manualPriceIdr;
  if (value === null) return null;
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < MIN_PRICE_IDR ||
    value > MAX_PRICE_IDR
  ) {
    throw new UserError(
      `The price must be at least Rp ${MIN_PRICE_IDR}, in whole rupiah`,
    );
  }
  return value;
}

export function parseDomainGroup(value: unknown): DomainGroup {
  return (DOMAIN_GROUPS as readonly unknown[]).includes(value)
    ? (value as DomainGroup)
    : "all";
}

export function parseSearchText(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, 100) : "";
}
