import { randomUUID } from "node:crypto";
import { Types, type HydratedDocument } from "mongoose";
import type {
  AdminDeploymentRowOutDto,
  DeploymentBulkInDto,
  DeploymentBulkItemOutDto,
  DeploymentBulkOutDto,
  DeploymentOutDto,
  DeploymentRunOutDto,
  DeploymentSyncDomainOutDto,
  DeploymentSyncItemOutDto,
  DeploymentSyncOutDto,
  DeploymentVariableOutDto,
  DeploymentVariantOutDto,
  ServiceStatusOutDto,
  SetWebsiteTemplateOutDto,
  UseTemplateInDto,
  WebsiteAddressCheckOutDto,
  VariantRefOutDto,
  WebsiteStatusDto,
} from "../../dto/deployment.dto";
import { env } from "../../environment/env";
import { logger } from "../../logger/logger";
import type {
  DeploymentInterface,
  DeploymentMonitor,
  DeploymentTemplate,
} from "../../models/deployment/deployment.interface";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import { DeploymentChangeModel } from "../../models/deploymentChange/deploymentChange.model";
import type {
  DeploymentRunInterface,
  RunAction,
  TemplateUse,
} from "../../models/deploymentRun/deploymentRun.interface";
import { DeploymentRunModel } from "../../models/deploymentRun/deploymentRun.model";
import {
  INSTATIC_MANAGER_TOKEN,
  isCustomerSet,
  isSetOnce,
  type DeploymentCommand,
  type DeploymentVariable,
  type ProductDeployment,
  type ProductInterface,
} from "../../models/product/product.interface";
import type { PaymentOutDto } from "../../dto/payment.dto";
import { PaymentModel } from "../../models/payment/payment.model";
import { ProductModel } from "../../models/product/product.model";
import type { UserInterface } from "../../models/user/user.interface";
import { UserModel } from "../../models/user/user.model";
import {
  applyOverrides,
  composeFileOf,
  diffOverrides,
  fingerprintOf,
  missingValues,
  overridesProblem,
  renderTemplate,
  resolveDeployment,
  toEnvFile,
  updateStatusOf,
  type OverridesInput,
  type UpdateStatus,
  deploymentSecret,
  usernameFromEmail,
  type BuiltInVariable,
  type ResolvedDeployment,
} from "../../utils/deployment";
import { commandComposeFile } from "../../utils/deploymentCommand";
import {
  customerFolders,
  hostPaths,
  isInside,
  isUnderDataRoot,
  wipeComposeFile,
  type CustomerFolders,
} from "../../utils/deploymentFolders";
import { cloudflareService } from "../cloudflare/cloudflare.service";
import {
  dokployService,
  DokployUnreachableError,
  outsideStageMessage,
  type DokployEnvironment,
} from "../dokploy/dokploy.service";
import { waitUntilAnswering } from "./deployment.readiness";
import { entitlementService } from "../entitlement/entitlement.service";
import { mailer } from "../mail/mail.service";
import { notificationService } from "../notification/notification.service";
import {
  isWebsite,
  noticesOf,
  productService,
  toProductSummary,
} from "../product/product.service";
import {
  defaultAddressOf,
  FIRST_SLOT,
  firstFreeSlot,
  siteNameOf,
  slotFilter,
  slotOf,
  type Slot,
} from "../../utils/slot";
import {
  hasChosenAddress,
  websiteSetupProblem,
} from "../../validation/product";
import {
  nextAddressChange,
  normalizeAddress,
} from "../../utils/websiteAddress";
import { purchaseService } from "../purchase/purchase.service";
import {
  paidInvoicesForWebsite,
  paymentService,
} from "../payment/payment.service";
import {
  ADDRESS_PROBLEM_MESSAGES,
  addressBlocker,
  claimAddress,
  freeAddressesOf,
  releaseAddress,
} from "./websiteAddress";
import { neverTurnedOn } from "./websiteName";
import {
  deploymentFor,
  variantIdOf,
  variantOf,
  type ResolvedVariant,
} from "../product/product.variants";
import {
  InstaticRefusal,
  InstaticSite,
  instaticSiteUrl,
  type InstaticInvitation,
} from "../siteSetup/instaticSite";
import { BLANK_SITE_NAME, blankSiteBundle } from "../siteSetup/blankSite";
import { websiteTemplateService } from "../websiteTemplate/websiteTemplate.service";
import { templateBranchName, templateProblemFor } from "./deployment.templates";
import { splitDomain } from "../domain/domain.rules";
import { forgetChosenDomain } from "../domain/domain.orders";
import { dropEmailOrder } from "../email/email.orders";
import { publicFetch } from "../siteSetup/publicFetch";
import { uptimeKumaService } from "../uptimeKuma/uptimeKuma.service";
import {
  userProductService,
  type VariantSchedule,
} from "../userProduct/userProduct.service";
import {
  ACTION_LABELS,
  allowedActions,
  bulkPlan,
  BUSY_STATES,
  commandBlocker,
  domainIssue,
  mayBeRunning,
  nextAllowedStart,
  PIPELINES,
  pipelineFor,
  shouldAutoApplyVariant,
  shouldAutoTurnOff,
  START_HISTORY_MS,
  STATE_AFTER,
  syncedState,
  wipeBlocker,
  STATE_DURING,
  variantPending,
  type ActualContainers,
} from "./deployment.rules";
import { UserError } from "../../utils/userError";

type DeploymentDoc = HydratedDocument<DeploymentInterface>;
type RunDoc = HydratedDocument<DeploymentRunInterface>;
type ProductDoc = HydratedDocument<ProductInterface>;
type UserDoc = HydratedDocument<UserInterface>;

/** Customers see vague step names and no errors; admins see everything. */
export type DeploymentView = "customer" | "admin";

/** What the customer is told when these actions finish. */
const OWNER_MESSAGES: Partial<
  Record<
    RunAction,
    {
      done: (name: string) => string;
      doneBody: string;
      failed: (name: string) => string;
    }
  >
> = {
  deploy: {
    done: (name) => `${name} is on`,
    doneBody: "Your service was turned on and is running.",
    failed: (name) => `${name} could not be turned on`,
  },
  turnOff: {
    done: (name) => `${name} is off`,
    doneBody: "Your service was turned off.",
    failed: (name) => `${name} could not be turned off`,
  },
  restart: {
    done: (name) => `${name} restarted`,
    doneBody: "Your service was restarted and is running again.",
    failed: (name) => `${name} could not be restarted`,
  },
  erase: {
    done: (name) => `${name}'s data was erased`,
    doneBody:
      "Everything stored in your service was erased and the service was removed. Turn it on to start afresh.",
    failed: (name) => `${name}'s data could not be erased`,
  },
  template: {
    done: () => "Your template is ready",
    doneBody: "It was added to your website. Open your website to see it.",
    failed: () => "Your template could not be added",
  },
};

/**
 * What the customer is told about an automatic redeploy: only the variant
 * sweep starts one, to put the service on the variant they now pay for.
 */
const VARIANT_MESSAGES = {
  done: (name: string, variant: string | null) =>
    variant ? `${name} switched to ${variant}` : `${name} switched variant`,
  doneBody:
    "Your service was restarted on the variant your subscription is on now, and is running.",
  failed: (name: string) => `${name} could not switch variant`,
};

const SOURCE = "modules/deployment/deployment.service.ts";
const RUNS_SHOWN = 5;
/** How many override changes the admin view lists, newest first. */
const CHANGES_SHOWN = 50;
const MAX_SUFFIX = 9999;
/** A website draft nobody paid for or turned on is deleted after this. */
export const WEBSITE_DRAFT_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
/** How many deployments a sync checks at the same time. */
const SYNC_CONCURRENCY = 4;

/** Thrown for a service in a Dokploy environment this build does not control. */
export class OutsideStageError extends UserError {
  constructor(environmentName: string) {
    super(outsideStageMessage(environmentName), 409);
  }
}

/** Thrown when another run holds the deployment. */
export class DeploymentBusyError extends UserError {
  constructor(message: string) {
    super(message, 409);
  }
}

/** Thrown when a customer starts things too often. */
export class DeploymentLimitError extends UserError {
  constructor(message: string) {
    super(message, 429);
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === 11000
  );
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function valuesOf(deployment: DeploymentDoc | null): Record<string, string> {
  return Object.fromEntries(
    (deployment?.values ?? []).map(({ key, value }) => [key, value]),
  );
}

/**
 * The built-in variables of one deployment: `slot` tells websites apart,
 * and `deployment` has the address its customer chose. On a domain of its
 * own, "kopisenja.my.id" is ADDRESS "kopisenja" on DOMAIN "my.id", so
 * ${ADDRESS}.${DOMAIN} is always the website's real address. ${ORIGINS} is
 * every address it opens on, that one first: on their own domain, the free
 * one keeps working too.
 */
function builtInsFor(
  user: UserDoc,
  username: string,
  product: ProductDoc,
  slot: Slot,
  deployment: Pick<DeploymentInterface, "address" | "customDomain"> | null,
): Record<BuiltInVariable, string> {
  const site = siteNameOf(username, slot);
  const own =
    isWebsite(product) && deployment?.customDomain
      ? splitDomain(deployment.customDomain)
      : null;
  const free = `${deployment?.address ?? defaultAddressOf(site)}.${env.deployDomain ?? ""}`;
  const hosts = own ? [`${own.label}.${own.ending}`, free] : [free];
  return {
    USERNAME: username,
    SITE: site,
    ADDRESS: isWebsite(product)
      ? (own?.label ?? deployment?.address ?? defaultAddressOf(site))
      : "",
    ORIGINS: isWebsite(product)
      ? hosts.map((host) => `https://${host}`).join(",")
      : "",
    EMAIL: user.email,
    USER_ID: user.id,
    DOMAIN: own?.ending ?? env.deployDomain ?? "",
    SECRET: deploymentSecret(env.deploySecret, user.id, product.id, slot),
  };
}

/** An admin's overrides of a deployment, as plain data. */
function overridesOf(deployment: DeploymentDoc | null): OverridesInput {
  return {
    env: (deployment?.overrides?.env ?? []).map(({ key, value }) => ({
      key,
      value,
    })),
    composeFile: deployment?.overrides?.composeFile ?? null,
  };
}

/** The customer's values, with an admin's overrides counting as filled. */
function filledValuesOf(
  deployment: DeploymentDoc | null,
): Record<string, string> {
  const values = valuesOf(deployment);
  for (const { key, value } of overridesOf(deployment).env) values[key] = value;
  return values;
}

/**
 * The deployment as it really runs for the customer: the product's
 * settings, their values, and an admin's overrides on top.
 */
function effectiveOf(
  config: ProductDeployment,
  builtIns: Record<BuiltInVariable, string>,
  deployment: DeploymentDoc | null,
): ResolvedDeployment {
  return applyOverrides(
    resolveDeployment(config, builtIns, valuesOf(deployment)),
    overridesOf(deployment),
    builtIns,
  );
}

/**
 * Whether the deployment runs what a redeploy would send now: the compose
 * file of the variant the subscription is on (or the admin's replacement)
 * and the .env. Null when it was never pushed or cannot be deployed.
 */
function updateOf(
  user: UserDoc,
  product: ProductDoc,
  deployment: DeploymentDoc | null,
  currentVariantId: string | null | undefined,
): UpdateStatus | null {
  const config = deploymentFor(product, currentVariantId);
  if (!config || !deployment?.dokploy) return null;
  const variantCompose = variantOf(product, currentVariantId)?.composeFile;
  if (!variantCompose) return null;
  const builtIns = builtInsFor(
    user,
    user.deployUsername ?? usernameFromEmail(user.email),
    product,
    slotOf(deployment.slot),
    deployment,
  );
  const expected = fingerprintOf(
    composeFileOf(overridesOf(deployment), variantCompose),
    toEnvFile(effectiveOf(config, builtIns, deployment).env),
  );
  return updateStatusOf(deployment.pushed, expected);
}

/** The Owner of every website we host: us. Signs in with one-time links. */
function siteOwnerEmail(): string {
  return env.siteOwnerEmail ?? `sites@${env.deployDomain ?? "localhost"}`;
}

/** A choice of template that is not on the site yet. */
function newTemplateChoice(productId: Types.ObjectId): DeploymentTemplate {
  return {
    productId,
    applyId: randomUUID(),
    appliedAt: null,
    problem: null,
  };
}

function templateIsPaid(): UserError {
  return new UserError(
    "This website and its template are paid for, so the template can't be changed. Once the website is on, you can use other templates in a branch",
    409,
  );
}

/** What a run is about besides its action. */
interface RunSubject {
  command?: DeploymentCommand;
  template?: TemplateUse;
}

/** The website's Manager API, on its first domain's public host. */
function instaticSiteOf(
  deployment: DeploymentDoc,
  resolved: ResolvedDeployment,
): { site: InstaticSite; host: string } {
  if (!deployment.dokploy) throw new Error("Nothing has been deployed yet");
  const domain = resolved.domains[0];
  if (!domain) throw new Error("The website has no domain");
  const token = resolved.env[INSTATIC_MANAGER_TOKEN] ?? "";
  // Instatic refuses tokens shorter than 32 characters.
  if (token.length < 32) {
    throw new Error(
      "INSTATIC_MANAGER_TOKEN is empty or short: set DEPLOY_SECRET in the backend .env (32 characters or more)",
    );
  }
  return {
    site: new InstaticSite(instaticSiteUrl(domain.host), token, publicFetch),
    host: domain.host,
  };
}

/** A customer nobody is: "-" can never be a USERNAME or a user ID. */
const NOBODY = {
  USERNAME: "-",
  SITE: "-",
  ADDRESS: "-",
  ORIGINS: "-",
  EMAIL: "-@-",
  USER_ID: "-",
  SECRET: "-",
};

/**
 * The host folders that hold this customer's data only, which an erase
 * or a wipe empties. `resolved` is the deployment as resolved for the
 * customer, overrides included, and `composeFile` the one that runs.
 */
function resetFoldersOf(
  config: ProductDeployment,
  resolved: ResolvedDeployment,
  composeFile: string,
): CustomerFolders {
  const nobody = resolveDeployment(
    config,
    { ...NOBODY, DOMAIN: env.deployDomain ?? "" },
    {},
  );
  const editable = new Set(
    config.variables
      .filter((variable) => isCustomerSet(variable.visibility))
      .map((variable) => variable.key),
  );
  return customerFolders(
    composeFile,
    resolved.env,
    nobody.env,
    editable,
    env.deployDataRoots,
  );
}

function toRunOut(run: RunDoc, view: DeploymentView): DeploymentRunOutDto {
  return {
    id: run.id,
    action: run.action,
    status: run.status,
    startedAt: run.startedAt.toISOString(),
    finishedAt: run.finishedAt?.toISOString() ?? null,
    automatic: run.startedBy === null,
    commandLabel: run.command?.label ?? null,
    template: run.template
      ? {
          id: run.template.productId ? String(run.template.productId) : null,
          name: run.template.name,
          target: run.template.target,
          branchName: run.template.branchName,
          problem: run.template.problem,
        }
      : null,
    steps: run.steps.map((step) => ({
      key: step.key,
      label: step.label,
      status: step.status,
      ...(view === "admin"
        ? { internalLabel: step.internalLabel, error: step.error }
        : {}),
    })),
  };
}

/** A variant by id and name; one removed since shows its id. */
function variantRef(product: ProductDoc, id: string): VariantRefOutDto {
  return { id, name: variantOf(product, id)?.name ?? id };
}

function variantOut(
  product: ProductDoc,
  deployment: DeploymentDoc | null,
  schedule: VariantSchedule,
): DeploymentVariantOutDto {
  const pushed = Boolean(deployment?.dokploy);
  const deployedId = pushed ? variantIdOf(deployment?.deployedVariantId) : null;
  return {
    current: schedule.current
      ? variantRef(product, schedule.current.variantId)
      : null,
    deployed: deployedId ? variantRef(product, deployedId) : null,
    pending: variantPending(
      deployment?.state ?? "notDeployed",
      pushed,
      deployment?.deployedVariantId ?? null,
      schedule.current?.variantId ?? null,
    ),
    applyVariant: schedule.current?.applyVariant ?? null,
    next: schedule.next
      ? {
          ...variantRef(product, schedule.next.variantId),
          startsAt: schedule.next.startsAt.toISOString(),
        }
      : null,
  };
}

/** What a pipeline's steps share while it runs. */
interface RunContext {
  run: RunDoc;
  deployment: DeploymentDoc;
  product: ProductDoc;
  user: UserDoc;
  resolved: ResolvedDeployment | null;
  environmentId: string | null;
  /** Erase and wipe: the folders the check step found safe to empty. */
  resetFolders: string[];
  /** Deploy and redeploy: the variant the check step found to deploy. */
  variant: ResolvedVariant | null;
}

/**
 * Customers' deployments of subscription products: what they look like,
 * and the pipelines that deploy, restart and turn them off through Dokploy
 * and the Cloudflare tunnel. Runs go on in the background; their steps are
 * stored, so the page can follow them and they survive as history.
 */
export class DeploymentService {
  /**
   * Deployments a run is executing on in this process, counted, so a sync
   * can tell a run that is really going on from a busy state left behind
   * by one that died. Taken before the claim, so there is no gap.
   */
  private readonly active = new Map<string, number>();

