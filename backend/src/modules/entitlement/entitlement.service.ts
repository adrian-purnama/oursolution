import { FIRST_SLOT, type Slot } from "../../utils/slot";
import { userProductService } from "../userProduct/userProduct.service";

/** What a user is allowed to do with a product right now. */
export class EntitlementService {
  /**
   * A subscription's service may be deployed, turned on, restarted or
   * redeployed only while the subscription runs: for a website, while that
   * website (`slot`) has time. Turning off is always allowed.
   */
  async canRunService(
    userId: string,
    productId: string,
    now: Date = new Date(),
    slot: Slot = FIRST_SLOT,
  ): Promise<boolean> {
    return userProductService.hasActiveProduct(userId, productId, now, slot);
  }
}

export const entitlementService = new EntitlementService();
