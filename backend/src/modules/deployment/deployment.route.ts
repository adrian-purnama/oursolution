import { Router } from "express";
import {
  addressCheckRateLimit,
  deploymentRateLimit,
  otpRateLimit,
} from "../../middleware/rateLimit";
import { requireUser } from "../../middleware/requireUser";
import { WebsitePluginController } from "../websitePlugin/websitePlugin.controller";
import { DeploymentController } from "./deployment.controller";

const router = Router();
const deploymentController = new DeploymentController("customer");
const websitePluginController = new WebsitePluginController("customer");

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
// The subdomain the customer chooses for a website.
router.get(
  "/:productId/address-check",
  addressCheckRateLimit,
  deploymentController.checkAddress,
);
router.put(
  "/:productId/address",
  deploymentRateLimit,
  deploymentController.changeAddress,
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
// Plugins from our catalog on a running website.
router.get("/:productId/plugins", websitePluginController.onSite);
router.post(
  "/:productId/plugins",
  deploymentRateLimit,
  websitePluginController.install,
);
router.patch(
  "/:productId/plugins/:key",
  deploymentRateLimit,
  websitePluginController.setEnabled,
);
router.delete(
  "/:productId/plugins/:key",
  deploymentRateLimit,
  websitePluginController.uninstall,
);
router.get(
  "/:productId/plugins/:key/settings",
  websitePluginController.settings,
);
router.put(
  "/:productId/plugins/:key/settings",
  deploymentRateLimit,
  websitePluginController.saveSettings,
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
