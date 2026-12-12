import { model, Schema } from "mongoose";
import type { SavedCardInterface } from "./savedCard.interface";

const savedCardSchema = new Schema<SavedCardInterface>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    customerRef: { type: String, required: true },
    token: { type: String, default: null },
    maskedCard: { type: String, default: null },
    tokenExpiresAt: { type: Date, default: null },
    savedAt: { type: Date, default: null },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment", default: null },
  },
  { timestamps: true },
);

savedCardSchema.index({ userId: 1 }, { unique: true });
savedCardSchema.index({ customerRef: 1 }, { unique: true });

export const SavedCardModel = model<SavedCardInterface>(
  "SavedCard",
  savedCardSchema,
);
