import type { HydratedDocument, Types } from "mongoose";
import type {
  ChooseEmailInDto,
  CreateMailboxInDto,
  EmailDomainOutDto,
  EmailOfferOutDto,
  EmailPauseReason,
  MailboxCredentialsOutDto,
  MailboxListOutDto,
  StartEmailInDto,
  UpdateMailboxInDto,
  WebsiteEmailOutDto,
} from "../../dto/email.dto";
import { env } from "../../environment/env";
import { logger } from "../../logger/logger";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import { DomainModel } from "../../models/domain/domain.model";
import type {
  EmailDomainInterface,
  EmailMonths,
} from "../../models/emailDomain/emailDomain.interface";
import { EmailDomainModel } from "../../models/emailDomain/emailDomain.model";
import { PaymentModel } from "../../models/payment/payment.model";
import { UserModel } from "../../models/user/user.model";
import { slotFilter, slotOf, type Slot } from "../../utils/slot";
import { UserError } from "../../utils/userError";
import {
  cloudflareService,
  MailRecordConflictError,
} from "../cloudflare/cloudflare.service";
import { notifyOwner, notifyTeam } from "../domain/domain.notices";
import {
  daysUntil,
  RENEWAL_INVOICE_DAYS,
  RENEWAL_REMINDER_DAYS,
  renewalStep,
  type RenewalDays,
} from "../domain/domain.rules";
import { exchangeRates, idrToUsdCents } from "../payment/exchangeRate";
import { notifyInvoiceIssued } from "../payment/payment.invoice";
import { paymentService } from "../payment/payment.service";
import { emailLine } from "../payment/sold/email";
import { isWebsite, productService } from "../product/product.service";
import { choiceOf, monthsAfter, onEmailPaid } from "./email.orders";
import { emailPriceService, storageGbOf } from "./emailPrice.service";
import { FaiveloError, faiveloService } from "./faivelo.service";

const SOURCE = "modules/email/email.service.ts";
/** DNS the customer writes by hand is asked often at first, then less. */
const EAGER_MS = 60 * 60_000;
const SLOW_CHECK_MS = 10 * 60_000;
/** Our card was refused: a bank blocks one that is tried every minute. */
const CARD_RETRY_MS = 60 * 60_000;
const DAY_MS = 24 * 60 * 60_000;
/** After a refused invoice: each try leaves a failed one. */
const INVOICE_RETRY_MS = 6 * 60 * 60_000;
const ADMIN_LINK = "/admin/websites?tab=mail";

/** A month is short: its next invoice comes later than a year's. */
const RENEWAL_DAYS: Record<EmailMonths, RenewalDays> = {
  1: { invoice: 7, reminders: [3, 1] },
  12: { invoice: RENEWAL_INVOICE_DAYS, reminders: RENEWAL_REMINDER_DAYS },
};

type EmailDoc = HydratedDocument<EmailDomainInterface>;

/** Payments that keep an unpaid order alive: not cancelled or too late. */
export function openInvoice() {
  return {
    $or: [
      { status: "paid" as const },
      { status: "pending" as const, expiresAt: { $gt: new Date() } },
    ],
  };
}

function messageOf(error: unknown): string {
  if (error instanceof FaiveloError) return `Faivelo: ${error.detail}`;
  return error instanceof Error ? error.message : String(error);
}

/** Our card was refused a moment ago: only the team tries it again now. */
function cardRests(email: EmailDomainInterface, now: Date): boolean {
  return (
    email.cardRefused &&
    email.checkedAt !== null &&
    now.getTime() - email.checkedAt.getTime() < CARD_RETRY_MS
  );
}

function isDuplicateKeyError(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === 11000;
}

function tellTeam(title: string, body: string): Promise<void> {
  return notifyTeam(title, body, ADMIN_LINK, "Open mail");
}

