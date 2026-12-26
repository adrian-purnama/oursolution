import type { Types } from "mongoose";
import { logger } from "../../logger/logger";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import { DomainModel } from "../../models/domain/domain.model";
import type { EmailMonths } from "../../models/emailDomain/emailDomain.interface";
import { EmailDomainModel } from "../../models/emailDomain/emailDomain.model";
import { PaymentModel } from "../../models/payment/payment.model";
import { slotOf } from "../../utils/slot";
import { emailPriceService, storageGbOf } from "./emailPrice.service";
import { faiveloService } from "./faivelo.service";

const SOURCE = "modules/email/email.orders.ts";

/** Email about to be paid for together with its domain. */
export interface EmailQuote {
  id: string;
  /** The domain it is for. */
  name: string;
  /** The website it is for. */
  productId: string;
  slot: number;
  storageGb: number;
  months: EmailMonths;
  /** For all of `months`. */
  priceIdr: number;
  /** Why it cannot be bought now, or null. */
  problem: string | null;
}

/** Prices the email chosen with a domain that is not paid yet, if any. */
export async function quoteEmail(
  userId: string,
  domainId: string,
): Promise<EmailQuote | null> {
  if (!faiveloService.configured) return null;
  const domain = await DomainModel.findOne({
    _id: domainId,
    userId,
    status: "chosen",
  })
    .lean()
    .exec();
  if (!domain) return null;
  const { deploymentId, name } = domain;
  const [email, website] = await Promise.all([
    EmailDomainModel.findOne({
      ...choiceOf(deploymentId),
      name,
      sandbox: faiveloService.sandbox,
    }).exec(),
    DeploymentModel.findById(deploymentId).select("slot").lean().exec(),
  ]);
  if (!email || !website) return null;
  const offer = (await emailPriceService.offers()).find(
    ({ plan, months }) => plan === email.plan && months === email.months,
  );
  return {
    id: email.id as string,
    name,
    productId: email.productId.toString(),
    slot: slotOf(website.slot),
    storageGb: storageGbOf(email.plan),
    months: email.months,
    priceIdr: offer?.priceIdr ?? 0,
    problem: offer ? null : "No longer sold. Remove it, or choose another plan",
  };
}

/** Email chosen with a domain, to be paid on the domain's own invoice. */
export function choiceOf(deploymentId: Types.ObjectId) {
  return {
    deploymentId,
    status: "unpaid" as const,
    managed: true,
    invoiceId: null,
  };
}

/** The customer wants no domain after all, so no email on it either. */
export async function forgetEmailChoice(
  deploymentId: Types.ObjectId,
): Promise<void> {
  await EmailDomainModel.deleteOne(choiceOf(deploymentId)).exec();
}

/**
 * Another domain is chosen: the email chosen with the old one follows. As a
 * new record, so an old invoice paid late never buys it.
 */
export async function moveEmailChoice(
  deploymentId: Types.ObjectId,
  name: string,
): Promise<void> {
  const old = await EmailDomainModel.findOneAndDelete({
    ...choiceOf(deploymentId),
    name: { $ne: name },
  })
    .lean()
    .exec();
  if (!old) return;
  const { userId, productId, plan, months, sandbox, termsAcceptedAt } = old;
  try {
    await EmailDomainModel.create({
      name,
      userId,
      productId,
      deploymentId,
      status: "unpaid",
      plan,
      months,
      managed: true,
      sandbox,
      termsAcceptedAt,
    });
  } catch (error) {
    // Someone else is paying for email on it: they can still choose again.
    if ((error as { code?: unknown }).code !== 11000) throw error;
  }
}

/** Email paid for on a domain that is not there yet: nothing is made of it. */
function waitingOn(deploymentId: Types.ObjectId, name: string) {
  return {
    deploymentId,
    name,
    managed: true,
    status: { $in: ["unpaid" as const, "setup" as const] },
    customerId: null,
  };
}

/** Whether email on `name` belongs to another website than this one. */
export async function isEmailElsewhere(
  deploymentId: Types.ObjectId,
  name: string,
): Promise<boolean> {
  return Boolean(
    await EmailDomainModel.exists({
      name,
      deploymentId: { $ne: deploymentId },
    }),
  );
}

