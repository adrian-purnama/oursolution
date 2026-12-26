import { model, Schema } from "mongoose";
import {
  EMAIL_PERIODS,
  EMAIL_PLANS,
  EMAIL_STATUSES,
  type EmailDnsRecord,
  type EmailDomainInterface,
  type EmailServer,
} from "./emailDomain.interface";

const recordSchema = new Schema<EmailDnsRecord>(
  {
    type: { type: String, required: true },
    name: { type: String, required: true },
    value: { type: String, required: true },
    verified: { type: Boolean, default: false },
  },
  { _id: false },
);

const serverSchema = new Schema<EmailServer>(
  {
    imapServer: { type: String, required: true },
    imapPort: { type: Number, required: true },
    smtpServer: { type: String, required: true },
    smtpPort: { type: Number, required: true },
  },
  { _id: false },
);

const emailDomainSchema = new Schema<EmailDomainInterface>(
  {
    name: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    deploymentId: {
      type: Schema.Types.ObjectId,
      ref: "Deployment",
      required: true,
    },
    status: { type: String, required: true, enum: EMAIL_STATUSES },
    plan: { type: String, enum: EMAIL_PLANS, default: "STARTER" },
    // Those from before monthly billing were by the year.
    months: { type: Number, enum: EMAIL_PERIODS, default: 12 },
    paidUntil: { type: Date, default: null },
    priceIdr: { type: Number, default: null },
    invoiceId: { type: Schema.Types.ObjectId, ref: "Payment", default: null },
    remindersSent: { type: [Number], default: [] },
    paidWith: {
      type: [{ type: Schema.Types.ObjectId, ref: "Payment" }],
      default: [],
    },
    pausedByTeam: { type: Boolean, default: false },
    mailboxesOn: { type: [String], default: null },
    managed: { type: Boolean, required: true },
    sandbox: { type: Boolean, required: true },
    termsAcceptedAt: { type: Date, required: true },
    customerId: { type: String, default: null },
    records: { type: [recordSchema], default: [] },
    server: { type: serverSchema, default: null },
    problem: { type: String, default: null },
    cardRefused: { type: Boolean, default: false },
    checkedAt: { type: Date, default: null },
    verifiedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

emailDomainSchema.index({ name: 1 }, { unique: true });
emailDomainSchema.index({ deploymentId: 1 }, { unique: true });
emailDomainSchema.index({ status: 1, checkedAt: 1 });
emailDomainSchema.index({ status: 1, paidUntil: 1 });

export const EmailDomainModel = model<EmailDomainInterface>(
  "EmailDomain",
  emailDomainSchema,
);
