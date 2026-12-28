import { Types } from "mongoose";
import type { PaymentInterface } from "../../models/payment/payment.interface";
import { PaymentModel } from "../../models/payment/payment.model";
import { PurchaseModel } from "../../models/purchase/purchase.model";
import { UserModel } from "../../models/user/user.model";
import { UserProductPeriodModel } from "../../models/userProductPeriod/userProductPeriod.model";
import { FIRST_SLOT, slotFilter } from "../../utils/slot";
import type {
  BillingProfiles,
  PaymentRecord,
  PaymentStore,
} from "./payment.types";

/** A grant held longer than this is assumed crashed and may be retried. */
const GRANT_CLAIM_STALE_MS = 2 * 60_000;

export function toRecord(
  doc: PaymentInterface & { _id: Types.ObjectId },
): PaymentRecord {
  return { ...doc, id: doc._id.toString() };
}

export const mongoPaymentStore: PaymentStore = {
  async create(doc) {
    const created = await PaymentModel.create(doc);
    return created.id as string;
  },
  async get(id) {
    if (!Types.ObjectId.isValid(id)) return null;
    const doc = await PaymentModel.findById(id).lean().exec();
    return doc ? toRecord(doc) : null;
  },
  async update(id, set, onlyIf) {
    const result = await PaymentModel.updateOne(
      { _id: id, ...(onlyIf ? { status: { $in: onlyIf } } : {}) },
      { $set: set },
    ).exec();
    return result.modifiedCount > 0;
  },
  async claimPage(id, closesAt, until) {
    const { modifiedCount } = await PaymentModel.updateOne(
      { _id: id, status: "pending", pageExpiresAt: closesAt },
      { $set: { pageExpiresAt: until } },
    ).exec();
    return modifiedCount > 0;
  },
  async claimGrant(id, now) {
    const doc = await PaymentModel.findOneAndUpdate(
      {
        _id: id,
        status: "paid",
        grantedAt: null,
        $or: [
          { grantClaimedAt: null },
          {
            grantClaimedAt: {
              $lte: new Date(now.getTime() - GRANT_CLAIM_STALE_MS),
            },
          },
        ],
      },
      { $set: { grantClaimedAt: now } },
      { returnDocument: "after" },
    )
      .lean()
      .exec();
    return doc ? toRecord(doc) : null;
  },
  async pendingHolding(userId, productIds, now, sources) {
    if (productIds.length === 0) return [];
    const docs = await PaymentModel.find({
      userId,
      status: "pending",
      expiresAt: { $gt: now },
      "items.productId": { $in: productIds },
      // Invoices from before sources existed were all checkouts.
      ...(sources
        ? sources.includes("checkout")
          ? { source: { $in: [...sources, null] } }
          : { source: { $in: sources } }
        : {}),
    })
      .select("invoiceNumber items.productId")
      .lean()
      .exec();
    return docs.flatMap((doc) =>
      doc.items.flatMap((item) => {
        const productId = item.productId?.toString();
        return productId && productIds.includes(productId)
          ? [{ invoiceNumber: doc.invoiceNumber, productId }]
          : [];
      }),
    );
  },
  async pendingCheckouts(userId) {
    const docs = await PaymentModel.find({
      userId,
      status: "pending",
      // Older invoices have no source: they were checkouts.
      source: { $nin: ["admin", "renewal"] },
    })
      .lean()
      .exec();
    return docs.map(toRecord);
  },
  async pendingForWebsite(userId, productId, slot) {
    const docs = await PaymentModel.find({
      userId,
      status: "pending",
      items: {
        $elemMatch: {
          productId: new Types.ObjectId(productId),
          ...slotFilter(slot),
        },
      },
    })
      .lean()
      .exec();
    return docs.map(toRecord);
  },
  async periodIdsFrom(paymentId, productId, slot = FIRST_SLOT) {
    const ids = await UserProductPeriodModel.find({
      paymentId,
      productId,
      ...slotFilter(slot),
    })
      .distinct("_id")
      .exec();
    return ids.map((id) => id.toString());
  },
  async purchaseOf(userId, productId) {
    const doc = await PurchaseModel.findOne({ userId, productId })
      .lean()
      .exec();
    if (!doc) return null;
    return {
      id: doc._id.toString(),
      paymentId: doc.paymentId?.toString() ?? null,
    };
  },
  async findByReference(provider, reference) {
    const doc = await PaymentModel.findOne({ provider, reference })
      .lean()
      .exec();
    return doc ? toRecord(doc) : null;
  },
};

export const mongoBillingProfiles: BillingProfiles = {
  async regionOf(userId) {
    const user = await UserModel.findById(userId)
      .select("billingRegion billingRegionLocked")
      .lean()
      .exec();
    return {
      region: user?.billingRegion ?? "ID",
      locked: user?.billingRegionLocked ?? false,
    };
  },
  async lockRegion(userId, region) {
    await UserModel.updateOne(
      { _id: userId, billingRegionLocked: { $ne: true } },
      { $set: { billingRegion: region, billingRegionLocked: true } },
    ).exec();
  },
};
