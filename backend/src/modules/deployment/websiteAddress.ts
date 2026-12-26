import type { Types } from "mongoose";
import { env } from "../../environment/env";
import { logger } from "../../logger/logger";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import { ProductModel } from "../../models/product/product.model";
import type { WebsiteAddressInterface } from "../../models/websiteAddress/websiteAddress.interface";
import { WebsiteAddressModel } from "../../models/websiteAddress/websiteAddress.model";
import { UserError } from "../../utils/userError";
import {
  ADDRESS_HOLD_MS,
  addressProblem,
  matchesSubdomain,
  type AddressProblem,
} from "../../utils/websiteAddress";
import { cloudflareService } from "../cloudflare/cloudflare.service";

const SOURCE = "modules/deployment/websiteAddress.ts";

/** Whose website is asking for a name. */
export interface AddressOwner {
  userId: Types.ObjectId;
  deploymentId: Types.ObjectId;
}

/** What each problem is called in a refusal. */
export const ADDRESS_PROBLEM_MESSAGES: Record<AddressProblem, string> = {
  tooShort: "That address is too short",
  tooLong: "That address is too long",
  invalid:
    "An address uses only letters, digits and -, and starts and ends with a letter or digit",
  reserved: "That address is reserved. Choose another one",
  taken: "That address is already taken. Choose another one",
};

function takenError(): UserError {
  return new UserError(ADDRESS_PROBLEM_MESSAGES.taken, 409);
}

/** Records of `name` this website may take: its own, or let go. */
function takeable({ userId, deploymentId }: AddressOwner, now: Date) {
  return [
    { deploymentId },
    { userId, heldUntil: { $ne: null } },
    { heldUntil: { $ne: null, $lte: now } },
  ];
}

/** Every subdomain template of every product, deleted ones included. */
async function subdomainTemplates(): Promise<string[]> {
  const products = await ProductModel.find({ deployment: { $ne: null } })
    .select("deployment.domains variants")
    .exec();
  return products.flatMap((product) => [
    ...(product.deployment?.domains ?? []).map((domain) => domain.subdomain),
    ...(product.variants ?? []).flatMap((variant) =>
      (variant.deployment?.domains ?? []).map((domain) => domain.subdomain),
    ),
  ]);
}

/**
 * Why a website cannot have `name` as its address, or null when it can.
 * Cheap checks first; Cloudflare is asked last, for hosts made by hand.
 */
export async function addressBlocker(
  name: string,
  owner: AddressOwner,
  now: Date = new Date(),
): Promise<AddressProblem | null> {
  const problem = addressProblem(name);
  if (problem) return problem;

  const templates = await subdomainTemplates();
  if (templates.some((template) => matchesSubdomain(template, name))) {
    return "reserved";
  }

  const record = await WebsiteAddressModel.findOne({ name }).exec();
  if (record) {
    const free = await WebsiteAddressModel.exists({
      name,
      $or: takeable(owner, now),
    });
    if (!free) return "taken";
  }

  if (!env.deployDomain) return null;
  const host = `${name}.${env.deployDomain}`;
  const [own, other] = await Promise.all([
    DeploymentModel.exists({ _id: owner.deploymentId, routedHosts: host }),
    DeploymentModel.exists({
      _id: { $ne: owner.deploymentId },
      routedHosts: host,
    }),
  ]);
  if (other) return "taken";
  if (own || !cloudflareService.configured) return null;
  try {
    return (await cloudflareService.isHostInUse(host)) ? "taken" : null;
  } catch (error) {
    logger.warn(
      `Could not check ${host} in Cloudflare: ${error instanceof Error ? error.message : String(error)}`,
      SOURCE,
      "addressBlocker",
    );
    throw new UserError(
      "We can't check addresses right now. Try again in a minute",
      503,
    );
  }
}

/**
 * Takes `name` for a website, at once or not at all: of two customers
 * asking at the same time, one gets it. Returns how to give it back.
 */
export async function claimAddress(
  name: string,
  owner: AddressOwner,
  now: Date = new Date(),
): Promise<() => Promise<void>> {
  let before: WebsiteAddressInterface | null;
  try {
    before = await WebsiteAddressModel.findOneAndUpdate(
      { name, $or: takeable(owner, now) },
      { $set: { ...owner, heldUntil: null } },
      { upsert: true, new: false },
    )
      .lean<WebsiteAddressInterface>()
      .exec();
  } catch (error) {
    // Someone else's record of this name: the upsert may not make another.
    if ((error as { code?: unknown }).code === 11000) throw takenError();
    throw error;
  }
  const mine = { name, deploymentId: owner.deploymentId };
  return async () => {
    if (before) {
      const { userId, deploymentId, heldUntil } = before;
      await WebsiteAddressModel.updateOne(mine, {
        $set: { userId, deploymentId, heldUntil },
      }).exec();
    } else {
      await WebsiteAddressModel.deleteOne(mine).exec();
    }
  };
}

/**
 * Lets go of an address a website no longer uses. One that was live is held
 * for its customer first, so nobody else gets its visitors right away.
 */
export async function releaseAddress(
  name: string,
  deploymentId: Types.ObjectId,
  wasLive: boolean,
  now: Date = new Date(),
): Promise<void> {
  if (wasLive) {
    await WebsiteAddressModel.updateOne(
      { name, deploymentId },
      { $set: { heldUntil: new Date(now.getTime() + ADDRESS_HOLD_MS) } },
    ).exec();
  } else {
    await WebsiteAddressModel.deleteOne({ name, deploymentId }).exec();
  }
}

/** Frees every address of a website draft that was deleted. */
export async function freeAddressesOf(
  deploymentId: Types.ObjectId,
): Promise<void> {
  await WebsiteAddressModel.deleteMany({ deploymentId }).exec();
}
