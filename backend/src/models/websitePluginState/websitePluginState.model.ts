import { model, Schema } from "mongoose";
import type {
  WebsitePluginStateInterface,
  WebsitePluginStateItem,
} from "./websitePluginState.interface";

const itemSchema = new Schema<WebsitePluginStateItem>(
  {
    key: { type: String, required: true },
    paused: { type: Boolean, default: false },
    problem: { type: String, default: null },
  },
  { _id: false },
);

const websitePluginStateSchema = new Schema<WebsitePluginStateInterface>({
  deploymentId: {
    type: Schema.Types.ObjectId,
    ref: "Deployment",
    required: true,
    unique: true,
  },
  syncedAt: { type: Date, default: null },
  items: { type: [itemSchema], default: [] },
});

export const WebsitePluginStateModel = model<WebsitePluginStateInterface>(
  "WebsitePluginState",
  websitePluginStateSchema,
);
