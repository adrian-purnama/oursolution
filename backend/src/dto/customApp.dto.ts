import type { DokployResourceType } from "../models/customApp/customApp.interface";
import type { ServiceStatusOutDto } from "./deployment.dto";
import type { DokployResourceOutDto } from "./dokploy.dto";

/** Which resource, as the admin ticks it. */
export interface CustomAppResourceInDto {
  type: DokployResourceType;
  id: string;
  /** The link Uptime Kuma checks, or null for no health check. */
  healthUrl: string | null;
}

export interface CreateCustomAppInDto {
  userId: string;
  projectId: string;
  resources: CustomAppResourceInDto[];
  name: string;
  priceIdr: number;
  durationDays: number;
  /** Days before anything is turned off for not being paid yet. */
  graceDays: number;
}

export interface UpdateCustomAppInDto {
  resources: CustomAppResourceInDto[];
  name: string;
  priceIdr: number;
  durationDays: number;
}

/**
 * "busy": Dokploy is deploying it. "missing": no longer in Dokploy.
 * "unknown": Dokploy could not be reached.
 */
export type CustomAppResourceState =
  | DokployResourceOutDto["state"]
  | "missing"
  | "unknown";

export interface CustomAppResourceOutDto {
  type: DokployResourceType;
  id: string;
  name: string;
  state: CustomAppResourceState;
  /** It has a health check, even when there is nothing to show yet. */
  monitored: boolean;
  /** The last 24 hours; null while off, unmonitored or Kuma cannot say. */
  health: ServiceStatusOutDto | null;
}

export interface AdminCustomAppResourceOutDto extends CustomAppResourceOutDto {
  /** Admin-only: the full link may be internal or hold a token. */
  healthUrl: string | null;
}

/** A custom app as its customer sees it. */
export interface CustomAppOutDto {
  id: string;
  productId: string;
  name: string;
  priceIdr: number;
  durationDays: number;
  /** The subscription runs now, so resources can be turned on. */
  paid: boolean;
  /** When the paid time ends; null when unpaid or without an end. */
  paidUntil: string | null;
  /** Unpaid: when its resources are turned off; null when that is now. */
  turnsOffAt: string | null;
  resources: CustomAppResourceOutDto[];
}

export interface AdminCustomAppOutDto extends CustomAppOutDto {
  /** Null when the account is gone. */
  user: { id: string; email: string } | null;
  resources: AdminCustomAppResourceOutDto[];
  projectId: string;
  projectName: string;
}

/** Body of the on/off call. */
export interface SetResourceInDto {
  on: boolean;
}
