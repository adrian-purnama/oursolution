import { Types, type HydratedDocument } from "mongoose";
import type {
  AdminCustomAppOutDto,
  CreateCustomAppInDto,
  CustomAppOutDto,
  CustomAppResourceInDto,
  UpdateCustomAppInDto,
} from "../../dto/customApp.dto";
import type { ServiceStatusOutDto } from "../../dto/deployment.dto";
import type { DokployProjectResourcesOutDto } from "../../dto/dokploy.dto";
import { logger } from "../../logger/logger";
import type {
  CustomAppInterface,
  CustomAppResource,
} from "../../models/customApp/customApp.interface";
import { CustomAppModel } from "../../models/customApp/customApp.model";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import { ProductModel } from "../../models/product/product.model";
import { UserModel } from "../../models/user/user.model";
import { UserError } from "../../utils/userError";
import { dokployService } from "../dokploy/dokploy.service";
import { notificationService } from "../notification/notification.service";
import { productService } from "../product/product.service";
import { uptimeKumaService } from "../uptimeKuma/uptimeKuma.service";
import { userProductService } from "../userProduct/userProduct.service";

const SOURCE = "modules/customApp/customApp.service.ts";
const DAY_MS = 24 * 60 * 60 * 1000;
/** The badge colour of a custom app's hidden product. */
const PRODUCT_COLOR = "#1a5c4a";

type CustomAppDoc = HydratedDocument<CustomAppInterface>;

type Deps = {
  dokploy: Pick<typeof dokployService, "projectResources" | "setResource">;
  kuma: Pick<
    typeof uptimeKumaService,
    "configured" | "ensureMonitor" | "pauseMonitor" | "deleteMonitor" | "status"
  >;
  /** Tell the owner their app was turned off for being unpaid. */
  notifyStopped(userId: string, productId: string, name: string): Promise<void>;
};

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === 11000
  );
}

/**
 * Custom apps: Dokploy projects set up by hand and given to one customer.
 * Paying works like any subscription, through a hidden product. Resources
 * are only ever started and stopped.
 */
export class CustomAppService {
  /** Resources being switched now, so two switches never cross. */
  private readonly busy = new Set<string>();
  /** The last change to each app's monitors: the next waits for it. */
  private readonly queues = new Map<string, Promise<unknown>>();

  constructor(private readonly deps: Deps) {}

  async listFor(userId: string): Promise<CustomAppOutDto[]> {
    const apps = await CustomAppModel.find({ userId })
      .sort({ createdAt: 1 })
      .exec();
    return this.toOuts(apps);
  }

  async getFor(userId: string, id: string): Promise<CustomAppOutDto> {
    return (await this.toOuts([await this.mustGet({ _id: id, userId })]))[0];
  }

  async listAll(): Promise<AdminCustomAppOutDto[]> {
    const apps = await CustomAppModel.find().sort({ createdAt: -1 }).exec();
    return this.toAdminOuts(apps);
  }

  async create(
    input: CreateCustomAppInDto,
    now: Date = new Date(),
  ): Promise<AdminCustomAppOutDto> {
    if (!(await UserModel.exists({ _id: input.userId }))) {
      throw new UserError("User not found", 404);
    }
    this.assertCheckable(input.resources);
    const project = await this.deps.dokploy.projectResources(input.projectId);
    const resources = await this.pick(project, input.resources, null);

    const product = await productService.create({
      name: input.name,
      kind: "subscription",
      color: PRODUCT_COLOR,
      pricingText: "",
      description: "",
      notices: [],
      priceIdr: input.priceIdr,
      priceUsdCents: null,
      durationDays: input.durationDays,
      deployment: null,
      variantName: "",
      variantSpecs: "",
      variants: [],
      periodPlans: [],
      accessUrl: null,
      template: null,
      showOnPricingPage: false,
    });
    try {
      const app = await CustomAppModel.create({
        userId: input.userId,
        productId: product.id,
        projectId: project.id,
        projectName: project.name,
        resources,
        enforceFrom: new Date(now.getTime() + input.graceDays * DAY_MS),
      });
      void this.syncMonitors(app.id);
      return (await this.toAdminOuts([app]))[0];
    } catch (error) {
      // Nobody can have it yet, so it goes without a trace.
      await ProductModel.deleteOne({ _id: product.id }).exec();
      this.rethrowTaken(error);
    }
  }