/** The team buys the domain under another name: its email goes there too. */
export async function renameWaitingEmail(
  deploymentId: Types.ObjectId,
  from: string,
  to: string,
): Promise<void> {
  await EmailDomainModel.updateOne(waitingOn(deploymentId, from), {
    $set: { name: to },
  }).exec();
}

/**
 * The domain could not be bought, so its email never starts. Flags what was
 * paid for it. False when there was none.
 */
export async function cancelWaitingEmail(
  deploymentId: Types.ObjectId,
  name: string,
): Promise<boolean> {
  const email = await EmailDomainModel.findOneAndDelete(
    waitingOn(deploymentId, name),
  )
    .lean()
    .exec();
  if (!email || email.paidWith.length === 0) return false;
  await PaymentModel.updateMany(
    { _id: { $in: email.paidWith } },
    {
      $set: {
        needsReview: true,
        reviewNote: `${name} could not be bought: refund its email by hand`,
      },
    },
  ).exec();
  return true;
}

/** An email line that is paid: one more month or year. */
export interface PaidEmail {
  userId: string;
  emailId: string;
  paymentId: Types.ObjectId;
  name: string;
  priceIdr: number;
  months: EmailMonths;
}

/** 31 January and a month is the last day of February, not in March. */
export function monthsAfter(date: Date, months: number): Date {
  const next = new Date(date);
  next.setUTCMonth(next.getUTCMonth() + months);
  if (next.getUTCDate() !== date.getUTCDate()) next.setUTCDate(0);
  return next;
}

/**
 * Adds the time that was paid for; the sweep then sets email up or wakes it.
 * Safe to call again for the same payment. Returns what an admin must look
 * at when the money cannot be used, else null.
 */
export async function emailPaid(
  { userId, emailId, paymentId, name, priceIdr, months }: PaidEmail,
  now: Date,
): Promise<string | null> {
  const email = await EmailDomainModel.findOne({ _id: emailId, userId }).exec();
  if (!email) {
    return `Email for ${name}: the customer dropped this order meanwhile. Refund it`;
  }
  if (email.paidWith.some((id) => id.equals(paymentId))) return null;
  if (
    email.status === "unpaid" &&
    email.managed &&
    !(await DomainModel.exists({ name: email.name, userId, held: true }))
  ) {
    await EmailDomainModel.deleteOne({
      _id: email._id,
      status: "unpaid",
    }).exec();
    return `Email for ${name}: the customer did not get this domain. Refund it`;
  }
  const { paidUntil } = email;
  const { modifiedCount } = await EmailDomainModel.updateOne(
    { _id: email._id, paidUntil, paidWith: { $ne: paymentId } },
    {
      $set: {
        // Time left is kept; a gap is not billed.
        paidUntil: monthsAfter(
          paidUntil && paidUntil > now ? paidUntil : now,
          months,
        ),
        months,
        priceIdr,
        invoiceId: null,
        remindersSent: [],
        ...(email.status === "unpaid" ? { status: "setup" } : {}),
      },
      $push: { paidWith: paymentId },
    },
  ).exec();
  // Two payments at one moment: granting is tried again.
  if (modifiedCount === 0) throw new Error(`Email ${emailId} just changed`);
  logger.info(`Email ${emailId} is paid`, SOURCE, "emailPaid");
  return null;
}

/**
 * A website draft is about to be deleted: its unpaid email order goes too.
 * False when email on it is paid, so the draft must stay.
 */
export async function dropEmailOrder(
  deploymentId: Types.ObjectId,
  cancelInvoices: (userId: string, emailId: string) => Promise<unknown>,
): Promise<boolean> {
  const email = await EmailDomainModel.findOne({ deploymentId }).exec();
  if (!email) return true;
  if (email.status !== "unpaid") return false;
  await cancelInvoices(email.userId.toString(), email.id as string);
  // Paid a moment ago: then it is no order any more.
  const { deletedCount } = await EmailDomainModel.deleteOne({
    _id: email._id,
    status: "unpaid",
  }).exec();
  return deletedCount > 0;
}

let activate: (emailId: string) => void = () => {};

/** Set by email.service.ts, which this file cannot import: it bills. */
export function onEmailPaid(run: (emailId: string) => void): void {
  activate = run;
}

/** `emailPaid`, and then its setup at once instead of with the next sweep. */
export async function emailPaidNow(
  line: PaidEmail,
  now: Date,
): Promise<string | null> {
  const note = await emailPaid(line, now);
  if (note === null) activate(line.emailId);
  return note;
}
