import { Router } from "express";
import {
  deploymentRateLimit,
  domainSearchRateLimit,
} from "../../middleware/rateLimit";
import { requireUser } from "../../middleware/requireUser";
import { DomainController } from "./domain.controller";

const router = Router();
const domainController = new DomainController();

// The signed-in user's own domains. Admin access lives under /admin.
router.use(requireUser);

router.get("/search", domainSearchRateLimit, domainController.search);
router.get("/website/:productId", domainController.forWebsite);
router.put("/website/:productId", deploymentRateLimit, domainController.choose);
router.delete(
  "/website/:productId",
  deploymentRateLimit,
  domainController.unchoose,
);
router.post(
  "/:id/renewal-payment",
  deploymentRateLimit,
  domainController.renewalPayment,
);

export default router;