  async update(
    id: string,
    input: UpdateCustomAppInDto,
  ): Promise<AdminCustomAppOutDto> {
    this.assertCheckable(input.resources);
    const { projectId, productId } = await this.mustGet({ _id: id });
    const project = await this.deps.dokploy.projectResources(projectId);
    const picked = await this.pick(project, input.resources, id);
    await productService.update(String(productId), {
      name: input.name,
      priceIdr: input.priceIdr,
      durationDays: input.durationDays,
    });

    const app = await this.queued(id, async () => {
      // Read here: a sync may just have saved a new monitor.
      const current = await this.mustGet({ _id: id });
      const before = current.resources.map((item) => ({
        id: item.id,
        healthUrl: item.healthUrl ?? null,
        monitorId: item.monitorId ?? null,
        monitorPaused: item.monitorPaused ?? false,
      }));
      const resources = picked.map((resource) => {
        // The same link keeps its monitor and its history.
        const same = before.find(
          (item) =>
            item.id === resource.id && item.healthUrl === resource.healthUrl,
        );
        return same ? { ...resource, ...same } : resource;
      });
      current.set({ resources, projectName: project.name });
      try {
        await current.save();
      } catch (error) {
        this.rethrowTaken(error);
      }
      const kept = new Set(resources.map((item) => item.monitorId));
      void this.deleteMonitors(
        before
          .map((item) => item.monitorId)
          .filter((monitorId) => !kept.has(monitorId)),
      );
      return current;
    });
    void this.syncMonitors(id);
    return (await this.toAdminOuts([app]))[0];
  }

  /**
   * Unmaps the project: its resources stay in Dokploy as they are now. Not
   * while the customer still has paid time, which they would lose.
   */
  async remove(id: string): Promise<void> {
    const app = await this.mustGet({ _id: id });
    const productId = String(app.productId);
    if (await userProductService.hasLivePeriod(String(app.userId), productId)) {
      throw new UserError(
        "The customer still has paid time. Stop it on their account page first",
        409,
      );
    }
    await this.queued(id, async () => {
      const gone = await CustomAppModel.findByIdAndDelete(id).exec();
      void this.deleteMonitors(
        (gone?.resources ?? []).map((item) => item.monitorId ?? null),
      );
    });
    const product = await ProductModel.findById(productId).exec();
    if (!product) return;
    await productService.softDelete(productId);
    // Goes for good when nothing was ever billed with it.
    await productService.deletePermanently(productId).catch(() => undefined);
  }

  /** The customer turns one of their resources on or off. */
  async setResource(
    userId: string,
    id: string,
    resourceId: string,
    on: boolean,
  ): Promise<CustomAppOutDto> {
    const app = await this.mustGet({ _id: id, userId });
    const resource = app.resources.find((item) => item.id === resourceId);
    if (!resource) throw new UserError("Resource not found", 404);
    const productId = String(app.productId);

    const held = await this.holding(resource.id, async () => {
      // Checked while held, so the unpaid sweep cannot run in between.
      if (
        on &&
        !(await userProductService.hasActiveProduct(userId, productId))
      ) {
        throw new UserError("Pay for this app first, then turn it on", 402);
      }
      try {
        await this.deps.dokploy.setResource(resource.type, resource.id, on);
      } catch (error) {
        logger.error(
          `Turning ${on ? "on" : "off"} ${resource.type} ${resource.id} failed: ${messageOf(error)}`,
          SOURCE,
          "setResource",
        );
        throw new UserError(
          `Could not turn ${resource.name} ${on ? "on" : "off"}. Try again, or contact support`,
          502,
        );
      }
    });
    if (!held) {
      throw new UserError("It is already being switched. Wait a moment", 409);
    }
    logger.info(
      `User ${userId} turned ${on ? "on" : "off"} ${resource.type} ${resource.id}`,
      SOURCE,
      "setResource",
    );
    void this.syncMonitors(id);
    return (await this.toOuts([app]))[0];
  }

