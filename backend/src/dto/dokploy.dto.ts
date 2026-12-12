import type { DokployResourceType } from "../models/customApp/customApp.interface";

/** A Dokploy project a product's deployments can go into. */
export interface DokployProjectOutDto {
  id: string;
  name: string;
  description: string;
}

/** One thing that runs in a Dokploy project: an app, compose or database. */
export interface DokployResourceOutDto {
  type: DokployResourceType;
  id: string;
  name: string;
  /** The Dokploy environment it is in, e.g. "production". */
  environment: string;
  /** "busy": being deployed now. "failed": its last deploy or start failed. */
  state: "on" | "off" | "busy" | "failed";
}

export interface DokployProjectResourcesOutDto {
  id: string;
  name: string;
  resources: DokployResourceOutDto[];
}
