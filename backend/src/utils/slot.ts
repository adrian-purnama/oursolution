/**
 * Which of a user's copies of one product a record belongs to: 0 is the
 * first. Only website products have more than one; every other product
 * keeps slot 0, so a user has at most one of it. Records saved before
 * slots existed have none and are slot 0.
 */
export type Slot = number;

export const FIRST_SLOT: Slot = 0;

/** Most copies of one product a user can have. */
export const MAX_SLOTS = 100;

/** A stored slot, missing on older records. */
export function slotOf(value: number | null | undefined): Slot {
  return value ?? FIRST_SLOT;
}

/** Matches one slot in a query; slot 0 also matches records without one. */
export function slotFilter(
  slot: Slot,
): { slot: Slot } | { slot: { $in: (Slot | null)[] } } {
  return slot === FIRST_SLOT ? { slot: { $in: [FIRST_SLOT, null] } } : { slot };
}

/**
 * A slot from a request: missing is the first, anything else must be a
 * whole number in range. Throws a plain Error the controller turns into 400.
 */
export function parseSlot(raw: unknown): Slot {
  if (raw === undefined || raw === null || raw === "") return FIRST_SLOT;
  const value = typeof raw === "string" ? Number(raw) : raw;
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0 ||
    value >= MAX_SLOTS
  ) {
    throw new Error("Unknown website");
  }
  return value;
}

/**
 * The website's own part of its name and address: the username for the
 * first, then "jo-2", "jo-3"… Usernames are only letters and digits, so
 * this never matches another user's.
 */
export function siteNameOf(username: string, slot: Slot): string {
  return slot === FIRST_SLOT ? username : `${username}-${slot + 1}`;
}

/** The subdomain a website has until its customer chooses one. */
export function defaultAddressOf(siteName: string): string {
  return `web-${siteName}`;
}

/** The lowest slot not in use, or null when every one is. */
export function firstFreeSlot(used: Iterable<number>): Slot | null {
  const taken = new Set(used);
  for (let slot = FIRST_SLOT; slot < MAX_SLOTS; slot++) {
    if (!taken.has(slot)) return slot;
  }
  return null;
}