  /**
   * Turns off everything that is on in apps that are not paid. Runs on a
   * schedule and looks at Dokploy each time, so one started again by hand or
   * by a new deploy is turned off too. Returns how many it turned off.
   */
  async turnOffUnpaid(now: Date = new Date()): Promise<number> {
    const apps = await CustomAppModel.find().exec();
    let stopped = 0;
    for (const app of apps) {
      try {
        stopped += await this.enforce(app, now);
      } catch (error) {
        // One broken project must not keep the others on.
        logger.error(
          `Checking custom app ${app.id} failed: ${messageOf(error)}`,
          SOURCE,
          "turnOffUnpaid",
        );
      }
      // Also for paid apps: one may be switched in Dokploy itself, or Kuma
      // was away when its health check was set up.
      await this.syncMonitors(app.id);
    }
    return stopped;
  }

  private async enforce(app: CustomAppDoc, now: Date): Promise<number> {
    const userId = String(app.userId);
    const productId = String(app.productId);
    const paid = () =>
      userProductService.hasActiveProduct(userId, productId, now);
    if (await paid()) {
      if (app.stoppedAt) await this.setStopped(app, null);
      return 0;
    }
    if (app.enforceFrom > now) return 0;

    const project = await this.deps.dokploy.projectResources(app.projectId);
    let stopped = 0;
    let allOff = true;
    for (const resource of app.resources) {
      const state = project.resources.find(
        (item) => item.id === resource.id,
      )?.state;
      if (state === undefined || state === "off") continue;
      // Stopping in the middle of a deploy does not hold: next time.
      if (state === "busy") {
        allOff = false;
        continue;
      }
      try {
        const held = await this.holding(resource.id, async () => {
          // They may have paid since this sweep began.
          if (await userProductService.hasActiveProduct(userId, productId)) {
            allOff = false;
            return;
          }
          await this.deps.dokploy.setResource(
            resource.type,
            resource.id,
            false,
          );
          stopped++;
        });
        if (!held) allOff = false;
      } catch (error) {
        allOff = false;
        logger.error(
          `Turning off unpaid ${resource.type} ${resource.id} failed: ${messageOf(error)}`,
          SOURCE,
          "enforce",
        );
      }
    }
    if (stopped > 0) {
      logger.info(
        `Unpaid: turned off ${stopped} resource(s) of custom app ${app.id}`,
        SOURCE,
        "enforce",
      );
    }
    if (allOff && !app.stoppedAt) {
      await this.setStopped(app, now);
      const product = await ProductModel.findById(productId)
        .select("name")
        .lean()
        .exec();
      await this.deps
        .notifyStopped(userId, productId, product?.name ?? app.projectName)
        .catch((error: unknown) =>
          logger.error(
            `Could not tell ${userId} their app is off: ${messageOf(error)}`,
            SOURCE,
            "enforce",
          ),
        );
    }
    return stopped;
  }

  /**
   * Keeps Uptime Kuma in step: a resource that is on is checked, one that is
   * off is paused. Health checks are an extra, so a failure is only logged
   * and the next sweep tries again. Never throws.
   */
  async syncMonitors(id: string): Promise<void> {
    if (!this.deps.kuma.configured) return;
    try {
      await this.queued(id, async () => {
        const app = await CustomAppModel.findById(id).exec();
        if (!app?.resources.some((item) => item.healthUrl)) return;
        const project = await this.deps.dokploy.projectResources(app.projectId);
        for (const resource of app.resources) {
          const state = project.resources.find(
            (item) => item.id === resource.id,
          )?.state;
          if (!resource.healthUrl || state === "busy") continue;
          try {
            await this.syncMonitor(
              app,
              resource,
              resource.healthUrl,
              state === "on" || state === "failed",
            );
          } catch (error) {
            logger.warn(
              `Health check of ${resource.name} in custom app ${id} is out of step: ${messageOf(error)}`,
              SOURCE,
              "syncMonitors",
            );
          }
        }
      });
    } catch (error) {
      logger.warn(
        `Health checks of custom app ${id} are out of step: ${messageOf(error)}`,
        SOURCE,
        "syncMonitors",
      );
    }
  }

