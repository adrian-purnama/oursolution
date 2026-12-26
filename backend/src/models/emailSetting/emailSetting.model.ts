import { model, Schema } from "mongoose";
import { EMAIL_PLANS } from "../emailDomain/emailDomain.interface";
import type {
  EmailPlanSetting,
  EmailSettingInterface,
} from "./emailSetting.interface";

const planSchema = new Schema<EmailPlanSetting>(
  {
    plan: { type: String, required: true, enum: EMAIL_PLANS },
    enabled: { type: Boolean, required: true },
    manualPriceIdr: { type: Number, default: null, min: 0 },
    manualMonthPriceIdr: { type: Number, default: null, min: 0 },
  },
  { _id: false },
);

const emailSettingSchema = new Schema<EmailSettingInterface>({
  key: { type: String, required: true, unique: true },
  markupPercent: { type: Number, default: null, min: 0 },
  plans: { type: [planSchema], default: [] },
});

export const EmailSettingModel = model<EmailSettingInterface>(
  "EmailSetting",
  emailSettingSchema,
);
