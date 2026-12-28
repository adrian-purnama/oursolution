import { Router } from "express";
import { requireAdmin } from "../../middleware/requireAdmin";
import { requireUser } from "../../middleware/requireUser";
import {
  uploadSingleFile,
  uploadSingleImage,
} from "../../middleware/uploadImage";
import { MAX_TEMPLATE_FILE_BYTES } from "../../models/product/product.interface";
import { MAX_PLUGIN_FILE_BYTES } from "../../models/websitePlugin/websitePlugin.interface";
import { AutoRenewalController } from "../autoRenewal/autoRenewal.controller";
import { BroadcastController } from "../broadcast/broadcast.controller";
import { CustomAppController } from "../customApp/customApp.controller";
import { DeploymentController } from "../deployment/deployment.controller";
import { DomainAdminController } from "../domain/domain.controller";
import { DokployController } from "../dokploy/dokploy.controller";
import { EmailAdminController } from "../email/emailAdmin.controller";
import { PaymentController } from "../payment/payment.controller";
import { ProductController } from "../product/product.controller";
import { PurchaseController } from "../purchase/purchase.controller";
import { QuotationController } from "../quotation/quotation.controller";
import { RedeemCodeController } from "../redeemCode/redeemCode.controller";
import { TemplateCategoryController } from "../templateCategory/templateCategory.controller";
import { TicketController } from "../ticket/ticket.controller";
import { UserProductController } from "../userProduct/userProduct.controller";
import { WebsitePluginController } from "../websitePlugin/websitePlugin.controller";
import { MAX_TICKET_IMAGE_BYTES } from "../../utils/ticketImage";
import { AdminController } from "./admin.controller";

const router = Router();
const adminController = new AdminController();
const productController = new ProductController();
const dokployController = new DokployController();
const deploymentController = new DeploymentController("admin");
const userProductController = new UserProductController();
const purchaseController = new PurchaseController();
const paymentController = new PaymentController();
const quotationController = new QuotationController();
const ticketController = new TicketController();
const redeemCodeController = new RedeemCodeController();
const broadcastController = new BroadcastController();
const autoRenewalController = new AutoRenewalController();
const customAppController = new CustomAppController();
const templateCategoryController = new TemplateCategoryController();
const websitePluginController = new WebsitePluginController("admin");
const domainController = new DomainAdminController();
const mailController = new EmailAdminController();
const uploadPlugin = uploadSingleFile("file", MAX_PLUGIN_FILE_BYTES, "The ZIP");

// Everything under /admin is admin-only.
router.use(requireUser, requireAdmin);

router.get("/app-config", adminController.getAppConfig);
router.patch("/app-config", adminController.updateAppConfig);
router.post(
  "/app-logo",
  uploadSingleImage("file"),
  adminController.updateAppLogo,
);

router.get("/users", adminController.searchUsers);
router.post("/users", adminController.createUser);
router.get("/users/:id", adminController.getUser);
router.patch("/users/:id", adminController.updateUser);

router.get("/products", productController.list);
router.post("/products", productController.create);
router.post("/products/deployment/check", productController.checkDeployment);
router.get("/products/:id", productController.get);
router.patch("/products/:id", productController.update);
router.post(
  "/products/:id/images",
  uploadSingleImage("file"),
  productController.addImage,
);
router.post(
  "/products/:id/template-file",
  uploadSingleFile("file", MAX_TEMPLATE_FILE_BYTES, "The ZIP"),
  productController.setTemplateFile,
);
router.get("/products/:id/template-file", productController.getTemplateFile);
router.post(
  "/products/:id/template-demo",
  productController.rebuildTemplateDemo,
);
router.put("/products/:id/images/order", productController.reorderImages);
router.delete("/products/:id/images/:imageId", productController.removeImage);
router.delete("/products/:id", productController.remove);
router.post("/products/:id/restore", productController.restore);
router.delete("/products/:id/permanent", productController.removePermanently);

router.get("/template-categories", templateCategoryController.list);
router.post("/template-categories", templateCategoryController.create);
router.patch("/template-categories/:id", templateCategoryController.update);
router.delete("/template-categories/:id", templateCategoryController.remove);

router.get("/plugins", websitePluginController.list);
router.post("/plugins", uploadPlugin, websitePluginController.upload);
router.post("/plugins/check", uploadPlugin, websitePluginController.check);
router.patch("/plugins/:id", websitePluginController.update);
router.delete("/plugins/:id", websitePluginController.remove);
router.post("/plugins/:id/roll-out", websitePluginController.rollOut);
router.post(
  "/plugins/:id/image",
  uploadSingleImage("file"),
  websitePluginController.setImage,
);
router.delete("/plugins/:id/image", websitePluginController.removeImage);

router.get("/dokploy/projects", dokployController.listProjects);
router.get("/dokploy/projects/:projectId", dokployController.getProject);

router.get("/custom-apps", customAppController.listAll);
router.post("/custom-apps", customAppController.create);
router.put("/custom-apps/:id", customAppController.update);
router.delete("/custom-apps/:id", customAppController.remove);

router.get("/users/:id/plan", userProductController.getPlan);
router.post("/users/:id/plan/override", userProductController.overrideNow);
router.post("/users/:id/plan/schedule", userProductController.scheduleNext);
router.post(
  "/users/:id/plan/products/:productId/end",
  userProductController.endNow,
);
router.delete(
  "/users/:id/plan/periods/:periodId",
  userProductController.deletePeriod,
);

