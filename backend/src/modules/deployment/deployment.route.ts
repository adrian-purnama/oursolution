import { Router } from "express";
import { deploymentRateLimit, otpRateLimit } from "../../middleware/rateLimit";
import { requireUser } from "../../middleware/requireUser";
import { DeploymentController } from "./deployment.controller";

const router = Router();
const deploymentController = new DeploymentController("customer");

// The signed-in user's own deployments. Admin access lives under /admin.
router.use(requireUser);

router.get("/", deploymentController.list);
// The website wizard's website: an unfinished one, or a new draft.
router.post(
  "/websites",
  deploymentRateLimit,
  deploymentController.startWebsite,
);
router.get("/:productId", deploymentController.get);
router.put(
  "/:productId/values",
  deploymentRateLimit,
  deploymentController.updateValues,
);
router.post(
  "/:productId/actions",
  deploymentRateLimit,
  deploymentController.start,
);
router.get("/:productId/website-status", deploymentController.websiteStatus);
// What was paid for a website, with its template.
router.get(
  "/:productId/website-invoices",
  deploymentController.websiteInvoices,
);
router.post(
  "/:productId/website-invitation",
  // Sends email, so as tight as one-time codes.
  otpRateLimit,
  deploymentController.sendWebsiteInvitation,
);
router.post(
  "/:productId/website-password-link",
  // Mints a credential, so as tight as one-time codes.
  otpRateLimit,
  deploymentController.websitePasswordLink,
);
router.post(
  "/:productId/website-password-reset",
  // Mints a credential, so as tight as one-time codes.
  otpRateLimit,
  deploymentController.websitePasswordReset,
);
// The template a new website starts with.
router.put(
  "/:productId/template",
  deploymentRateLimit,
  deploymentController.setTemplate,
);
// An owned template on a running website.
router.post(
  "/:productId/template-uses",
  deploymentRateLimit,
  deploymentController.useTemplate,
);
// A website still being set up, and its unpaid invoices.
router.delete(
  "/:productId/draft",
  deploymentRateLimit,
  deploymentController.cancelWebsiteDraft,
);
router.post(
  "/:productId/commands/:commandId",
  deploymentRateLimit,
  deploymentController.runCommand,
);

export default router;
