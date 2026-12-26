import type { PostalAddress } from "../models/user/user.interface";
import { UserError } from "../utils/userError";

/**
 * The customer's name, phone number and address, as asked when they set up
 * a website or buy a domain. All personal data: never log them.
 */

const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 100;
/** Control characters, line breaks included. */
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;

/** Trimmed, single spaces, 2 to 100 characters; null when not a name. */
export function normalizeFullName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (CONTROL.test(value)) return null;
  const name = value.trim().replace(/ {2,}/g, " ");
  if (name.length < MIN_NAME_LENGTH || name.length > MAX_NAME_LENGTH) {
    return null;
  }
  return name;
}

/** E.164: "+", a country code that does not start with 0, 8 to 15 digits. */
const E164 = /^\+[1-9]\d{7,14}$/;
/** Separators people type inside a number. */
const SEPARATORS = /[\s\-.()]/g;

/**
 * The number in E.164, e.g. "+6281234567890"; null when it is not one.
 * Indonesian "08…" becomes "+628…", and a "00" prefix becomes "+".
 */
export function normalizePhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  let phone = value.replace(SEPARATORS, "");
  if (phone.startsWith("00")) phone = `+${phone.slice(2)}`;
  else if (phone.startsWith("0")) phone = `+62${phone.slice(1)}`;
  return E164.test(phone) ? phone : null;
}

/** One line of text, trimmed; refused without repeating it. */
export function parseText(
  value: unknown,
  label: string,
  min: number,
  max: number,
): string {
  const text =
    typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  if (text.length < min || text.length > max || CONTROL.test(text)) {
    throw new UserError(`${label} must be ${min} to ${max} characters`);
  }
  return text;
}

/** A whole postal address: every part is needed. */
export function parsePostalAddress(value: unknown): PostalAddress {
  if (!value || typeof value !== "object") {
    throw new UserError("Enter the address");
  }
  const raw = value as Record<string, unknown>;
  const country = parseText(raw.country, "Country", 2, 2).toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) {
    throw new UserError("Country must be two letters, e.g. ID");
  }
  return {
    address: parseText(raw.address, "Address", 5, 200),
    city: parseText(raw.city, "City", 2, 100),
    province: parseText(raw.province, "Province", 2, 100),
    postalCode: parseText(raw.postalCode, "Postal code", 3, 12),
    country,
  };
}

/** Just the parts of an address, as sent to its owner. */
export function postalAddressOut({
  address,
  city,
  province,
  postalCode,
  country,
}: PostalAddress): PostalAddress {
  return { address, city, province, postalCode, country };
}
