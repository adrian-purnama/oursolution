import { Types } from "mongoose";
import type {
  AdminPaymentListOutDto,
  PaymentListOutDto,
  PaymentOutDto,
} from "../../dto/payment.dto";
import type { PaymentStatus } from "../../models/payment/payment.interface";
import { PaymentModel } from "../../models/payment/payment.model";
import { PurchaseModel } from "../../models/purchase/purchase.model";
import { UserModel } from "../../models/user/user.model";
import { slotFilter, slotOf, type Slot } from "../../utils/slot";
import { escapeRegex } from "../../validation/adminUser";
import { toRecord } from "./payment.store";
import type { PaymentRecord } from "./payment.types";
import { fullPriceOf, totalsOf } from "./totals";

/** Paid invoices shown for one website; older ones are under billing. */
const MAX_WEBSITE_INVOICES = 10;

/** A payment and its invoice, as pages get it. */
export function toPaymentOut(
  payment: PaymentRecord,
  user: { id: string; email: string } | null = null,
  now: Date = new Date(),
): PaymentOutDto {
  const payable =
    payment.status === "pending" && payment.expiresAt.getTime() > now.getTime();
  return {
    id: payment.id,
    invoiceNumber: payment.invoiceNumber,
    status: payment.status,
    // Older documents read through `lean()` have no source yet.
    source: payment.source ?? "checkout",
    currency: payment.currency ?? "IDR",
    amount: payment.amount,
    discount: payment.discount ?? null,
    totals: totalsOf({
      lines: payment.items,
      discount: payment.discount,
      amount: payment.amount,
    }),
    items: payment.items.map((item) => ({
      productId: item.productId?.toString() ?? null,
      name: item.name,
      description: item.description ?? null,
      kind: item.kind,
      unitPrice: item.unitPrice,
      listPrice: fullPriceOf(item),
      discountPercent: item.discountPercent ?? 0,
      discount: item.discount ?? null,
      quantity: item.quantity,
      durationDays: item.durationDays,
      months: item.kind === "email" ? (item.months ?? 12) : null,
      variantId: item.variantId ?? null,
      slot: item.kind === "subscription" ? slotOf(item.slot) : null,
      amount: item.amount,
    })),
    provider: payment.provider,
    paymentType: payment.paymentType,
    redirectUrl: payable ? payment.redirectUrl : null,
    snapToken: payable ? payment.snapToken : null,
    usdQuote: payment.usdQuote ?? null,
    expiresAt: payment.expiresAt.toISOString(),
    paidAt: payment.paidAt?.toISOString() ?? null,
    settlement: payment.settlement
      ? {
          kind: payment.settlement.kind,
          at: payment.settlement.at.toISOString(),
          // `user` is only filled for admins, and so are these.
          reason: user ? payment.settlement.reason : null,
          by: user ? payment.settlement.by.email : null,
        }
      : null,
    grantedAt: payment.grantedAt?.toISOString() ?? null,
    needsReview: payment.needsReview,
    reviewNote: payment.reviewNote,
    failureReason: payment.failureReason,
    createdAt: (payment.createdAt ?? now).toISOString(),
    user,
  };
}

/**
 * What was paid for a website, newest first: every paid invoice with it on,
 * and the one that bought the template it starts with.
 */
export async function paidInvoicesForWebsite(
  userId: string,
  productId: string,
  slot: Slot,
  templateId: string | null,
): Promise<PaymentOutDto[]> {
  const purchase = templateId
    ? await PurchaseModel.findOne({ userId, productId: templateId })
        .select("paymentId")
        .lean()
        .exec()
    : null;
  const docs = await PaymentModel.find({
    userId,
    status: "paid",
    $or: [
      {
        items: {
          $elemMatch: {
            productId: new Types.ObjectId(productId),
            ...slotFilter(slot),
          },
        },
      },
      ...(purchase?.paymentId ? [{ _id: purchase.paymentId }] : []),
    ],
  })
    .sort({ paidAt: -1 })
    .limit(MAX_WEBSITE_INVOICES)
    .lean()
    .exec();
  return docs.map((doc) => toPaymentOut(toRecord(doc)));
}