function dateText(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** The first period, or the next one when this one is nearly over. */
function canPay(
  { status, paidUntil, months }: EmailDomainInterface,
  now: Date,
) {
  return (
    status === "unpaid" ||
    (paidUntil !== null &&
      daysUntil(paidUntil, now) <= RENEWAL_DAYS[months].invoice)
  );
}

export async function dashboardLink(
  email: EmailDomainInterface,
): Promise<string> {
  const website = await DeploymentModel.findById(email.deploymentId)
    .select("slot")
    .lean()
    .exec();
  const slot = slotOf(website?.slot);
  return `/dashboard/websites/${String(email.productId)}?${slot ? `slot=${slot}&` : ""}tab=email`;
}

/**
 * Email on customers' domains. Faivelo runs it; we make the customer and
 * domain there, write the DNS of domains bought through us, and pass on
 * what they do with their mailboxes.
 */
export class EmailService {
  private readonly advancing = new Map<string, Promise<void>>();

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
    return website;
  }

  /**
   * What they can buy. With a sandbox key nothing works for real, so in
   * production only admins see it.
   */
  private async offersTo(userId: string): Promise<EmailOfferOutDto[]> {
    if (!faiveloService.configured) return [];
    if (
      faiveloService.sandbox &&
      !env.isDevelopment &&
      !(await UserModel.exists({ _id: userId, role: "admin" }))
    ) {
      return [];
    }
    const [offers, { region }] = await Promise.all([
      emailPriceService.offers(),
      paymentService.regionOf(userId),
    ]);
    if (region !== "INTL") {
      return offers.map(({ plan, storageGb, months, priceIdr }) => ({
        plan,
        storageGb,
        months,
        price: priceIdr,
        currency: "IDR",
      }));
    }
    const rate = await exchangeRates.usdToIdr();
    if (!rate) return [];
    return offers.map(({ plan, storageGb, months, priceIdr }) => ({
      plan,
      storageGb,
      months,
      price: idrToUsdCents(priceIdr, rate),
      currency: "USD",
    }));
  }

  /** Whether the domain itself still runs; their own always counts as so. */
  private async domainRuns(email: EmailDomainInterface): Promise<boolean> {
    if (!email.managed) return true;
    const { name, userId } = email;
    return Boolean(
      await DomainModel.exists({ name, userId, status: "active" }),
    );
  }

  /** Why it must not run now, or null. */
  private async pauseReason(
    email: EmailDomainInterface,
    now: Date,
  ): Promise<EmailPauseReason | null> {
    if (email.pausedByTeam) return "team";
    if (!(await this.domainRuns(email))) return "domain";
    return email.paidUntil && email.paidUntil <= now ? "payment" : null;
  }

  async toOut(
    email: EmailDomainInterface,
    now: Date = new Date(),
  ): Promise<EmailDomainOutDto> {
    return {
      name: email.name,
      status: email.status,
      plan: email.plan,
      storageGb: storageGbOf(email.plan),
      managed: email.managed,
      waitsForDomain:
        email.status === "setup" && !(await this.domainRuns(email)),
      records: email.records.map(({ type, name, value, verified }) => ({
        type,
        name,
        value,
        verified,
      })),
      stuck: email.problem !== null,
      checkedAt: email.checkedAt?.toISOString() ?? null,
      paidUntil: email.paidUntil?.toISOString() ?? null,
      pausedFor:
        email.status === "paused" ? await this.pauseReason(email, now) : null,
      months: email.months,
      canPay: canPay(email, now),
    };
  }

  /** The website's email, unless it was made with the other kind of key. */
  private async emailOf(deploymentId: Types.ObjectId) {
    const email = await EmailDomainModel.findOne({ deploymentId }).exec();
    return email?.sandbox === faiveloService.sandbox ? email : null;
  }

  async forWebsite(
    userId: string,
    productId: string,
    slot: Slot,
  ): Promise<WebsiteEmailOutDto> {
    const website = await this.websiteOf(userId, productId, slot);
    if (faiveloService.configured) await this.askIfPaid(website._id);
    const [offers, email, own] = await Promise.all([
      this.offersTo(userId),
      faiveloService.configured ? this.emailOf(website._id) : null,
      DomainModel.findOne({ deploymentId: website._id, userId, current: true })
        .select("name status")
        .lean()
        .exec(),
    ]);
    const chosen = own?.status === "chosen" ? own : null;
    const bought = chosen ? null : own;
    const choice =
      chosen &&
      email?.status === "unpaid" &&
      !email.invoiceId &&
      email.name === chosen.name
        ? {
            domainId: chosen._id.toString(),
            name: chosen.name,
            plan: email.plan,
            storageGb: storageGbOf(email.plan),
            months: email.months,
          }
        : null;
    return {
      offers,
      testMode: faiveloService.configured && faiveloService.sandbox,
      ownDomain: bought?.status === "active" ? bought.name : null,
      pendingDomain: bought && bought.status !== "active" ? bought.name : null,
      choice,
      email:
        email && (await this.isOrdered(email)) ? await this.toOut(email) : null,
    };
  }

  /**
   * An order lives as long as its invoice: once that is cancelled or too
   * late, they choose again. The record stays, for one paid after all.
   */
  private async isOrdered(email: EmailDoc): Promise<boolean> {
    if (email.status !== "unpaid") return true;
    if (!email.invoiceId) return false;
    return Boolean(
      await PaymentModel.exists({
        _id: email.invoiceId,
        ...openInvoice(),
      }),
    );
  }

  /**
   * They may come straight from paying, before we were told about it. Asks
   * at most every few seconds; an answer that fails is asked again later.
   */
  private async askIfPaid(deploymentId: Types.ObjectId): Promise<void> {
    const email = await this.emailOf(deploymentId);
    if (!email?.invoiceId) return;
    if (email.status !== "unpaid" && email.status !== "paused") return;
    try {
      await paymentService.refresh(email.invoiceId.toString());
    } catch (error) {
      logger.warn(messageOf(error), SOURCE, "askIfPaid");
    }
  }

  /**
   * The domain email is to run on: the one typed, else the website's.
   * `owned`: bought through us, by them. Refuses names that are not theirs.
   */
  private async domainFor(
    userId: string,
    deploymentId: Types.ObjectId,
    typed: string | null,
  ): Promise<{ name: string; owned: boolean }> {
    const own = await DomainModel.findOne({
      ...(typed ? { name: typed } : { deploymentId }),
      held: true,
    })
      .lean()
      .exec();
    const name = typed ?? own?.name;
    if (!name) throw new UserError("Enter your domain first");
    if (own && own.userId.toString() !== userId) {
      throw new UserError(`${name} belongs to another customer`, 409);
    }
    if (own && own.status !== "active") {
      throw new UserError(
        `${name} is still being set up. Try again later`,
        409,
      );
    }
    if (
      env.deployDomain &&
      (name === env.deployDomain || name.endsWith(`.${env.deployDomain}`))
    ) {
      throw new UserError("Email needs a domain of your own", 409);
    }
    return { name, owned: own !== null };
  }

  private async mustBeSold(
    userId: string,
    wanted: Pick<StartEmailInDto, "plan" | "months">,
  ): Promise<void> {
    const offers = await this.offersTo(userId);
    if (offers.length === 0) {
      throw new UserError("Email is not for sale yet", 409);
    }
    if (
      !offers.some(
        ({ plan, months }) => plan === wanted.plan && months === wanted.months,
      )
    ) {
      throw new UserError("Choose another plan: this one is not sold", 409);
    }
  }

  /**
   * Email with the domain chosen for a website: both go on one invoice. It
   * is set up once that domain works.
   */
  async choose(
    userId: string,
    productId: string,
    slot: Slot,
    { plan, months }: ChooseEmailInDto,
  ): Promise<WebsiteEmailOutDto> {
    const website = await this.websiteOf(userId, productId, slot);
    await this.mustBeSold(userId, { plan, months });
    const domain = await DomainModel.findOne({
      deploymentId: website._id,
      userId,
      status: "chosen",
    })
      .select("name")
      .lean()
      .exec();
    if (!domain) throw new UserError("Choose a domain first", 409);
    const { name } = domain;
    const { sandbox } = faiveloService;
    const same = await EmailDomainModel.exists({
      ...choiceOf(website._id),
      name,
      plan,
      months,
      sandbox,
    });
    if (!same) {
      await this.clearTheWay(website._id, name, false);
      try {
        await EmailDomainModel.create({
          name,
          userId,
          productId,
          deploymentId: website._id,
          status: "unpaid",
          plan,
          months,
          managed: true,
          sandbox,
          termsAcceptedAt: new Date(),
        });
      } catch (error) {
        if (!isDuplicateKeyError(error)) throw error;
        throw new UserError(
          `Email cannot be added for ${name} right now. Continue without it, and add it later`,
          409,
        );
      }
    }
    return this.forWebsite(userId, productId, slot);
  }

  /** Orders email for a domain. It is set up once it is paid. */
  async start(
    userId: string,
    productId: string,
    slot: Slot,
    input: StartEmailInDto,
  ): Promise<WebsiteEmailOutDto> {
    const website = await this.websiteOf(userId, productId, slot);
    await this.mustBeSold(userId, input);
    const { name, owned } = await this.domainFor(
      userId,
      website._id,
      input.name,
    );
    await this.clearTheWay(website._id, name, owned);
    let email: EmailDoc;
    try {
      email = await EmailDomainModel.create({
        name,
        userId,
        productId,
        deploymentId: website._id,
        status: "unpaid",
        plan: input.plan,
        months: input.months,
        managed: owned,
        sandbox: faiveloService.sandbox,
        termsAcceptedAt: new Date(),
      });
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      throw new UserError(
        `Email is already on for ${name} or for this website`,
        409,
      );
    }
    try {
      await this.ensureInvoice(email, new Date());
    } catch (error) {
      // Nothing to pay with: they can simply try again.
      await EmailDomainModel.deleteOne({
        _id: email._id,
        status: "unpaid",
      }).exec();
      throw error;
    }
    // Already paid when the invoice was free or approved at once.
    await this.advance(email.id as string);
    return this.forWebsite(userId, productId, slot);
  }

  // --------------------------------------------------------------- payment

  /**
   * The open invoice for the first or next period, made when there is none.
   * One for the other period is replaced: only one can be paid.
   */
  private async ensureInvoice(
    email: EmailDoc,
    now: Date,
    months: EmailMonths = email.months,
  ): Promise<string> {
    if (email.invoiceId) {
      const id = email.invoiceId.toString();
      await paymentService.refresh(id, now, true);
      const invoice = await PaymentModel.findById(id)
        .select("status expiresAt items.months")
        .lean()
        .exec();
      if (invoice?.status === "paid") return id;
      if (invoice?.status === "pending" && invoice.expiresAt > now) {
        if ((invoice.items[0]?.months ?? 12) === months) return id;
        await paymentService.cancel(email.userId.toString(), id);
      }
    }
    const priceIdr =
      (await emailPriceService.price(email.plan, months)) ??
      (months === email.months ? email.priceIdr : null);
    if (priceIdr === null) {
      throw new UserError("Email has no price right now. Contact us", 409);
    }
    const soonest = new Date(now.getTime() + env.paymentTtlMinutes * 60_000);
    const { paidUntil } = email;
    const isRenewal = email.status !== "unpaid";
    const issued = await paymentService.issueOrder(
      email.userId.toString(),
      emailLine({
        id: email.id as string,
        name: email.name,
        storageGb: storageGbOf(email.plan),
        priceIdr,
        months,
        renewal: isRenewal,
      }),
      {
        isRenewal,
        expiresAt: paidUntil && paidUntil > soonest ? paidUntil : soonest,
      },
      now,
    );
    // Not over one that was paid at once.
    await EmailDomainModel.updateOne(
      { _id: email._id, paidWith: { $ne: issued.paymentId } },
      {
        $set: {
          invoiceId: issued.paymentId,
          priceIdr,
          // What runs now keeps its own period until the next one is paid.
          ...(email.status === "unpaid" ? { months } : {}),
        },
      },
    ).exec();
    return issued.paymentId;
  }

  /** The invoice to pay now. `months` changes how they pay from now on. */
  async pay(
    userId: string,
    productId: string,
    slot: Slot,
    months?: EmailMonths,
  ): Promise<string> {
    const website = await this.websiteOf(userId, productId, slot);
    const email = await this.emailOf(website._id);
    if (!email) throw new UserError("Email is not on for this website", 404);
    const now = new Date();
    // Chosen with a domain: it is on the domain's own invoice.
    const withDomain = email.status === "unpaid" && !email.invoiceId;
    if (withDomain || !canPay(email, now)) {
      throw new UserError("There is nothing to pay now", 409);
    }
    return this.ensureInvoice(email, now, months);
  }

  /**
   * Invoices and reminders for the next month or year. The time starts when
   * email works, so one still being set up is not asked to pay again.
   */
  async sweepRenewals(now: Date = new Date()): Promise<void> {
    if (!faiveloService.configured) return;
    const due = await EmailDomainModel.find({
      sandbox: faiveloService.sandbox,
      status: "active",
      pausedByTeam: { $ne: true },
      paidUntil: {
        $gt: now,
        $lte: new Date(now.getTime() + RENEWAL_INVOICE_DAYS * DAY_MS),
      },
    }).exec();
    for (const email of due) {
      try {
        await this.renewOne(email, now);
      } catch (error) {
        logger.error(
          `Renewal of email ${email.id as string} failed, trying again later: ${messageOf(error)}`,
          SOURCE,
          "sweepRenewals",
        );
      }
    }
  }

  private async renewOne(email: EmailDoc, now: Date): Promise<void> {
    const { name, invoiceId, remindersSent } = email;
    const paidUntil = email.paidUntil!;
    const step = renewalStep(
      {
        expiresAt: paidUntil,
        renewal: invoiceId && {
          paymentId: invoiceId,
          priceIdr: email.priceIdr ?? 0,
          years: 1,
          remindersSent,
          paidAt: null,
          // The team has nothing to do for email.
          warnedAt: now,
        },
      },
      now,
      RENEWAL_DAYS[email.months],
    );
    if (step.type !== "invoice" && step.type !== "remind") return;
    // Nobody pays for email on a domain that is gone.
    if (!(await this.domainRuns(email))) return;
    const refused = await PaymentModel.exists({
      userId: email.userId,
      "items.emailId": email._id,
      status: "failed",
      createdAt: { $gt: new Date(now.getTime() - INVOICE_RETRY_MS) },
    });
    if (refused) return;
    const paymentId = await this.ensureInvoice(email, now);
    const { modifiedCount } = await EmailDomainModel.updateOne(
      { _id: email._id, paidWith: { $ne: paymentId } },
      { $addToSet: { remindersSent: { $each: step.covers } } },
    ).exec();
    const paid = await EmailDomainModel.exists({
      _id: email._id,
      paidWith: paymentId,
    });
    if (paid || (step.covers.length > 0 && modifiedCount === 0)) return;
    const days = daysUntil(paidUntil, now);
    await notifyInvoiceIssued(paymentId, {
      title: `Email for ${name} ends in ${days} day${days === 1 ? "" : "s"}`,
      body: `Email for ${name} is paid until ${dateText(paidUntil)}. Pay before then to keep it for another ${email.months === 1 ? "month" : "year"}. If not, it is paused and you can no longer send or receive email.`,
      buttonLabel: "Renew now",
    });
  }

  // ---------------------------------------------------------------- order

  /**
   * Drops what no longer counts: sandbox tries, once the key is live;
   * orders nobody pays; and a claim on this name by someone who never
   * proved it is theirs.
   */
  private async clearTheWay(
    deploymentId: Types.ObjectId,
    name: string,
    owned: boolean,
  ): Promise<void> {
    if (!faiveloService.sandbox) {
      await EmailDomainModel.deleteMany({
        sandbox: true,
        $or: [{ deploymentId }, { name }],
      }).exec();
    }
    const orders = await EmailDomainModel.find({
      status: "unpaid",
      $or: [{ deploymentId }, { name }],
    }).exec();
    for (const order of orders) {
      const mine = order.deploymentId.equals(deploymentId);
      if (mine || owned || !(await this.isPayable(order))) {
        await this.dropOrder(order);
      }
    }
    if (!owned) return;
    const claim = await EmailDomainModel.findOne({
      name,
      status: "setup",
      managed: false,
      deploymentId: { $ne: deploymentId },
    }).exec();
    if (!claim) return;
    await this.drop(claim);
    if (claim.paidWith.length > 0) {
      await tellTeam(
        `Refund email for ${name}`,
        `A customer paid for email on ${name}, but the domain belongs to another customer, who now uses it. Refund the first one.`,
      );
    }
  }

  /** On an invoice of its own, or on the one of its domain. */
  private async isPayable({ _id, userId }: EmailDoc): Promise<boolean> {
    return Boolean(
      await PaymentModel.exists({
        userId,
        "items.emailId": _id,
        status: "pending",
        expiresAt: { $gt: new Date() },
      }),
    );
  }

  /** One paid a moment ago is no order any more, and stays. */
  private async dropOrder(email: EmailDoc): Promise<void> {
    await paymentService.cancelOrder(
      email.userId.toString(),
      "email",
      email.id as string,
    );
    await EmailDomainModel.deleteOne({
      _id: email._id,
      status: "unpaid",
    }).exec();
  }

  /** Takes a domain that was never verified away again, here and there. */
  private async drop(email: EmailDoc): Promise<void> {
    await this.dropRemote(email);
    await EmailDomainModel.deleteOne({
      _id: email._id,
      status: "setup",
    }).exec();
  }

  private async dropRemote(email: EmailDoc): Promise<void> {
    if (email.customerId) {
      // It may have been verified a moment ago: then it can hold mail.
      const { verified } = await faiveloService
        .domain(email.customerId, email.name, false)
        .catch((error: unknown) => {
          if (error instanceof FaiveloError && error.httpStatus === 404) {
            return { verified: false };
          }
          throw error;
        });
      if (verified && !email.sandbox) {
        throw new UserError(
          "Email just started working. Load the page again",
          409,
        );
      }
      await faiveloService.removeDomain(email.customerId, email.name);
    }
    if (email.managed && !email.sandbox) {
      await cloudflareService.removeMailRecords(email.name);
    }
  }

  /** One nobody paid for, or paid nothing for, and that never worked. */
  async cancel(
    userId: string,
    productId: string,
    slot: Slot,
  ): Promise<WebsiteEmailOutDto> {
    const website = await this.websiteOf(userId, productId, slot);
    const email = await this.emailOf(website._id);
    if (!email) throw new UserError("Email is not on for this website", 404);
    if (email.status === "unpaid") {
      await this.dropOrder(email);
      return this.forWebsite(userId, productId, slot);
    }
    this.mustBeInSetup(email);
    if (email.paidUntil) {
      throw new UserError("It is already paid. Contact us to stop it", 409);
    }
    await this.drop(email);
    return this.forWebsite(userId, productId, slot);
  }

  private mustBeInSetup(email: EmailDoc): void {
    if (email.status !== "setup") {
      throw new UserError(
        "Email is already working. Contact us to stop it",
        409,
      );
    }
    if (this.advancing.has(email.id as string)) {
      throw new UserError("We are checking it now. Try again in a minute", 409);
    }
  }

  /** They typed the wrong domain. What they paid stays. */
  async changeDomain(
    userId: string,
    productId: string,
    slot: Slot,
    typed: string,
  ): Promise<WebsiteEmailOutDto> {
    const website = await this.websiteOf(userId, productId, slot);
    const email = await this.emailOf(website._id);
    if (!email) throw new UserError("Email is not on for this website", 404);
    this.mustBeInSetup(email);
    const { name, owned } = await this.domainFor(userId, website._id, typed);
    if (name !== email.name) {
      if (await EmailDomainModel.exists({ name })) {
        throw new UserError(`Email is already on for ${name}`, 409);
      }
      await this.dropRemote(email);
      email.set({
        name,
        managed: owned,
        records: [],
        problem: null,
        cardRefused: false,
        checkedAt: null,
      });
      await email.save();
    }
    await this.advance(email.id as string);
    return this.forWebsite(userId, productId, slot);
  }

  /** Looks at the DNS now. */
  async check(
    userId: string,
    productId: string,
    slot: Slot,
  ): Promise<WebsiteEmailOutDto> {
    const website = await this.websiteOf(userId, productId, slot);
    const email = await this.emailOf(website._id);
    if (email && !cardRests(email, new Date())) {
      await this.advance(email.id as string);
    }
    return this.forWebsite(userId, productId, slot);
  }

  // ----------------------------------------------------------------- setup

  /**
   * Takes a domain as far as it can go now. Safe to repeat: whoever comes
   * second waits for the first.
   */
  private advance(id: string): Promise<void> {
    const running = this.advancing.get(id);
    if (running) return running;
    const run = this.advanceOne(id).finally(() => this.advancing.delete(id));
    this.advancing.set(id, run);
    return run;
  }

  private async advanceOne(id: string): Promise<void> {
    const email = await EmailDomainModel.findById(id).exec();
    if (email?.status !== "setup") return;
    // Bought together with its domain, which is not there yet: until then
    // there is nothing to verify, and Faivelo is not to charge us.
    if (!(await this.domainRuns(email))) return;
    try {
      await this.nextStep(email);
      email.problem = null;
      email.cardRefused = false;
    } catch (error) {
      await this.noteProblem(email, error);
    }
    email.checkedAt = new Date();
    const works = email.problem === null && email.verifiedAt !== null;
    if (works) {
      email.status = "active";
      // What they paid for starts now, however long the domain took.
      if (email.paidUntil) {
        email.paidUntil = monthsAfter(new Date(), email.months);
      }
    }
    await email.save();
    if (works) {
      await notifyOwner(
        email.userId,
        `Email for ${email.name} is ready`,
        `You can now create mailboxes, like hello@${email.name}.`,
        await dashboardLink(email),
        "Create a mailbox",
      );
    }
  }

  /** Puts on `email` why it does not go on; the team hears it once. */
  private async noteProblem(email: EmailDoc, error: unknown): Promise<void> {
    const { name } = email;
    const problem = messageOf(error);
    const isNew = problem !== email.problem;
    email.problem = problem;
    email.cardRefused = error instanceof FaiveloError && error.cardRefused;
    logger.warn(
      `Email of domain ${email.id as string} does not go on: ${problem}`,
      SOURCE,
      "noteProblem",
    );
    if (!isNew) return;
    if (email.cardRefused) {
      await tellTeam(
        `Faivelo needs our payment for ${name}`,
        `The customer has paid, but Faivelo could not charge our card or an invoice of ours is open, so email for ${name} is not active. Pay it or add balance, then press Retry payment. ${problem}`,
      );
    } else if (
      error instanceof MailRecordConflictError ||
      (error instanceof FaiveloError && error.needsTeam)
    ) {
      await tellTeam(
        `Email for ${name} needs you`,
        `Email could not be set up for ${name}. ${problem}`,
      );
    }
  }

  private async nextStep(email: EmailDoc): Promise<void> {
    const { name } = email;
    if (!email.customerId) {
      email.customerId = await faiveloService.createCustomer(
        // Not the customer's own: Faivelo takes an address only once, and
        // they may have more domains, or an account there already.
        `customer-${email.id as string}@${name}`,
        name,
      );
      // At once: a crash after this must not make a second one.
      await email.save();
    }
    if (email.records.length === 0) {
      const added = await faiveloService.ensureDomain(
        email.customerId,
        name,
        email.plan,
      );
      email.records = added.records;
      await email.save();
    }
    // A sandbox's records lead nowhere: they never reach real DNS.
    if (email.managed && !email.sandbox) {
      await cloudflareService.publishMailRecords(name, email.records);
    }
    const now = await faiveloService.domain(email.customerId, name, true);
    if (now.records.length > 0) email.records = now.records;
    if (now.verified) email.verifiedAt = new Date();
  }

  /** Every minute: setups, and domains that ran out or came back. */
  async sweep(now: Date = new Date()): Promise<void> {
    if (!faiveloService.configured) return;
    const { sandbox } = faiveloService;
    const waiting = await EmailDomainModel.find({
      sandbox,
      status: "setup",
      $nor: [
        {
          cardRefused: true,
          checkedAt: { $gt: new Date(now.getTime() - CARD_RETRY_MS) },
        },
      ],
      $or: [
        { managed: true },
        { createdAt: { $gt: new Date(now.getTime() - EAGER_MS) } },
        { checkedAt: null },
        { checkedAt: { $lt: new Date(now.getTime() - SLOW_CHECK_MS) } },
      ],
    })
      .select("_id")
      .lean()
      .exec();
    for (const { _id } of waiting) await this.advance(_id.toString());

    const running = await EmailDomainModel.find({
      sandbox,
      status: { $in: ["active", "paused"] },
    }).exec();
    for (const email of running) {
      if (email.status === "paused" && cardRests(email, now)) continue;
      try {
        await this.pauseOrResume(email, now);
      } catch (error) {
        logger.error(
          `Email of domain ${email.id as string} was not paused or resumed: ${messageOf(error)}`,
          SOURCE,
          "sweep",
        );
      }
    }
  }

  /** Paid a moment ago: the customer must not wait for the next sweep. */
  activate(id: string): void {
    this.settle(id).catch((error: unknown) => {
      logger.error(
        `Email ${id} was not set up right after payment, the sweep goes on: ${messageOf(error)}`,
        SOURCE,
        "activate",
      );
    });
  }

  /** What the sweep does, for one domain now. */
  async settle(id: string, now: Date = new Date()): Promise<void> {
    await this.advance(id);
    const email = await EmailDomainModel.findById(id).exec();
    if (email) await this.pauseOrResume(email, now);
  }

  /** Nothing is deleted: the mail is there when it goes on. */
  private async pauseOrResume(email: EmailDoc, now: Date): Promise<void> {
    if (email.status !== "active" && email.status !== "paused") return;
    const reason = await this.pauseReason(email, now);
    const paused = reason !== null;
    if (paused === (email.status === "paused") || !email.customerId) return;
    const why = {
      domain: "The domain has expired",
      payment: "The time that was paid for is over",
      team: "Paused by our team",
    };
    if (reason) {
      await this.rememberMailboxes(email, email.customerId);
      await faiveloService.pause(email.customerId, why[reason]);
    } else {
      try {
        await faiveloService.resume(email.customerId);
        await this.wakeMailboxes(email, email.customerId);
      } catch (error) {
        await this.noteProblem(email, error);
        const { problem, cardRefused } = email;
        await EmailDomainModel.updateOne(
          { _id: email._id },
          { $set: { problem, cardRefused, checkedAt: new Date() } },
        ).exec();
        return;
      }
    }
    await EmailDomainModel.updateOne(
      { _id: email._id },
      {
        $set: paused
          ? { status: "paused" }
          : {
              status: "active",
              mailboxesOn: null,
              problem: null,
              cardRefused: false,
            },
      },
    ).exec();
    if (!reason) return;
    const { name } = email;
    const told = {
      domain: `Your domain ${name} has expired, so its email is paused. Your messages are kept. Contact us to get it back.`,
      payment: `Email for ${name} was not renewed, so it is paused. Your messages are kept. Pay to get it back.`,
      team: `Our team paused email for ${name}. Your messages are kept. Contact us to get it back.`,
    };
    await notifyOwner(
      email.userId,
      `Email for ${name} is paused`,
      told[reason],
      await dashboardLink(email),
    );
    if (reason === "team") return;
    await tellTeam(
      `Email for ${name} is paused`,
      `${why[reason]}: ${name}. Nothing was deleted.`,
    );
  }

  /** Before a pause; kept when a pause is tried again, as all are off then. */
  private async rememberMailboxes(
    email: EmailDoc,
    customerId: string,
  ): Promise<void> {
    if (email.mailboxesOn) return;
    const { mailboxes } = await faiveloService.mailboxes(
      customerId,
      email.name,
    );
    await EmailDomainModel.updateOne(
      { _id: email._id, mailboxesOn: null },
      {
        $set: {
          mailboxesOn: mailboxes
            .filter(({ active }) => active)
            .map(({ localPart }) => localPart),
        },
      },
    ).exec();
  }

  /** Each gets its old password back. Those the customer turned off stay off. */
  private async wakeMailboxes(
    email: EmailDoc,
    customerId: string,
  ): Promise<void> {
    for (const localPart of email.mailboxesOn ?? []) {
      try {
        await faiveloService.updateMailbox(customerId, email.name, localPart, {
          active: true,
        });
      } catch (error) {
        // Deleted in the meantime.
        if (!(error instanceof FaiveloError) || error.httpStatus !== 404) {
          throw error;
        }
      }
    }
  }

  // ------------------------------------------------------------- mailboxes

  /** The customer's working email; its name makes every address theirs. */
  private async working(userId: string, productId: string, slot: Slot) {
    const website = await this.websiteOf(userId, productId, slot);
    const email = faiveloService.configured
      ? await this.emailOf(website._id)
      : null;
    if (email?.status === "paused") {
      throw new UserError("Email is paused", 409);
    }
    if (email?.status !== "active" || !email.customerId) {
      throw new UserError("Email is not ready yet", 409);
    }
    return {
      customerId: email.customerId,
      domain: email.name,
      server: email.server,
    };
  }

  /** Keeps what mail apps connect to, never the password next to it. */
  private async keepServer(
    domain: string,
    credentials: MailboxCredentialsOutDto,
  ): Promise<MailboxCredentialsOutDto> {
    const { imapServer, imapPort, smtpServer, smtpPort } = credentials;
    await EmailDomainModel.updateOne(
      { name: domain },
      { $set: { server: { imapServer, imapPort, smtpServer, smtpPort } } },
    )
      .exec()
      .catch((error: unknown) => {
        // The password is shown once: this must not lose it.
        logger.error(messageOf(error), SOURCE, "keepServer");
      });
    return credentials;
  }

  async mailboxes(
    userId: string,
    productId: string,
    slot: Slot,
  ): Promise<MailboxListOutDto> {
    const { customerId, domain, server } = await this.working(
      userId,
      productId,
      slot,
    );
    return { ...(await faiveloService.mailboxes(customerId, domain)), server };
  }

  async createMailbox(
    userId: string,
    productId: string,
    slot: Slot,
    { localPart, displayName, password }: CreateMailboxInDto,
  ): Promise<MailboxCredentialsOutDto> {
    const { customerId, domain } = await this.working(userId, productId, slot);
    return this.keepServer(
      domain,
      await faiveloService.createMailbox(
        customerId,
        domain,
        localPart,
        displayName,
        password,
      ),
    );
  }

  async updateMailbox(
    userId: string,
    productId: string,
    slot: Slot,
    localPart: string,
    change: UpdateMailboxInDto,
  ): Promise<void> {
    const { customerId, domain } = await this.working(userId, productId, slot);
    await faiveloService.updateMailbox(customerId, domain, localPart, change);
  }

  async removeMailbox(
    userId: string,
    productId: string,
    slot: Slot,
    localPart: string,
  ): Promise<void> {
    const { customerId, domain } = await this.working(userId, productId, slot);
    await faiveloService.removeMailbox(customerId, domain, localPart);
  }

  async resetPassword(
    userId: string,
    productId: string,
    slot: Slot,
    localPart: string,
    password: string | null = null,
  ): Promise<MailboxCredentialsOutDto> {
    const { customerId, domain } = await this.working(userId, productId, slot);
    return this.keepServer(
      domain,
      await faiveloService.resetPassword(
        customerId,
        domain,
        localPart,
        password,
      ),
    );
  }

  async webmailUrl(
    userId: string,
    productId: string,
    slot: Slot,
    localPart: string,
  ): Promise<string> {
    if (faiveloService.sandbox) {
      throw new UserError("Webmail does not open in test mode", 409);
    }
    const { customerId, domain } = await this.working(userId, productId, slot);
    return faiveloService.webmailUrl(customerId, domain, localPart);
  }
}

export const emailService = new EmailService();
onEmailPaid((id) => emailService.activate(id));
