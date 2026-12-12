import { Types } from "mongoose";

/** What Dokploy can run in a project, and we can turn on and off. */
export const DOKPLOY_RESOURCE_TYPES = [
  "application",
  "compose",
  "postgres",
  "mysql",
  "mariadb",
  "mongo",
  "redis",
  "libsql",
] as const;
export type DokployResourceType = (typeof DOKPLOY_RESOURCE_TYPES)[number];

/** One Dokploy resource the customer controls. */
export interface CustomAppResource {
  type: DokployResourceType;
  /** Its id in Dokploy. */
  id: string;
  /** As it was when mapped, shown while Dokploy cannot be reached. */
  name: string;
  /** The link Uptime Kuma checks; null when it is not checked. */
  healthUrl: string | null;
  /** Its monitor in Uptime Kuma, once made. */
  monitorId: number | null;
  /** Paused while the resource is off, so being off is not downtime. */
  monitorPaused: boolean;
}

/**
 * A Dokploy project set up by hand for one customer. They pay for it through
 * a hidden subscription product made with it. While that is paid they turn
 * its resources on and off; when it is not, we turn them off. Fedier never
 * deploys, changes or deletes these resources.
 */
export interface CustomAppInterface {
  userId: Types.ObjectId;
  /** The hidden subscription product that holds its name, price and period. */
  productId: Types.ObjectId;
  projectId: string;
  projectName: string;
  resources: CustomAppResource[];
  /** Nothing is turned off for being unpaid before this. */
  enforceFrom: Date;
  /** When we turned everything off for being unpaid; null while paid. */
  stoppedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}
