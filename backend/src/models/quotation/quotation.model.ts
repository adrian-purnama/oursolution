import { model, Schema } from "mongoose";
import { PAYMENT_CURRENCIES } from "../payment/payment.interface";
import { discountSchema } from "../payment/payment.model";
import {
  QUOTATION_LANGS,
  QUOTATION_STATUSES,
  type QuotationCustomer,
  type QuotationInterface,
  type QuotationLine,
} from "./quotation.interface";

const lineSchema = new Schema<QuotationLine>(
  {
    kind: {
      type: String,
      required: true,
      enum: ["subscription", "oneTime", "custom"],
    },
    productId: { type: Schema.Types.ObjectId, ref: "Product", default: null },
    variantId: { type: String, default: null },
    site: {
      type: new Schema(
        {
          slot: { type: Number, required: true, min: 0 },
          name: { type: String, required: true },
        },
        { _id: false },
      ),
      default: null,
    },
    name: { type: String, required: true },
    description: { type: String, default: null },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    durationDays: { type: Number, default: null, min: 1 },
    discount: { type: discountSchema, default: null },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const customerSchema = new Schema<QuotationCustomer>(
  {
    name: { type: String, default: null },
    company: { type: String, default: null },
    email: { type: String, default: null },
    phone: { type: String, default: null },
  },
  { _id: false },
);

const quotationSchema = new Schema<QuotationInterface>(
  {
    number: { type: String, required: true },
    token: { type: String, required: true },
    status: {
      type: String,
      required: true,
      enum: QUOTATION_STATUSES,
      default: "draft",
    },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    userEmail: { type: String, default: null },
    customer: { type: customerSchema, required: true },
    lang: { type: String, required: true, enum: QUOTATION_LANGS },
    currency: {
      type: String,
      required: true,
      enum: PAYMENT_CURRENCIES,
      default: "IDR",
    },
    lines: { type: [lineSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: discountSchema, default: null },
    amount: { type: Number, required: true, min: 0 },
    note: { type: String, default: null },
    validDays: { type: Number, required: true, min: 1 },
    validUntil: { type: Date, default: null },
    dueDays: { type: Number, required: true, min: 1 },
    version: { type: Number, required: true, default: 1 },
    sentAt: { type: Date, default: null },
    acceptedAt: { type: Date, default: null },
    declinedAt: { type: Date, default: null },
    declineReason: { type: String, default: null },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment", default: null },
    invoiceNumber: { type: String, default: null },
    claimedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

quotationSchema.index({ number: 1 }, { unique: true });
quotationSchema.index({ token: 1 }, { unique: true });
quotationSchema.index({ createdAt: -1 });

export const QuotationModel = model<QuotationInterface>(
  "Quotation",
  quotationSchema,
);
