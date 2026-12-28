import { Types } from "mongoose";
import { PaymentModel } from "../../models/payment/payment.model";

/**
 * What an admin must look at on an invoice, one per line: a new note never
 * replaces an earlier one, and the same one is not added twice.
 */
export function withNotes(earlier: string | null, notes: string[]): string {
  const lines = [...(earlier?.split("\n") ?? []), ...notes].filter(Boolean);
  return [...new Set(lines)].join("\n");
}

/** Flags these invoices for an admin, for a reason found outside paying. */
export async function flagForReview(
  paymentIds: (Types.ObjectId | string)[],
  note: string,
): Promise<void> {
  const payments = await PaymentModel.find({ _id: { $in: paymentIds } })
    .select("reviewNote")
    .lean()
    .exec();
  for (const { _id, reviewNote } of payments) {
    await PaymentModel.updateOne(
      { _id },
      {
        $set: {
          needsReview: true,
          reviewNote: withNotes(reviewNote ?? null, [note]),
        },
      },
    ).exec();
  }
}
