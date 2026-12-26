import { Router } from "express";
import { WebsiteTemplateController } from "../websiteTemplate/websiteTemplate.controller";
import { ProductController } from "./product.controller";

const router = Router();
const productController = new ProductController();
const websiteTemplateController = new WebsiteTemplateController();

// Public. Product management lives under /admin.
router.get("/pricing", productController.listPricing);
router.get("/pricing/:id", productController.getPricing);
router.get("/website", productController.getWebsite);
router.get("/templates", websiteTemplateController.gallery);
router.get("/demos/:slug", productController.getTemplateDemo);

export default router;
