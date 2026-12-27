import { model, Schema } from "mongoose";
import {
  AUTO_RENEWAL_FAILURE_KINDS,
  AUTO_RENEWAL_STATUSES,
  type AutoRenewalInterface,
} from "./autoRenewal.interface";

const autoRenewalSchema = new Schema<AutoRenewalInterface>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    status: { type: String, required: true, enum: AUTO_RENEWAL_STATUSES },
    variantId: { type: String, default: null },
    quantity: { type: Number, default: 1, min: 1 },
    nextAttemptAt: { type: Date, default: null },
    failures: { type: Number, default: 0, min: 0 },
    lastFailure: { type: String, default: null },
    lastFailureKind: {
      type: String,
      enum: [...AUTO_RENEWAL_FAILURE_KINDS, null],
      default: null,
    },
    lastAttemptAt: { type: Date, default: null },
    lastPaymentId: {
      type: Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },
    claimedAt: { type: Date, default: null },
    turnedOffBy: { type: String, enum: ["user", "admin", null], default: null },
    slot: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// One per user, product and slot; scripts/migrateWebsiteSlots.ts drops the
// older one-per-user-and-product index.
autoRenewalSchema.index(
  { userId: 1, productId: 1, slot: 1 },
  { unique: true, name: "userId_1_productId_1_slot_1" },
);
// The scheduler's sweep.
autoRenewalSchema.index({ status: 1, nextAttemptAt: 1 });

export const AutoRenewalModel = model<AutoRenewalInterface>(
  "AutoRenewal",
  autoRenewalSchema,
);