router.get("/deployments", deploymentController.listAll);
router.post("/deployments/sync", deploymentController.syncAll);
router.post("/deployments/bulk", deploymentController.bulk);
router.get("/users/:id/deployments", deploymentController.list);
router.get("/users/:id/deployments/:productId", deploymentController.get);
router.put(
  "/users/:id/deployments/:productId/values",
  deploymentController.updateValues,
);
router.put(
  "/users/:id/deployments/:productId/overrides",
  deploymentController.updateOverrides,
);
router.post(
  "/users/:id/deployments/:productId/actions",
  deploymentController.start,
);
router.post(
  "/users/:id/deployments/:productId/commands/:commandId",
  deploymentController.runCommand,
);
router.get(
  "/users/:id/deployments/:productId/address-check",
  deploymentController.checkAddress,
);
router.put(
  "/users/:id/deployments/:productId/address",
  deploymentController.changeAddress,
);
router.post(
  "/users/:id/deployments/:productId/website-owner-link",
  deploymentController.websiteOwnerLink,
);

// The plugins on one website, asked of the website itself.
const sitePlugins = "/users/:id/deployments/:productId/plugins";
router.get(sitePlugins, websitePluginController.onSite);
router.post(sitePlugins, websitePluginController.install);
router.patch(`${sitePlugins}/:key`, websitePluginController.setEnabled);
router.delete(`${sitePlugins}/:key`, websitePluginController.uninstall);
router.put(`${sitePlugins}/:key/assigned`, websitePluginController.assign);
router.get(`${sitePlugins}/:key/settings`, websitePluginController.settings);
router.put(
  `${sitePlugins}/:key/settings`,
  websitePluginController.saveSettings,
);

// Domain names: what the team has to do, and what they sell for.
router.get("/domains", domainController.list);
router.get("/domains/settings", domainController.settings);
router.put("/domains/settings", domainController.saveSettings);
router.get("/domains/prices", domainController.listPrices);
router.post("/domains/prices", domainController.checkPrice);
router.patch("/domains/prices/:id", domainController.setPrice);
router.post("/domains/prices/:id/refresh", domainController.refreshPrice);
router.delete("/domains/prices/:id", domainController.removePrice);
router.put("/domains/:id/name", domainController.changeName);
router.put("/domains/:id/purchase", domainController.saveBought);
router.post("/domains/:id/renewed", domainController.saveRenewed);
router.post("/domains/:id/cloudflare", domainController.retryCloudflare);
router.post("/domains/:id/activate", domainController.activate);
router.post("/domains/:id/cancel", domainController.cancelOrder);

// Customers' email: prices, and every domain with its mailboxes.
const mailbox = "/mail/:id/mailboxes/:localPart";
router.get("/mail", mailController.list);
router.get("/mail/settings", mailController.settings);
router.put("/mail/settings", mailController.saveSettings);
router.get("/mail/:id", mailController.get);
router.post("/mail/:id/check", mailController.check);
router.put("/mail/:id/paused", mailController.setPaused);
router.put("/mail/:id/plan", mailController.setPlan);
router.put("/mail/:id/paid-until", mailController.setPaidUntil);
router.get("/mail/:id/mailboxes", mailController.mailboxes);
router.post("/mail/:id/mailboxes", mailController.createMailbox);
router.patch(mailbox, mailController.updateMailbox);
router.delete(mailbox, mailController.removeMailbox);
router.post(`${mailbox}/reset-password`, mailController.resetPassword);

router.get("/tickets", ticketController.listAll);
router.get("/tickets/:id", ticketController.getAny);
router.post(
  "/tickets/:id/messages",
  uploadSingleImage("image", MAX_TICKET_IMAGE_BYTES),
  ticketController.addAdminMessage,
);
router.patch("/tickets/:id/status", ticketController.setStatus);
router.post("/tickets/:id/close", ticketController.close);

router.get("/users/:id/purchases", purchaseController.list);
router.post("/users/:id/purchases", purchaseController.grant);
router.delete("/users/:id/purchases/:purchaseId", purchaseController.revoke);

router.get("/users/:id/payments", paymentController.listForUser);
router.post("/users/:id/payments", paymentController.createForUser);
router.get("/users/:id/billing-region", paymentController.getUserRegion);
router.put("/users/:id/billing-region", paymentController.setUserRegion);
router.get("/users/:id/auto-renewals", autoRenewalController.listForUser);
router.get("/auto-renewals", autoRenewalController.listAll);
router.post("/auto-renewals/:renewalId/off", autoRenewalController.turnOff);
router.post("/auto-renewals/:renewalId/retry", autoRenewalController.retry);
router.get("/payments", paymentController.listAll);
router.get("/payments/:paymentId", paymentController.getAny);
router.post("/payments/:paymentId/settle", paymentController.settleAny);
router.get("/payments/:paymentId/invoice.pdf", paymentController.invoiceAny);

router.get("/quotations", quotationController.list);
router.post("/quotations", quotationController.create);
router.get("/quotations/:id", quotationController.get);
router.put("/quotations/:id", quotationController.update);
router.delete("/quotations/:id", quotationController.remove);
router.post("/quotations/:id/send", quotationController.send);
router.post("/quotations/:id/accept", quotationController.acceptFor);
router.post("/quotations/:id/duplicate", quotationController.duplicate);
router.get("/quotations/:id/quotation.pdf", quotationController.pdf);

router.get("/redeem-codes", redeemCodeController.list);
router.post("/redeem-codes", redeemCodeController.create);
router.delete("/redeem-codes/:id", redeemCodeController.remove);

router.get("/broadcasts", broadcastController.list);
router.post("/broadcasts", broadcastController.send);
router.post("/broadcasts/audience", broadcastController.preview);

export default router;
