import { model, Schema } from "mongoose";
import type { DomainPriceInterface } from "./domainPrice.interface";

const domainPriceSchema = new Schema<DomainPriceInterface>(
  {
    name: { type: String, required: true, unique: true },
    available: { type: Boolean, required: true },
    premium: { type: Boolean, default: false },
    needsDocuments: { type: Boolean, default: false },
    costIdr: { type: Number, default: null, min: 0 },
    firstYearCostIdr: { type: Number, default: null, min: 0 },
    manualPriceIdr: { type: Number, default: null, min: 0 },
    pricedAt: { type: Date, required: true },
    checkedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

domainPriceSchema.index({ checkedAt: -1 });

export const DomainPriceModel = model<DomainPriceInterface>(
  "DomainPrice",
  domainPriceSchema,
);