  private hold(deploymentId: string): () => void {
    this.active.set(deploymentId, (this.active.get(deploymentId) ?? 0) + 1);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      const left = (this.active.get(deploymentId) ?? 1) - 1;
      if (left > 0) this.active.set(deploymentId, left);
      else this.active.delete(deploymentId);
    };
  }

  // ---------------------------------------------------------------- reading

  /**
   * The user's deployable subscriptions, and any they deployed before: one
   * per product, and one per website (drafts too) for website products.
   */
  async list(
    userId: string,
    view: DeploymentView,
  ): Promise<DeploymentOutDto[]> {
    const user = await this.loadUser(userId);
    const [active, records] = await Promise.all([
      userProductService.getActiveProducts(userId),
      DeploymentModel.find({ userId }).sort({ slot: 1 }).exec(),
    ]);
    const someRunning = new Set(active.map((product) => product.id));
    const recordsOf = new Map<string, DeploymentDoc[]>();
    for (const record of records) {
      const key = String(record.productId);
      recordsOf.set(key, [...(recordsOf.get(key) ?? []), record]);
    }
    const products = await ProductModel.find({
      _id: { $in: [...someRunning, ...recordsOf.keys()] },
      kind: "subscription",
    })
      .sort({ name: 1 })
      .exec();

    const shown: { product: ProductDoc; record: DeploymentDoc | null }[] = [];
    for (const product of products) {
      const own = recordsOf.get(product.id) ?? [];
      if (!product.deployment && own.length === 0) continue;
      // A subscription never deployed has no record yet: its first slot.
      const hasFirst = own.some((record) => slotOf(record.slot) === FIRST_SLOT);
      if (!hasFirst && someRunning.has(product.id)) {
        shown.push({ product, record: null });
      }
      for (const record of own) shown.push({ product, record });
    }

    return Promise.all(
      shown.map(async ({ product, record }) => {
        const slot = record ? slotOf(record.slot) : FIRST_SLOT;
        const entitled = await entitlementService.canRunService(
          userId,
          product.id,
          new Date(),
          slot,
        );
        return this.toOut(user, product, record, entitled, view, slot);
      }),
    );
  }

  /**
   * Admin overview: every deployment record of every user, newest
   * activity first. Subscriptions never deployed have no record yet and
   * show only on the user's own page.
   */
  async listAll(): Promise<AdminDeploymentRowOutDto[]> {
    const records = await DeploymentModel.find().sort({ updatedAt: -1 }).exec();
    const [users, products] = await Promise.all([
      UserModel.find({
        _id: { $in: records.map((record) => record.userId) },
      }).exec(),
      ProductModel.find({
        _id: { $in: records.map((record) => record.productId) },
      }).exec(),
    ]);
    const userOf = new Map(users.map((item) => [item.id, item]));
    const productOf = new Map(products.map((item) => [item.id, item]));

    const rows = await Promise.all(
      records.map(async (record) => {
        const user = userOf.get(String(record.userId));
        const product = productOf.get(String(record.productId));
        if (!user || !product) return [];
        const entitled = await entitlementService.canRunService(
          user.id,
          product.id,
          new Date(),
          slotOf(record.slot),
        );
        const deployment = await this.toOut(
          user,
          product,
          record,
          entitled,
          "admin",
        );
        return [{ user: { id: user.id, email: user.email }, deployment }];
      }),
    );
    return rows.flat();
  }

  async get(
    userId: string,
    productId: string,
    view: DeploymentView,
    slot: Slot = FIRST_SLOT,
  ): Promise<DeploymentOutDto> {
    const [user, product] = await Promise.all([
      this.loadUser(userId),
      this.loadProduct(productId),
    ]);
    const [deployment, entitled] = await Promise.all([
      DeploymentModel.findOne({
        userId,
        productId,
        ...slotFilter(slot),
      }).exec(),
      entitlementService.canRunService(userId, productId, new Date(), slot),
    ]);
    if (!deployment && slot !== FIRST_SLOT) {
      throw new UserError("That website does not exist", 404);
    }
    if (!deployment && (!product.deployment || !entitled)) {
      throw new Error("This subscription has nothing to deploy");
    }
    return this.toOut(user, product, deployment, entitled, view, slot);
  }

  // ---------------------------------------------------------------- writing

  /**
   * Saves what the customer typed for the variables they set. Applies at
   * the next deploy or redeploy; nothing is redeployed now. A set-once
   * variable is taken while empty and then kept: the customer cannot change
   * it, and leaving it blank changes nothing. An admin may change it, or
   * empty it so the customer fills it again.
   */
  async updateValues(
    userId: string,
    productId: string,
    values: Record<string, string>,
    view: DeploymentView,
    slot: Slot = FIRST_SLOT,
  ): Promise<DeploymentOutDto> {
    const product = await this.loadProduct(productId);
    const variables =
      (await this.settingsFor(userId, product, slot))?.variables ?? [];
    const visibilityOf = new Map(
      variables.map((variable) => [variable.key, variable.visibility]),
    );
    const deployment = await this.findOrCreate(userId, productId, slot);
    const merged = valuesOf(deployment);
    // A customer sees an admin's override as the value. Sending it back
    // unchanged keeps the override; changing it replaces it, which is logged.
    const overrides = overridesOf(deployment);
    const user =
      view === "customer" ? await UserModel.findById(userId).exec() : null;
    const builtIns = user
      ? builtInsFor(
          user,
          user.deployUsername ?? usernameFromEmail(user.email),
          product,
          slot,
          deployment,
        )
      : null;
    const replaced: { key: string; before: string; after: string }[] = [];

    for (const [key, value] of Object.entries(values)) {
      const visibility = visibilityOf.get(key);
      if (!visibility || !isCustomerSet(visibility)) {
        throw new Error(`${key} cannot be changed`);
      }
      const override = overrides.env.find((item) => item.key === key);
      if (override && builtIns && visibility === "editable") {
        if (value === renderTemplate(override.value, builtIns)) continue;
        replaced.push({ key, before: override.value, after: value });
      }
      if (visibility === "editable") {
        merged[key] = value;
        continue;
      }
      const filled = Boolean(merged[key]?.trim());
      if (view === "admin") {
        if (value.trim()) merged[key] = value;
        else delete merged[key];
      } else if (!value.trim()) {
        // Left blank: still to fill, or already set and kept.
      } else if (filled && value !== merged[key]) {
        throw new Error(`${key} is already set and cannot be changed`);
      } else {
        merged[key] = value;
      }
    }

    deployment.values = Object.entries(merged)
      .filter(([key]) => {
        const visibility = visibilityOf.get(key);
        return visibility !== undefined && isCustomerSet(visibility);
      })
      .map(([key, value]) => ({ key, value }));
    if (replaced.length > 0) {
      const gone = new Set(replaced.map(({ key }) => key));
      deployment.overrides = {
        env: overrides.env.filter(({ key }) => !gone.has(key)),
        composeFile: overrides.composeFile,
      };
    }
    await deployment.save();
    if (replaced.length > 0 && user) {
      const at = new Date();
      await DeploymentChangeModel.insertMany(
        replaced.map(({ key, before }) => ({
          deploymentId: deployment._id,
          byUserId: user._id,
          byEmail: `${user.email} (customer)`,
          target: "env",
          key,
          before,
          after: null,
          at,
        })),
      );
      logger.info(
        `Deployment ${deployment.id}: customer replaced override(s) ${replaced.map(({ key }) => key).join(", ")}`,
        SOURCE,
        "updateValues",
      );
    }
    return this.get(userId, productId, view, slot);
  }

  /**
   * Admin: replaces the deployment's overrides with `input` and logs each
   * difference. Removing one is a reset to the product's. They apply from
   * the next deploy or redeploy; nothing is redeployed now.
   */
  async updateOverrides(
    userId: string,
    productId: string,
    input: OverridesInput,
    adminId: string,
    slot: Slot = FIRST_SLOT,
  ): Promise<DeploymentOutDto> {
    const problem = overridesProblem(input);
    if (problem) throw new Error(problem);
    await this.loadProduct(productId);
    const deployment = await this.findOrCreate(userId, productId, slot);
    const changes = diffOverrides(overridesOf(deployment), input);
    if (changes.length > 0) {
      const admin = await UserModel.findById(adminId).exec();
      deployment.overrides = {
        env: input.env.map(({ key, value }) => ({ key, value })),
        composeFile: input.composeFile,
      };
      await deployment.save();
      const at = new Date();
      await DeploymentChangeModel.insertMany(
        changes.map((change) => ({
          ...change,
          deploymentId: deployment._id,
          byUserId: admin?._id ?? null,
          byEmail: admin?.email ?? "unknown admin",
          at,
        })),
      );
      logger.info(
        `Deployment ${deployment.id}: ${changes.length} override change(s) by ${admin?.email ?? adminId}`,
        SOURCE,
        "updateOverrides",
      );
    }
    return this.get(userId, productId, "admin", slot);
  }

  /**
   * Starts an action in the background and returns at once. Without a
   * running subscription only turning off is allowed; asking for anything
   * else turns a possibly running service off.
   */
  async start(
    userId: string,
    productId: string,
    action: RunAction,
    startedBy: string,
    view: DeploymentView,
    slot: Slot = FIRST_SLOT,
  ): Promise<DeploymentOutDto> {
    const product = await this.loadProduct(productId);
    const entitled = await entitlementService.canRunService(
      userId,
      productId,
      new Date(),
      slot,
    );

    if (action === "wipe") {
      if (view !== "admin") throw new Error("Only an admin can delete data");
      const existing = await DeploymentModel.findOne({
        userId,
        productId,
        ...slotFilter(slot),
      }).exec();
      if (!existing)
        throw new Error("It was never deployed, so there is no data");
      const out = await this.get(userId, productId, "admin", slot);
      const blocker = out.internal?.wipe.reason ?? "Data cannot be deleted";
      if (!out.internal?.wipe.allowed) throw new Error(blocker);
      await this.launch(existing, "wipe", startedBy);
      return this.get(userId, productId, view, slot);
    }

    const deployment = await this.findOrCreate(userId, productId, slot);

    if (action !== "turnOff" && !entitled) {
      if (mayBeRunning(deployment.state)) {
        await this.launch(deployment, "turnOff", null);
        throw new Error(
          "The subscription has ended, so the service is being turned off. Renew it to deploy again",
        );
      }
      throw new Error(
        "The subscription is not active, so the service cannot be deployed",
      );
    }
    if (BUSY_STATES.includes(deployment.state)) {
      throw new DeploymentBusyError(
        "Something is already in progress. Wait for it to finish",
      );
    }
    if (!allowedActions(deployment.state, entitled).includes(action)) {
      throw new Error(
        `${ACTION_LABELS[action]} is not possible while the service is ${deployment.state}`,
      );
    }
    if (action !== "turnOff" && !product.deployment) {
      throw new Error("This product has nothing to deploy");
    }
    if (action === "deploy") await this.assertTemplateOwned(deployment);
    if (action === "deploy" || action === "redeploy") {
      this.assertFilled(
        (await this.settingsFor(userId, product, slot))?.variables ?? [],
        deployment,
      );
    }
    if (action === "erase") {
      const out = await this.get(userId, productId, "admin", slot);
      if (!out.actions.includes("erase")) {
        throw new Error(
          "This service keeps no data in a folder of its own, so there is nothing to erase",
        );
      }
    }

    if (view === "customer") {
      await this.assertWithinLimits(deployment, action, startedBy);
    }

    await this.launch(deployment, action, startedBy);
    return this.get(userId, productId, view, slot);
  }

  /**
   * Runs one of the product's commands inside the customer's running
   * service, in the background. Customers are limited like other starts.
   */
  async startCommand(
    userId: string,
    productId: string,
    commandId: string,
    startedBy: string,
    view: DeploymentView,
    slot: Slot = FIRST_SLOT,
  ): Promise<DeploymentOutDto> {
    const product = await this.loadProduct(productId);
    const [deployment, entitled] = await Promise.all([
      DeploymentModel.findOne({
        userId,
        productId,
        ...slotFilter(slot),
      }).exec(),
      entitlementService.canRunService(userId, productId, new Date(), slot),
    ]);
    // The commands of the variant that runs, not the one paid for next.
    const command = deploymentFor(
      product,
      deployment?.deployedVariantId,
    )?.commands.find((item) => item.id === commandId);
    if (!command) throw new Error("This command does not exist");
    if (!deployment) throw new Error("Turn the service on first");
    const blocker = commandBlocker(deployment.state, entitled);
    if (blocker) {
      throw BUSY_STATES.includes(deployment.state)
        ? new DeploymentBusyError(blocker)
        : new Error(blocker);
    }
    if (!deployment.dokploy?.appName) {
      throw new Error("Nothing has been deployed yet");
    }

    if (view === "customer") {
      await this.assertWithinLimits(deployment, "command", startedBy);
    }

    await this.launch(deployment, "command", startedBy, { command });
    return this.get(userId, productId, view, slot);
  }

