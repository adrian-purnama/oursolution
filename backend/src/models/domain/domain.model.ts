import { model, Schema } from "mongoose";
import {
  DOMAIN_STATUSES,
  type DomainInterface,
  type DomainOwner,
  type DomainRenewal,
} from "./domain.interface";

const ownerSchema = new Schema<DomainOwner>(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    province: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
  },
  { _id: false },
);

const renewalSchema = new Schema<DomainRenewal>(
  {
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment", required: true },
    priceIdr: { type: Number, required: true, min: 0 },
    years: { type: Number, default: 1, min: 1 },
    remindersSent: { type: [Number], default: [] },
    paidAt: { type: Date, default: null },
    warnedAt: { type: Date, default: null },
  },
  { _id: false },
);

const domainSchema = new Schema<DomainInterface>(
  {
    name: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    deploymentId: {
      type: Schema.Types.ObjectId,
      ref: "Deployment",
      required: true,
    },
    status: { type: String, required: true, enum: DOMAIN_STATUSES },
    held: { type: Boolean, required: true, default: false },
    current: { type: Boolean, required: true, default: true },
    owner: { type: ownerSchema, default: null },
    supplier: { type: String, default: "Hostinger" },
    years: { type: Number, default: 1, min: 1 },
    priceIdr: { type: Number, default: null, min: 0 },
    costIdr: { type: Number, default: null, min: 0 },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment", default: null },
    paidAt: { type: Date, default: null },
    purchasedAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    nameservers: { type: [String], default: [] },
    problem: { type: String, default: null },
    activatedAt: { type: Date, default: null },
    renewal: { type: renewalSchema, default: null },
  },
  { timestamps: true },
);

// Many may look at a name; only one can have paid for it.
domainSchema.index(
  { name: 1 },
  { unique: true, partialFilterExpression: { held: true } },
);
domainSchema.index(
  { deploymentId: 1 },
  { unique: true, partialFilterExpression: { current: true } },
);
domainSchema.index({ status: 1, expiresAt: 1 });
domainSchema.index({ userId: 1 });

export const DomainModel = model<DomainInterface>("Domain", domainSchema);
