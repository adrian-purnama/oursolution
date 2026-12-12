import { Router } from "express";
import { deploymentRateLimit } from "../../middleware/rateLimit";
import { requireUser } from "../../middleware/requireUser";
import { CustomAppController } from "./customApp.controller";

const router = Router();
const customAppController = new CustomAppController();

// The signed-in user's own, mounted at /me/custom-apps. Admin ones live
// under /admin.
router.use(requireUser);

router.get("/", customAppController.listOwn);
router.get("/:id", customAppController.getOwn);
router.put(
  "/:id/resources/:resourceId",
  deploymentRateLimit,
  customAppController.setResource,
);

export default router;
