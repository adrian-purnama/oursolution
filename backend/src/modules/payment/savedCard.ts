import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import { SavedCardModel } from "../../models/savedCard/savedCard.model";
import type { SavedCards } from "./payment.service";

/** Saved cards in MongoDB: one document per user. */
export const mongoSavedCards: SavedCards = {
  async customerRefOf(userId) {
    const existing = await SavedCardModel.findOne({ userId })
      .select("customerRef")
      .lean()
      .exec();
    if (existing) return existing.customerRef;
    // Two checkouts at once may both get here: the unique index keeps one.
    await SavedCardModel.updateOne(
      { userId },
      { $setOnInsert: { userId, customerRef: randomUUID() } },
      { upsert: true },
    )
      .exec()
      .catch(() => undefined);
    const doc = await SavedCardModel.findOne({ userId })
      .select("customerRef")
      .lean()
      .exec();
    if (!doc) throw new Error("Could not make a customer reference");
    return doc.customerRef;
  },
  async tokenOf(userId) {
    const doc = await SavedCardModel.findOne({ userId })
      .select("token")
      .lean()
      .exec();
    return doc?.token ?? null;
  },
  async save(userId, paymentId, card) {
    await SavedCardModel.updateOne(
      { userId },
      {
        $set: {
          token: card.token,
          maskedCard: card.maskedCard,
          tokenExpiresAt: card.expiresAt,
          savedAt: new Date(),
          paymentId: new Types.ObjectId(paymentId),
        },
        $setOnInsert: { customerRef: randomUUID() },
      },
      { upsert: true },
    ).exec();
  },
};

/** The user's saved card as they may see it: never the token. */
export async function savedCardOf(
  userId: string,
): Promise<{ maskedCard: string | null; expiresAt: Date | null } | null> {
  const doc = await SavedCardModel.findOne({ userId, token: { $ne: null } })
    .select("maskedCard tokenExpiresAt")
    .lean()
    .exec();
  return doc
    ? { maskedCard: doc.maskedCard, expiresAt: doc.tokenExpiresAt }
    : null;
}

/** Forget the user's saved card; their customer reference stays. */
export async function forgetSavedCard(userId: string): Promise<void> {
  await SavedCardModel.updateOne(
    { userId },
    {
      $set: {
        token: null,
        maskedCard: null,
        tokenExpiresAt: null,
        savedAt: null,
        paymentId: null,
      },
    },
  ).exec();
}
