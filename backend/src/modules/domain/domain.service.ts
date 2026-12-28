import type { HydratedDocument, QueryFilter, Types } from "mongoose";
import type {
  AdminDomainListOutDto,
  AdminDomainOutDto,
  ChooseDomainInDto,
  DomainBoughtInDto,
  DomainGroup,
  DomainSearchOutDto,
  DomainTask,
  WebsiteDomainOutDto,
  WebsiteDomainsOutDto,
} from "../../dto/domain.dto";
import { env } from "../../environment/env";
import { logger } from "../../logger/logger";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import type {
  DomainInterface,
  DomainOwner,
} from "../../models/domain/domain.interface";
import { DomainModel } from "../../models/domain/domain.model";
import { DomainPriceModel } from "../../models/domainPrice/domainPrice.model";
import { PaymentModel } from "../../models/payment/payment.model";
import type { BillingRegion } from "../../models/user/user.interface";
import { UserModel } from "../../models/user/user.model";
import { slotFilter, slotOf, type Slot } from "../../utils/slot";
import { UserError } from "../../utils/userError";
import { escapeRegex } from "../../validation/adminUser";
import { hasChosenAddress } from "../../validation/product";
import { cloudflareService } from "../cloudflare/cloudflare.service";
import { answered } from "../deployment/deployment.readiness";
import { BUSY_STATES } from "../deployment/deployment.rules";
import {
  DeploymentBusyError,
  deploymentService,
} from "../deployment/deployment.service";
import { websiteNameOf } from "../deployment/websiteName";
import {
  exchangeRates,
  idrToUsdCents,
  NO_DOLLAR_RATE,
} from "../payment/exchangeRate";
import { notifyInvoiceIssued } from "../payment/payment.invoice";
import { paymentService } from "../payment/payment.service";
import { flagForReview } from "../payment/reviewNote";
import { domainLine } from "../payment/sold/domain";
import { isWebsite, productService } from "../product/product.service";
import { publicFetch } from "../siteSetup/publicFetch";
import { notifyOwner, notifyTeam } from "./domain.notices";
import {
  cancelWaitingEmail,
  forgetEmailChoice,
  isEmailElsewhere,
  moveEmailChoice,
  renameWaitingEmail,
} from "../email/email.orders";
import { flagsOf } from "./domain.orders";
import { daysUntil, RENEWAL_INVOICE_DAYS, renewalStep } from "./domain.rules";
import { domainPriceService } from "./domainPrice.service";
import { postalAddressOut } from "../../validation/personalDetails";

const SOURCE = "modules/domain/domain.service.ts";
const DAY_MS = 24 * 60 * 60 * 1000;
const PROBE_TIMEOUT_MS = 10_000;
/** After the payment provider refused an invoice, before trying again. */
const INVOICE_RETRY_MS = 6 * 60 * 60 * 1000;

type DomainDoc = HydratedDocument<DomainInterface>;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isDuplicateKeyError(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === 11000;
}

