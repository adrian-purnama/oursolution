import type { HydratedDocument, QueryFilter, Types } from "mongoose";
import type {
  AdminEmailDomainOutDto,
  AdminEmailListOutDto,
  EmailGroup,
} from "../../dto/email.dto";
import { DeploymentModel } from "../../models/deployment/deployment.model";
import type {
  EmailDomainInterface,
  EmailPlan,
} from "../../models/emailDomain/emailDomain.interface";
import { EmailDomainModel } from "../../models/emailDomain/emailDomain.model";
import { PaymentModel } from "../../models/payment/payment.model";
import { UserModel } from "../../models/user/user.model";
import { slotOf, type Slot } from "../../utils/slot";
import { UserError } from "../../utils/userError";
import { escapeRegex } from "../../validation/adminUser";
import { notifyOwner } from "../domain/domain.notices";
import { paymentService } from "../payment/payment.service";
import { dashboardLink, emailService, openInvoice } from "./email.service";
import { storageGbOf } from "./emailPrice.service";
import { FaiveloError, faiveloService } from "./faivelo.service";

type EmailDoc = HydratedDocument<EmailDomainInterface>;

/** The team's side of email: every customer's domain. */
export class EmailAdminService {
  /** Only what the key in use made: the other kind is not there. */
  private async load(id: string): Promise<EmailDoc> {
    const email = await EmailDomainModel.findOne({
      _id: id,
      sandbox: faiveloService.sandbox,
    }).exec();
    if (!email) throw new UserError("Email not found", 404);
    return email;
  }

  async list(
    group: EmailGroup,
    search: string,
    page: number,
    pageSize: number,
  ): Promise<AdminEmailListOutDto> {
    const sandbox = faiveloService.sandbox;
    const base: QueryFilter<EmailDomainInterface> = {
      sandbox,
      // An order whose invoice was cancelled is no order, as customers see it.
      $and: [
        {
          $or: [
            { status: { $ne: "unpaid" } },
            { invoiceId: { $in: await this.openInvoices(sandbox) } },
          ],
        },
      ],
    };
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
    const query = (key: EmailGroup): QueryFilter<EmailDomainInterface> =>
      key === "all" ? base : { ...base, status: key };
    const count = (key: EmailGroup) =>
      EmailDomainModel.countDocuments(query(key)).exec();
    const [docs, all, active, setup, unpaid, paused] = await Promise.all([
      EmailDomainModel.find(query(group))
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .exec(),
      count("all"),
      count("active"),
      count("setup"),
      count("unpaid"),
      count("paused"),
    ]);
    const counts = { all, active, setup, unpaid, paused };
    return {
      items: await this.toOut(docs),
      counts,
      page,
      pageSize,
      total: counts[group],
    };
  }

  /** Invoices that unpaid orders still wait for. */
  private async openInvoices(sandbox: boolean): Promise<Types.ObjectId[]> {
    const ids = await EmailDomainModel.distinct("invoiceId", {
      sandbox,
      status: "unpaid",
      invoiceId: { $ne: null },
    }).exec();
    const open = await PaymentModel.find({
      _id: { $in: ids },
      ...openInvoice(),
    })
      .select("_id")
      .lean()
      .exec();
    return open.map((invoice) => invoice._id);
  }

  private async toOut(docs: EmailDoc[]): Promise<AdminEmailDomainOutDto[]> {
    const users = new Map(
      (
        await UserModel.find({ _id: { $in: docs.map((doc) => doc.userId) } })
          .select("email")
          .lean()
          .exec()
      ).map((user) => [user._id.toString(), user.email]),
    );
    return Promise.all(
      docs.map(async (doc) => ({
        id: doc.id as string,
        customer: {
          id: doc.userId.toString(),
          email: users.get(doc.userId.toString()) ?? "Deleted customer",
        },
        priceIdr: doc.priceIdr,
        invoiceId: doc.invoiceId?.toString() ?? null,
        problem: doc.problem,
        cardRefused: doc.cardRefused,
        createdAt: doc.createdAt!.toISOString(),
        ...(await emailService.toOut(doc)),
      })),
    );
  }

  async get(id: string): Promise<AdminEmailDomainOutDto> {
    return (await this.toOut([await this.load(id)]))[0]!;
  }

  /** Whose website it is on: what the mailbox calls take. */
  async placeOf(id: string): Promise<[string, string, Slot]> {
    const email = await this.load(id);
    const website = await DeploymentModel.findById(email.deploymentId)
      .select("slot")
      .lean()
      .exec();
    if (!website) throw new UserError("Its website no longer exists", 404);
    return [
      email.userId.toString(),
      email.productId.toString(),
      slotOf(website.slot),
    ];
  }

  /** Tries again now, also what our card was refused for. */
  async check(id: string): Promise<AdminEmailDomainOutDto> {
    await this.load(id);
    await emailService.settle(id);
    return this.get(id);
  }

  async setPaused(
    id: string,
    paused: boolean,
  ): Promise<AdminEmailDomainOutDto> {
    const email = await this.load(id);
    if (email.status !== "active" && email.status !== "paused") {
      throw new UserError("It is not working yet", 409);
    }
    email.pausedByTeam = paused;
    await email.save();
    await emailService.settle(id);
    return this.get(id);
  }

  /** Costs us the new plan from now on; the customer pays it at renewal. */
  async setPlan(id: string, plan: EmailPlan): Promise<AdminEmailDomainOutDto> {
    const email = await this.load(id);
    if (email.status === "unpaid") {
      throw new UserError("It is not paid yet", 409);
    }
    if (email.customerId && email.records.length > 0) {
      try {
        await faiveloService.changePlan(email.customerId, email.name, plan);
      } catch (error) {
        if (!(error instanceof FaiveloError) || !error.cardRefused) throw error;
        throw new UserError(
          `Faivelo could not charge our card, or an invoice is open (${error.detail}). Pay it or add balance, then try again`,
          409,
        );
      }
    }
    await EmailDomainModel.updateOne(
      { _id: email._id },
      { $set: { plan } },
    ).exec();
    return this.get(id);
  }

  /** Null: free, without an end. An order that waits for money starts. */
  async setPaidUntil(
    id: string,
    paidUntil: Date | null,
  ): Promise<AdminEmailDomainOutDto> {
    const email = await this.load(id);
    if (email.status === "unpaid") {
      await paymentService.cancelOrder(email.userId.toString(), "email", id);
    }
    await EmailDomainModel.updateOne(
      { _id: email._id },
      { $set: { paidUntil, invoiceId: null, remindersSent: [] } },
    ).exec();
    await EmailDomainModel.updateOne(
      { _id: email._id, status: "unpaid" },
      { $set: { status: "setup" } },
    ).exec();
    await emailService.settle(id);
    return this.get(id);
  }

  /** The customer hears that we did it: their apps stop working. */
  async tellPasswordChanged(id: string, localPart: string): Promise<void> {
    const email = await this.load(id);
    const address = `${localPart}@${email.name}`;
    await notifyOwner(
      email.userId,
      `New password for ${address}`,
      `Our team changed the password of ${address}. Ask us for it, or make a new one yourself.`,
      await dashboardLink(email),
    );
  }
}

export const emailAdminService = new EmailAdminService();
