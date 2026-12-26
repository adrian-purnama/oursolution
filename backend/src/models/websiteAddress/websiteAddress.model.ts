import { model, Schema } from "mongoose";
import type { WebsiteAddressInterface } from "./websiteAddress.interface";

const websiteAddressSchema = new Schema<WebsiteAddressInterface>(
  {
    name: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    deploymentId: {
      type: Schema.Types.ObjectId,
      ref: "Deployment",
      required: true,
    },
    heldUntil: { type: Date, default: null },
  },
  { timestamps: true },
);

websiteAddressSchema.index({ name: 1 }, { unique: true });
websiteAddressSchema.index({ deploymentId: 1 });

export const WebsiteAddressModel = model<WebsiteAddressInterface>(
  "WebsiteAddress",
  websiteAddressSchema,
);
