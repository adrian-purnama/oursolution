import { model, Schema } from "mongoose";
import {
  DOKPLOY_RESOURCE_TYPES,
  type CustomAppInterface,
  type CustomAppResource,
} from "./customApp.interface";

const resourceSchema = new Schema<CustomAppResource>(
  {
    type: { type: String, required: true, enum: DOKPLOY_RESOURCE_TYPES },
    id: { type: String, required: true },
    name: { type: String, required: true },
    healthUrl: { type: String, default: null },
    monitorId: { type: Number, default: null },
    monitorPaused: { type: Boolean, default: false },
  },
  // `id` is Dokploy's, not Mongoose's virtual.
  { _id: false, id: false },
);

const customAppSchema = new Schema<CustomAppInterface>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    projectId: { type: String, required: true },
    projectName: { type: String, required: true },
    resources: { type: [resourceSchema], default: [] },
    enforceFrom: { type: Date, required: true },
    stoppedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

customAppSchema.index({ userId: 1 });
customAppSchema.index({ productId: 1 }, { unique: true });
// A resource belongs to one customer: two could turn it off on each other.
customAppSchema.index({ "resources.id": 1 }, { unique: true });

export const CustomAppModel = model<CustomAppInterface>(
  "CustomApp",
  customAppSchema,
);
