import type { HydratedDocument } from "mongoose";
import type {
  DomainPriceListOutDto,
  DomainPriceOutDto,
  DomainSettingsOutDto,
  DomainSettingsInDto,
} from "../../dto/domain.dto";
import type { DomainPriceInterface } from "../../models/domainPrice/domainPrice.interface";
import { DomainPriceModel } from "../../models/domainPrice/domainPrice.model";
import { DEFAULT_ENDINGS } from "../../models/domainSetting/domainSetting.interface";
import { DomainSettingModel } from "../../models/domainSetting/domainSetting.model";
import { UserError } from "../../utils/userError";
import { escapeRegex } from "../../validation/adminUser";
import {
  isAvailabilityFresh,
  isPriceFresh,
  parseDomainSearch,
  PRICE_TTL_MS,
  sellingPrice,
  splitDomain,
} from "./domain.rules";
import { hostingerService, type EndingPeriod } from "./hostinger.service";

type PriceDoc = HydratedDocument<DomainPriceInterface>;

const SETTINGS = { key: "domains" };

/** A name with what it sells for, or why it does not. */
export interface PricedDomain {
  name: string;
  priceIdr: number | null;
  /** Free, priced and allowed: a customer can buy it. */
  sellable: boolean;
}

function toPriced(
  saved: DomainPriceInterface,
  markupPercent: number | null,
): PricedDomain {
  const priceIdr = sellingPrice(saved, markupPercent);
  return {
    name: saved.name,
    priceIdr,
    sellable:
      saved.available &&
      // A price an admin set is one they checked, special or not.
      (!saved.premium || saved.manualPriceIdr !== null) &&
      !saved.needsDocuments &&
      priceIdr !== null,
  };
}

function toOut(
  saved: PriceDoc,
  markupPercent: number | null,
): DomainPriceOutDto {
  return {
    id: saved.id as string,
    name: saved.name,
    available: saved.available,
    premium: saved.premium,
    needsDocuments: saved.needsDocuments,
    costIdr: saved.costIdr,
    firstYearCostIdr: saved.firstYearCostIdr,
    manualPriceIdr: saved.manualPriceIdr,
    priceIdr: sellingPrice(saved, markupPercent),
    pricedAt: saved.pricedAt.toISOString(),
    freshUntil: new Date(saved.pricedAt.getTime() + PRICE_TTL_MS).toISOString(),
  };
}

/**
 * What domains sell for: Hostinger's real yearly price, kept 30 days per
 * name, with the markup or a price an admin set.
 */
export class DomainPriceService {
  async settings(): Promise<DomainSettingsOutDto> {
    const saved = await DomainSettingModel.findOne(SETTINGS).lean().exec();
    const markupPercent = saved?.markupPercent ?? null;
    return {
      markupPercent,
      endings: saved?.endings ?? DEFAULT_ENDINGS,
      selling: hostingerService.configured && markupPercent !== null,
    };
  }

  async saveSettings(
    input: DomainSettingsInDto,
  ): Promise<DomainSettingsOutDto> {
    const prices = await hostingerService.prices();
    const unknown = input.endings.filter((ending) => !prices.has(ending));
    if (unknown.length > 0) {
      throw new UserError(
        `Hostinger does not sell ${unknown.map((ending) => `.${ending}`).join(", ")}`,
      );
    }
    // Asked with a name nobody has: only whether papers are needed matters.
    const checked = await hostingerService.availability(
      `check-${Date.now().toString(36)}`,
      input.endings,
    );
    const papers = checked.filter((item) => item.needsDocuments);
    if (papers.length > 0) {
      throw new UserError(
        `${papers.map((item) => `.${splitDomain(item.name).ending}`).join(", ")} needs legal documents, so it can't be sold here`,
      );
    }
    await DomainSettingModel.updateOne(
      SETTINGS,
      { $set: input },
      { upsert: true },
    ).exec();
    return this.settings();
  }

  /**
   * The saved answers for `label` with these endings, asking Hostinger only
   * for the ones missing or too old. `fresh`: about to be paid for, so
   * "free" must be minutes old, while its price stays the one shown.
   */
  private async load(
    label: string,
    endings: string[],
    now: Date,
    fresh: boolean,
  ): Promise<PriceDoc[]> {
    const names = endings.map((ending) => `${label}.${ending}`);
    const saved = new Map(
      (await DomainPriceModel.find({ name: { $in: names } }).exec()).map(
        (doc) => [doc.name, doc],
      ),
    );
    const stale = endings.filter((ending) => {
      const doc = saved.get(`${label}.${ending}`);
      return (
        !doc || !isPriceFresh(doc, now) || !isAvailabilityFresh(doc, now, fresh)
      );
    });
    if (stale.length > 0) await this.fetch(label, stale, saved, now, false);
    return names.flatMap((name) => saved.get(name) ?? []);
  }

  /** Asks Hostinger and saves the answers into `saved` too. */
  private async fetch(
    label: string,
    endings: string[],
    saved: Map<string, PriceDoc>,
    now: Date,
    newPrice: boolean,
  ): Promise<void> {
    const [answers, prices] = await Promise.all([
      hostingerService.availability(label, endings),
      hostingerService.prices(),
    ]);
    for (const { name, ...answer } of answers) {
      const before = saved.get(name);
      const cost = prices.get(splitDomain(name).ending) ?? null;
      const keepPrice = !newPrice && before && isPriceFresh(before, now);
      const doc = await DomainPriceModel.findOneAndUpdate(
        { name },
        {
          $set: {
            ...answer,
            checkedAt: now,
            ...(keepPrice
              ? {}
              : {
                  costIdr: cost?.yearlyIdr ?? null,
                  firstYearCostIdr: cost?.firstYearIdr ?? null,
                  pricedAt: now,
                }),
          },
        },
        { upsert: true, returnDocument: "after" },
      ).exec();
      if (doc) saved.set(name, doc);
    }
  }

