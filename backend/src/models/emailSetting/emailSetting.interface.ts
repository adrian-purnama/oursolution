import type { EmailPlan } from "../emailDomain/emailDomain.interface";

export interface EmailPlanSetting {
  plan: EmailPlan;
  /** Whether customers can choose it. */
  enabled: boolean;
  /** Rupiah a year an admin set; null: the cost with the markup. */
  manualPriceIdr: number | null;
  /** The same for a month. */
  manualMonthPriceIdr: number | null;
}

/** How email is sold. One record. */
export interface EmailSettingInterface {
  /** Always "email", so there is only one. */
  key: string;
  /** Added to what Faivelo charges us. Null until an admin sets it. */
  markupPercent: number | null;
  plans: EmailPlanSetting[];
}
