import type { VariantApplyMode } from "../models/userProductPeriod/userProductPeriod.interface";
import type { DeploymentState } from "../models/deployment/deployment.interface";
import type {
  BulkAction,
  RunAction,
  RunStatus,
  StepStatus,
  TemplateTarget,
} from "../models/deploymentRun/deploymentRun.interface";
import type {
  ProductNotice,
  VariableVisibility,
} from "../models/product/product.interface";
import type { AddressProblem } from "../utils/websiteAddress";
import type { ProductSummaryDto } from "./product.dto";

export interface RunStepOutDto {
  key: string;
  label: string;
  status: StepStatus;
  /** Admin view only. */
  internalLabel?: string;
  /** Admin view only. */
  error?: string | null;
}

export interface DeploymentRunOutDto {
  id: string;
  action: RunAction;
  status: RunStatus;
  startedAt: string;
  finishedAt: string | null;
  /** True when the system started it, e.g. after a subscription ended. */
  automatic: boolean;
  /** Command runs only: the label of the command that ran. */
  commandLabel: string | null;
  /** Template runs only. */
  template: {
    /** Null for the blank site. */
    id: string | null;
    name: string;
    target: TemplateTarget;
    branchName: string | null;
    /** Why it failed, for the customer; null while it did not. */
    problem: string | null;
  } | null;
  steps: RunStepOutDto[];
}

/** A command the customer can run; what it really runs stays hidden. */
export interface DeploymentCommandOutDto {
  id: string;
  label: string;
}

export interface DeploymentVariableOutDto {
  key: string;
  value: string;
  /** It may be changed now; it applies at the next deploy. */
  editable: boolean;
  /** The customer fills it once before the first deploy; then it is fixed. */
  setOnce: boolean;
  /** Set-once only: it has a value. */
  filled: boolean;
  /**
   * Set once, then hidden: the customer is never shown its value again, so
   * `value` is empty for them once it is filled.
   */
  secret: boolean;
  /** Set-once only: the product's example for the empty field. */
  placeholder: string | null;
  /** Admin view only: hidden ones are only in the admin view. */
  visibility?: VariableVisibility;
}

export type ServiceCheckState = "up" | "down" | "pending" | "maintenance";

export interface ServiceBeatOutDto {
  state: ServiceCheckState;
  at: string;
}

/** How one address did over the last 24 hours, from Uptime Kuma. */
export interface ServiceStatusOutDto {
  host: string;
  state: ServiceCheckState;
  /** Share of checks that were up, 0 to 1. Null before the first check. */
  uptime: number | null;
  responseMs: number | null;
  checkedAt: string | null;
  /** The latest checks, oldest first. */
  beats: ServiceBeatOutDto[];
}

/** A product variant, by name. */
export interface VariantRefOutDto {
  id: string;
  name: string;
}

export interface DeploymentVariantOutDto {
  /** What the running subscription pays for; null when none runs. */
  current: VariantRefOutDto | null;
  /** Whose compose file Dokploy has; null before the first deploy. */
  deployed: VariantRefOutDto | null;
  /** The service runs another variant than `current`: a redeploy applies it. */
  pending: boolean;
  /** Whether that redeploy happens by itself; null when none runs. */
  applyVariant: VariantApplyMode | null;
  /** The next scheduled change of variant, if any. */
  next: (VariantRefOutDto & { startsAt: string }) | null;
}

/** Which website a deployment is, and where it is found. */
export interface DeploymentSiteOutDto {
  slot: number;
  /** ${SITE}: what its name in Dokploy and its folders are made of. */
  name: string;
  /** Never deployed yet. */
  draft: boolean;
  /** Its subdomain: the one its customer chose, or the default. */
  address: string;
  defaultAddress: string;
  /** What every address ends with, e.g. "example.com"; empty when unset. */
  domain: string;
  /** The customer's own domain it runs on instead, or null. */
  customDomain: string | null;
  /** Whether the product lets customers choose an address. */
  canChooseAddress: boolean;
  /** When the customer may change it again; null when they may now. */
  nextAddressChangeAt: string | null;
}

