/**
 * The customer's name and phone number, as asked when they set up a
 * website. Both are personal data: never log them.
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
