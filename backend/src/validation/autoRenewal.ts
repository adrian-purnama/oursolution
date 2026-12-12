import type { AutoRenewalPatchInDto } from "../dto/autoRenewal.dto";
import {
  AUTO_RENEWAL_STATUSES,
  type AutoRenewalStatus,
} from "../models/autoRenewal/autoRenewal.interface";
import { parseVariantId } from "./payment";

/** Body: `{ active?: boolean, variantId?: string | null }`. */
export function parseAutoRenewalPatchInDto(
  body: unknown,
): AutoRenewalPatchInDto {
  const raw =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const patch: AutoRenewalPatchInDto = {};
  if ("active" in raw) {
    if (typeof raw.active !== "boolean") throw new Error("active must be true or false");
    patch.active = raw.active;
  }
  if ("variantId" in raw) patch.variantId = parseVariantId(raw.variantId);
  if (Object.keys(patch).length === 0) throw new Error("Nothing to change");
  return patch;
}

/** `?status=` of the admin list; anything else is every status. */
export function parseAutoRenewalStatus(value: unknown): AutoRenewalStatus | null {
  return typeof value === "string" &&
    (AUTO_RENEWAL_STATUSES as readonly string[]).includes(value)
    ? (value as AutoRenewalStatus)
    : null;
}