  /** What a customer's search finds; the exact name they typed first. */
  async search(
    raw: string,
    now: Date = new Date(),
  ): Promise<{ results: PricedDomain[]; unsupported: string | null }> {
    const query = parseDomainSearch(raw);
    if (!query) {
      throw new UserError(
        "Use at least 3 letters or digits, with - only in between",
      );
    }
    const { endings, markupPercent } = await this.requireSelling();
    const typed = query.ending;
    const sold = typed !== null && endings.includes(typed);
    const order = sold
      ? [typed, ...endings.filter((ending) => ending !== typed)]
      : endings;
    const docs = await this.load(query.label, order, now, false);
    return {
      results: docs.map((doc) => toPriced(doc, markupPercent)),
      unsupported: typed !== null && !sold ? `.${typed}` : null,
    };
  }

  private async requireSelling(): Promise<DomainSettingsOutDto> {
    const settings = await this.settings();
    if (!settings.selling) {
      throw new UserError("Domains are not sold right now", 409);
    }
    return settings;
  }

  /** One name about to be chosen or paid for: free a moment ago, or not. */
  async forSale(name: string, now: Date = new Date()): Promise<PricedDomain> {
    const { endings, markupPercent } = await this.requireSelling();
    const { label, ending } = splitDomain(name);
    if (!endings.includes(ending)) {
      return { name, priceIdr: null, sellable: false };
    }
    const [doc] = await this.load(label, [ending], now, true);
    return doc
      ? toPriced(doc, markupPercent)
      : { name, priceIdr: null, sellable: false };
  }

  /** How long `name` can be bought for at once, shortest first. */
  async periods(name: string): Promise<EndingPeriod[]> {
    const prices = await hostingerService.prices();
    return prices.get(splitDomain(name).ending)?.periods ?? [];
  }

  /** What another year of a domain we already look after sells for. */
  async renewalPrice(
    name: string,
    lastPriceIdr: number | null,
    now: Date = new Date(),
  ): Promise<number | null> {
    const { markupPercent } = await this.settings();
    const { label, ending } = splitDomain(name);
    // Ours, so taken: only its price matters, and that lasts 30 days.
    const doc = await DomainPriceModel.findOne({ name }).exec();
    if (doc && isPriceFresh(doc, now)) {
      return sellingPrice(doc, markupPercent) ?? lastPriceIdr;
    }
    const [fresh] = await this.load(label, [ending], now, false);
    return (fresh ? sellingPrice(fresh, markupPercent) : null) ?? lastPriceIdr;
  }

  // ----------------------------------------------------------------- admin

  async list(
    search: string,
    page: number,
    pageSize: number,
  ): Promise<DomainPriceListOutDto> {
    const query = search
      ? { name: { $regex: escapeRegex(search.trim().toLowerCase()) } }
      : {};
    const [{ markupPercent }, total, docs] = await Promise.all([
      this.settings(),
      DomainPriceModel.countDocuments(query).exec(),
      DomainPriceModel.find(query)
        .sort({ pricedAt: -1, _id: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .exec(),
    ]);
    return {
      items: docs.map((doc) => toOut(doc, markupPercent)),
      page,
      pageSize,
      total,
    };
  }

  /** Checks a name now, or one name with every ending sold. */
  async check(raw: string, now: Date = new Date()): Promise<void> {
    const query = parseDomainSearch(raw);
    if (!query) throw new UserError("That is not a domain name");
    const { endings } = await this.settings();
    await this.load(
      query.label,
      query.ending ? [query.ending] : endings,
      now,
      false,
    );
  }

  /** Null goes back to the markup. */
  async setManualPrice(
    id: string,
    manualPriceIdr: number | null,
  ): Promise<DomainPriceOutDto> {
    const doc = await DomainPriceModel.findByIdAndUpdate(
      id,
      { $set: { manualPriceIdr } },
      { returnDocument: "after" },
    ).exec();
    if (!doc) throw new UserError("Saved price not found", 404);
    return toOut(doc, (await this.settings()).markupPercent);
  }

  /** Asks Hostinger again before the 30 days are over. */
  async refresh(
    id: string,
    now: Date = new Date(),
  ): Promise<DomainPriceOutDto> {
    const doc = await DomainPriceModel.findById(id).exec();
    if (!doc) throw new UserError("Saved price not found", 404);
    const saved = new Map([[doc.name, doc]]);
    const { label, ending } = splitDomain(doc.name);
    await this.fetch(label, [ending], saved, now, true);
    return toOut(
      saved.get(doc.name) ?? doc,
      (await this.settings()).markupPercent,
    );
  }

  async remove(id: string): Promise<void> {
    const { deletedCount } = await DomainPriceModel.deleteOne({
      _id: id,
    }).exec();
    if (deletedCount === 0) throw new UserError("Saved price not found", 404);
  }
}

export const domainPriceService = new DomainPriceService();
