import { Types } from "mongoose";

/**
 * A subdomain a customer chose for a website: "kopisenja" of
 * kopisenja.<DEPLOY_DOMAIN>. One record per name, so two customers can
 * never have the same one. Default addresses (web-<site>) need none.
 */
export interface WebsiteAddressInterface {
  name: string;
  userId: Types.ObjectId;
  deploymentId: Types.ObjectId;
  /**
   * Null while the website uses it. After it changed to another address,
   * until when only this customer can take it again.
   */
  heldUntil: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}
