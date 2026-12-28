import type { HydratedDocument } from "mongoose";
import { logger } from "../../logger/logger";
import type { DeploymentInterface } from "../../models/deployment/deployment.interface";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import type { UserInterface } from "../../models/user/user.interface";
import { UserModel } from "../../models/user/user.model";
import { usernameFromEmail } from "../../utils/deployment";
import { isDuplicateKeyError } from "../../utils/duplicateKey";
import { firstFreeSlot, slotOf, type Slot } from "../../utils/slot";
import { UserError } from "../../utils/userError";
import { userProductService } from "../userProduct/userProduct.service";
import { neverTurnedOn } from "./websiteName";

const SOURCE = "modules/deployment/websiteDraft.ts";
const MAX_SUFFIX = 9999;
const MAX_ATTEMPTS = 3;

/**
 * The user's USERNAME, fixed at first use. When another user already has
 * the one from their email, a number is added: jo, jo2, jo3…
 */
export async function ensureUsername(
  user: HydratedDocument<UserInterface>,
): Promise<string> {
  if (user.deployUsername) return user.deployUsername;
  const base = usernameFromEmail(user.email);
  for (let suffix = 1; suffix <= MAX_SUFFIX; suffix++) {
    const candidate = suffix === 1 ? base : `${base}${suffix}`;
    try {
      const updated = await UserModel.findOneAndUpdate(
        { _id: user._id, deployUsername: { $exists: false } },
        { $set: { deployUsername: candidate } },
        { new: true },
      ).exec();
      const username = updated?.deployUsername;
      if (username) {
        user.deployUsername = username;
        return username;
      }
      // Set meanwhile by another request.
      const fresh = await UserModel.findById(user._id).exec();
      if (fresh?.deployUsername) return fresh.deployUsername;
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
    }
  }
  throw new Error(`No free username left for ${user.email}`);
}

/**
 * The website a user is setting up: their unfinished one (never turned on,
 * paid or not) when they have one, else a new draft in their lowest free
 * slot. Also fixes the user's USERNAME now, so the website's name and
 * address never change once shown. Knows nothing of payments, so the
 * payment service can use it.
 */
export async function reserveWebsite(
  userId: string,
  productId: string,
): Promise<Slot> {
  const user = await UserModel.findById(userId).exec();
  if (!user) throw new UserError("User not found", 404);
  await ensureUsername(user);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const [records, timedSlots] = await Promise.all([
      DeploymentModel.find({ userId, productId }).exec(),
      userProductService.slotsWithPeriods(userId, productId),
    ]);
    const unfinished = await unfinishedSlots(records);
    if (unfinished.length > 0) return Math.min(...unfinished);

    const used = records.map((record) => slotOf(record.slot));
    // Paid time with no website to it: bought before websites had numbers,
    // or an invoice paid late after its draft was cancelled.
    const orphans = timedSlots.filter((slot) => !used.includes(slot));
    const slot =
      orphans.length > 0
        ? Math.min(...orphans)
        : firstFreeSlot([...used, ...timedSlots]);
    if (slot === null) {
      throw new UserError("You have as many websites as one account can", 409);
    }
    try {
      await DeploymentModel.create({ userId, productId, slot });
      logger.info(
        `Website draft ${slot} made for user ${userId}`,
        SOURCE,
        "reserveWebsite",
      );
      return slot;
    } catch (error) {
      // Two at once: the other one took that slot. Look again.
      if (!isDuplicateKeyError(error)) throw error;
    }
  }
  throw new UserError("Try again in a moment", 409);
}

async function unfinishedSlots(
  records: HydratedDocument<DeploymentInterface>[],
): Promise<Slot[]> {
  const unfinished = await Promise.all(records.map(neverTurnedOn));
  return records
    .filter((_record, index) => unfinished[index])
    .map((record) => slotOf(record.slot));
}
