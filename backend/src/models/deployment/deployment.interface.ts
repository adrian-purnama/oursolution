import { Types } from "mongoose";

/**
 * Where a customer's deployment of a product stands. "deploying",
 * "stopping", "restarting", "erasing", "runningCommand" and
 * "applyingTemplate" mean a run is in progress.
 */
export const DEPLOYMENT_STATES = [
  "notDeployed",
  "deploying",
  "running",
  "stopping",
  "stopped",
  "restarting",
  "erasing",
  "runningCommand",
  "applyingTemplate",
  "failed",
] as const;
export type DeploymentState = (typeof DEPLOYMENT_STATES)[number];

/** A value the customer typed for one of the product's editable variables. */
export interface DeploymentValue {
  key: string;
  value: string;
}

/** Where the compose lives in Dokploy, once created. */
export interface DokployLink {
  projectId: string;
  environmentId: string;
  composeId: string;
  appName: string;
}

/** The Uptime Kuma monitor that checks one of the deployment's hosts. */
export interface DeploymentMonitor {
  host: string;
  monitorId: number;
}

/**
 * What an admin changed for this one deployment on top of the product.
 * `env` values win over the product's and the customer's (`${NAME}` of a
 * built-in is filled, `$$` is a dollar sign); `composeFile`, when set,
 * replaces the variant's. Everything else still comes from the product.
 */
export interface DeploymentOverrides {
  env: DeploymentValue[];
  composeFile: string | null;
}

/**
 * Fingerprints of the compose file and .env last sent to Dokploy, so a
 * change in what it would get now (a new product version, a changed
 * variable or override) shows as an update.
 */
export interface PushedFingerprint {
  composeHash: string;
  envHash: string;
  /** When it was sent; null when read back from Dokploy by a sync. */
  at: Date | null;
}

/**
 * The website template a new website starts with, chosen before its first
 * deploy, which puts it on the site.
 */
export interface DeploymentTemplate {
  /** The template product. */
  productId: Types.ObjectId;
  /** Sent to the site, which takes the template once per id. */
  applyId: string;
  /** Null while it is not on the site. */
  appliedAt: Date | null;
  /** Why it is not, in the customer's words; null before the first try. */
  problem: string | null;
}

/**
 * One customer's deployment of one subscription product. A website product
 * can have several per customer, one per `slot`; a deployment of one that
 * was never deployed and never paid for is a draft.
 */
export interface DeploymentInterface {
  userId: Types.ObjectId;
  productId: Types.ObjectId;
  /** Which of the user's websites this is (see utils/slot); 0 otherwise. */
  slot: number;
  state: DeploymentState;
  values: DeploymentValue[];
  /** The resolved name in Dokploy, fixed at the first deploy. */
  name: string | null;
  /** Hosts this deployment owns in Cloudflare (route and DNS record). */
  routedHosts: string[];
  dokploy: DokployLink | null;
  /**
   * The product variant whose compose file was last pushed to Dokploy.
   * Null before the first push, and for deployments pushed before variants
   * existed, which run the base variant.
   */
  deployedVariantId: string | null;
  /** Paused while the service is off, so being off is not downtime. */
  monitors: DeploymentMonitor[];
  /** Applied from the next deploy or redeploy on. */
  overrides: DeploymentOverrides;
  /** Null until the first push, or until a sync reads it from Dokploy. */
  pushed: PushedFingerprint | null;
  /** Websites only; null starts with a blank site. */
  template: DeploymentTemplate | null;
  /**
   * Websites only: the subdomain the customer chose (see
   * models/websiteAddress); null is the default, web-<site>.
   */
  address: string | null;
  /** When the customer last changed the address of a live website. */
  addressChangedAt: Date | null;
  /**
   * Websites only: the customer's own domain it runs on, e.g.
   * "kopisenja.com" (see models/domain); null is its address on ours, which
   * it keeps to go back to.
   */
  customDomain: string | null;
  /** Websites only: private plugins its customer may add. */
  assignedPlugins: Types.ObjectId[];
  createdAt?: Date;
  updatedAt?: Date;
}
