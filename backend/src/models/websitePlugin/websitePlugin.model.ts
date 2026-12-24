import { model, Schema } from "mongoose";
import type { WebsitePluginInterface } from "./websitePlugin.interface";

const websitePluginSchema = new Schema<WebsitePluginInterface>(
  {
    key: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    image: { type: Schema.Types.ObjectId, default: null },
    isActive: { type: Boolean, default: true },
    isPrivate: { type: Boolean, default: false },
    rolledOut: { type: Boolean, default: true },
    changedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
    version: { type: String, required: true },
    permissions: { type: [String], default: [] },
    hosts: { type: [String], default: [] },
    hasSettings: { type: Boolean, default: false },
    file: {
      type: new Schema(
        {
          fileId: { type: Schema.Types.ObjectId, required: true },
          name: { type: String, required: true },
          sizeBytes: { type: Number, required: true },
        },
        { _id: false },
      ),
      required: true,
    },
  },
  { timestamps: true },
);

export const WebsitePluginModel = model<WebsitePluginInterface>(
  "WebsitePlugin",
  websitePluginSchema,
);