  private async syncMonitor(
    app: CustomAppDoc,
    resource: CustomAppResource,
    url: string,
    on: boolean,
  ): Promise<void> {
    const { kuma } = this.deps;
    const known = resource.monitorId ?? null;
    let monitorId = known;
    if (on && (known === null || resource.monitorPaused)) {
      monitorId = await kuma.ensureMonitor(
        `${app.projectName} - ${resource.name}`,
        known,
        url,
      );
    } else if (!on && known !== null && !resource.monitorPaused) {
      await kuma.pauseMonitor(known);
    } else {
      return;
    }
    // Saved at once: a monitor nobody remembers would be made twice.
    await CustomAppModel.updateOne(
      { _id: app._id, "resources.id": resource.id },
      {
        $set: {
          "resources.$.monitorId": monitorId,
          "resources.$.monitorPaused": !on,
        },
      },
    ).exec();
  }

  /** Removes monitors nobody uses any more. Never throws. */
  private async deleteMonitors(ids: (number | null)[]): Promise<void> {
    if (!this.deps.kuma.configured) return;
    for (const monitorId of ids) {
      if (monitorId === null) continue;
      await this.deps.kuma
        .deleteMonitor(monitorId)
        .catch((error: unknown) =>
          logger.warn(
            `Monitor ${monitorId} was left in Uptime Kuma: ${messageOf(error)}`,
            SOURCE,
            "deleteMonitors",
          ),
        );
    }
  }

  /** Runs `work` after any earlier change to the same app's monitors. */
  private async queued<T>(id: string, work: () => Promise<T>): Promise<T> {
    const before = this.queues.get(id) ?? Promise.resolve();
    const run = before.catch(() => undefined).then(work);
    this.queues.set(id, run);
    try {
      return await run;
    } finally {
      if (this.queues.get(id) === run) this.queues.delete(id);
    }
  }

  private assertCheckable(resources: CustomAppResourceInDto[]): void {
    if (
      !this.deps.kuma.configured &&
      resources.some((item) => item.healthUrl !== null)
    ) {
      throw new UserError(
        "Uptime Kuma is not set up, so health checks cannot be added",
      );
    }
  }

  private async setStopped(app: CustomAppDoc, at: Date | null): Promise<void> {
    await CustomAppModel.updateOne(
      { _id: app._id },
      { $set: { stoppedAt: at } },
    ).exec();
  }

  /** Runs `work` unless the resource is being switched; says whether it ran. */
  private async holding(
    resourceId: string,
    work: () => Promise<void>,
  ): Promise<boolean> {
    if (this.busy.has(resourceId)) return false;
    this.busy.add(resourceId);
    try {
      await work();
      return true;
    } finally {
      this.busy.delete(resourceId);
    }
  }

  private async mustGet(filter: {
    _id: string;
    userId?: string;
  }): Promise<CustomAppDoc> {
    const app = await CustomAppModel.findOne(filter).exec();
    if (!app) throw new UserError("Custom app not found", 404);
    return app;
  }

  /** The ticked resources, when they exist and belong to nobody else. */
  private async pick(
    project: DokployProjectResourcesOutDto,
    wanted: CustomAppResourceInDto[],
    ownId: string | null,
  ): Promise<CustomAppResource[]> {
    const resources = wanted.map(({ type, id, healthUrl }) => {
      const found = project.resources.find(
        (item) => item.type === type && item.id === id,
      );
      if (!found) {
        throw new UserError(
          `A chosen resource is not in "${project.name}" any more. Reload and choose again`,
        );
      }
      return {
        type,
        id,
        name: found.name,
        healthUrl,
        monitorId: null,
        monitorPaused: false,
      };
    });
    const ids = resources.map((item) => item.id);
    if (
      await CustomAppModel.exists({
        "resources.id": { $in: ids },
        ...(ownId ? { _id: { $ne: ownId } } : {}),
      })
    ) {
      throw new UserError(
        "A chosen resource is already in another custom app",
        409,
      );
    }
    if (await DeploymentModel.exists({ "dokploy.composeId": { $in: ids } })) {
      throw new UserError(
        "A chosen resource is a shop deployment, which already has its own subscription",
        409,
      );
    }
    return resources;
  }