/** Lists for the billing pages. */
export async function listPayments(
  filter: { userId?: string; unpaidOnly?: boolean },
  page: number,
  pageSize: number,
  withUser: boolean,
): Promise<PaymentListOutDto> {
  const query = {
    ...(filter.userId ? { userId: filter.userId } : {}),
    // Unpaid and still payable: kept past expiry only for late settlements.
    ...(filter.unpaidOnly
      ? {
          status: "pending" as const,
          expiresAt: { $gt: new Date() },
          // A saved-card charge being confirmed has nothing to pay.
          redirectUrl: { $ne: null },
        }
      : {}),
  };
  return pagePayments(query, page, pageSize, withUser);
}

/**
 * Admin list groups: paid, unpaid, closed without paying, refunded. Waived
 * ones are stored as paid, but are a group of their own (see `groupQuery`).
 */
export const PAYMENT_GROUPS = {
  paid: ["paid"],
  waived: ["paid"],
  pending: ["pending"],
  closed: ["failed", "expired", "cancelled"],
  refunded: ["refunded"],
} as const satisfies Record<string, readonly PaymentStatus[]>;
export type PaymentGroup = keyof typeof PAYMENT_GROUPS;

function groupQuery(group: PaymentGroup): Record<string, unknown> {
  return {
    status: { $in: [...PAYMENT_GROUPS[group]] },
    ...(group === "waived" ? { "settlement.kind": "waived" } : {}),
    ...(group === "paid" ? { "settlement.kind": { $ne: "waived" } } : {}),
  };
}

/**
 * Admin: every payment, filtered by group and searched by email or invoice
 * number. Each word of the search must appear somewhere in the email, so
 * "adrian gmail" finds adrian.p@gmail.com. Counts per group follow the search.
 */
export async function listAllPayments(
  filter: { group: PaymentGroup | null; search: string },
  page: number,
  pageSize: number,
): Promise<AdminPaymentListOutDto> {
  const base: Record<string, unknown> = {};
  const words = filter.search.trim().split(/\s+/).filter(Boolean);
  if (words.length > 0) {
    const users = await UserModel.find({
      $and: words.map((word) => ({
        email: { $regex: escapeRegex(word), $options: "i" },
      })),
    })
      .select("_id")
      .limit(1000)
      .lean()
      .exec();
    base.$or = [
      { userId: { $in: users.map((user) => user._id) } },
      {
        invoiceNumber: {
          $regex: escapeRegex(filter.search.trim()),
          $options: "i",
        },
      },
    ];
  }
  const query = filter.group ? { ...base, ...groupQuery(filter.group) } : base;
  const [list, byStatus] = await Promise.all([
    pagePayments(query, page, pageSize, true),
    PaymentModel.aggregate<{
      _id: { status: PaymentStatus; waived: boolean };
      n: number;
    }>([
      { $match: base },
      {
        $group: {
          _id: {
            status: "$status",
            waived: { $eq: ["$settlement.kind", "waived"] },
          },
          n: { $sum: 1 },
        },
      },
    ]).exec(),
  ]);
  const counts = {
    all: 0,
    paid: 0,
    waived: 0,
    pending: 0,
    closed: 0,
    refunded: 0,
  };
  for (const { _id, n } of byStatus) {
    counts.all += n;
    for (const [group, statuses] of Object.entries(PAYMENT_GROUPS)) {
      if (
        (statuses as readonly string[]).includes(_id.status) &&
        (_id.status !== "paid" || (group === "waived") === _id.waived)
      ) {
        counts[group as PaymentGroup] += n;
      }
    }
  }
  return { ...list, counts };
}

async function pagePayments(
  query: Record<string, unknown>,
  page: number,
  pageSize: number,
  withUser: boolean,
): Promise<PaymentListOutDto> {
  const [total, docs] = await Promise.all([
    PaymentModel.countDocuments(query).exec(),
    PaymentModel.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean()
      .exec(),
  ]);
  const users = withUser
    ? new Map(
        (
          await UserModel.find({
            _id: { $in: [...new Set(docs.map((d) => d.userId.toString()))] },
          })
            .select("email")
            .lean()
            .exec()
        ).map((u) => [u._id.toString(), u.email]),
      )
    : null;
  return {
    items: docs.map((doc) => {
      const record = toRecord(doc);
      const email = users?.get(record.userId.toString());
      return toPaymentOut(
        record,
        email ? { id: record.userId.toString(), email } : null,
      );
    }),
    page,
    pageSize,
    total,
  };
}