export interface ChangeWebsiteAddressInDto {
  /** The subdomain; null for the default. */
  name: string | null;
}

/** Whether a website could have an address. */
export interface WebsiteAddressCheckOutDto {
  /** The name as it would be saved. */
  name: string;
  available: boolean;
  /** Why not; null when it is available. */
  problem: AddressProblem | null;
}

export interface DeploymentOutDto {
  product: ProductSummaryDto;
  /** Deleted by an admin: it can no longer be extended. */
  productDeleted: boolean;
  /** Which of the user's websites (see utils/slot); 0 for other products. */
  slot: number;
  /** Website products only. */
  site: DeploymentSiteOutDto | null;
  /**
   * Websites only: the template chosen for its start. waiting: the next
   * deploy puts it on the site. Null: a blank site.
   */
  template: {
    id: string;
    name: string;
    status: "waiting" | "applied" | "failed";
    /** Paid for, or free and taken: a new website waits for it. */
    owned: boolean;
    /** Website and template are paid, not turned on yet: it can't change. */
    locked: boolean;
    /** Why it failed, for the customer. */
    problem: string | null;
  } | null;
  /** The product's rules and disclaimers, for the customer to read. */
  notices: ProductNotice[];
  /** The subscription is running, so the service may run. */
  entitled: boolean;
  state: DeploymentState;
  /** When the running subscription ends; null for no end or not running. */
  subscriptionEndsAt: string | null;
  /** When the service last came up, while it runs; else null. */
  runningSince: string | null;
  /** Public addresses, e.g. "n8n-jo.example.com". */
  hosts: string[];
  variables: DeploymentVariableOutDto[];
  /** Set-once variables still to fill; deploying waits for them. */
  missingValues: string[];
  /** Per address, while the service runs and is monitored; else empty. */
  status: ServiceStatusOutDto[];
  /** What can be started now. */
  actions: RunAction[];
  /** The product's commands, by label. */
  commands: DeploymentCommandOutDto[];
  /** Why the commands cannot run now, or null when they can. */
  commandsBlocked: string | null;
  /** Latest first. */
  runs: DeploymentRunOutDto[];
  /** Which variant of the product it is on, runs and changes to. */
  variant: DeploymentVariantOutDto;
  /** Admin view only. */
  internal?: {
    name: string | null;
    username: string;
    composeId: string | null;
    appName: string | null;
    routedHosts: string[];
    monitors: { host: string; monitorId: number }[];
    /** Host folders erasing empties: this customer's and nobody else's. */
    resetFolders: string[];
    /** Mounted host paths erasing leaves alone, and why. */
    resetSkipped: { path: string; reason: string }[];
    /** Whether "Delete data" may run now, and if not, why. */
    wipe: { allowed: boolean; reason: string | null };
    /**
     * Whether a redeploy would send another compose file or .env than the
     * last one sent; null when never pushed. "unknown" until a sync reads
     * what Dokploy holds, for deployments pushed before this was kept.
     */
    update:
      | { status: "current" }
      | { status: "available"; compose: boolean; env: boolean }
      | { status: "unknown" }
      | null;
    /** When the app last sent the compose file and .env. */
    pushedAt: string | null;
    overrides: DeploymentOverridesOutDto;
  };
}

/** One logged change of a deployment's overrides. */
export interface DeploymentChangeOutDto {
  id: string;
  at: string;
  byEmail: string;
  target: "env" | "compose";
  key: string | null;
  /** Null: no override then (the product's applied). */
  before: string | null;
  /** Null: reset to the product's. */
  after: string | null;
}

/** Admin: what this deployment changes on top of the product. */
export interface DeploymentOverridesOutDto {
  /** Every product variable, then overrides of names the product lacks. */
  env: {
    key: string;
    /** What applies without an override; null when the product has no such variable. */
    productValue: string | null;
    /** As typed, may hold `${USERNAME}`; null when not overridden. */
    override: string | null;
  }[];
  /** The replacement compose file, or null to use the product's. */
  composeFile: string | null;
  /** The compose file of the variant the subscription is on now. */
  productComposeFile: string;
  /** Newest first. */
  changes: DeploymentChangeOutDto[];
}