  /**
   * Emails the customer a new link to choose their website's password;
   * the old link stops working. Refused once they have chosen one.
   */
  async sendWebsiteInvitation(
    userId: string,
    productId: string,
    slot: Slot = FIRST_SLOT,
  ): Promise<void> {
    const { deployment, user, site, host } = await this.runningWebsite(
      userId,
      productId,
      slot,
    );
    const invitation = await this.reissueInvitation(site, user.email, host);
    const sent = await mailer.sendWebsiteInvitation(user.email, {
      siteAddress: host,
      link: invitation.link,
      expiresAt: new Date(invitation.expiresAt),
    });
    if (!sent) {
      logger.warn(
        `Deployment ${deployment.id}: the website invitation email could not be sent`,
        SOURCE,
        "sendWebsiteInvitation",
      );
      throw new UserError("The email could not be sent. Try again later", 502);
    }
  }

  /**
   * A new link to choose the website's password, handed straight to the
   * signed-in customer instead of emailed; the old link stops working.
   * The link is a credential: never log it.
   */
  async websitePasswordLink(
    userId: string,
    productId: string,
    slot: Slot = FIRST_SLOT,
  ): Promise<{ url: string; expiresAt: string }> {
    const { user, site, host } = await this.runningWebsite(
      userId,
      productId,
      slot,
    );
    const invitation = await this.reissueInvitation(site, user.email, host);
    return { url: invitation.link, expiresAt: invitation.expiresAt };
  }

  /**
   * A link to choose a new website password when the customer forgot
   * theirs. Handed to them signed in here, so no email is needed: we
   * already know who they are. Single use, valid one hour. The link is a
   * credential: never log it.
   */
  async websitePasswordReset(
    userId: string,
    productId: string,
    slot: Slot = FIRST_SLOT,
  ): Promise<{ url: string; expiresAt: string }> {
    const { deployment, user, site } = await this.runningWebsite(
      userId,
      productId,
      slot,
    );
    try {
      const link = await site.passwordResetLink(user.email);
      return { url: link.link, expiresAt: link.expiresAt };
    } catch (error) {
      if (error instanceof InstaticRefusal && error.code === "not-active") {
        throw new UserError(
          "You haven't chosen a password yet. Use the link to choose one",
          409,
        );
      }
      if (
        error instanceof InstaticRefusal &&
        error.code === "needs-bootstrap"
      ) {
        throw new UserError(
          "Your website is not set up yet. Turn it on again from this page",
          409,
        );
      }
      // Also a site on a version from before this call (it answers 404).
      logger.warn(
        `Deployment ${deployment.id}: the website did not make a reset link (${error instanceof Error ? error.message : String(error)})`,
        SOURCE,
        "websitePasswordReset",
      );
      throw new UserError(
        "Your website couldn't make a reset link right now. Try again in a minute, or contact us",
        502,
      );
    }
  }

  /** Reissues the customer's invitation, with the site's refusals in words. */
  private async reissueInvitation(
    site: InstaticSite,
    email: string,
    host: string,
  ): Promise<InstaticInvitation> {
    try {
      return await site.reissueInvitation(email);
    } catch (error) {
      if (error instanceof InstaticRefusal && error.code === "already-active") {
        throw new UserError(
          `You have already chosen your password. Sign in at https://${host}/admin, or use "Forgot your password?" on this page`,
          409,
        );
      }
      if (
        error instanceof InstaticRefusal &&
        error.code === "needs-bootstrap"
      ) {
        throw new UserError(
          "Your website is not set up yet. Turn it on again from this page",
          409,
        );
      }
      throw error;
    }
  }

  /**
   * Whether the customer has chosen their website's password, asked of the
   * site itself on every call. A site that does not answer gives
   * `reachable: false`, never an error: the dashboard just cannot say.
   */
  async websiteStatus(
    userId: string,
    productId: string,
    slot: Slot = FIRST_SLOT,
  ): Promise<WebsiteStatusDto> {
    const { deployment, user, site } = await this.runningWebsite(
      userId,
      productId,
      slot,
    );
    try {
      const status = await site.customerStatus(user.email);
      return { reachable: true, ...status };
    } catch (error) {
      logger.warn(
        `Deployment ${deployment.id}: the website did not give its status (${error instanceof Error ? error.message : String(error)})`,
        SOURCE,
        "websiteStatus",
      );
      return {
        reachable: false,
        siteCreated: false,
        customer: null,
        invitationExpiresAt: null,
      };
    }
  }

  /**
   * Admin: a one-time link that signs the opener in to the website's admin
   * as its owner (us). Works once, for 60 seconds. Never log it.
   */
  async websiteOwnerLink(
    userId: string,
    productId: string,
    slot: Slot = FIRST_SLOT,
  ): Promise<{ url: string; expiresAt: string }> {
    const { site, host } = await this.runningWebsite(userId, productId, slot);
    const link = await site.loginLink();
    return { url: `https://${host}${link.path}`, expiresAt: link.expiresAt };
  }

  // --------------------------------------------------------------- websites

  /**
   * The website the wizard sets up: the user's unfinished one (never
   * turned on, paid or not) when they have one, else a new draft in their
   * lowest free slot. The draft fixes the user's USERNAME now, so its
   * name and address never change once shown.
   */
  async startWebsite(userId: string): Promise<DeploymentOutDto> {
    const user = await this.loadUser(userId);
    const product = await ProductModel.findOne({
      kind: "subscription",
      "deployment.siteSetup": { $ne: null },
      deletedAt: null,
    }).exec();
    if (!product || !isWebsite(product)) {
      throw new UserError("Websites are not sold right now", 404);
    }
    const productId = product.id as string;
    await this.ensureUsername(user);

    for (let attempt = 0; attempt < 3; attempt++) {
      const [records, timedSlots] = await Promise.all([
        DeploymentModel.find({ userId, productId }).exec(),
        userProductService.slotsWithPeriods(userId, productId),
      ]);
      const unfinished = (
        await Promise.all(
          records.map(async (record) =>
            (await neverTurnedOn(record)) ? record : null,
          ),
        )
      )
        .filter((record): record is DeploymentDoc => record !== null)
        .sort((a, b) => slotOf(a.slot) - slotOf(b.slot))[0];
      if (unfinished) {
        return this.get(userId, productId, "customer", slotOf(unfinished.slot));
      }
      const used = [
        ...records.map((record) => slotOf(record.slot)),
        ...timedSlots,
      ];
      // Paid time with no website to it: bought before websites had
      // numbers, or an invoice paid late after its draft was cancelled.
      const orphan = timedSlots
        .filter(
          (slot) => !records.some((record) => slotOf(record.slot) === slot),
        )
        .sort((a, b) => a - b)[0];
      if (orphan !== undefined) {
        if (orphan === FIRST_SLOT) {
          await this.findOrCreate(userId, productId, FIRST_SLOT);
        } else {
          try {
            await DeploymentModel.create({ userId, productId, slot: orphan });
          } catch (error) {
            // Two tabs at once: the other one made it. Look again.
            if (!isDuplicateKeyError(error)) throw error;
            continue;
          }
        }
        return this.get(userId, productId, "customer", orphan);
      }
      const slot = firstFreeSlot(used);
      if (slot === null) {
        throw new UserError(
          "You have as many websites as one account can",
          409,
        );
      }
      try {
        await DeploymentModel.create({ userId, productId, slot });
        logger.info(
          `Website draft ${slot} made for user ${userId}`,
          SOURCE,
          "startWebsite",
        );
        return this.get(userId, productId, "customer", slot);
      } catch (error) {
        // Two tabs at once: the other one took that slot. Look again.
        if (!isDuplicateKeyError(error)) throw error;
      }
    }
    throw new UserError("Try again in a moment", 409);
  }

  /**
   * Deletes website drafts older than WEBSITE_DRAFT_DAYS that were never
   * paid for, given time or turned on, freeing their names. Called on a
   * schedule; returns how many it deleted.
   */
  async deleteOldWebsiteDrafts(now: Date = new Date()): Promise<number> {
    const products = await ProductModel.find({
      "deployment.siteSetup": { $ne: null },
    })
      .select("_id")
      .exec();
    if (products.length === 0) return 0;
    const candidates = await DeploymentModel.find({
      productId: { $in: products.map((product) => product._id) },
      state: "notDeployed",
      dokploy: null,
      createdAt: { $lt: new Date(now.getTime() - WEBSITE_DRAFT_DAYS * DAY_MS) },
    }).exec();
    let deleted = 0;
    for (const record of candidates) {
      const userId = String(record.userId);
      const productId = String(record.productId);
      const slot = slotOf(record.slot);
      const [timed, turnedOn] = await Promise.all([
        userProductService.slotsWithPeriods(userId, productId),
        DeploymentRunModel.exists({ deploymentId: record._id }),
      ]);
      if (timed.includes(slot) || turnedOn) continue;
      if (!(await this.dropEmailOrder(record._id))) continue;
      const { deletedCount } = await DeploymentModel.deleteOne({
        _id: record._id,
        state: "notDeployed",
        dokploy: null,
      }).exec();
      if (deletedCount === 0) continue;
      await freeAddressesOf(record._id);
      await forgetChosenDomain(record._id);
      deleted++;
      logger.info(
        `Deleted website draft ${slot} of user ${userId}: unpaid for ${WEBSITE_DRAFT_DAYS} days`,
        SOURCE,
        "deleteOldWebsiteDrafts",
      );
    }
    return deleted;
  }

  /**
   * The customer gives up on a website they are still setting up. Its
   * unpaid invoices are cancelled first (all or none), then the draft is
   * deleted and its name freed. Refused once it has paid time or was ever
   * turned on: nothing paid for is thrown away here.
   */
  async cancelWebsiteDraft(
    userId: string,
    productId: string,
    slot: Slot,
  ): Promise<{ cancelledInvoices: string[] }> {
    const product = await this.loadProduct(productId);
    if (!isWebsite(product)) {
      throw new UserError("This product is not a website", 400);
    }
    const record = await DeploymentModel.findOne({
      userId,
      productId,
      ...slotFilter(slot),
    }).exec();
    if (!record) throw new UserError("Website not found", 404);
    if (!(await neverTurnedOn(record))) {
      throw new UserError(
        "This website was already turned on, so it can't be cancelled. Turn it off or erase it from its page instead",
        409,
      );
    }
    const timed = await userProductService.slotsWithPeriods(userId, productId);
    if (timed.includes(slot)) {
      throw new UserError(
        "This website is already paid for, so it can't be cancelled. Turn it on, or contact us about a refund",
        409,
      );
    }
    if (!(await this.dropEmailOrder(record._id))) {
      throw new UserError(
        "Email on this website is already paid for, so it can't be cancelled. Contact us about a refund",
        409,
      );
    }
    const cancelledInvoices = await paymentService.cancelForWebsite(
      userId,
      productId,
      slot,
    );
    const { deletedCount } = await DeploymentModel.deleteOne({
      _id: record._id,
      state: "notDeployed",
      dokploy: null,
    }).exec();
    if (deletedCount > 0) {
      await freeAddressesOf(record._id);
      await forgetChosenDomain(record._id);
    }
    logger.info(
      `Website draft ${slot} of user ${userId} cancelled (${cancelledInvoices.length} unpaid invoices cancelled)`,
      SOURCE,
      "cancelWebsiteDraft",
    );
    return { cancelledInvoices };
  }

  private dropEmailOrder(deploymentId: Types.ObjectId): Promise<boolean> {
    return dropEmailOrder(deploymentId, (userId, emailId) =>
      paymentService.cancelForEmail(userId, emailId),
    );
  }

  /** A website whose address can change, and what it is by default. */
  private async addressedWebsite(
    userId: string,
    productId: string,
    slot: Slot,
  ) {
    const [product, user] = await Promise.all([
      this.loadProduct(productId),
      this.loadUser(userId),
    ]);
    if (!isWebsite(product)) {
      throw new UserError("This product is not a website", 400);
    }
    const record = await DeploymentModel.findOne({
      userId,
      productId,
      ...slotFilter(slot),
    }).exec();
    if (!record) throw new UserError("Website not found", 404);
    const settings = await this.settingsFor(userId, product, slot);
    if (record.customDomain) {
      throw new UserError(
        `This website runs on ${record.customDomain}, so its free address can't be changed`,
        409,
      );
    }
    if (!hasChosenAddress(settings)) {
      throw new UserError("Website addresses can't be changed right now", 409);
    }
    const username = await this.ensureUsername(user);
    return {
      product,
      record,
      settings,
      byDefault: defaultAddressOf(siteNameOf(username, slot)),
      owner: { userId: record.userId, deploymentId: record._id },
    };
  }

  /** Whether a website could have `raw` as its address, and if not, why. */
  async checkWebsiteAddress(
    userId: string,
    productId: string,
    raw: string,
    slot: Slot = FIRST_SLOT,
  ): Promise<WebsiteAddressCheckOutDto> {
    const { byDefault, owner } = await this.addressedWebsite(
      userId,
      productId,
      slot,
    );
    const name = normalizeAddress(raw);
    const problem =
      name === byDefault ? null : await addressBlocker(name, owner);
    return { name, available: problem === null, problem };
  }

  /**
   * Changes a website's address; null, or its default, goes back to the
   * default. Free until the website is first turned on. After that a
   * customer changes it once per ADDRESS_COOLDOWN_MS (admins any time), and
   * the address it leaves is held for them for ADDRESS_HOLD_MS.
   *
   * A running website is redeployed at once: the site must know its own
   * address, and Dokploy and Cloudflare must route it. One that is off gets
   * the address when it is turned on.
   */
  async changeWebsiteAddress(
    userId: string,
    productId: string,
    raw: string | null,
    startedBy: string,
    view: DeploymentView,
    slot: Slot = FIRST_SLOT,
  ): Promise<DeploymentOutDto> {
    const { product, record, settings, byDefault, owner } =
      await this.addressedWebsite(userId, productId, slot);
    const wanted = raw === null ? byDefault : normalizeAddress(raw);
    const address = wanted === byDefault ? null : wanted;
    if (address === record.address) {
      return this.get(userId, productId, view, slot);
    }

    const now = new Date();
    const isNew = await neverTurnedOn(record);
    if (BUSY_STATES.includes(record.state)) {
      throw new DeploymentBusyError(
        "Something is already in progress. Wait for it to finish",
      );
    }
    if (!isNew && view === "customer") {
      const next = nextAddressChange(record.addressChangedAt, now);
      if (next) {
        throw new UserError(
          `The address can change once a day. You can change it again after ${next.toISOString()}`,
          429,
        );
      }
    }
    const running = record.state === "running";
    if (running) {
      if (
        !(await entitlementService.canRunService(userId, productId, now, slot))
      ) {
        throw new UserError(
          "The subscription is not active. Renew it to change the address",
          409,
        );
      }
      if (!product.deployment) {
        throw new Error("This product has nothing to deploy");
      }
      this.assertFilled(settings?.variables ?? [], record);
      if (view === "customer") {
        await this.assertWithinLimits(record, "redeploy", startedBy);
      }
    }
    if (address) {
      const problem = await addressBlocker(address, owner, now);
      if (problem) {
        throw new UserError(
          ADDRESS_PROBLEM_MESSAGES[problem],
          problem === "taken" ? 409 : 400,
        );
      }
    }

    const undoClaim = address ? await claimAddress(address, owner, now) : null;
    const before = {
      address: record.address,
      addressChangedAt: record.addressChangedAt,
    };
    // An admin's change does not use up the customer's one.
    const changedAt = isNew || view === "admin" ? before.addressChangedAt : now;
    const changed = await DeploymentModel.findOneAndUpdate(
      // Not turned on, off or changed by another tab meanwhile.
      { _id: record._id, state: record.state, ...before },
      { $set: { address, addressChangedAt: changedAt } },
      { new: true },
    ).exec();
    if (!changed) {
      await undoClaim?.();
      throw new UserError(
        "This website just changed: load the page again, then choose",
        409,
      );
    }
    if (running) {
      try {
        await this.launch(changed, "redeploy", startedBy);
      } catch (error) {
        // Nothing was started: the website keeps the address it has.
        await DeploymentModel.updateOne(
          { _id: record._id, address },
          { $set: before },
        ).exec();
        await undoClaim?.();
        throw error;
      }
    }
    if (before.address) {
      await releaseAddress(before.address, record._id, !isNew, now);
    }
    logger.info(
      `Deployment ${record.id}: address ${before.address ?? byDefault} changed to ${wanted} by ${view} ${startedBy}`,
      SOURCE,
      "changeWebsiteAddress",
    );
    return this.get(userId, productId, view, slot);
  }

