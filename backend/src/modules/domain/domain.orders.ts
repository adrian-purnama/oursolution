import type { Types } from "mongoose";
import { logger } from "../../logger/logger";
import type { DomainStatus } from "../../models/domain/domain.interface";
import { DomainModel } from "../../models/domain/domain.model";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import { slotOf } from "../../utils/slot";
import { UserError } from "../../utils/userError";
import { entitlementService } from "../entitlement/entitlement.service";
import { domainPriceService } from "./domainPrice.service";
import { notifyTeam } from "./domain.notices";

const SOURCE = "modules/domain/domain.orders.ts";

/** Which of a status's records count for the unique indexes. */
export function flagsOf(status: DomainStatus): {
  status: DomainStatus;
  held: boolean;
  current: boolean;
} {
  const over = status === "expired" || status === "cancelled";
  return { status, held: !over && status !== "chosen", current: !over };
}

/** A chosen domain about to be paid for. */
export interface DomainQuote {
  id: string;
  name: string;
  /** For one year. */
  priceIdr: number;
  years: number;
  /** What can be picked, shortest first; empty while it cannot be bought. */
  yearOptions: number[];
  /** Why it cannot be bought now, or null. */
  problem: string | null;
}

/**
 * Prices the domain a user chose, asking whether it is still free.
 * `websites`: the ones on the same checkout, as "productId:slot"; a domain
 * is only sold for a website that is paid. Null when they chose no such
 * domain.
 */
export async function quoteDomain(
  userId: string,
  domainId: string,
  websites: string[],
  now: Date,
  years = 1,
): Promise<DomainQuote | null> {
  const domain = await DomainModel.findOne({
    _id: domainId,
    userId,
    status: "chosen",
  }).exec();
  if (!domain) return null;
  const quote = {
    id: domainId,
    name: domain.name,
    priceIdr: 0,
    years,
    yearOptions: [] as number[],
  };

  const website = await DeploymentModel.findById(domain.deploymentId)
    .select("productId slot")
    .exec();
  if (!website) return null;
  const productId = String(website.productId);
  const slot = slotOf(website.slot);
  if (
    !websites.includes(`${productId}:${slot}`) &&
    !(await entitlementService.canRunService(userId, productId, now, slot))
  ) {
    return { ...quote, problem: "Pay for its website first, or together" };
  }

  if (!domain.owner) {
    return { ...quote, problem: "Fill in who owns it first" };
  }

  try {
    const priced = await domainPriceService.forSale(domain.name, now);
    const held = await DomainModel.exists({ name: domain.name, held: true });
    if (!priced.sellable || priced.priceIdr === null || held) {
      return {
        ...quote,
        problem: "No longer available. Choose another domain",
      };
    }
    const periods = await domainPriceService.periods(domain.name);
    const yearOptions = periods.map((period) => period.years);
    return {
      ...quote,
      priceIdr: priced.priceIdr,
      yearOptions,
      problem: yearOptions.includes(years)
        ? null
        : `Not sold for ${years} years. Choose another number of years`,
    };
  } catch (error) {
    if (!(error instanceof UserError)) throw error;
    return { ...quote, problem: error.message };
  }
}

/** A domain line that is paid. */
export interface PaidDomain {
  userId: string;
  domainId: string;
  paymentId: Types.ObjectId;
  name: string;
  /** For all of `years`. */
  priceIdr: number;
  years: number;
}

/** "1 year", "3 years": for the team. */
function yearsText(years: number): string {
  return years === 1 ? "1 year" : `${years} years`;
}

/**
 * Turns a paid domain line into work for the team: buy it, or renew it.
 * Safe to call again for the same payment. Returns what an admin must look
 * at when the money cannot be used, else null.
 */
export async function domainPaid(
  { userId, domainId, paymentId, name, priceIdr, years }: PaidDomain,
  now: Date,
): Promise<string | null> {
  const domain = await DomainModel.findOne({ _id: domainId, userId }).exec();
  if (!domain) {
    return `${name}: the customer chose another domain meanwhile. Refund it, or buy it by hand`;
  }

  if (domain.paymentId?.equals(paymentId)) return null;
  if (domain.renewal?.paidAt && domain.renewal.paymentId.equals(paymentId)) {
    return null;
  }
  if (domain.status === "active" || domain.status === "expired") {
    // More time, whichever of its invoices was paid.
    const { modifiedCount } = await DomainModel.updateOne(
      { _id: domain._id, "renewal.paidAt": null },
      {
        $set: {
          renewal: {
            paymentId,
            priceIdr,
            years,
            remindersSent: domain.renewal?.remindersSent ?? [],
            paidAt: now,
            warnedAt: null,
          },
        },
      },
    ).exec();
    if (modifiedCount > 0) {
      await notifyTeam(
        `Renew ${name}`,
        `The customer paid to renew ${name} for ${yearsText(years)}. Renew it in Hostinger, then enter the new expiry date.`,
      );
      return null;
    }
  }
  if (domain.status !== "chosen") {
    return `${name}: paid again although it was already ${domain.status}. Refund one of the payments`;
  }

  try {
    await DomainModel.updateOne(
      { _id: domain._id, status: "chosen" },
      { $set: { ...flagsOf("buy"), paymentId, paidAt: now, priceIdr, years } },
    ).exec();
  } catch (error) {
    // Two customers paid for one name: the first has it.
    if ((error as { code?: unknown }).code !== 11000) throw error;
    await DomainModel.updateOne(
      { _id: domain._id },
      {
        $set: {
          ...flagsOf("cancelled"),
          paymentId,
          paidAt: now,
          priceIdr,
          years,
          problem: "Another customer paid for this name first",
        },
      },
    ).exec();
    return `${name}: another customer paid for it first. Refund it`;
  }
  logger.info(`Domain ${domain.id} is paid`, SOURCE, "domainPaid");
  await notifyTeam(
    `Buy ${name}`,
    `A customer paid for ${yearsText(years)} of ${name}. Buy it for ${yearsText(years)} in Hostinger with the customer as the owner, then mark it as bought.`,
  );
  return null;
}

/** Forgets the unpaid domain chosen for a website that is deleted. */
export async function forgetChosenDomain(
  deploymentId: Types.ObjectId,
): Promise<void> {
  await DomainModel.deleteOne({ deploymentId, status: "chosen" }).exec();
}
