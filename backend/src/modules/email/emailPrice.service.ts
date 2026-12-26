import type {
  EmailSettingsInDto,
  EmailSettingsOutDto,
} from "../../dto/email.dto";
import {
  EMAIL_PERIODS,
  EMAIL_PLANS,
  type EmailMonths,
  type EmailPlan,
} from "../../models/emailDomain/emailDomain.interface";
import { EmailSettingModel } from "../../models/emailSetting/emailSetting.model";
import { withMarkup } from "../domain/domain.rules";
import { exchangeRates } from "../payment/exchangeRate";
import { faiveloService } from "./faivelo.service";

const SETTINGS = { key: "email" };

/** What Faivelo charges us for each domain, in US cents a month. */
const PLAN_FACTS: Record<
  EmailPlan,
  { storageGb: number; costUsdCents: number }
> = {
  STARTER: { storageGb: 10, costUsdCents: 300 },
  GROWTH: { storageGb: 50, costUsdCents: 600 },
  PRO: { storageGb: 200, costUsdCents: 1200 },
  BUSINESS: { storageGb: 1024, costUsdCents: 2400 },
};

export function storageGbOf(plan: EmailPlan): number {
  return PLAN_FACTS[plan].storageGb;
}

/** "10 GB", "1 TB": on invoices. */
export function storageText(plan: EmailPlan): string {
  return storageLabel(storageGbOf(plan));
}

export function storageLabel(gb: number): string {
  return gb < 1024 ? `${gb} GB` : `${gb / 1024} TB`;
}

/**
 * What email sells for, by the month or year: Faivelo's monthly price at
 * today's dollar rate with the markup, or a price an admin set.
 */
export class EmailPriceService {
  async settings(): Promise<EmailSettingsOutDto> {
    const [saved, usdToIdr] = await Promise.all([
      EmailSettingModel.findOne(SETTINGS).lean().exec(),
      exchangeRates.usdToIdr(),
    ]);
    const markupPercent = saved?.markupPercent ?? null;
    const plans = EMAIL_PLANS.map((plan) => {
      const own = saved?.plans.find((item) => item.plan === plan);
      const { storageGb, costUsdCents } = PLAN_FACTS[plan];
      const priced = (months: EmailMonths, manual: number | null) => {
        const cents = costUsdCents * months;
        const cost = usdToIdr ? Math.ceil((cents / 100) * usdToIdr) : null;
        const price =
          manual ??
          (cost === null || markupPercent === null
            ? null
            : withMarkup(cost, markupPercent));
        return { cents, cost, price };
      };
      const manualPriceIdr = own?.manualPriceIdr ?? null;
      const manualMonthPriceIdr = own?.manualMonthPriceIdr ?? null;
      const month = priced(1, manualMonthPriceIdr);
      const year = priced(12, manualPriceIdr);
      return {
        plan,
        storageGb,
        // Until an admin chooses: the small ones.
        enabled: own?.enabled ?? (plan === "STARTER" || plan === "GROWTH"),
        manualPriceIdr,
        manualMonthPriceIdr,
        costUsdCentsMonth: month.cents,
        monthCostIdr: month.cost,
        monthPriceIdr: month.price,
        costUsdCentsYear: year.cents,
        costIdr: year.cost,
        priceIdr: year.price,
      };
    });
    return {
      markupPercent,
      plans,
      usdToIdr,
      configured: faiveloService.configured,
      testMode: faiveloService.configured && faiveloService.sandbox,
      selling:
        faiveloService.configured &&
        plans.some(
          ({ enabled, priceIdr, monthPriceIdr }) =>
            enabled && (priceIdr !== null || monthPriceIdr !== null),
        ),
    };
  }

  async saveSettings(input: EmailSettingsInDto): Promise<EmailSettingsOutDto> {
    await EmailSettingModel.updateOne(
      SETTINGS,
      { $set: input },
      { upsert: true },
    ).exec();
    return this.settings();
  }

  /** What customers can choose. */
  async offers(): Promise<
    {
      plan: EmailPlan;
      storageGb: number;
      months: EmailMonths;
      priceIdr: number;
    }[]
  > {
    const { plans } = await this.settings();
    return plans
      .filter(({ enabled }) => enabled)
      .flatMap(({ plan, storageGb, priceIdr, monthPriceIdr }) =>
        EMAIL_PERIODS.flatMap((months) => {
          const price = months === 1 ? monthPriceIdr : priceIdr;
          return price === null
            ? []
            : [{ plan, storageGb, months, priceIdr: price }];
        }),
      );
  }

  /** A plan's price, also when it is no longer offered. */
  async price(plan: EmailPlan, months: EmailMonths): Promise<number | null> {
    const { plans } = await this.settings();
    const found = plans.find((item) => item.plan === plan);
    return (months === 1 ? found?.monthPriceIdr : found?.priceIdr) ?? null;
  }
}

export const emailPriceService = new EmailPriceService();
