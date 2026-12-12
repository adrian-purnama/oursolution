import { Router } from "express";
import { requireUser } from "../../middleware/requireUser";
import { AutoRenewalController } from "./autoRenewal.controller";

const router = Router();
const autoRenewalController = new AutoRenewalController();

// The signed-in user's own, mounted at /me/auto-renewals. Admin ones live
// under /admin.
router.use(requireUser);

router.get("/", autoRenewalController.listOwn);
router.delete("/card", autoRenewalController.removeCard);
router.patch("/:productId", autoRenewalController.setOwn);

export default router;
