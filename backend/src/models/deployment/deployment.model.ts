import { model, Schema } from "mongoose";
import {
  DEPLOYMENT_STATES,
  DeploymentInterface,
  DeploymentMonitor,
  DeploymentOverrides,
  DeploymentTemplate,
  DeploymentValue,
  DokployLink,
  PushedFingerprint,
} from "./deployment.interface";

const valueSchema = new Schema<DeploymentValue>(
  {
    key: { type: String, required: true },
    value: { type: String, default: "" },
  },
  { _id: false },
);

const dokploySchema = new Schema<DokployLink>(
  {
    projectId: { type: String, required: true },
    environmentId: { type: String, required: true },
    composeId: { type: String, required: true },
    appName: { type: String, default: "" },
  },
  { _id: false },
);

const monitorSchema = new Schema<DeploymentMonitor>(
  {
    host: { type: String, required: true },
    monitorId: { type: Number, required: true },
  },
  { _id: false },
);

const overridesSchema = new Schema<DeploymentOverrides>(
  {
    env: { type: [valueSchema], default: [] },
    composeFile: { type: String, default: null },
  },
  { _id: false },
);

const pushedSchema = new Schema<PushedFingerprint>(
  {
    composeHash: { type: String, required: true },
    envHash: { type: String, required: true },
    at: { type: Date, default: null },
  },
  { _id: false },
);

const templateSchema = new Schema<DeploymentTemplate>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    applyId: { type: String, required: true },
    appliedAt: { type: Date, default: null },
    problem: { type: String, default: null },
  },
  { _id: false },
);

const deploymentSchema = new Schema<DeploymentInterface>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    slot: { type: Number, default: 0 },
    state: {
      type: String,
      required: true,
      enum: DEPLOYMENT_STATES,
      default: "notDeployed",
    },
    values: { type: [valueSchema], default: [] },
    name: { type: String, default: null },
    routedHosts: { type: [String], default: [] },
    dokploy: { type: dokploySchema, default: null },
    deployedVariantId: { type: String, default: null },
    monitors: { type: [monitorSchema], default: [] },
    overrides: {
      type: overridesSchema,
      default: () => ({ env: [], composeFile: null }),
    },
    pushed: { type: pushedSchema, default: null },
    template: { type: templateSchema, default: null },
    address: { type: String, default: null },
    addressChangedAt: { type: Date, default: null },
    customDomain: { type: String, default: null },
    assignedPlugins: {
      type: [{ type: Schema.Types.ObjectId, ref: "WebsitePlugin" }],
      default: [],
    },
  },
  { timestamps: true },
);

// One per user, product and slot. Records saved before slots have none:
// the migration (scripts/migrateWebsiteSlots.ts) gives them slot 0 and
// drops the old one-per-user-and-product index.
deploymentSchema.index(
  { userId: 1, productId: 1, slot: 1 },
  { unique: true, name: "userId_1_productId_1_slot_1" },
);
deploymentSchema.index({ routedHosts: 1 });

export const DeploymentModel = model<DeploymentInterface>(
  "Deployment",
  deploymentSchema,
);