  /**
   * Websites being redeployed onto another domain: the customer hears of the
   * domain itself (see modules/domain), not of a change of variant.
   */
  private readonly movingToDomain = new Set<string>();

  /**
   * Moves a website to its customer's own domain; null goes back to its
   * address on ours. A running one is redeployed at once, as for a change of
   * address; any other gets it when it is turned on. Throws, changing
   * nothing, while something else is in progress.
   */
  async moveToDomain(
    deploymentId: Types.ObjectId,
    customDomain: string | null,
  ): Promise<void> {
    const record = await DeploymentModel.findById(deploymentId).exec();
    if (!record) throw new UserError("Website not found", 404);
    const before = record.customDomain ?? null;
    if (before === customDomain) return;
    const userId = String(record.userId);
    const productId = String(record.productId);
    const slot = slotOf(record.slot);
    const product = await this.loadProduct(productId);
    const settings = await this.settingsFor(userId, product, slot);
    if (!isWebsite(product) || !hasChosenAddress(settings)) {
      throw new UserError(
        "The website product's subdomain must be ${ADDRESS} to use customers' own domains",
        409,
      );
    }
    const changed = BUSY_STATES.includes(record.state)
      ? null
      : await DeploymentModel.findOneAndUpdate(
          { _id: record._id, state: record.state, customDomain: before },
          { $set: { customDomain } },
          { new: true },
        ).exec();
    if (!changed) {
      throw new DeploymentBusyError(
        "Something is already in progress on the website. Wait for it to finish",
      );
    }
    if (
      changed.state === "running" &&
      (await entitlementService.canRunService(
        userId,
        productId,
        new Date(),
        slot,
      ))
    ) {
      try {
        this.movingToDomain.add(record.id as string);
        await this.launch(changed, "redeploy", null);
      } catch (error) {
        // Nothing was started: the website stays where it is.
        this.movingToDomain.delete(record.id as string);
        await DeploymentModel.updateOne(
          { _id: record._id, customDomain },
          { $set: { customDomain: before } },
        ).exec();
        throw error;
      }
    }
    logger.info(
      `Deployment ${record.id}: moving to ${customDomain ?? "its address on our domain"}`,
      SOURCE,
      "moveToDomain",
    );
  }

  /** A website that is running: its record's id and its Manager API. */
  async websiteSite(
    userId: string,
    productId: string,
    slot: Slot = FIRST_SLOT,
  ): Promise<{ deploymentId: Types.ObjectId; site: InstaticSite }> {
    const { deployment, site } = await this.runningWebsite(
      userId,
      productId,
      slot,
    );
    return { deploymentId: deployment._id, site };
  }

  /** A customer's website that is running, and how to reach it. */
  private async runningWebsite(userId: string, productId: string, slot: Slot) {
    const product = await this.loadProduct(productId);
    if (product.deployment?.siteSetup !== "instatic") {
      throw new Error("This product is not a website");
    }
    const [deployment, user] = await Promise.all([
      DeploymentModel.findOne({
        userId,
        productId,
        ...slotFilter(slot),
      }).exec(),
      UserModel.findById(userId).exec(),
    ]);
    if (!deployment || !user || deployment.state !== "running") {
      throw new UserError("Turn your website on first", 409);
    }
    return { deployment, user, ...this.siteOf(deployment, product, user) };
  }

  /** How to reach a deployed website, as it was last deployed. */
  private siteOf(
    deployment: DeploymentDoc,
    product: ProductDoc,
    user: UserDoc,
  ) {
    const config = deploymentFor(product, deployment.deployedVariantId);
    if (!config || !user.deployUsername) {
      throw new UserError("Turn your website on first", 409);
    }
    const resolved = effectiveOf(
      config,
      builtInsFor(
        user,
        user.deployUsername,
        product,
        slotOf(deployment.slot),
        deployment,
      ),
      deployment,
    );
    return instaticSiteOf(deployment, resolved);
  }

  /**
   * Chooses the template a website starts with; its first deploy puts it on
   * the site. Null starts blank, or gives up on one that could not be added.
   *
   * Until it is paid the choice is free: changing it cancels the unpaid
   * checkouts made for the old one. Once website and template are both paid
   * it stays (see templateLocked).
   */
  async setWebsiteTemplate(
    userId: string,
    productId: string,
    templateId: string | null,
    slot: Slot = FIRST_SLOT,
  ): Promise<SetWebsiteTemplateOutDto> {
    const product = await this.loadProduct(productId);
    if (!isWebsite(product)) throw new Error("This product is not a website");
    const template = templateId
      ? await websiteTemplateService.pickable(userId, templateId)
      : null;
    const record = await DeploymentModel.findOne({
      userId,
      productId,
      ...slotFilter(slot),
    }).exec();
    const isNew = record?.state === "notDeployed" && !record.dokploy;
    if (
      !record ||
      (template ? !isNew : BUSY_STATES.some((state) => state === record.state))
    ) {
      throw new UserError(
        "The template can only be chosen before the website is first turned on",
        409,
      );
    }
    const before = record.template;
    const result = async (cancelledInvoices: string[]) => ({
      ...(await this.get(userId, productId, "customer", slot)),
      cancelledInvoices,
    });
    // Chosen again: whatever is being paid for it stays as it is.
    if (
      isNew &&
      String(before?.productId ?? null) === String(template?._id ?? null)
    ) {
      return result([]);
    }

    if (await this.templateLocked(record)) throw templateIsPaid();
    const cancelledInvoices = isNew
      ? await paymentService.cancelForTemplateChange(
          userId,
          productId,
          slot,
          before ? String(before.productId) : null,
        )
      : [];
    // Asking the provider may have found the old choice paid.
    if (await this.templateLocked(record)) throw templateIsPaid();

    const choice = template ? newTemplateChoice(template._id) : null;
    const changed = await DeploymentModel.findOneAndUpdate(
      {
        _id: record._id,
        state: record.state,
        // Not changed by another tab, or by a payment, meanwhile.
        ...(before
          ? { "template.applyId": before.applyId }
          : { template: null }),
      },
      { $set: { template: choice } },
    ).exec();
    if (!changed) {
      throw new UserError(
        "This website just changed: load the page again, then choose",
        409,
      );
    }
    // Paid between that check and the change: what was paid for stays.
    if (before && (await this.templateLocked(record))) {
      await DeploymentModel.updateOne(
        {
          _id: record._id,
          state: "notDeployed",
          dokploy: null,
          ...(choice
            ? { "template.applyId": choice.applyId }
            : { template: null }),
        },
        { $set: { template: before } },
      ).exec();
      throw templateIsPaid();
    }
    return result(cancelledInvoices);
  }

  /**
   * Whether a website's choice of template can no longer change: website and
   * template are both paid, and it was never turned on. After that, other
   * templates go into a branch. A template that can no longer be put on a
   * site does not hold anyone.
   */
  private async templateLocked(
    deployment: DeploymentDoc,
    known: { entitled?: boolean; owned?: boolean } = {},
  ): Promise<boolean> {
    const choice = deployment.template;
    if (!choice) return false;
    const userId = String(deployment.userId);
    const templateId = String(choice.productId);
    const owned =
      known.owned ?? (await purchaseService.owns(userId, templateId));
    if (!owned) return false;
    const entitled =
      known.entitled ??
      (await entitlementService.canRunService(
        userId,
        String(deployment.productId),
        new Date(),
        slotOf(deployment.slot),
      ));
    if (!entitled) return false;
    const [isNew, usable] = await Promise.all([
      neverTurnedOn(deployment),
      ProductModel.exists({
        _id: choice.productId,
        template: { $ne: null },
        templateFile: { $ne: null },
      }),
    ]);
    return isNew && Boolean(usable);
  }

  /**
   * A paid invoice for a new website and one template: the website starts
   * with that template, even when the invoice was paid late, after another
   * choice was made. A choice the customer already owns is left alone.
   */
  async keepPaidTemplate(paymentId: string): Promise<void> {
    const payment = await PaymentModel.findById(paymentId).lean().exec();
    if (payment?.status !== "paid") return;
    const products = await ProductModel.find({
      _id: {
        $in: payment.items.flatMap((item) => item.productId ?? []),
      },
    }).exec();
    const templates = products.filter(
      (product) => product.template && product.templateFile,
    );
    const websiteIds = products.filter(isWebsite).map(({ id }) => String(id));
    const sites = payment.items.filter((item) =>
      websiteIds.includes(String(item.productId)),
    );
    const [template] = templates;
    const [site] = sites;
    // Several of either: no telling which template is for which website.
    if (!template || !site || templates.length > 1 || sites.length > 1) return;

    const record = await DeploymentModel.findOne({
      userId: payment.userId,
      productId: site.productId,
      ...slotFilter(slotOf(site.slot)),
    }).exec();
    if (!record || !(await neverTurnedOn(record))) return;
    const current = record.template;
    if (
      current &&
      (current.productId.equals(template._id) ||
        (await purchaseService.owns(
          String(payment.userId),
          String(current.productId),
        )))
    ) {
      return;
    }
    await DeploymentModel.updateOne(
      { _id: record._id, state: "notDeployed", dokploy: null },
      { $set: { template: newTemplateChoice(template._id) } },
    ).exec();
    logger.info(
      `${payment.invoiceNumber} was paid: website ${slotOf(site.slot)} of user ${String(payment.userId)} starts with its template`,
      SOURCE,
      "keepPaidTemplate",
    );
  }

  /** The paid invoices of one of the user's websites, its template's too. */
  async websiteInvoices(
    userId: string,
    productId: string,
    slot: Slot = FIRST_SLOT,
  ): Promise<PaymentOutDto[]> {
    const product = await this.loadProduct(productId);
    if (!isWebsite(product)) {
      throw new UserError("This product is not a website", 400);
    }
    const record = await DeploymentModel.findOne({
      userId,
      productId,
      ...slotFilter(slot),
    }).exec();
    return paidInvoicesForWebsite(
      userId,
      productId,
      slot,
      record?.template ? String(record.template.productId) : null,
    );
  }

  /**
   * A new website is not turned on without the template chosen for it: the
   * customer pays for it first, or chooses to start blank.
   */
  private async assertTemplateOwned(deployment: DeploymentDoc): Promise<void> {
    const choice = deployment.template;
    if (!choice || choice.appliedAt || deployment.dokploy) return;
    await websiteTemplateService.usable(
      String(deployment.userId),
      String(choice.productId),
    );
  }

  /**
   * Puts a template the customer owns on their running website, in the
   * background: into a new branch, or into the site itself while it is
   * still empty. Without a template it is a blank site, always in a branch.
   */
  async useTemplate(
    userId: string,
    productId: string,
    { templateId, target }: UseTemplateInDto,
    startedBy: string,
    slot: Slot = FIRST_SLOT,
  ): Promise<DeploymentOutDto> {
    const template = templateId
      ? await websiteTemplateService.usable(userId, templateId)
      : null;
    const name = template?.name ?? BLANK_SITE_NAME;
    const { deployment } = await this.runningWebsite(userId, productId, slot);
    if (
      !(await entitlementService.canRunService(
        userId,
        productId,
        new Date(),
        slot,
      ))
    ) {
      throw new UserError("The subscription is not active", 409);
    }
    await this.assertWithinLimits(deployment, "template", startedBy);

    let applyId: string = randomUUID();
    if (target === "main") {
      if (!template) {
        throw new UserError("A blank site can only go into a branch");
      }
      // Trying the wizard's choice again keeps its id, so a try that did
      // work is not made twice.
      const before = deployment.template;
      if (before?.productId.equals(template._id) && !before.appliedAt) {
        applyId = before.applyId;
      } else if (before?.appliedAt) {
        throw new UserError(
          "This website already started from a template. Use this one in a branch",
          409,
        );
      } else {
        const choice = newTemplateChoice(template._id);
        applyId = choice.applyId;
        await DeploymentModel.updateOne(
          { _id: deployment._id },
          { $set: { template: choice } },
        ).exec();
      }
    }
    await this.launch(deployment, "template", startedBy, {
      template: {
        productId: template?._id ?? null,
        name,
        target,
        applyId,
        branchName:
          target === "branch" ? templateBranchName(name, new Date()) : null,
        problem: null,
      },
    });
    return this.get(userId, productId, "customer", slot);
  }

  /**
   * The deployment settings of the variant the customer's subscription is
   * on now: what the next deploy sends.
   */
  private async settingsFor(
    userId: string,
    product: ProductDoc,
    slot: Slot = FIRST_SLOT,
  ) {
    const schedule = await userProductService.variantSchedule(
      userId,
      product.id,
      new Date(),
      slot,
    );
    return deploymentFor(product, schedule.current?.variantId);
  }

  /** Throws while the customer still has set-once variables to fill. */
  private assertFilled(
    variables: DeploymentVariable[],
    deployment: DeploymentDoc,
  ): void {
    const missing = missingValues(variables, filledValuesOf(deployment));
    if (missing.length > 0) {
      const them = missing.length === 1 ? "it" : "them";
      throw new Error(
        `Fill in ${missing.join(", ")} first: the service cannot be turned on without ${them}`,
      );
    }
  }

  /**
   * Throws when this customer has started too much on it lately. Off on a
   * development build, where we deploy over and over on purpose.
   */
  private async assertWithinLimits(
    deployment: DeploymentDoc,
    action: RunAction,
    startedBy: string,
  ): Promise<void> {
    if (env.isDevelopment) return;
    const now = new Date();
    const starts = await DeploymentRunModel.find({
      deploymentId: deployment._id,
      startedBy,
      startedAt: { $gt: new Date(now.getTime() - START_HISTORY_MS) },
    })
      .select("action startedAt")
      .exec();
    const next = nextAllowedStart(action, starts, now);
    if (!next) return;
    const minutes = Math.ceil((next.getTime() - now.getTime()) / 60_000);
    const wait =
      minutes >= 90
        ? `about ${Math.round(minutes / 60)} hours`
        : `${minutes} minute${minutes === 1 ? "" : "s"}`;
    throw new DeploymentLimitError(
      `${ACTION_LABELS[action]} was used a lot lately. You can do it again in ${wait}`,
    );
  }