function dateText(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function ownerOut(owner: DomainOwner): DomainOwner {
  const { fullName, email, phone } = owner;
  return { fullName, email, phone, ...postalAddressOut(owner) };
}

function isExpiringSoon(domain: DomainInterface, now: Date): boolean {
  return (
    domain.status === "active" &&
    domain.expiresAt !== null &&
    daysUntil(domain.expiresAt, now) <= RENEWAL_INVOICE_DAYS
  );
}

/** What the team has to do now, if anything. */
export function taskOf(domain: DomainInterface): DomainTask | null {
  if (domain.status === "buy") return "buy";
  if (domain.status === "connect") return "connect";
  if (domain.status === "activating") return "wait";
  return domain.renewal?.paidAt ? "renew" : null;
}

function toWebsiteDomain(domain: DomainDoc): WebsiteDomainOutDto {
  return {
    id: domain.id as string,
    name: domain.name,
    status: domain.status,
    owner: domain.owner && ownerOut(domain.owner),
    expiresAt: domain.expiresAt?.toISOString() ?? null,
    renewalDue: domain.status === "active" && domain.renewal?.paidAt === null,
    renewalPaid: Boolean(domain.renewal?.paidAt),
  };
}

/** Where the domain's customer looks after it. */
async function dashboardLink(domain: DomainInterface): Promise<string> {
  const website = await DeploymentModel.findById(domain.deploymentId)
    .select("slot")
    .lean()
    .exec();
  const slot = slotOf(website?.slot);
  return `/dashboard/websites/${String(domain.productId)}?${slot ? `slot=${slot}&` : ""}tab=domains`;
}

/**
 * Domain names customers buy for their websites. The team buys and renews
 * them in Hostinger by hand; everything else happens here: the choice, the
 * connection to Cloudflare, moving the website, and yearly renewals.
 */
export class DomainService {
  // -------------------------------------------------------------- customer

  async search(
    region: BillingRegion,
    raw: string,
  ): Promise<DomainSearchOutDto> {
    const { results, unsupported } = await domainPriceService.search(raw);
    const intl = region === "INTL";
    const rate = intl ? await exchangeRates.usdToIdr() : null;
    if (intl && !rate) {
      throw new UserError(NO_DOLLAR_RATE, 503);
    }
    const names = results.map(({ name }) => name);
    const held = new Set(
      await DomainModel.distinct("name", {
        name: { $in: names },
        held: true,
      }).exec(),
    );
    return {
      currency: intl ? "USD" : "IDR",
      results: results.map(({ name, priceIdr, sellable }) => {
        const available = sellable && !held.has(name);
        const price = available ? priceIdr : null;
        return {
          name,
          available,
          price: price !== null && rate ? idrToUsdCents(price, rate) : price,
        };
      }),
      unsupported,
    };
  }

  private async websiteOf(userId: string, productId: string, slot: Slot) {
    const [website, product] = await Promise.all([
      DeploymentModel.findOne({
        userId,
        productId,
        ...slotFilter(slot),
      }).exec(),
      productService.get(productId),
    ]);
    if (!website || !isWebsite(product)) {
      throw new UserError("Website not found", 404);
    }
    // Without ${ADDRESS} it could never move to a domain: sell none.
    return { website, movable: hasChosenAddress(product.deployment) };
  }

  /** A website's domain, and what is needed to choose one. */
  async forWebsite(
    userId: string,
    productId: string,
    slot: Slot,
  ): Promise<WebsiteDomainsOutDto> {
    const { website, movable } = await this.websiteOf(userId, productId, slot);
    const [settings, domain, last, user] = await Promise.all([
      domainPriceService.settings(),
      // The current one, else the last that ended.
      DomainModel.findOne({ deploymentId: website._id })
        .sort({ current: -1, updatedAt: -1 })
        .exec(),
      DomainModel.findOne({ userId, owner: { $ne: null } })
        .sort({ updatedAt: -1 })
        .exec(),
      UserModel.findById(userId)
        .select("email fullName phone address")
        .lean()
        .exec(),
    ]);
    return {
      selling: settings.selling && movable,
      domain: domain ? toWebsiteDomain(domain) : null,
      // What they typed for this one, else their profile, and what that
      // lacks from the last domain they bought.
      suggestedOwner:
        domain?.status === "chosen" && domain.owner
          ? ownerOut(domain.owner)
          : {
              ...(last?.owner
                ? postalAddressOut(last.owner)
                : { country: "ID" }),
              email: user?.email ?? "",
              fullName: user?.fullName || last?.owner?.fullName || "",
              phone: user?.phone || last?.owner?.phone || "",
              ...(user?.address ? postalAddressOut(user.address) : {}),
            },
    };
  }

  /**
   * Chooses the domain a website is to have; it is paid for at checkout.
   * Another choice cancels the unpaid invoice of the one before. Its owner
   * may be given later, by choosing it again, but before it is paid.
   */
  async choose(
    userId: string,
    productId: string,
    slot: Slot,
    { name, owner }: ChooseDomainInDto,
  ): Promise<WebsiteDomainsOutDto> {
    const { website, movable } = await this.websiteOf(userId, productId, slot);
    if (!movable) throw new UserError("Domains are not for sale yet", 409);
    const priced = await domainPriceService.forSale(name);
    if (!priced.sellable || (await DomainModel.exists({ name, held: true }))) {
      throw new UserError(`${name} is not available. Choose another one`, 409);
    }
    const existing = await this.dropChoice(userId, website._id, name);
    if (existing) {
      if (owner) {
        existing.owner = owner;
        await existing.save();
      }
    } else {
      try {
        await DomainModel.create({
          name,
          userId,
          productId,
          deploymentId: website._id,
          ...flagsOf("chosen"),
          owner,
        });
        await moveEmailChoice(website._id, name);
      } catch (error) {
        if (!isDuplicateKeyError(error)) throw error;
        throw new UserError(
          "This website's domain just changed: load the page again",
          409,
        );
      }
    }
    if (owner) await this.fillProfile(userId, owner);
    return this.forWebsite(userId, productId, slot);
  }

  /** Typed once: what their profile lacks is kept there, the rest stays. */
  private async fillProfile(userId: string, owner: DomainOwner): Promise<void> {
    const user = await UserModel.findById(userId)
      .select("fullName phone address")
      .lean()
      .exec();
    if (!user) return;
    const missing = {
      ...(user.fullName ? {} : { fullName: owner.fullName }),
      ...(user.phone ? {} : { phone: owner.phone }),
      ...(user.address ? {} : { address: postalAddressOut(owner) }),
    };
    if (Object.keys(missing).length === 0) return;
    await UserModel.updateOne({ _id: userId }, { $set: missing }).exec();
  }

  /** The customer wants no domain after all. Only before it is paid. */
  async unchoose(
    userId: string,
    productId: string,
    slot: Slot,
  ): Promise<WebsiteDomainsOutDto> {
    const { website } = await this.websiteOf(userId, productId, slot);
    await this.dropChoice(userId, website._id, null);
    await forgetEmailChoice(website._id);
    return this.forWebsite(userId, productId, slot);
  }

  /**
   * Deletes a website's unpaid domain with its unpaid invoices, unless it is
   * already `keep`, which is returned. A new record is made for a new name,
   * so an old invoice paid late never buys the wrong one.
   */
  private async dropChoice(
    userId: string,
    deploymentId: Types.ObjectId,
    keep: string | null,
  ): Promise<DomainDoc | null> {
    const current = await DomainModel.findOne({
      deploymentId,
      current: true,
    }).exec();
    if (!current) return null;
    if (current.status === "chosen" && current.name === keep) return current;
    if (current.status === "chosen") {
      await paymentService.cancelOrder(userId, "domain", current.id as string);
      const { deletedCount } = await DomainModel.deleteOne({
        _id: current._id,
        status: "chosen",
      }).exec();
      if (deletedCount > 0) return null;
    }
    throw new UserError(
      `This website already has a domain that is paid for: ${current.name}`,
      409,
    );
  }

  /** The invoice to pay for a renewal that is due; a new one if it closed. */
  async renewalPayment(userId: string, id: string): Promise<string> {
    const domain = await DomainModel.findOne({ _id: id, userId }).exec();
    if (!domain) throw new UserError("Domain not found", 404);
    const now = new Date();
    if (!isExpiringSoon(domain, now) || domain.renewal?.paidAt) {
      throw new UserError("This domain does not need renewing now", 409);
    }
    return this.ensureRenewalInvoice(domain, [], now);
  }

  // ------------------------------------------------------------------ team

  private async load(id: string): Promise<DomainDoc> {
    const domain = await DomainModel.findById(id).exec();
    if (!domain || domain.status === "chosen") {
      throw new UserError("Domain not found", 404);
    }
    return domain;
  }

  async list(
    group: DomainGroup,
    search: string,
    page: number,
    pageSize: number,
    now: Date = new Date(),
  ): Promise<AdminDomainListOutDto> {
    const soon = new Date(now.getTime() + RENEWAL_INVOICE_DAYS * DAY_MS);
    const base: QueryFilter<DomainInterface> = { status: { $ne: "chosen" } };
    if (search) {
      const pattern = { $regex: escapeRegex(search), $options: "i" };
      const users = await UserModel.find({ email: pattern })
        .select("_id")
        .limit(1000)
        .lean()
        .exec();
      base.$or = [
        { name: pattern },
        { userId: { $in: users.map((user) => user._id) } },
      ];
    }
    const groups: Record<DomainGroup, QueryFilter<DomainInterface>> = {
      tasks: {
        $or: [
          { status: { $in: ["buy", "connect", "activating"] } },
          { "renewal.paidAt": { $ne: null } },
        ],
      },
      active: { status: "active", expiresAt: { $gt: soon } },
      expiring: { status: "active", expiresAt: { $lte: soon } },
      expired: { status: { $in: ["expired", "cancelled"] } },
      all: {},
    };
    const query = (key: DomainGroup): QueryFilter<DomainInterface> => ({
      $and: [base, groups[key]],
    });
    const count = (key: DomainGroup) =>
      DomainModel.countDocuments(query(key)).exec();
    const [docs, tasks, active, expiring, expired, all] = await Promise.all([
      DomainModel.find(query(group))
        // Oldest work first; otherwise what expires next.
        .sort(
          group === "tasks" ? { paidAt: 1, _id: 1 } : { expiresAt: 1, _id: 1 },
        )
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .exec(),
      count("tasks"),
      count("active"),
      count("expiring"),
      count("expired"),
      count("all"),
    ]);
    const counts = { tasks, active, expiring, expired, all };
    return {
      items: await this.toAdminOut(docs, now),
      counts,
      page,
      pageSize,
      total: counts[group],
    };
  }

  private async toAdminOut(
    docs: DomainDoc[],
    now: Date = new Date(),
  ): Promise<AdminDomainOutDto[]> {
    const [users, websites, prices] = await Promise.all([
      UserModel.find({ _id: { $in: docs.map((doc) => doc.userId) } })
        .select("email")
        .lean()
        .exec(),
      DeploymentModel.find({
        _id: { $in: docs.map((doc) => doc.deploymentId) },
      })
        .select("slot")
        .lean()
        .exec(),
      DomainPriceModel.find({ name: { $in: docs.map((doc) => doc.name) } })
        .select("name costIdr firstYearCostIdr")
        .lean()
        .exec(),
    ]);
    return Promise.all(
      docs.map(async (doc) => {
        const userId = doc.userId.toString();
        const productId = doc.productId.toString();
        const website = websites.find((item) =>
          item._id.equals(doc.deploymentId),
        );
        const slot = slotOf(website?.slot);
        const price = prices.find((item) => item.name === doc.name);
        const yearly = price?.costIdr ?? null;
        return {
          id: doc.id as string,
          name: doc.name,
          customer: {
            id: userId,
            email:
              users.find((user) => user._id.equals(doc.userId))?.email ??
              userId,
          },
          website: {
            productId,
            slot,
            address: await websiteNameOf(userId, productId, slot),
          },
          status: doc.status,
          expiringSoon: isExpiringSoon(doc, now),
          task: taskOf(doc),
          owner: doc.owner && ownerOut(doc.owner),
          supplier: doc.supplier,
          years: doc.years,
          priceIdr: doc.priceIdr,
          costIdr: doc.costIdr,
          // With the first year's offer when buying, the real price to renew.
          expectedCostIdr:
            doc.status !== "buy"
              ? yearly && yearly * (doc.renewal?.years ?? 1)
              : doc.years === 1
                ? (price?.firstYearCostIdr ?? null)
                : await this.offerFor(doc.name, doc.years),
          paymentId: doc.paymentId?.toString() ?? null,
          paidAt: doc.paidAt?.toISOString() ?? null,
          purchasedAt: doc.purchasedAt?.toISOString() ?? null,
          expiresAt: doc.expiresAt?.toISOString() ?? null,
          nameservers: [...doc.nameservers],
          problem: doc.problem,
          activatedAt: doc.activatedAt?.toISOString() ?? null,
          renewal: doc.renewal
            ? {
                paymentId: doc.renewal.paymentId.toString(),
                priceIdr: doc.renewal.priceIdr,
                years: doc.renewal.years,
                paidAt: doc.renewal.paidAt?.toISOString() ?? null,
              }
            : null,
        };
      }),
    );
  }

  /** What Hostinger asks for several years at once; null when unknown. */
  private async offerFor(name: string, years: number): Promise<number | null> {
    const periods = await domainPriceService.periods(name).catch(() => []);
    return periods.find((period) => period.years === years)?.firstIdr ?? null;
  }

  private async one(id: string): Promise<AdminDomainOutDto> {
    const [out] = await this.toAdminOut([await this.load(id)]);
    return out!;
  }

  /**
   * The team bought it: its next step is Cloudflare, where it is added at
   * once so the nameservers can be entered. Later, corrects the details.
   */
  async saveBought(
    id: string,
    { expiresAt, costIdr }: DomainBoughtInDto,
  ): Promise<AdminDomainOutDto> {
    const domain = await this.load(id);
    if (!domain.held) {
      throw new UserError("This domain is not ours to look after now", 409);
    }
    const buying = domain.status === "buy";
    await DomainModel.updateOne(
      { _id: domain._id, status: domain.status },
      {
        $set: {
          expiresAt,
          costIdr,
          ...(buying ? { ...flagsOf("connect"), purchasedAt: new Date() } : {}),
        },
      },
    ).exec();
    if (buying) await this.addToCloudflare(domain._id, domain.name);
    return this.one(id);
  }

  /** Asks for the nameservers again after Cloudflare refused, say. */
  async retryCloudflare(id: string): Promise<AdminDomainOutDto> {
    const domain = await this.load(id);
    if (domain.status !== "connect") {
      throw new UserError("This domain is not waiting to be connected", 409);
    }
    await this.addToCloudflare(domain._id, domain.name);
    return this.one(id);
  }

  private async addToCloudflare(
    id: Types.ObjectId,
    name: string,
  ): Promise<void> {
    try {
      const { nameservers } = await cloudflareService.ensureZone(name);
      await DomainModel.updateOne(
        { _id: id },
        { $set: { nameservers, problem: null } },
      ).exec();
    } catch (error) {
      logger.error(
        `Domain ${id.toString()} was not added to Cloudflare: ${messageOf(error)}`,
        SOURCE,
        "addToCloudflare",
      );
      await DomainModel.updateOne(
        { _id: id },
        { $set: { problem: messageOf(error) } },
      ).exec();
    }
  }

  /** The nameservers are entered: from here the app does the rest. */
  async activate(id: string): Promise<AdminDomainOutDto> {
    const domain = await this.load(id);
    if (domain.status !== "connect" && domain.status !== "activating") {
      throw new UserError("This domain is not waiting to be connected", 409);
    }
    if (domain.nameservers.length === 0) {
      throw new UserError("Add it to Cloudflare first: press Try again", 409);
    }
    await DomainModel.updateOne(
      { _id: domain._id, status: domain.status },
      { $set: flagsOf("activating") },
    ).exec();
    const zone = await cloudflareService.ensureZone(domain.name);
    if (!zone.active) {
      // Allowed only now and then; Cloudflare also looks by itself.
      await cloudflareService.recheckZone(zone.id).catch(() => undefined);
    }
    await this.advance(id);
    return this.one(id);
  }

  /** Renewed at the supplier. */
  async saveRenewed(
    id: string,
    { expiresAt, costIdr }: DomainBoughtInDto,
  ): Promise<AdminDomainOutDto> {
    const domain = await this.load(id);
    if (domain.status !== "active" && domain.status !== "expired") {
      throw new UserError("Only an active or expired domain is renewed", 409);
    }
    if (domain.expiresAt && expiresAt <= domain.expiresAt) {
      throw new UserError("The new expiry date must be after the old one");
    }
    const lapsed = domain.status === "expired";
    try {
      await DomainModel.updateOne(
        { _id: domain._id, status: domain.status },
        {
          $set: {
            expiresAt,
            costIdr,
            ...(domain.renewal?.paidAt
              ? {
                  priceIdr: domain.renewal.priceIdr,
                  years: domain.renewal.years,
                }
              : {}),
            renewal: null,
            // The website went back to its free address: connect it again.
            ...(lapsed ? flagsOf("activating") : {}),
          },
        },
      ).exec();
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      throw new UserError("This website has another domain now", 409);
    }
    await notifyOwner(
      domain.userId,
      `${domain.name} is renewed`,
      `Your domain ${domain.name} is yours until ${dateText(expiresAt)}.`,
      await dashboardLink(domain),
    );
    if (lapsed) await this.advance(id);
    return this.one(id);
  }

  /**
   * Another name for a paid order that is not bought yet: a typing mistake,
   * or one the team owns already. It need not be free to buy, but nothing of
   * ours may run on it: the website would take its place.
   */
  async changeName(id: string, name: string): Promise<AdminDomainOutDto> {
    const domain = await this.load(id);
    if (domain.status !== "buy") {
      throw new UserError("Only a domain not bought yet can be changed", 409);
    }
    if (name === domain.name) return this.one(id);
    const ours = env.deployDomain;
    if (ours && (name === ours || ours.endsWith(`.${name}`))) {
      throw new UserError(`${name} is what our own addresses run on`, 409);
    }
    if (await cloudflareService.isHostInUse(name)) {
      throw new UserError(
        `${name} is already used for something in Cloudflare`,
        409,
      );
    }
    if (await isEmailElsewhere(domain.deploymentId, name)) {
      throw new UserError(`Email on ${name} belongs to another website`, 409);
    }
    try {
      const { matchedCount } = await DomainModel.updateOne(
        { _id: domain._id, status: "buy" },
        { $set: { name } },
      ).exec();
      if (matchedCount === 0) {
        throw new UserError("This domain just changed: load it again", 409);
      }
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      throw new UserError(`${name} belongs to another website here`, 409);
    }
    await renameWaitingEmail(domain.deploymentId, domain.name, name);
    logger.info(
      `Domain ${id} changed from ${domain.name} to ${name}`,
      SOURCE,
      "changeName",
    );
    return this.one(id);
  }

  /** It could not be bought: the customer is told, the invoice flagged. */
  async cancelOrder(id: string): Promise<AdminDomainOutDto> {
    const domain = await this.load(id);
    if (domain.status !== "buy") {
      throw new UserError("Only a domain not bought yet can be cancelled", 409);
    }
    await DomainModel.updateOne(
      { _id: domain._id, status: "buy" },
      { $set: { ...flagsOf("cancelled"), problem: "Could not be bought" } },
    ).exec();
    const withEmail = await cancelWaitingEmail(
      domain.deploymentId,
      domain.name,
    );
    if (domain.paymentId) {
      await flagForReview(
        [domain.paymentId],
        `${domain.name} could not be bought: refund it by hand`,
      );
    }
    await notifyOwner(
      domain.userId,
      `We could not register ${domain.name}`,
      `${domain.name} is no longer available, so we will refund what you paid for it${withEmail ? " and its email" : ""}. Your website keeps its free address, and you can choose another domain.`,
      await dashboardLink(domain),
      "Choose another domain",
    );
    return this.one(id);
  }

  // ------------------------------------------------------------ activation

  /** Runs for one domain at a time, so a click and a sweep never overlap. */
  private readonly advancing = new Set<string>();

  /** The HTTP status `https://<host>` answers with; null when it does not. */
  async probe(host: string): Promise<number | null> {
    try {
      const response = await publicFetch(`https://${host}`, {
        signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      });
      return response.status;
    } catch {
      return null;
    }
  }

  /** Takes a connected domain as far as it can go now. */
  private async advance(id: string): Promise<void> {
    if (this.advancing.has(id)) return;
    this.advancing.add(id);
    try {
      const domain = await DomainModel.findById(id).exec();
      if (domain?.status !== "activating") return;
      let waitingFor: string | null;
      try {
        waitingFor = await this.nextStep(domain);
      } catch (error) {
        waitingFor = messageOf(error);
      }
      if (waitingFor !== null) {
        await DomainModel.updateOne(
          { _id: domain._id, status: "activating" },
          { $set: { problem: waitingFor } },
        ).exec();
        return;
      }
      const { modifiedCount } = await DomainModel.updateOne(
        { _id: domain._id, status: "activating" },
        {
          $set: {
            ...flagsOf("active"),
            problem: null,
            activatedAt: new Date(),
          },
        },
      ).exec();
      if (modifiedCount === 0) return;
      logger.info(`Domain ${id} is active`, SOURCE, "advance");
      await notifyOwner(
        domain.userId,
        `${domain.name} is ready`,
        `Your website now opens at https://${domain.name}. Sign in to its editor there too.`,
        await dashboardLink(domain),
        "See your website",
      );
    } finally {
      this.advancing.delete(id);
    }
  }

  /**
   * Does the next thing towards the website running on the domain. Returns
   * what it waits for, or null once the website answers there. The website
   * keeps its free address until the domain itself opens over HTTPS, so
   * visitors never meet a half-made one.
   */
  private async nextStep(domain: DomainDoc): Promise<string | null> {
    const { name } = domain;
    const website = await DeploymentModel.findById(domain.deploymentId).exec();
    if (!website) return "The website no longer exists";

    if (website.customDomain === name) {
      if (BUSY_STATES.includes(website.state)) {
        return "The website is moving to the domain";
      }
      if (website.state === "failed") {
        return "The website's update failed: see it under Compose";
      }
      if (website.state !== "running") {
        return "The website is off: it moves once it is turned on";
      }
      const status = await this.probe(name);
      return status !== null && answered(status)
        ? null
        : "Waiting for the website to answer on the domain";
    }

    const zone = await cloudflareService.ensureZone(name);
    if (!zone.active) {
      return "Waiting for the nameservers. This can take up to 24 hours";
    }
    if (website.state !== "running") {
      return "Waiting for the customer's website to be on";
    }
    if (!website.routedHosts.includes(name)) {
      await cloudflareService.addRoute(name);
      await DeploymentModel.updateOne(
        { _id: website._id },
        { $addToSet: { routedHosts: name } },
      ).exec();
    }
    await cloudflareService.redirectWww(name, zone.id).catch((error) => {
      logger.warn(
        `Domain ${domain.id}: www is not redirected: ${messageOf(error)}`,
        SOURCE,
        "nextStep",
      );
    });
    // A 404 is our own router, which does not know the domain yet: the
    // name, its certificate and the tunnel all work. 52x is Cloudflare's.
    const status = await this.probe(name);
    if (status === null || status >= 500) {
      return "Waiting for the domain to open over HTTPS";
    }
    try {
      await deploymentService.moveToDomain(website._id, name);
    } catch (error) {
      if (error instanceof DeploymentBusyError) {
        return "The website is busy. Trying again in a minute";
      }
      throw error;
    }
    return "The website is moving to the domain";
  }

  /** Every minute: takes each connected domain further. */
  async advanceAll(): Promise<void> {
    const waiting = await DomainModel.find({ status: "activating" })
      .select("_id")
      .lean()
      .exec();
    for (const { _id } of waiting) await this.advance(_id.toString());
  }

  // -------------------------------------------------------------- renewals

  /**
   * The unpaid renewal invoice, made when there is none or the last one was
   * closed. `covers`: reminder days that count as sent with it.
   */
  private async ensureRenewalInvoice(
    domain: DomainDoc,
    covers: number[],
    now: Date,
  ): Promise<string> {
    const { renewal, expiresAt, name } = domain;
    if (!expiresAt) throw new Error("The domain has no expiry date");
    const userId = domain.userId.toString();
    if (renewal) {
      const paymentId = renewal.paymentId.toString();
      await paymentService.refresh(paymentId, now);
      const payment = await PaymentModel.findById(paymentId)
        .select("status expiresAt")
        .lean()
        .exec();
      const open = payment?.status === "pending" && payment.expiresAt > now;
      if (open || payment?.status === "paid") return paymentId;
    }
    const priceIdr = await domainPriceService.renewalPrice(
      name,
      domain.priceIdr === null
        ? null
        : Math.ceil(domain.priceIdr / domain.years),
      now,
    );
    if (priceIdr === null) throw new Error(`${name} has no renewal price`);
    const issued = await paymentService.issueOrder(
      userId,
      domainLine({
        id: domain.id as string,
        name,
        priceIdr,
        years: 1,
        description: "Renewal",
      }),
      { isRenewal: true, expiresAt },
      now,
    );
    // Not over one that was paid at once.
    await DomainModel.updateOne(
      { _id: domain._id, "renewal.paidAt": null },
      {
        $set: {
          renewal: {
            paymentId: issued.paymentId,
            priceIdr,
            years: 1,
            remindersSent: [
              ...new Set([...(renewal?.remindersSent ?? []), ...covers]),
            ],
            paidAt: null,
            warnedAt: renewal?.warnedAt ?? null,
          },
        },
      },
    ).exec();
    return issued.paymentId;
  }

  /** Sends what is due for every domain that expires soon. */
  async sweepRenewals(now: Date = new Date()): Promise<void> {
    const due = await DomainModel.find({
      status: "active",
      expiresAt: {
        $ne: null,
        $lte: new Date(now.getTime() + RENEWAL_INVOICE_DAYS * DAY_MS),
      },
    }).exec();
    for (const domain of due) {
      try {
        await this.renewOne(domain, now);
      } catch (error) {
        logger.error(
          `Renewal of domain ${domain.id} failed, trying again later: ${messageOf(error)}`,
          SOURCE,
          "sweepRenewals",
        );
      }
    }
  }

  private async renewOne(domain: DomainDoc, now: Date): Promise<void> {
    const { name, renewal } = domain;
    const expiresAt = domain.expiresAt!;
    const step = renewalStep({ expiresAt, renewal }, now);
    const date = dateText(expiresAt);

    switch (step.type) {
      case "none":
        return;
      case "invoice":
      case "remind": {
        // Each try leaves a failed invoice: not one every half hour.
        const refused = await PaymentModel.exists({
          userId: domain.userId,
          "items.domainId": domain._id,
          status: "failed",
          createdAt: { $gt: new Date(now.getTime() - INVOICE_RETRY_MS) },
        });
        if (refused) return;
        const paymentId = await this.ensureRenewalInvoice(
          domain,
          step.covers,
          now,
        );
        if (step.type === "remind") {
          await DomainModel.updateOne(
            { _id: domain._id, renewal: { $ne: null } },
            { $addToSet: { "renewal.remindersSent": { $each: step.covers } } },
          ).exec();
        }
        const fresh = await DomainModel.findById(domain._id)
          .select("renewal")
          .lean()
          .exec();
        if (fresh?.renewal?.paidAt) return;
        const days = daysUntil(expiresAt, now);
        await notifyInvoiceIssued(paymentId, {
          title: `${name} expires in ${days} day${days === 1 ? "" : "s"}`,
          body: `Your domain ${name} expires on ${date}. Pay the renewal before then to keep it for another year. If it is not renewed, your website goes back to its free address and someone else can take the name.`,
          buttonLabel: "Renew now",
        });
        return;
      }
      case "warn":
        await DomainModel.updateOne(
          { _id: domain._id },
          { $set: { "renewal.warnedAt": now } },
        ).exec();
        await notifyTeam(
          step.paid
            ? `${name} is paid but not renewed yet`
            : `${name} is about to expire unpaid`,
          step.paid
            ? `The customer paid, but ${name} still expires on ${date}. Renew it in Hostinger now, then enter the new expiry date.`
            : `${name} expires on ${date} and the customer has not paid. It is not renewed unless they do. Check that auto-renewal is off for it in Hostinger.`,
        );
        return;
      case "expire":
        await this.expire(domain, now);
    }
  }

  /** Not renewed: the website goes back to its address on our domain. */
  private async expire(domain: DomainDoc, now: Date): Promise<void> {
    if (domain.renewal) {
      // Paid a moment ago, perhaps.
      await paymentService.refresh(
        domain.renewal.paymentId.toString(),
        now,
        true,
      );
      const fresh = await DomainModel.findById(domain._id).lean().exec();
      if (fresh?.renewal?.paidAt) return;
    }
    const website = await DeploymentModel.findById(domain.deploymentId)
      .select("customDomain")
      .lean()
      .exec();
    if (website?.customDomain === domain.name) {
      await deploymentService.moveToDomain(domain.deploymentId, null);
    }
    await DomainModel.updateOne(
      { _id: domain._id, status: "active" },
      { $set: flagsOf("expired") },
    ).exec();
    logger.info(`Domain ${domain.id} expired`, SOURCE, "expire");
    await notifyOwner(
      domain.userId,
      `${domain.name} has expired`,
      `Your domain ${domain.name} was not renewed. Your website is back on its free address. Contact us soon if you still want the domain.`,
      await dashboardLink(domain),
    );
    await notifyTeam(
      `${domain.name} has expired`,
      `${domain.name} was not paid for, so it was not renewed. The website is back on its free address.`,
    );
  }
}

export const domainService = new DomainService();