  private rethrowTaken(error: unknown): never {
    if (isDuplicateKeyError(error)) {
      throw new UserError(
        "A chosen resource is already in another custom app",
        409,
      );
    }
    throw error;
  }

  private async toOuts(
    apps: CustomAppDoc[],
    now: Date = new Date(),
  ): Promise<CustomAppOutDto[]> {
    const products = await ProductModel.find({
      _id: { $in: apps.map((app) => app.productId) },
    }).exec();
    const productOf = new Map(
      products.map((item) => [item.id as string, item]),
    );
    const projectIds = [...new Set(apps.map((app) => app.projectId))];
    // Null when Dokploy cannot say: the apps are still listed.
    const projects = new Map(
      await Promise.all(
        projectIds.map(
          async (projectId) =>
            [
              projectId,
              await this.deps.dokploy
                .projectResources(projectId)
                .catch((error: unknown) => {
                  logger.warn(
                    `Reading Dokploy project ${projectId} failed: ${messageOf(error)}`,
                    SOURCE,
                    "toOuts",
                  );
                  return null;
                }),
            ] as const,
        ),
      ),
    );

    return Promise.all(
      apps.map(async (app) => {
        const productId = String(app.productId);
        const product = productOf.get(productId);
        const live = projects.get(app.projectId) ?? null;
        const until = await userProductService.runsUntil(
          String(app.userId),
          productId,
          now,
        );
        const paid = until !== undefined;
        return {
          id: app.id as string,
          productId,
          name: product?.name ?? app.projectName,
          priceIdr: product?.priceIdr ?? 0,
          durationDays: product?.durationDays ?? 0,
          paid,
          paidUntil: until?.toISOString() ?? null,
          turnsOffAt:
            !paid && app.enforceFrom > now
              ? app.enforceFrom.toISOString()
              : null,
          resources: app.resources.map((resource) => {
            const { type, id, name } = resource;
            const found = live?.resources.find((item) => item.id === id);
            const state = live ? (found?.state ?? "missing") : "unknown";
            return {
              type,
              id,
              name: found?.name ?? name,
              state,
              monitored: Boolean(resource.healthUrl),
              health:
                state === "off" || state === "missing"
                  ? null
                  : this.healthOf(resource),
            };
          }),
        };
      }),
    );
  }

  private healthOf(resource: CustomAppResource): ServiceStatusOutDto | null {
    const { healthUrl, monitorId } = resource;
    if (!healthUrl || !monitorId) return null;
    if (!this.deps.kuma.configured) return null;
    const status = this.deps.kuma.status(monitorId);
    // Only the host: the whole link is the admin's.
    return status ? { host: new URL(healthUrl).host, ...status } : null;
  }

  private async toAdminOuts(
    apps: CustomAppDoc[],
  ): Promise<AdminCustomAppOutDto[]> {
    const [outs, users] = await Promise.all([
      this.toOuts(apps),
      UserModel.find({ _id: { $in: apps.map((app) => app.userId) } })
        .select("email")
        .lean()
        .exec(),
    ]);
    const emailOf = new Map(
      users.map((user) => [
        (user._id as Types.ObjectId).toString(),
        user.email,
      ]),
    );
    return outs.map((out, index) => {
      const app = apps[index];
      const userId = String(app.userId);
      const email = emailOf.get(userId);
      return {
        ...out,
        resources: out.resources.map((resource, at) => ({
          ...resource,
          healthUrl: app.resources[at].healthUrl ?? null,
        })),
        user: email ? { id: userId, email } : null,
        projectId: app.projectId,
        projectName: app.projectName,
      };
    });
  }
}

export const customAppService = new CustomAppService({
  dokploy: dokployService,
  kuma: uptimeKumaService,
  async notifyStopped(userId, productId, name) {
    await notificationService.send({
      userId,
      title: `${name} is turned off`.slice(0, 100),
      body: "It is not paid, so we turned it off. Your data is kept. Pay to turn it on again.",
      link: `/checkout?productId=${productId}`,
      channels: "both",
    });
  },
});