/** Body of PUT .../overrides: the whole new set; leave one out to reset it. */
export interface UpdateDeploymentOverridesInDto {
  env: { key: string; value: string }[];
  composeFile: string | null;
}

/** One line of the admin overview of every deployment. */
export interface AdminDeploymentRowOutDto {
  user: { id: string; email: string };
  deployment: DeploymentOutDto;
}

/** One host of a deployment, as a sync found it. */
export interface DeploymentSyncDomainOutDto {
  host: string;
  /** Dokploy has it as a domain of the compose; null: not checked. */
  registered: boolean | null;
  /** Routed by the Cloudflare tunnel with its DNS record; null: not checked. */
  on: boolean | null;
  /** What is wrong with it for the service's state, or null. */
  issue: string | null;
}

/** What a sync did with one deployment. */
export interface DeploymentSyncItemOutDto {
  user: { id: string; email: string };
  product: { id: string; name: string };
  /** Which of the user's websites; 0 for other products. */
  slot: number;
  /** "skipped": a run was in progress, so it was left alone. */
  outcome: "unchanged" | "changed" | "skipped" | "failed";
  from: DeploymentState;
  to: DeploymentState;
  /** What Dokploy shows; null when never deployed or not checked. */
  containers: "running" | "stopped" | "degraded" | "missing" | null;
  /** Why it failed or was skipped, or what else changed. */
  message: string | null;
  domains: DeploymentSyncDomainOutDto[];
}

/** The result of syncing every deployment with Dokploy and Cloudflare. */
export interface DeploymentSyncOutDto {
  checked: number;
  changed: number;
  skipped: number;
  failed: number;
  /** Hosts with an issue. */
  domainIssues: number;
  /** Why hosts' on/off could not be checked in Cloudflare, or null. */
  cloudflareError: string | null;
  items: DeploymentSyncItemOutDto[];
}

/** Body of a values update: editable variable keys to values. */
export interface UpdateDeploymentValuesInDto {
  values: Record<string, string>;
}

export interface DeploymentActionInDto {
  action: RunAction;
}

/** The template a new website starts with; null: a blank site. */
export interface SetWebsiteTemplateInDto {
  templateId: string | null;
}

/** The website after a change of template. */
export interface SetWebsiteTemplateOutDto extends DeploymentOutDto {
  /** Unpaid invoices for the old choice, cancelled with it. */
  cancelledInvoices: string[];
}

/** Puts an owned template, or a blank site, on a running website. */
export interface UseTemplateInDto {
  /** Null: a blank site, which only goes into a branch. */
  templateId: string | null;
  target: TemplateTarget;
}

/** Admin: one action on many deployments, each checked on its own. */
export interface DeploymentBulkInDto {
  action: BulkAction;
  /** `slot`: which of the user's websites; 0 for other products. */
  targets: { userId: string; productId: string; slot: number }[];
}

export interface DeploymentBulkItemOutDto {
  user: { id: string; email: string | null };
  product: { id: string; name: string | null };
  slot: number;
  /**
   * started: its run began. skipped: nothing to do, or busy. refused: a
   * check said no; nothing was changed.
   */
  outcome: "started" | "skipped" | "refused";
  /** The run started, e.g. "wipe" for erasing after the subscription. */
  run: RunAction | null;
  message: string | null;
}

export interface DeploymentBulkOutDto {
  started: number;
  skipped: number;
  refused: number;
  items: DeploymentBulkItemOutDto[];
}

/**
 * Whether a website's customer has chosen their password, read live from
 * the site. `reachable` false: the site did not answer, so nothing is known.
 * `customer`: none (no account yet), pending (link sent, still usable),
 * expired (link too old), active (password chosen) or suspended.
 */
export interface WebsiteStatusDto {
  reachable: boolean;
  siteCreated: boolean;
  customer: "none" | "pending" | "expired" | "active" | "suspended" | null;
  invitationExpiresAt: string | null;
}
