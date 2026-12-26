import { model, Schema } from "mongoose";
import {
  DEFAULT_ENDINGS,
  type DomainSettingInterface,
} from "./domainSetting.interface";

const domainSettingSchema = new Schema<DomainSettingInterface>({
  key: { type: String, required: true, unique: true },
  markupPercent: { type: Number, default: null, min: 0 },
  endings: { type: [String], default: DEFAULT_ENDINGS },
});

export const DomainSettingModel = model<DomainSettingInterface>(
  "DomainSetting",
  domainSettingSchema,
);
