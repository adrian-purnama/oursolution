import { VARIANT_APPLY_MODES } from "../userProductPeriod/userProductPeriod.interface";
import { model, Schema } from "mongoose";
import {
  CHECKOUT_PLACEMENTS,
  DISCOUNT_KINDS,
  PAYMENT_CURRENCIES,
  PAYMENT_ITEM_KINDS,
  PAYMENT_SOURCES,
  PAYMENT_STATUSES,
  SETTLEMENT_KINDS,
  type AppliedDiscount,
  type PaymentInterface,
  type PaymentItem,
  type PaymentSettlement,
} from "./payment.interface";

export const discountSchema = new Schema<AppliedDiscount>(
  {
    kind: { type: String, required: true, enum: DISCOUNT_KINDS },
    value: { type: Number, required: true, min: 1 },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const paymentItemSchema = new Schema<PaymentItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", default: null },
    domainId: { type: Schema.Types.ObjectId, ref: "Domain", default: null },
    emailId: {
      type: Schema.Types.ObjectId,
      ref: "EmailDomain",
      default: null,
    },
    months: { type: Number, default: null, min: 1 },
    name: { type: String, required: true },
    description: { type: String, default: null },
    kind: { type: String, required: true, enum: PAYMENT_ITEM_KINDS },
    unitPrice: { type: Number, required: true, min: 0 },
    listPrice: { type: Number, default: null, min: 0 },
    discountPercent: { type: Number, default: null, min: 0 },
    discount: { type: discountSchema, default: null },
    quantity: { type: Number, required: true, min: 1 },
    durationDays: { type: Number, default: null, min: 1 },
    variantId: { type: String, default: null },
    applyVariant: { type: String, enum: VARIANT_APPLY_MODES, default: null },
    placement: { type: String, enum: CHECKOUT_PLACEMENTS, default: null },
    autoRenew: { type: Boolean, default: null },
    slot: { type: Number, default: null },
    amount: { type: Number, required: true, min: 0 },
    providerPriceId: { type: String, default: null },
    periodIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "UserProductPeriod" }],
      default: [],
    },
    purchaseId: { type: Schema.Types.ObjectId, ref: "Purchase", default: null },
  },
  { _id: false },
);

const settlementSchema = new Schema<PaymentSettlement>(
  {
    kind: { type: String, required: true, enum: SETTLEMENT_KINDS },
    reason: { type: String, required: true },
    at: { type: Date, required: true },
    by: {
      id: { type: Schema.Types.ObjectId, ref: "User", required: true },
      email: { type: String, required: true },
    },
  },
  { _id: false },
);

const paymentSchema = new Schema<PaymentInterface>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    invoiceNumber: { type: String, required: true },
    items: { type: [paymentItemSchema], required: true },
    amount: { type: Number, required: true, min: 0 },
    discount: { type: discountSchema, default: null },
    quotationId: {
      type: Schema.Types.ObjectId,
      ref: "Quotation",
      default: null,
    },
    currency: { type: String, enum: PAYMENT_CURRENCIES, default: "IDR" },
    usdQuote: {
      type: new Schema(
        {
          amountCents: { type: Number, required: true, min: 0 },
          rate: { type: Number, required: true, min: 0 },
        },
        { _id: false },
      ),
      default: null,
    },
    status: {
      type: String,
      required: true,
      enum: PAYMENT_STATUSES,
      default: "pending",
    },
    // Invoices made before admins could issue them were all checkouts.
    source: {
      type: String,
      required: true,
      enum: PAYMENT_SOURCES,
      default: "checkout",
    },
    provider: { type: String, required: true },
    reference: { type: String, default: null },
    subscriptionRef: { type: String, default: null },
    redirectUrl: { type: String, default: null },
    snapToken: { type: String, default: null },
    pageExpiresAt: { type: Date, default: null },
    paymentType: { type: String, default: null },
    providerStatus: { type: String, default: null },
    failureReason: { type: String, default: null },
    expiresAt: { type: Date, required: true },
    paidAt: { type: Date, default: null },
    settlement: { type: settlementSchema, default: null },
    grantedAt: { type: Date, default: null },
    grantClaimedAt: { type: Date, default: null },
    checkedAt: { type: Date, default: null },
    needsReview: { type: Boolean, default: false },
    reviewNote: { type: String, default: null },
  },
  { timestamps: true },
);

paymentSchema.index({ invoiceNumber: 1 }, { unique: true });
paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ "items.productId": 1 });
paymentSchema.index({ status: 1, checkedAt: 1 });
// Webhooks find a payment by the provider's transaction id.
paymentSchema.index({ provider: 1, reference: 1 });

paymentSchema.index(
  { quotationId: 1 },
  { partialFilterExpression: { quotationId: { $type: "objectId" } } },
);

export const PaymentModel = model<PaymentInterface>("Payment", paymentSchema);