  /**
   * Admin: one action on many deployments. Each is checked on its own,
   * exactly as if it were started by itself, and one being refused never
   * stops the rest. Ones already as asked, or busy, are left alone.
   */
  async bulk(
    input: DeploymentBulkInDto,
    startedBy: string,
  ): Promise<DeploymentBulkOutDto> {
    const seen = new Set<string>();
    const targets = input.targets.filter(({ userId, productId, slot }) => {
      const key = `${userId}:${productId}:${slot}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const items: DeploymentBulkItemOutDto[] = [];
    for (const { userId, productId, slot } of targets) {
      // An update compares with the product's settings, so it needs all.
      const full = input.action === "update";
      const [record, user, product] = await Promise.all([
        DeploymentModel.findOne({
          userId,
          productId,
          ...slotFilter(slot),
        }).exec(),
        UserModel.findById(userId)
          .select(full ? "" : "email")
          .exec(),
        ProductModel.findById(productId)
          .select(full ? "" : "name")
          .exec(),
      ]);
      const item: DeploymentBulkItemOutDto = {
        user: { id: userId, email: user?.email ?? null },
        product: { id: productId, name: product?.name ?? null },
        slot,
        outcome: "skipped",
        run: null,
        message: null,
      };
      items.push(item);
      if (!user || !product || (!record && slot !== FIRST_SLOT)) {
        item.message = "Not found";
        continue;
      }
      try {
        const entitled = await entitlementService.canRunService(
          userId,
          productId,
          new Date(),
          slot,
        );
        // No record yet: a subscription never deployed, which turning on
        // may deploy for the first time.
        const update = full
          ? updateOf(
              user,
              product,
              record,
              (
                await userProductService.variantSchedule(
                  userId,
                  productId,
                  new Date(),
                  slot,
                )
              ).current?.variantId,
            )
          : null;
        const plan = bulkPlan(
          input.action,
          record?.state ?? "notDeployed",
          entitled,
          update,
        );
        if ("skip" in plan) {
          item.message = plan.skip;
          continue;
        }
        await this.start(userId, productId, plan.run, startedBy, "admin", slot);
        item.outcome = "started";
        item.run = plan.run;
      } catch (error) {
        item.outcome =
          error instanceof DeploymentBusyError ? "skipped" : "refused";
        item.message = messageOf(error);
      }
    }

    const count = (outcome: DeploymentBulkItemOutDto["outcome"]) =>
      items.filter((item) => item.outcome === outcome).length;
    const result: DeploymentBulkOutDto = {
      started: count("started"),
      skipped: count("skipped"),
      refused: count("refused"),
      items,
    };
    logger.info(
      `Bulk ${input.action} by ${startedBy}: ${result.started} started, ${result.skipped} skipped, ${result.refused} refused`,
      SOURCE,
      "bulk",
    );
    return result;
  }

  /**
   * Turns off every deployment whose subscription has ended and that may
   * still be running. Called on a schedule; returns how many it started.
   */
  async turnOffLapsed(now: Date = new Date()): Promise<number> {
    const candidates = await DeploymentModel.find({
      state: { $in: ["running", "failed"] },
    }).exec();
    let started = 0;
    for (const deployment of candidates) {
      const userId = String(deployment.userId);
      const productId = String(deployment.productId);
      const [entitled, latestRun] = await Promise.all([
        entitlementService.canRunService(
          userId,
          productId,
          now,
          slotOf(deployment.slot),
        ),
        this.latestRunOf(deployment),
      ]);
      if (!shouldAutoTurnOff(deployment.state, entitled, latestRun)) continue;
      try {
        await this.launch(deployment, "turnOff", null);
        started++;
        logger.info(
          `Subscription ended: turning off deployment ${deployment.id}`,
          SOURCE,
          "turnOffLapsed",
        );
      } catch (error) {
        // Another build's: not ours to change, and no reason to stop here.
        if (error instanceof OutsideStageError) continue;
        // Busy: something else is running on it; the next sweep checks again.
        if (!(error instanceof DeploymentBusyError)) throw error;
      }
    }
    return started;
  }

  /**
   * Redeploys running services onto the variant their subscription is on
   * now, when the customer chose to have that done by itself: a switch
   * that starts at once, or a period on another variant that has begun.
   * A service that failed is left for an admin. Returns how many
   * redeploys it started.
   */
  async applyPendingVariants(now: Date = new Date()): Promise<number> {
    const candidates = await DeploymentModel.find({
      state: "running",
      dokploy: { $ne: null },
    }).exec();
    let started = 0;
    for (const deployment of candidates) {
      const schedule = await userProductService.variantSchedule(
        String(deployment.userId),
        String(deployment.productId),
        now,
        slotOf(deployment.slot),
      );
      const current = schedule.current;
      const pending = variantPending(
        deployment.state,
        true,
        deployment.deployedVariantId ?? null,
        current?.variantId ?? null,
      );
      // Most services have nothing pending: skip the run lookup for them.
      if (!pending || current?.applyVariant !== "auto") continue;
      const latestRun = await this.latestRunOf(deployment);
      if (!shouldAutoApplyVariant(pending, current.applyVariant, latestRun)) {
        continue;
      }
      // The new variant may ask for values the old one did not. Redeploying
      // without them would fail and leave the service marked failed while
      // the old variant still runs, so wait for the customer to fill them.
      const product = await ProductModel.findById(deployment.productId).exec();
      const settings = product
        ? deploymentFor(product, current.variantId)
        : null;
      if (
        !settings ||
        missingValues(settings.variables, filledValuesOf(deployment)).length > 0
      ) {
        continue;
      }
      try {
        await this.launch(deployment, "redeploy", null);
        started++;
        logger.info(
          `Variant changed: redeploying deployment ${deployment.id} on ${current.variantId}`,
          SOURCE,
          "applyPendingVariants",
        );
      } catch (error) {
        // Another build's: not ours to change, and no reason to stop here.
        if (error instanceof OutsideStageError) continue;
        // Busy: something else is running on it; the next sweep checks again.
        if (!(error instanceof DeploymentBusyError)) throw error;
      }
    }
    return started;
  }

  /** The deployment's latest run, as the sweep rules read it. */
  private async latestRunOf(deployment: DeploymentDoc): Promise<{
    action: RunAction;
    automatic: boolean;
    failed: boolean;
  } | null> {
    const latest = await DeploymentRunModel.findOne({
      deploymentId: deployment._id,
    })
      .sort({ startedAt: -1 })
      .exec();
    return latest
      ? {
          action: latest.action,
          automatic: latest.startedBy === null,
          failed: latest.status === "failed",
        }
      : null;
  }

  /**
   * Admin: brings every deployment's stored state in step with what its
   * containers really do in Dokploy, and checks each host: registered as a
   * domain in Dokploy, and on (routed, with its DNS record) in Cloudflare.
   * One deployment failing does not stop the rest. Nothing is started,
   * stopped or routed here; only our own records change.
   */
  async syncAll(): Promise<DeploymentSyncOutDto> {
    // Asked once up front: without Dokploy nothing can be checked.
    await dokployService.listProjects();

    let routed: Set<string> | null = null;
    let cloudflareError: string | null = null;
    try {
      routed = await cloudflareService.routedHostnames();
    } catch (error) {
      cloudflareError = messageOf(error);
    }

    const records = await DeploymentModel.find().sort({ updatedAt: -1 }).exec();
    const [users, products] = await Promise.all([
      UserModel.find({
        _id: { $in: records.map((record) => record.userId) },
      }).exec(),
      ProductModel.find({
        _id: { $in: records.map((record) => record.productId) },
      }).exec(),
    ]);
    const userOf = new Map(users.map((item) => [item.id, item]));
    const productOf = new Map(products.map((item) => [item.id, item]));

    const found: (DeploymentSyncItemOutDto | null)[] = records.map(() => null);
    let next = 0;
    const worker = async () => {
      while (next < records.length) {
        const index = next++;
        const record = records[index];
        const user = userOf.get(String(record.userId));
        const product = productOf.get(String(record.productId));
        // Like the overview: records of a deleted user or product are left out.
        if (!user || !product) continue;
        found[index] = await this.syncOne(record, user, product, routed);
      }
    };
    await Promise.all(Array.from({ length: SYNC_CONCURRENCY }, worker));

    const items = found.flatMap((item) => (item ? [item] : []));
    const count = (outcome: DeploymentSyncItemOutDto["outcome"]) =>
      items.filter((item) => item.outcome === outcome).length;
    const result: DeploymentSyncOutDto = {
      checked: items.length - count("skipped") - count("failed"),
      changed: count("changed"),
      skipped: count("skipped"),
      failed: count("failed"),
      domainIssues: items.reduce(
        (sum, item) =>
          sum + item.domains.filter((domain) => domain.issue !== null).length,
        0,
      ),
      cloudflareError,
      items,
    };
    logger.info(
      `Synced deployments: ${result.checked} checked, ${result.changed} changed, ${result.skipped} skipped, ${result.failed} failed, ${result.domainIssues} host issue(s)`,
      SOURCE,
      "syncAll",
    );
    return result;
  }

  /** Syncs one deployment. Never throws: a failure is the item's outcome. */
  private async syncOne(
    record: DeploymentDoc,
    user: UserDoc,
    product: ProductDoc,
    routed: Set<string> | null,
  ): Promise<DeploymentSyncItemOutDto> {
    const item: DeploymentSyncItemOutDto = {
      user: { id: user.id, email: user.email },
      product: { id: product.id, name: product.name },
      slot: slotOf(record.slot),
      outcome: "unchanged",
      from: record.state,
      to: record.state,
      containers: null,
      message: null,
      domains: [],
    };
    if (BUSY_STATES.includes(record.state) && this.active.has(record.id)) {
      return { ...item, outcome: "skipped", message: "A run is in progress" };
    }

    try {
      const notes: string[] = [];
      let cleared = false;
      if (BUSY_STATES.includes(record.state)) {
        // Busy, yet no run works on it here: one died and left it stuck.
        if (!(await this.clearStuck(record))) {
          return {
            ...item,
            outcome: "skipped",
            message: "A run started meanwhile",
          };
        }
        cleared = true;
        notes.push(
          `It was stuck ${item.from}: the run had stopped mid-way and is now marked failed`,
        );
      }

      const link = record.dokploy;
      let actual: ActualContainers | null = null;
      let registered: string[] | null = null;
      if (link && (await dokployService.composeExists(link.composeId))) {
        const appName = link.appName || record.name;
        if (!appName) throw new Error("Its name in Dokploy is not known");
        [actual, registered] = await Promise.all([
          dokployService.containersState(appName),
          dokployService.domainHosts(link.composeId),
        ]);
        // Pushed before fingerprints were kept: take them from what Dokploy
        // holds, so its update status is known.
        if (!record.pushed) {
          const content = await dokployService.composeContent(link.composeId);
          if (content) {
            const pushed = {
              ...fingerprintOf(content.composeFile, content.env),
              at: null,
            };
            await DeploymentModel.updateOne(
              { _id: record._id, pushed: null },
              { $set: { pushed } },
            ).exec();
            record.pushed = pushed;
          }
        }
      } else if (link || record.state !== "notDeployed") {
        actual = "missing";
        registered = [];
        if (link) notes.push("Its compose is gone from Dokploy");
      }
      item.containers = actual;

      const to = actual ? syncedState(record.state, actual) : record.state;
      const forgetLink = actual === "missing" && link !== null;
      if (to !== record.state || forgetLink) {
        // Only while no run took it meanwhile: a run's state wins.
        const saved = await DeploymentModel.findOneAndUpdate(
          { _id: record._id, state: record.state },
          { $set: { state: to, ...(forgetLink ? { dokploy: null } : {}) } },
          { new: true },
        ).exec();
        if (!saved) {
          return {
            ...item,
            outcome: "skipped",
            message: "A run started meanwhile",
          };
        }
        item.to = to;
        item.outcome = "changed";
        if (to !== record.state) await this.syncMonitorsTo(record, to);
      } else if (cleared) {
        item.to = record.state;
        item.outcome = "changed";
      }

      const config = deploymentFor(product, record.deployedVariantId);
      const expected =
        config && env.deployDomain
          ? resolveDeployment(
              config,
              builtInsFor(
                user,
                user.deployUsername ?? usernameFromEmail(user.email),
                product,
                slotOf(record.slot),
                record,
              ),
              valuesOf(record),
            ).domains.map(({ host }) => host)
          : [];
      const stale: string[] = [];
      for (const host of new Set([...expected, ...record.routedHosts])) {
        let on: boolean | null = null;
        if (routed) {
          try {
            const pointed = await cloudflareService.pointsToTunnel(host);
            on = routed.has(host) && pointed;
            if (!routed.has(host) && !pointed) stale.push(host);
          } catch (error) {
            notes.push(`${host}: ${messageOf(error)}`);
          }
        }
        const check = {
          registered: registered ? registered.includes(host) : null,
          on,
        };
        const domain: DeploymentSyncDomainOutDto = {
          host,
          ...check,
          issue: domainIssue(to, check),
        };
        item.domains.push(domain);
      }

      // Hosts we thought we had in Cloudflare and that are gone there.
      const forgotten = record.routedHosts.filter((host) =>
        stale.includes(host),
      );
      if (forgotten.length > 0) {
        await DeploymentModel.updateOne(
          { _id: record._id },
          { $pull: { routedHosts: { $in: forgotten } } },
        ).exec();
        item.outcome = "changed";
        notes.push(`No longer in Cloudflare: ${forgotten.join(", ")}`);
      }

      item.message = notes.length > 0 ? notes.join(". ") : null;
      return item;
    } catch (error) {
      logger.warn(
        `Deployment ${record.id} could not be synced: ${messageOf(error)}`,
        SOURCE,
        "syncOne",
      );
      return { ...item, outcome: "failed", message: messageOf(error) };
    }
  }

  /**
   * Fails the runs left "running" on a deployment no run works on, and
   * moves it out of its busy state to "failed", as a restart would.
   * Returns false when a run took it meanwhile; `record` then is untouched.
   */
  private async clearStuck(record: DeploymentDoc): Promise<boolean> {
    const runs = await DeploymentRunModel.find({
      deploymentId: record._id,
      status: "running",
    }).exec();
    if (this.active.has(record.id)) return false;
    const freed = await DeploymentModel.findOneAndUpdate(
      { _id: record._id, state: record.state },
      { $set: { state: "failed" } },
      { new: true },
    ).exec();
    if (!freed) return false;
    for (const run of runs) {
      const step =
        run.steps.find((item) => item.status === "running") ??
        run.steps.find((item) => item.status === "pending");
      await this.failRun(
        run,
        step?.key ?? null,
        "Stuck: this run stopped mid-way and a sync found it. Check Dokploy and Cloudflare, then run it again",
      );
    }
    record.state = "failed";
    logger.warn(
      `Deployment ${record.id} was stuck; ${runs.length} run(s) marked failed`,
      SOURCE,
      "clearStuck",
    );
    return true;
  }

  /**
   * After a sync changed the state: checks resume for a service found
   * running and pause for one found off, so being off is not downtime.
   * An extra, like `syncMonitors`: a failure is only logged.
   */
  private async syncMonitorsTo(
    record: DeploymentDoc,
    to: DeploymentInterface["state"],
  ): Promise<void> {
    if (!uptimeKumaService.configured || record.monitors.length === 0) return;
    try {
      if (to === "stopped") {
        for (const { monitorId } of record.monitors) {
          await uptimeKumaService.pauseMonitor(monitorId);
        }
      } else if (to === "running") {
        const monitors: DeploymentMonitor[] = [];
        for (const { host, monitorId } of record.monitors) {
          monitors.push({
            host,
            monitorId: await uptimeKumaService.ensureMonitor(host, monitorId),
          });
        }
        await DeploymentModel.updateOne(
          { _id: record._id },
          { $set: { monitors } },
        ).exec();
      }
    } catch (error) {
      logger.warn(
        `Deployment ${record.id}: Uptime Kuma is out of step after a sync: ${messageOf(error)}`,
        SOURCE,
        "syncMonitorsTo",
      );
    }
  }

  /**
   * After a restart of this server, runs that were going on are marked
   * failed (they stopped mid-way) and admins are told.
   */
  async recoverInterruptedRuns(): Promise<void> {
    // "reset" (erase, then deploy) became "erase" (erase only). Old runs
    // keep their history under the new name.
    // Straight on the collection: "reset" is no longer a known action.
    await DeploymentRunModel.collection.updateMany(
      { action: "reset" },
      { $set: { action: "erase" } },
    );
    const runs = await DeploymentRunModel.find({ status: "running" }).exec();
    for (const run of runs) {
      const step =
        run.steps.find((item) => item.status === "running") ??
        run.steps.find((item) => item.status === "pending");
      await this.failRun(
        run,
        step?.key ?? null,
        "Interrupted: the server restarted while this step ran. Check Dokploy and Cloudflare, then run it again",
      );
    }
    if (runs.length > 0) {
      logger.warn(
        `Marked ${runs.length} interrupted deployment run(s) as failed`,
        SOURCE,
        "recoverInterruptedRuns",
      );
    }
  }

  // ---------------------------------------------------------------- pipeline

  private async launch(
    deployment: DeploymentDoc,
    action: RunAction,
    startedBy: string | null,
    subject: RunSubject = {},
  ): Promise<void> {
    await this.assertInStage(deployment);
    const release = this.hold(deployment.id);
    const claimed = await DeploymentModel.findOneAndUpdate(
      { _id: deployment._id, state: { $nin: BUSY_STATES } },
      { $set: { state: STATE_DURING[action] } },
      { new: true },
    )
      .exec()
      .catch((error: unknown) => {
        release();
        throw error;
      });
    if (!claimed) {
      release();
      throw new DeploymentBusyError(
        "Something is already in progress. Wait for it to finish",
      );
    }

    let run: RunDoc;
    try {
      run = await this.createRun(deployment, action, startedBy, subject);
    } catch (error) {
      // No run to follow: give the deployment back instead of leaving it busy.
      await DeploymentModel.updateOne(
        { _id: deployment._id, state: STATE_DURING[action] },
        { $set: { state: deployment.state } },
      ).exec();
      release();
      throw error;
    }

    void this.execute(run)
      .catch(async (error: unknown) => {
        logger.error(
          `Deployment run ${run.id} crashed: ${messageOf(error)}`,
          SOURCE,
          "launch",
        );
        // Never leave it busy: mark the run and the deployment failed.
        if (run.status === "running") {
          const step = run.steps.find((item) => item.status === "running");
          await this.failRun(
            run,
            step?.key ?? null,
            `Crashed: ${messageOf(error)}`,
          ).catch(() => undefined);
        }
      })
      .finally(release);
  }

  /**
   * Refuses, before anything changes, a service that is in another build's
   * Dokploy environment. When Dokploy cannot be asked the run goes on: each
   * change asks again and fails with the real reason.
   */
  private async assertInStage(deployment: DeploymentDoc): Promise<void> {
    if (!deployment.dokploy) return;
    let outside: string | null;
    try {
      outside = await dokployService.outsideStage(deployment.dokploy.composeId);
    } catch (error) {
      if (error instanceof DokployUnreachableError) return;
      throw error;
    }
    if (outside) throw new OutsideStageError(outside);
  }

  /**
   * Refuses a name that another build's service has. Both would keep their
   * data in the same folder of the server and want the same address.
   */
  private assertNameFreeElsewhere(
    environment: DokployEnvironment,
    name: string,
  ): void {
    const other = environment.elsewhere.find((item) => item.name === name);
    if (!other) return;
    throw new Error(
      `Dokploy already has a compose named "${name}" in its "${other.environment}" environment, which would share its folders and address`,
    );
  }

  private async createRun(
    deployment: DeploymentDoc,
    action: RunAction,
    startedBy: string | null,
    { command, template }: RunSubject,
  ): Promise<RunDoc> {
    const choice = deployment.template;
    const product = await ProductModel.findById(deployment.productId)
      .select("deployment.siteSetup")
      .exec();
    return DeploymentRunModel.create({
      deploymentId: deployment._id,
      userId: deployment.userId,
      productId: deployment.productId,
      action,
      status: "running",
      command: command ? { id: command.id, label: command.label } : null,
      template: template ?? null,
      steps: pipelineFor(
        action,
        product?.deployment?.siteSetup,
        Boolean(choice && !choice.appliedAt),
      ).map((step) => ({
        ...step,
        ...(command && step.key === "command" ? { label: command.label } : {}),
        status: "pending",
        error: null,
        startedAt: null,
        finishedAt: null,
      })),
      startedBy,
      startedAt: new Date(),
      finishedAt: null,
    });
  }

  private async execute(run: RunDoc): Promise<void> {
    const [deployment, product, user] = await Promise.all([
      DeploymentModel.findById(run.deploymentId).exec(),
      ProductModel.findById(run.productId).exec(),
      UserModel.findById(run.userId).exec(),
    ]);
    if (!deployment || !product || !user) {
      await this.failRun(
        run,
        run.steps[0]?.key ?? null,
        "The deployment, product or user no longer exists",
      );
      return;
    }
    const context: RunContext = {
      run,
      deployment,
      product,
      user,
      resolved: null,
      environmentId: null,
      resetFolders: [],
      variant: null,
    };

    for (const step of run.steps) {
      step.status = "running";
      step.startedAt = new Date();
      run.markModified("steps");
      await run.save();
      try {
        await this.runStep(step.key, context);
      } catch (error) {
        await this.failRun(run, step.key, messageOf(error));
        return;
      }
      step.status = "done";
      step.finishedAt = new Date();
      run.markModified("steps");
      await run.save();
    }

    run.status = "succeeded";
    run.finishedAt = new Date();
    await run.save();
    await DeploymentModel.updateOne(
      { _id: deployment._id },
      { $set: { state: STATE_AFTER[run.action] } },
    ).exec();
    await this.syncMonitors(context);
    await this.notifyOwner(run, true, product.name, context.variant?.name);
  }

  /**
   * Keeps Uptime Kuma in step with a run that succeeded: a deploy checks
   * every host, turning off pauses the checks. Monitoring is an extra, so
   * a failure here is logged and the run stays succeeded; the next deploy
   * or redeploy tries again.
   */
  private async syncMonitors(context: RunContext): Promise<void> {
    const { run, deployment } = context;
    if (
      !uptimeKumaService.configured ||
      run.action === "restart" ||
      run.action === "wipe" ||
      run.action === "erase" ||
      run.action === "command" ||
      run.action === "template"
    ) {
      return;
    }
    try {
      if (run.action === "turnOff") {
        for (const { monitorId } of deployment.monitors) {
          await uptimeKumaService.pauseMonitor(monitorId);
        }
        return;
      }

      const wanted = (context.resolved?.domains ?? []).map(({ host }) => host);
      let monitors: DeploymentMonitor[] = deployment.monitors.map(
        ({ host, monitorId }) => ({ host, monitorId }),
      );
      const save = () =>
        DeploymentModel.updateOne(
          { _id: deployment._id },
          { $set: { monitors } },
        ).exec();

      for (const host of wanted) {
        const existing = monitors.find((monitor) => monitor.host === host);
        const monitorId = await uptimeKumaService.ensureMonitor(
          host,
          existing?.monitorId ?? null,
        );
        if (existing?.monitorId === monitorId) continue;
        monitors = [
          ...monitors.filter((monitor) => monitor.host !== host),
          { host, monitorId },
        ];
        // Saved at once: a monitor nobody remembers would be made twice.
        await save();
      }
      for (const { host, monitorId } of [...monitors]) {
        if (wanted.includes(host)) continue;
        await uptimeKumaService.deleteMonitor(monitorId);
        monitors = monitors.filter((monitor) => monitor.host !== host);
        await save();
      }
    } catch (error) {
      logger.warn(
        `Deployment ${deployment.id}: Uptime Kuma is out of step after ${run.action}: ${messageOf(error)}`,
        SOURCE,
        "syncMonitors",
      );
    }
  }

  /** Each monitored host's status, leaving out ones Kuma cannot report. */
  private statusOf(deployment: DeploymentDoc | null): ServiceStatusOutDto[] {
    if (!deployment || deployment.state !== "running") return [];
    if (!uptimeKumaService.configured) return [];
    return deployment.monitors.flatMap(({ host, monitorId }) => {
      const status = uptimeKumaService.status(monitorId);
      return status ? [{ host, ...status }] : [];
    });
  }

  private async runStep(key: string, context: RunContext): Promise<void> {
    switch (key) {
      case "check":
        return this.stepCheck(context);
      case "dokploy":
        return this.stepDokploy(context);
      case "siteSetup":
        return this.stepSiteSetup(context);
      case "firstTemplate":
        return this.stepFirstTemplate(context);
      case "useTemplate":
        return this.stepUseTemplate(context);
      case "route":
        return this.stepRoute(context);
      case "restart":
        return this.stepRestart(context);
      case "ready":
        return this.stepReady(context);
      case "stop":
        return this.stepStop(context);
      case "wipeCheck":
        return this.stepWipeCheck(context);
      case "wipe":
        return this.stepWipe(context);
      case "unroute":
        return this.stepUnroute(context);
      case "remove":
        return this.stepRemove(context);
      case "command":
        return this.stepCommand(context);
      default:
        throw new Error(`Unknown step "${key}"`);
    }
  }

  /** Subscription, settings, Dokploy, Cloudflare, and no clashes. */
  private async stepCheck(context: RunContext): Promise<void> {
    const { deployment, product, user } = context;
    if (!env.deployDomain) {
      throw new Error("DEPLOY_DOMAIN is not set in the backend .env");
    }
    const config = product.deployment;
    if (!config) throw new Error("The product has no deployment settings");
    if (config.siteSetup && !env.deploySecret) {
      throw new Error(
        "DEPLOY_SECRET in the backend .env is missing or shorter than 32 characters, so the site cannot be set up",
      );
    }
    if (!config.name) {
      throw new Error(
        "The product's deployment has no name. Edit the product and save it",
      );
    }
    const slot = slotOf(deployment.slot);
    if (
      !(await entitlementService.canRunService(
        user.id,
        product.id,
        new Date(),
        slot,
      ))
    ) {
      throw new Error("The subscription is no longer active");
    }
    // The variant the subscription is on now decides what is deployed.
    const schedule = await userProductService.variantSchedule(
      user.id,
      product.id,
      new Date(),
      slot,
    );
    const variant = variantOf(product, schedule.current?.variantId);
    if (!variant?.composeFile) {
      throw new Error(
        `The subscription is on variant "${schedule.current?.variantId}", which the product no longer has`,
      );
    }
    context.variant = variant;
    const settings = variant.deployment ?? config;
    this.assertFilled(settings.variables, deployment);
    // A website after the first needs its own name and folders: a product
    // still on ${USERNAME} would put it on top of the customer's first one.
    if (config.siteSetup && slot !== FIRST_SLOT) {
      const problem = websiteSetupProblem(
        config.siteSetup,
        settings,
        variant.composeFile,
      );
      if (problem) throw new Error(problem);
    }

    const username = await this.ensureUsername(user);
    const resolved = effectiveOf(
      settings,
      builtInsFor(user, username, product, slot, deployment),
      deployment,
    );
    context.resolved = resolved;

    const environment = await dokployService.getEnvironment(config.projectId);
    context.environmentId = environment.environmentId;
    if (
      deployment.dokploy &&
      !(await dokployService.composeExists(deployment.dokploy.composeId))
    ) {
      // Deleted in Dokploy: the next step creates it again.
      deployment.dokploy = null;
      await deployment.save();
    }
    if (!deployment.dokploy) {
      const holder = await this.liveHolderOf(resolved.name, deployment._id);
      if (holder) {
        throw new Error(
          holder.userId.equals(deployment.userId)
            ? `This customer's deployment of another product is already named "${resolved.name}"`
            : `Another customer's deployment is already named "${resolved.name}"`,
        );
      }
      if (environment.composes.some((item) => item.name === resolved.name)) {
        throw new Error(
          `Dokploy already has a compose named "${resolved.name}" in project ${config.projectId}`,
        );
      }
      this.assertNameFreeElsewhere(environment, resolved.name);
    }

