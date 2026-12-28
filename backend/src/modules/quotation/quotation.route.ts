import { Router } from "express";
import { quotationRateLimit } from "../../middleware/rateLimit";
import { requireUser } from "../../middleware/requireUser";
import { QuotationController } from "./quotation.controller";

const router = Router();
const controller = new QuotationController();

// Mounted at /quotations, for whoever has a quotation's link. Reading and
// declining need no account; accepting makes an invoice, which does.
router.get("/:token", controller.getPublic);
router.get("/:token/quotation.pdf", quotationRateLimit, controller.pdfPublic);
router.post("/:token/decline", quotationRateLimit, controller.decline);
router.post(
  "/:token/accept",
  quotationRateLimit,
  requireUser,
  controller.accept,
);

export default router;
