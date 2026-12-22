import type { NextFunction, Request, Response } from "express";
import { authenticateByToken } from "../../middleware/authenticate";
import { readBearer } from "../../middleware/requireAuth";
import { logger } from "../../logger/logger";
import type { BillingRegion } from "../../models/user/user.interface";
import { UserModel } from "../../models/user/user.model";

const logSource = "modules/payment/billingRegion.ts";

/** Indonesia's time zones; any other real one is somewhere else. */
const INDONESIAN_ZONES = /^Asia\/(Jakarta|Pontianak|Makassar|Jayapura)$/;

/**
 * Where a request comes from, or null when it cannot tell. Cloudflare's
 * CF-IPCountry header first ("XX" unknown, "T1" Tor); without it, the time
 * zone the frontend sends (X-Client-Timezone). Pure; exported for tests.
 */
export function regionHint(headers: {
  country?: string | null;
  timezone?: string | null;
}): BillingRegion | null {
  const country = headers.country?.trim().toUpperCase();
  if (
    country &&
    /^[A-Z]{2}$/.test(country) &&
    !["XX", "T1"].includes(country)
  ) {
    return country === "ID" ? "ID" : "INTL";
  }
  const zone = headers.timezone?.trim();
  if (zone && /^[A-Za-z_]+\/[A-Za-z_/+-]+$/.test(zone)) {
    return INDONESIAN_ZONES.test(zone) ? "ID" : "INTL";
  }
  return null;
}

export function regionHintOf(req: Request): BillingRegion | null {
  return regionHint({
    country: req.header("cf-ipcountry"),
    timezone: req.header("x-client-timezone"),
  });
}

/**
 * The region a request is priced in. A signed-in user keeps the region on
 * their account; anyone else is placed by where the request comes from,
 * Indonesia when unknown.
 */
export async function regionForRequest(req: Request): Promise<BillingRegion> {
  return (await visitorOf(req)).region;
}

/** Who asks on a public page: their account when signed in, and region. */
export async function visitorOf(
  req: Request,
): Promise<{ userId: string | null; region: BillingRegion }> {
  const hint = regionHintOf(req) ?? "ID";
  const token = readBearer(req);
  if (token) {
    try {
      const user = await authenticateByToken(token);
      return { userId: user.id as string, region: user.billingRegion ?? hint };
    } catch {
      // An expired or bad token is a visitor.
    }
  }
  return { userId: null, region: hint };
}

/**
 * After requireUser: until the region is locked (first checkout, or an
 * admin), it follows where the user is, so the basket and checkout charge
 * what the shop showed them.
 */
export async function rememberBillingRegion(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const user = req.user;
  const hint = regionHintOf(req);
  if (
    user &&
    hint &&
    !user.billingRegionLocked &&
    user.billingRegion !== hint
  ) {
    try {
      await UserModel.updateOne(
        { _id: user._id, billingRegionLocked: { $ne: true } },
        { $set: { billingRegion: hint } },
      ).exec();
      user.billingRegion = hint;
    } catch (error) {
      logger.warn(
        `Could not save the billing region of ${user.id as string}: ${error instanceof Error ? error.message : String(error)}`,
        logSource,
        "rememberBillingRegion",
      );
    }
  }
  next();
}