    await cloudflareService.checkAvailable();
    for (const { host } of resolved.domains) {
      if (deployment.routedHosts.includes(host)) continue;
      const owner = await DeploymentModel.exists({
        _id: { $ne: deployment._id },
        routedHosts: host,
      });
      if (owner) {
        throw new Error(`${host} is used by another customer's deployment`);
      }
      if (await cloudflareService.isHostInUse(host)) {
        throw new Error(
          `${host} already has a Cloudflare tunnel route or DNS record that this deployment did not make`,
        );
      }
    }
  }

  /**
   * Before deleting data: the service is off and the folders are this
   * customer's only. An admin's wipe needs the subscription over; a
   * customer's erase needs it still active. Resolved with the username the
   * customer was deployed under, so the folders are the ones used.
   */
  private async stepWipeCheck(context: RunContext): Promise<void> {
    const { deployment, product, user, run } = context;
    // The data is the running variant's; every variant mounts the same.
    const config = deploymentFor(product, deployment.deployedVariantId);
    if (!config) throw new Error("The product has no deployment settings");
    if (!user.deployUsername) {
      throw new Error("It was never deployed, so there is no data");
    }
    const entitled = await entitlementService.canRunService(
      user.id,
      product.id,
      new Date(),
      slotOf(deployment.slot),
    );
    if (run.action === "wipe" && entitled) {
      throw new Error(
        "The subscription is active again, so its data is kept. Nothing was erased",
      );
    }
    if (run.action === "erase" && !entitled) {
      throw new Error(
        "The subscription is no longer active. Nothing was erased",
      );
    }
    const resolved = effectiveOf(
      config,
      builtInsFor(
        user,
        user.deployUsername,
        product,
        slotOf(deployment.slot),
        deployment,
      ),
      deployment,
    );
    const { folders } = resetFoldersOf(
      config,
      resolved,
      composeFileOf(overridesOf(deployment), config.composeFile),
    );
    if (folders.length === 0) {
      throw new Error(
        "The compose file mounts no host folder that is this customer's only and inside DEPLOY_DATA_ROOTS, so there is nothing to erase",
      );
    }
    await this.assertFoldersAreOwn(deployment, folders);
    // Folders are named after the customer, so another build's service of the
    // same name keeps its data in these very ones.
    const environment = await dokployService.getEnvironment(config.projectId);
    this.assertNameFreeElsewhere(environment, resolved.name);
    if (
      environment.composes.some(
        (item) =>
          item.name === resolved.name &&
          item.composeId !== deployment.dokploy?.composeId,
      )
    ) {
      throw new Error(
        `Another service in Dokploy is also named "${resolved.name}" and uses the same folders. Nothing was erased`,
      );
    }
    context.resolved = resolved;
    context.resetFolders = folders;
  }

  /** Creates the compose when needed, pushes settings, deploys, waits. */
  private async stepDokploy(context: RunContext): Promise<void> {
    const { deployment, product, run } = context;
    const config = product.deployment;
    const { resolved, variant } = context;
    // An admin's replacement wins over the variant's own.
    const composeFile = variant?.composeFile
      ? composeFileOf(overridesOf(deployment), variant.composeFile)
      : null;
    if (
      !config ||
      !resolved ||
      !context.environmentId ||
      !variant ||
      !composeFile
    ) {
      throw new Error("The check step did not finish");
    }

    if (!deployment.dokploy) {
      const compose = await dokployService.createCompose({
        environmentId: context.environmentId,
        name: resolved.name,
        composeFile,
      });
      deployment.dokploy = {
        projectId: config.projectId,
        environmentId: context.environmentId,
        composeId: compose.composeId,
        appName: compose.appName,
      };
      deployment.name = resolved.name;
      await deployment.save();
    }

    const { composeId } = deployment.dokploy;
    const envFile = toEnvFile(resolved.env);
    await dokployService.updateCompose(composeId, {
      composeFile,
      env: envFile,
    });
    // Dokploy has this variant's compose now, even if the deploy fails.
    const pushed = { ...fingerprintOf(composeFile, envFile), at: new Date() };
    deployment.deployedVariantId = variant.id;
    deployment.pushed = pushed;
    await DeploymentModel.updateOne(
      { _id: deployment._id },
      { $set: { deployedVariantId: variant.id, pushed } },
    ).exec();
    await dokployService.syncDomains(composeId, resolved.domains);
    await dokployService.deployAndWait(
      composeId,
      `${ACTION_LABELS[run.action]} by the app`,
    );
  }

  /**
   * Sets an Instatic website up once its address is routed: the site,
   * our owner account, the Customer role and the customer's invitation.
   * Repeating it changes nothing that exists. A new invitation is emailed;
   * an email that fails does not fail the run, since the customer can ask
   * for a new link from their dashboard.
   */
  private async stepSiteSetup(context: RunContext): Promise<void> {
    const { deployment, product, user, resolved } = context;
    if (product.deployment?.siteSetup !== "instatic") return;
    if (!resolved) throw new Error("The check step did not finish");
    const { site, host } = instaticSiteOf(deployment, resolved);
    const result = await site.bootstrap({
      siteName: user.fullName?.trim() || host,
      ownerEmail: siteOwnerEmail(),
      customerEmail: user.email,
    });
    if (!result.invitation) return;
    const sent = await mailer.sendWebsiteInvitation(user.email, {
      siteAddress: host,
      link: result.invitation.link,
      expiresAt: new Date(result.invitation.expiresAt),
    });
    if (!sent) {
      logger.warn(
        `Deployment ${deployment.id}: the website invitation email could not be sent`,
        SOURCE,
        "stepSiteSetup",
      );
    }
  }

  /**
   * Puts the chosen template on the new site. The site works without it, so
   * a failure is kept for the customer to try again and for admins to see,
   * and the run goes on.
   */
  private async stepFirstTemplate(context: RunContext): Promise<void> {
    const { deployment, user, run, resolved } = context;
    const choice = deployment.template;
    if (!choice || choice.appliedAt) return;
    try {
      if (!resolved) throw new Error("The check step did not finish");
      const { site } = instaticSiteOf(deployment, resolved);
      const templateId = String(choice.productId);
      await websiteTemplateService.usable(user.id as string, templateId);
      await site.applyTemplate(
        await productService.readTemplateFile(templateId),
        { applyId: choice.applyId, branchName: null },
      );
      await this.saveTemplateOutcome(deployment, choice.applyId, null);
    } catch (error) {
      const reason = messageOf(error);
      const step = run.steps.find((item) => item.key === "firstTemplate");
      if (step) step.error = reason;
      logger.warn(
        `Deployment ${deployment.id}: the chosen template was not added: ${reason}`,
        SOURCE,
        "stepFirstTemplate",
      );
      await this.saveTemplateOutcome(
        deployment,
        choice.applyId,
        templateProblemFor(error),
      );
      await this.notifyAdmins(run, "firstTemplate", reason).catch(
        (mailError: unknown) => {
          logger.error(
            `Could not tell admins about run ${run.id}: ${messageOf(mailError)}`,
            SOURCE,
            "stepFirstTemplate",
          );
        },
      );
    }
  }

  /** Whether the chosen template is on the site now, or why not. */
  private async saveTemplateOutcome(
    deployment: DeploymentDoc,
    applyId: string,
    problem: string | null,
  ): Promise<void> {
    await DeploymentModel.updateOne(
      { _id: deployment._id, "template.applyId": applyId },
      {
        $set: {
          "template.appliedAt": problem === null ? new Date() : null,
          "template.problem": problem,
        },
      },
    ).exec();
  }

  /** The site export to put on: a template still owned, or the blank site. */
  private async bundleOf(userId: string, use: TemplateUse): Promise<Buffer> {
    if (!use.productId) return blankSiteBundle();
    const templateId = String(use.productId);
    await websiteTemplateService.usable(userId, templateId);
    return productService.readTemplateFile(templateId);
  }

  /** Puts a template or a blank site on the website, as the run says. */
  private async stepUseTemplate(context: RunContext): Promise<void> {
    const { run, deployment, product, user } = context;
    const use = run.template;
    if (!use) throw new Error("The run does not say which template");
    try {
      const { site } = this.siteOf(deployment, product, user);
      const result = await site.applyTemplate(
        await this.bundleOf(user.id as string, use),
        { applyId: use.applyId, branchName: use.branchName },
      );
      use.branchName = result.branch?.name ?? null;
    } catch (error) {
      use.problem = templateProblemFor(error);
      if (use.target === "main") {
        await this.saveTemplateOutcome(deployment, use.applyId, use.problem);
      }
      throw error;
    } finally {
      run.markModified("template");
    }
    if (use.target === "main") {
      await this.saveTemplateOutcome(deployment, use.applyId, null);
    }
  }

  /** Routes the wanted hosts and drops ones the product no longer has. */
  private async stepRoute(context: RunContext): Promise<void> {
    const { deployment } = context;
    const wanted = (context.resolved?.domains ?? []).map(({ host }) => host);
    for (const host of wanted) {
      await cloudflareService.addRoute(host);
      await DeploymentModel.updateOne(
        { _id: deployment._id },
        { $addToSet: { routedHosts: host } },
      ).exec();
    }
    for (const host of deployment.routedHosts) {
      if (wanted.includes(host)) continue;
      await cloudflareService.removeRoute(host);
      await DeploymentModel.updateOne(
        { _id: deployment._id },
        { $pull: { routedHosts: host } },
      ).exec();
    }
  }

  private async stepRestart({ deployment }: RunContext): Promise<void> {
    if (!deployment.dokploy) throw new Error("Nothing has been deployed yet");
    const { composeId, appName } = deployment.dokploy;
    if (!(await dokployService.composeExists(composeId))) {
      throw new Error(
        "The compose is gone from Dokploy, so there is nothing to restart. Deploy again to create it",
      );
    }
    await dokployService.stopCompose(composeId, appName);
    await dokployService.startCompose(composeId, appName);
  }

  /**
   * Waits for the hosts to answer. A slow start is logged, not a failure:
   * the containers are up, and Uptime Kuma reports what happens next.
   */
  private async stepReady(context: RunContext): Promise<void> {
    const { deployment } = context;
    const hosts = context.resolved
      ? context.resolved.domains.map(({ host }) => host)
      : deployment.routedHosts;
    const silent = await waitUntilAnswering(hosts);
    if (silent.length > 0) {
      logger.warn(
        `Deployment ${deployment.id}: still not answering after the deploy: ${silent.join(", ")}`,
        SOURCE,
        "stepReady",
      );
    }
  }

  /**
   * Stops the compose. One already gone from Dokploy (deleted there by
   * hand, say) has nothing left to stop: the link is forgotten and the run
   * goes on, so turning off still takes the address offline.
   */
  private async stepStop({ deployment }: RunContext): Promise<void> {
    if (!deployment.dokploy) return;
    const { composeId, appName } = deployment.dokploy;
    if (!(await dokployService.composeExists(composeId))) {
      logger.warn(
        `Deployment ${deployment.id}: compose ${composeId} is gone from Dokploy, so there is nothing to stop`,
        SOURCE,
        "stepStop",
      );
      deployment.dokploy = null;
      await DeploymentModel.updateOne(
        { _id: deployment._id },
        { $set: { dokploy: null } },
      ).exec();
      return;
    }
    await dokployService.stopCompose(composeId, appName);
  }

  /**
   * Empties the customer's own host folders. Dokploy's API cannot touch
   * the host's disk, so a one-off container that mounts them does it.
   */
  private async stepWipe(context: RunContext): Promise<void> {
    const config = context.product.deployment;
    const folders = context.resetFolders;
    if (!config || folders.length === 0) {
      throw new Error("The check step did not finish");
    }
    // Checked again right where it matters.
    for (const folder of folders) {
      if (!isUnderDataRoot(folder, env.deployDataRoots)) {
        throw new Error(`${folder} is not inside DEPLOY_DATA_ROOTS`);
      }
    }
    logger.info(
      `Deployment ${context.deployment.id}: erasing ${folders.join(", ")}`,
      SOURCE,
      "stepWipe",
    );
    await dokployService.runOnce({
      projectId: config.projectId,
      // New every time, so it can never be an existing compose's name.
      name: `wipe-${context.deployment.id}-${Date.now().toString(36)}`,
      composeFile: wipeComposeFile(folders),
      title: `Erase the customer's data (${context.run.action === "wipe" ? "deleted by an admin" : "erased by the customer"} in the app)`,
    });
  }

  /**
   * Throws unless emptying `folders` leaves every other deployment alone,
   * of any customer and any product. Stops, for example, a customer whose
   * username is the name of a folder another product keeps its data in.
   */
  private async assertFoldersAreOwn(
    deployment: DeploymentDoc,
    folders: string[],
  ): Promise<void> {
    const others = await DeploymentModel.find({
      _id: { $ne: deployment._id },
    }).exec();
    const [products, owners] = await Promise.all([
      ProductModel.find({
        _id: { $in: others.map((other) => other.productId) },
      }).exec(),
      UserModel.find({
        _id: { $in: others.map((other) => other.userId) },
      }).exec(),
    ]);
    const productOf = new Map(products.map((item) => [item.id, item]));
    const ownerOf = new Map(owners.map((item) => [item.id, item]));

    for (const other of others) {
      const product = productOf.get(String(other.productId));
      const owner = ownerOf.get(String(other.userId));
      const config = product?.deployment;
      if (!product || !config || !owner) continue;
      const resolved = effectiveOf(
        config,
        builtInsFor(
          owner,
          owner.deployUsername ?? usernameFromEmail(owner.email),
          product,
          slotOf(other.slot),
          other,
        ),
        other,
      );
      const otherCompose = composeFileOf(
        overridesOf(other),
        config.composeFile,
      );
      const mounted = hostPaths(otherCompose, resolved.env);
      if (mounted === null) {
        throw new Error(
          `Product "${product.name}" mounts a path that cannot be read, so it is not certain the folders to erase are this customer's only`,
        );
      }
      const theirs = resetFoldersOf(config, resolved, otherCompose).folders;
      for (const folder of folders) {
        const clash =
          mounted.find((path) => isInside(path, folder)) ??
          theirs.find((path) => isInside(folder, path));
        if (clash) {
          throw new Error(
            `${folder} overlaps ${clash}, which ${owner.email}'s "${product.name}" also uses. Nothing was erased`,
          );
        }
      }
    }
  }

  /**
   * Runs the run's command in its service's container. Dokploy's API has
   * no exec, so a one-off container with the Docker socket does it. The
   * command is read from the product now, so an admin's fix applies.
   */
  private async stepCommand(context: RunContext): Promise<void> {
    const { run, deployment, product } = context;
    const config = deploymentFor(product, deployment.deployedVariantId);
    const command = config?.commands.find(
      (item) => item.id === run.command?.id,
    );
    if (!config || !command) {
      throw new Error("The command was removed from the product");
    }
    if (!deployment.dokploy?.appName) {
      throw new Error("Nothing has been deployed yet");
    }
    logger.info(
      `Deployment ${deployment.id}: running command ${command.id} (${command.label}) in ${command.serviceName}`,
      SOURCE,
      "stepCommand",
    );
    await dokployService.runOnce({
      projectId: config.projectId,
      // New every time, so it can never be an existing compose's name.
      name: `cmd-${deployment.id}-${Date.now().toString(36)}`,
      composeFile: commandComposeFile({
        appName: deployment.dokploy.appName,
        serviceName: command.serviceName,
        command: command.command,
      }),
      title: `Run "${command.label}" (started by the app)`,
    });
  }

  /**
   * After an erase: takes away everything the service had, so it is as if
   * it was never deployed. Its settings go back to the product's too: the
   * customer's values, set-once ones included, so they choose them afresh
   * (a first admin password is useless without its data), and any admin
   * overrides of the environment or compose file.
   */
  private async stepRemove(context: RunContext): Promise<void> {
    const { deployment } = context;
    await this.stepUnroute(context);
    if (
      deployment.dokploy &&
      (await dokployService.composeExists(deployment.dokploy.composeId))
    ) {
      await dokployService.deleteCompose(deployment.dokploy.composeId);
    }
    deployment.dokploy = null;
    await DeploymentModel.updateOne(
      { _id: deployment._id },
      { $set: { dokploy: null } },
    ).exec();

    if (uptimeKumaService.configured) {
      for (const { monitorId } of [...deployment.monitors]) {
        await uptimeKumaService.deleteMonitor(monitorId);
        await DeploymentModel.updateOne(
          { _id: deployment._id },
          { $pull: { monitors: { monitorId } } },
        ).exec();
      }
    }

    // Back to the product's: every value the customer filled in (every
    // variant's, so switching later asks for them afresh too) and every
    // override of the environment or compose file an admin made.
    const cleared = diffOverrides(overridesOf(deployment), {
      env: [],
      composeFile: null,
    });
    deployment.values = [];
    deployment.overrides = { env: [], composeFile: null };
    await DeploymentModel.updateOne(
      { _id: deployment._id },
      {
        $set: {
          values: [],
          overrides: { env: [], composeFile: null },
          // The next deploy makes a new site, which takes it again.
          template: deployment.template
            ? newTemplateChoice(deployment.template.productId)
            : null,
        },
      },
    ).exec();
    if (cleared.length > 0) {
      const starter = context.run.startedBy
        ? await UserModel.findById(context.run.startedBy).exec()
        : null;
      const at = new Date();
      await DeploymentChangeModel.insertMany(
        cleared.map((change) => ({
          ...change,
          deploymentId: deployment._id,
          byUserId: starter?._id ?? null,
          byEmail: `${starter?.email ?? "the app"} (${context.run.action === "wipe" ? "Delete data" : "Erase data"})`,
          at,
        })),
      );
    }
  }

  /**
   * The other deployment that holds `name` with a compose still in Dokploy.
   * A holder whose compose is gone (e.g. the deployment of a deleted product)
   * gives the name up, so it no longer blocks a new deployment.
   */
  private async liveHolderOf(
    name: string,
    exceptId: DeploymentDoc["_id"],
  ): Promise<DeploymentDoc | null> {
    const holders = await DeploymentModel.find({
      _id: { $ne: exceptId },
      name,
    }).exec();
    for (const holder of holders) {
      if (
        holder.dokploy &&
        (await dokployService.composeExists(holder.dokploy.composeId))
      ) {
        return holder;
      }
      await DeploymentModel.updateOne(
        { _id: holder._id, name },
        { $set: { name: null, dokploy: null } },
      ).exec();
    }
    return null;
  }

  private async stepUnroute({ deployment }: RunContext): Promise<void> {
    for (const host of [...deployment.routedHosts]) {
      await cloudflareService.removeRoute(host);
      await DeploymentModel.updateOne(
        { _id: deployment._id },
        { $pull: { routedHosts: host } },
      ).exec();
    }
  }

  /** Marks the run failed at `stepKey`, the deployment failed, tells admins. */
  private async failRun(
    run: RunDoc,
    stepKey: string | null,
    reason: string,
  ): Promise<void> {
    const now = new Date();
    for (const step of run.steps) {
      if (step.key === stepKey) {
        step.status = "failed";
        step.error = reason;
        step.startedAt ??= now;
        step.finishedAt = now;
      }
    }
    run.markModified("steps");
    run.status = "failed";
    run.finishedAt = now;
    await run.save();
    // Nothing was stopped or erased yet: it is still off, as it was.
    const untouched =
      (run.action === "wipe" || run.action === "erase") &&
      stepKey === "wipeCheck";
    // A failed command or template leaves the service as it was: running. A
    // sync corrects that if it is not.
    const state =
      run.action === "command" || run.action === "template"
        ? "running"
        : untouched
          ? "stopped"
          : "failed";
    await DeploymentModel.updateOne(
      { _id: run.deploymentId },
      { $set: { state } },
    ).exec();

    logger.error(
      `Deployment run ${run.id} (${run.action}) failed at ${stepKey ?? "start"}: ${reason}`,
      SOURCE,
      "failRun",
    );
    await this.notifyOwner(run, false);
    await this.notifyAdmins(run, stepKey, reason).catch((error: unknown) => {
      logger.error(
        `Could not tell admins about run ${run.id}: ${messageOf(error)}`,
        SOURCE,
        "failRun",
      );
    });
  }

  /**
   * Tells the customer in the app (no email) how turning their service on,
   * off or restarting it went. Other actions are not announced. Never throws.
   */
  private async notifyOwner(
    run: RunDoc,
    succeeded: boolean,
    productName?: string,
    variantName?: string,
  ): Promise<void> {
    const moved =
      run.action === "redeploy" &&
      this.movingToDomain.delete(String(run.deploymentId));
    if (moved && succeeded) return;
    const messages = moved
      ? OWNER_MESSAGES.restart
      : run.action === "redeploy" && run.startedBy === null
        ? {
            ...VARIANT_MESSAGES,
            done: (name: string) =>
              VARIANT_MESSAGES.done(name, variantName ?? null),
          }
        : OWNER_MESSAGES[run.action];
    if (!messages) return;
    try {
      const name =
        productName ??
        (await ProductModel.findById(run.productId).select("name").exec())
          ?.name ??
        "Your service";
      await notificationService.send({
        userId: String(run.userId),
        title: (succeeded ? messages.done : messages.failed)(name).slice(
          0,
          100,
        ),
        body: succeeded
          ? messages.doneBody
          : "Something went wrong. Our team has been told and will look into it.",
        link: `/dashboard/deployments/${String(run.productId)}`,
        channels: "in_app",
      });
    } catch (error) {
      logger.error(
        `Could not notify the owner of run ${run.id}: ${messageOf(error)}`,
        SOURCE,
        "notifyOwner",
      );
    }
  }

  private async notifyAdmins(
    run: RunDoc,
    stepKey: string | null,
    reason: string,
  ): Promise<void> {
    const [admins, user, product] = await Promise.all([
      UserModel.find({ role: "admin", isBlocked: false })
        .select("email")
        .exec(),
      UserModel.findById(run.userId).select("email").exec(),
      ProductModel.findById(run.productId).select("name").exec(),
    ]);
    const step = run.steps.find((item) => item.key === stepKey);
    await mailer.sendDeploymentFailure(
      admins.map((admin) => admin.email),
      {
        customerEmail: user?.email ?? String(run.userId),
        productName: product?.name ?? String(run.productId),
        action: run.command
          ? `${ACTION_LABELS[run.action]}: ${run.command.label}`
          : ACTION_LABELS[run.action],
        step: step
          ? `${step.label}: ${step.internalLabel}`
          : "Before the first step",
        reason,
        adminUrl: `${env.frontendUrl}/admin/users/${String(run.userId)}?tab=deployments`,
      },
    );
  }

  // ---------------------------------------------------------------- helpers

  private async loadUser(userId: string): Promise<UserDoc> {
    const user = await UserModel.findById(userId).exec();
    if (!user) throw new Error("User not found");
    return user;
  }

  private async loadProduct(productId: string): Promise<ProductDoc> {
    const product = await ProductModel.findById(productId).exec();
    if (!product || product.kind !== "subscription") {
      throw new Error("Subscription not found");
    }
    return product;
  }

  /**
   * The deployment in this slot, made on first use for the first slot. A
   * website in any other slot exists only once the wizard made it.
   */
  private async findOrCreate(
    userId: string,
    productId: string,
    slot: Slot = FIRST_SLOT,
  ): Promise<DeploymentDoc> {
    const filter = { userId, productId, ...slotFilter(slot) };
    if (slot !== FIRST_SLOT) {
      const found = await DeploymentModel.findOne(filter).exec();
      if (!found) throw new UserError("That website does not exist", 404);
      return found;
    }
    try {
      return await DeploymentModel.findOneAndUpdate(
        filter,
        { $setOnInsert: { userId, productId, slot: FIRST_SLOT } },
        { upsert: true, new: true },
      ).orFail();
    } catch (error) {
      // Two first requests at once: the other one created it.
      if (!isDuplicateKeyError(error)) throw error;
      return DeploymentModel.findOne(filter).orFail().exec();
    }
  }

  /**
   * The user's USERNAME, fixed at first use. When another user already has
   * the one from their email, a number is added: jo, jo2, jo3…
   */
  private async ensureUsername(user: UserDoc): Promise<string> {
    if (user.deployUsername) return user.deployUsername;
    const base = usernameFromEmail(user.email);
    for (let suffix = 1; suffix <= MAX_SUFFIX; suffix++) {
      const candidate = suffix === 1 ? base : `${base}${suffix}`;
      try {
        const updated = await UserModel.findOneAndUpdate(
          { _id: user._id, deployUsername: { $exists: false } },
          { $set: { deployUsername: candidate } },
          { new: true },
        ).exec();
        const username = updated?.deployUsername;
        if (username) {
          user.deployUsername = username;
          return username;
        }
        // Set meanwhile by another request.
        const fresh = await UserModel.findById(user._id).exec();
        if (fresh?.deployUsername) return fresh.deployUsername;
      } catch (error) {
        if (!isDuplicateKeyError(error)) throw error;
      }
    }
    throw new Error(`No free username left for ${user.email}`);
  }

  /** The template chosen for a website, by name and where it stands. */
  private async templateOut(
    deployment: DeploymentDoc | null,
    entitled: boolean,
  ): Promise<DeploymentOutDto["template"]> {
    const choice = deployment?.template;
    if (!choice) return null;
    const [product, owned] = await Promise.all([
      ProductModel.findById(choice.productId).select("name").exec(),
      purchaseService.owns(String(deployment.userId), String(choice.productId)),
    ]);
    return {
      id: String(choice.productId),
      name: product?.name ?? "",
      status: choice.appliedAt
        ? "applied"
        : choice.problem
          ? "failed"
          : "waiting",
      owned,
      locked: await this.templateLocked(deployment, { entitled, owned }),
      problem: choice.problem,
    };
  }

  private async toOut(
    user: UserDoc,
    product: ProductDoc,
    deployment: DeploymentDoc | null,
    entitled: boolean,
    view: DeploymentView,
    slotWithoutRecord: Slot = FIRST_SLOT,
  ): Promise<DeploymentOutDto> {
    const slot = deployment ? slotOf(deployment.slot) : slotWithoutRecord;
    const schedule = await userProductService.variantSchedule(
      user.id,
      product.id,
      new Date(),
      slot,
    );
    // What the customer sees and fills is for the variant they are on.
    const config = deploymentFor(product, schedule.current?.variantId);
    // What runs may still be another variant, until it is redeployed: its
    // commands and addresses are the ones that work now.
    const running = deployment?.pushed
      ? deploymentFor(product, deployment.deployedVariantId)
      : config;
    const state = deployment?.state ?? "notDeployed";
    const username = user.deployUsername ?? usernameFromEmail(user.email);
    const resolved = config
      ? resolveDeployment(
          config,
          builtInsFor(user, username, product, slot, deployment),
          valuesOf(deployment),
        )
      : null;

    const builtIns = builtInsFor(user, username, product, slot, deployment);
    // Customers see what really runs, an admin's overrides included; the
    // product's visibility decides whether they may change it. Admins edit
    // the customer's own values here and the overrides in their section.
    const shown =
      view === "customer" && resolved
        ? applyOverrides(resolved, overridesOf(deployment), builtIns)
        : resolved;
    const variables: DeploymentVariableOutDto[] = (config?.variables ?? [])
      .filter(
        (variable) => view === "admin" || variable.visibility !== "hidden",
      )
      .map((variable) => {
        const value = shown?.env[variable.key] ?? "";
        const setOnce = isSetOnce(variable.visibility);
        const filled = setOnce && Boolean(value.trim());
        const secret = variable.visibility === "setOnceHidden";
        const concealed = view === "customer" && filled && secret;
        return {
          key: variable.key,
          value: concealed ? "" : value,
          editable:
            variable.visibility === "editable" ||
            (setOnce && (view === "admin" || !filled)),
          setOnce,
          filled,
          secret,
          placeholder: setOnce
            ? renderTemplate(variable.value, builtIns) || null
            : null,
          ...(view === "admin" ? { visibility: variable.visibility } : {}),
        };
      });

    const runs = deployment
      ? await DeploymentRunModel.find({ deploymentId: deployment._id })
          .sort({ startedAt: -1 })
          .limit(RUNS_SHOWN)
          .exec()
      : [];

    const status = this.statusOf(deployment);
    const [endsAt, cameUp] = await Promise.all([
      entitled
        ? userProductService.runsUntil(user.id, product.id, new Date(), slot)
        : null,
      deployment && state === "running"
        ? DeploymentRunModel.findOne({
            deploymentId: deployment._id,
            status: "succeeded",
            action: { $nin: ["turnOff", "command", "template"] },
          })
            .sort({ startedAt: -1 })
            .select("finishedAt")
            .exec()
        : null,
    ]);

    const overrides = overridesOf(deployment);
    const changes =
      view === "admin" && deployment
        ? await DeploymentChangeModel.find({ deploymentId: deployment._id })
            .sort({ at: -1 })
            .limit(CHANGES_SHOWN)
            .exec()
        : [];
    const reset: CustomerFolders = config
      ? resetFoldersOf(
          config,
          effectiveOf(
            config,
            builtInsFor(user, username, product, slot, deployment),
            deployment,
          ),
          composeFileOf(overrides, config.composeFile),
        )
      : { folders: [], skipped: [] };
    const wipeReason = wipeBlocker(state, entitled, reset.folders.length);
    const actions = allowedActions(state, entitled).filter(
      (action) =>
        action === "turnOff" ||
        (action === "erase" ? reset.folders.length > 0 : Boolean(config)),
    );

    return {
      product: toProductSummary(product),
      productDeleted: product.deletedAt != null,
      slot,
      site: isWebsite(product)
        ? {
            slot,
            name: siteNameOf(username, slot),
            draft:
              !deployment?.dokploy &&
              state === "notDeployed" &&
              runs.length === 0,
            address:
              deployment?.address ??
              defaultAddressOf(siteNameOf(username, slot)),
            defaultAddress: defaultAddressOf(siteNameOf(username, slot)),
            domain: env.deployDomain ?? "",
            customDomain: deployment?.customDomain ?? null,
            canChooseAddress:
              deployment !== null &&
              !deployment.customDomain &&
              hasChosenAddress(config),
            nextAddressChangeAt:
              nextAddressChange(deployment?.addressChangedAt)?.toISOString() ??
              null,
          }
        : null,
      template: await this.templateOut(deployment, entitled),
      notices: noticesOf(product),
      entitled,
      state,
      subscriptionEndsAt: endsAt?.toISOString() ?? null,
      runningSince: cameUp?.finishedAt?.toISOString() ?? null,
      hosts:
        running && env.deployDomain
          ? resolveDeployment(
              running,
              builtInsFor(user, username, product, slot, deployment),
              valuesOf(deployment),
            ).domains.map(({ host }) => host)
          : (deployment?.routedHosts ?? []),
      variables,
      missingValues: config
        ? missingValues(config.variables, filledValuesOf(deployment))
        : [],
      status,
      actions,
      commands: (running?.commands ?? []).map(({ id, label }) => ({
        id,
        label,
      })),
      commandsBlocked: commandBlocker(state, entitled),
      runs: runs.map((run) => toRunOut(run, view)),
      variant: variantOut(product, deployment, schedule),
      ...(view === "admin"
        ? {
            internal: {
              name: deployment?.name ?? resolved?.name ?? null,
              username,
              composeId: deployment?.dokploy?.composeId ?? null,
              appName: deployment?.dokploy?.appName ?? null,
              routedHosts: deployment?.routedHosts ?? [],
              resetFolders: reset.folders,
              resetSkipped: reset.skipped,
              wipe: {
                allowed: wipeReason === null,
                reason: wipeReason,
              },
              monitors: (deployment?.monitors ?? []).map(
                ({ host, monitorId }) => ({ host, monitorId }),
              ),
              update: updateOf(
                user,
                product,
                deployment,
                schedule.current?.variantId,
              ),
              pushedAt: deployment?.pushed?.at?.toISOString() ?? null,
              overrides: {
                // Every product variable, then overrides of other names.
                env: [
                  ...new Set([
                    ...(config?.variables ?? []).map(({ key }) => key),
                    ...overrides.env.map(({ key }) => key),
                  ]),
                ].map((key) => ({
                  key,
                  productValue: resolved?.env[key] ?? null,
                  override:
                    overrides.env.find((item) => item.key === key)?.value ??
                    null,
                })),
                composeFile: overrides.composeFile,
                productComposeFile:
                  variantOf(product, schedule.current?.variantId)
                    ?.composeFile ??
                  config?.composeFile ??
                  "",
                changes: changes.map((change) => ({
                  id: change.id,
                  at: change.at.toISOString(),
                  byEmail: change.byEmail,
                  target: change.target,
                  key: change.key,
                  before: change.before,
                  after: change.after,
                })),
              },
            },
          }
        : {}),
    };
  }
}

export const deploymentService = new DeploymentService();
