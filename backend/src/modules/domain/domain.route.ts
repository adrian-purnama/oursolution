import { Router } from "express";
import {
  deploymentRateLimit,
  domainSearchRateLimit,
} from "../../middleware/rateLimit";
import { requireUser } from "../../middleware/requireUser";
import { DomainController } from "./domain.controller";

const router = Router();
const domainController = new DomainController();

// Public: visitors look for a name before they have an account.
router.get("/search", domainSearchRateLimit, domainController.search);

// The signed-in user's own domains. Admin access lives under /admin.
router.use(requireUser);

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
