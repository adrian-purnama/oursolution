import type { Types } from "mongoose";
import type { DeploymentInterface } from "../../models/deployment/deployment.interface";
import { DeploymentRunModel } from "../../models/deploymentRun/deploymentRun.model";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import { UserModel } from "../../models/user/user.model";
import { UserProductPeriodModel } from "../../models/userProductPeriod/userProductPeriod.model";
import { usernameFromEmail } from "../../utils/deployment";
import {
  defaultAddressOf,
  FIRST_SLOT,
  siteNameOf,
  slotFilter,
  type Slot,
} from "../../utils/slot";

/**
 * What one of a user's websites is called on checkouts and invoices: its
 * address, e.g. "web-jo" or the one the customer chose. Null when the user has no such
 * website: one exists once the website wizard made it (a deployment in
 * that slot), or, for the first, once it had time (bought before websites
 * had slots). Reads only models, so the payment service can use it.
 */
export async function websiteNameOf(
  userId: string,
  productId: string,
  slot: Slot,
): Promise<string | null> {
  const [record, user] = await Promise.all([
    DeploymentModel.findOne({ userId, productId, ...slotFilter(slot) })
      .select("address")
      .lean()
      .exec(),
    UserModel.findById(userId).select("email deployUsername").lean().exec(),
  ]);
  if (!user) return null;
  if (!record) {
    const hadTime =
      slot === FIRST_SLOT &&
      (await UserProductPeriodModel.exists({
        userId,
        productId,
        ...slotFilter(slot),
      }));
    if (!hadTime) return null;
  }
  return (
    record?.address ??
    defaultAddressOf(
      siteNameOf(user.deployUsername ?? usernameFromEmail(user.email), slot),
    )
  );
}

/**
 * The template a new website is to start with (null inside: blank). Null
 * when there is no such website, or it was turned on before: then it no
 * longer starts with anything.
 */
export async function newWebsiteTemplateOf(
  userId: string,
  productId: string,
  slot: Slot,
): Promise<{ templateId: string | null } | null> {
  const record = await DeploymentModel.findOne({
    userId,
    productId,
    ...slotFilter(slot),
  })
    .select("state dokploy template")
    .exec();
  if (!record || !(await neverTurnedOn(record))) return null;
  return {
    templateId: record.template ? String(record.template.productId) : null,
  };
}

/** Never turned on: no Dokploy compose and not a single run. */
export async function neverTurnedOn(
  record: Pick<DeploymentInterface, "state" | "dokploy"> & {
    _id: Types.ObjectId;
  },
): Promise<boolean> {
  if (record.dokploy || record.state !== "notDeployed") return false;
  return !(await DeploymentRunModel.exists({ deploymentId: record._id }));
}
