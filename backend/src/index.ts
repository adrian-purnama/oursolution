import http from "http";
import cors from "cors";
import helmet from "helmet";
import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { ApiResponseDto } from "./dto/apiResponse.dto";
import { connectDatabase } from "./database/database";
import { env } from "./environment/env";
import { appConfigService } from "./modules/appConfig/appConfig.service";
import { logger } from "./logger/logger";
import adminRoutes from "./modules/admin/admin.route";
import appConfigRoutes from "./modules/appConfig/appConfig.route";
import authRoutes from "./modules/auth/auth.route";
import customAppRoutes from "./modules/customApp/customApp.route";
import { startCustomAppSweep } from "./modules/customApp/customApp.scheduler";
import basketRoutes from "./modules/basket/basket.route";
import domainRoutes from "./modules/domain/domain.route";
import { startDomainSweeps } from "./modules/domain/domain.scheduler";
import emailRoutes from "./modules/email/email.route";
import { startEmailSweep } from "./modules/email/email.scheduler";
import deploymentRoutes from "./modules/deployment/deployment.route";
import { startLapsedSubscriptionSweep } from "./modules/deployment/deployment.scheduler";
import { deploymentService } from "./modules/deployment/deployment.service";
import mediaRoutes from "./modules/media/media.route";
import templateDemoRoutes from "./modules/templateDemo/templateDemo.route";
import { DEMO_PATH } from "./modules/templateDemo/templateDemo.service";
import { NotificationModel } from "./models/notification/notification.model";
import notificationRoutes from "./modules/notification/notification.route";
import paymentRoutes from "./modules/payment/payment.route";
import {
  migrateAmountFieldNames,
  migrateLegacyPayments,
  startPaymentSweep,
} from "./modules/payment/payment.scheduler";
import productRoutes from "./modules/product/product.route";
import quotationRoutes from "./modules/quotation/quotation.route";
import redeemRoutes from "./modules/redeemCode/redeemCode.route";
import { productService } from "./modules/product/product.service";
import { startExpiryReminderSweep } from "./modules/userProduct/expiryReminder.scheduler";
import { startAutoRenewalSweep } from "./modules/autoRenewal/autoRenewal.scheduler";
import ticketRoutes from "./modules/ticket/ticket.route";
import userProductRoutes from "./modules/userProduct/userProduct.route";
import { startWebsitePluginSweep } from "./modules/websitePlugin/websitePlugin.scheduler";
import autoRenewalRoutes from "./modules/autoRenewal/autoRenewal.route";

function createApp(): Express {
  const app = express();
  app.set("trust proxy", 1);

  app.disable("x-powered-by");
  app.use(
    helmet({
      // The frontend lives on another origin and loads /media images from here.
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(
    cors({
      origin: env.frontendUrl,
    }),
  );

  app.get("/health", (_req, res) => {
    res.json({
      success: true,
      message: "Server is healthy",
      data: { build: env.build },
    } satisfies ApiResponseDto<{ build: string }>);
  });

  app.use("/auth", authRoutes);
  app.use("/admin", adminRoutes);
  app.use("/app-config", appConfigRoutes);
  app.use("/media", mediaRoutes);
  app.use(DEMO_PATH, templateDemoRoutes);
  app.use("/products", productRoutes);
  app.use("/payments", paymentRoutes);
  app.use("/quotations", quotationRoutes);
  app.use("/me/basket", basketRoutes);
  app.use("/me/deployments", deploymentRoutes);
  app.use("/me/custom-apps", customAppRoutes);
  app.use("/me/domains", domainRoutes);
  app.use("/me/email", emailRoutes);
  app.use("/me/redeem", redeemRoutes);
  app.use("/tickets", ticketRoutes);
  app.use("/me/auto-renewals", autoRenewalRoutes);
  app.use("/me", userProductRoutes);
  app.use("/notifications", notificationRoutes);

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      message: "Route not found",
      data: null,
    } satisfies ApiResponseDto);
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    logger.error(
      err instanceof Error ? err.message : "Unhandled server error",
      "index",
      "createApp",
    );

    res.status(500).json({
      success: false,
      message: "Internal server error",
      data: null,
    } satisfies ApiResponseDto);
  });

  return app;
}

async function bootstrap() {
  await connectDatabase(env.mongodbUrl, env.build);

  const app = createApp();
  await appConfigService.init();
  // List, unread and 90-day expiry indexes for notifications.
  await NotificationModel.init();
  // Runs cut short by a restart cannot resume; mark them failed.
  await productService.migrateLegacyDomains();
  await productService.migrateLegacyImages();
  await deploymentService.recoverInterruptedRuns();
  // Services whose subscription ended are turned off by themselves.
  startLapsedSubscriptionSweep();
  // So are customers' own Dokploy projects that are not paid.
  startCustomAppSweep();
  // Owners hear a few days before a subscription ends, unless it renews.
  startExpiryReminderSweep();
  // Older one-product payments get an invoice; pending ones are checked.
  await migrateLegacyPayments();
  // Amounts stored as amountIdr / unitPriceIdr become amount / unitPrice.
  await migrateAmountFieldNames();
  startPaymentSweep();
  // Auto-renewals charge the saved card a few days before time runs out.
  startAutoRenewalSweep();
  // Websites that missed a plugin change (off, or not answering) get it.
  startWebsitePluginSweep();
  // Customers' domains: moves websites to them, and yearly renewals.
  startDomainSweeps();
  startEmailSweep();

  const httpServer = http.createServer(app);

  httpServer.listen(env.port, () => {
    logger.info(
      `Server running at http://localhost:${env.port} (${env.build})`,
      "index",
      "bootstrap",
    );
  });
}

bootstrap().catch((err) => {
  logger.error(
    err instanceof Error ? err.message : String(err),
    "index",
    "bootstrap",
  );
  process.exit(1);
});
