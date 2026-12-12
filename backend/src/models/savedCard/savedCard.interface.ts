import { Types } from "mongoose";

/**
 * The card a user saved with Midtrans for auto-renewal: one per user. The
 * token is a Midtrans reference, not a card number, but it can charge the
 * card: it never leaves the server.
 */
export interface SavedCardInterface {
  userId: Types.ObjectId;
  /**
   * Who the user is to Midtrans (Snap's `user_id`): random, so it says
   * nothing about the user. Made before the first card is saved.
   */
  customerRef: string;
  /** Midtrans' `saved_token_id`; null until a card is saved. */
  token: string | null;
  /** e.g. "481111-1114". */
  maskedCard: string | null;
  /** The card's expiry, as Midtrans gives it. */
  tokenExpiresAt: Date | null;
  savedAt: Date | null;
  /** The payment the card was saved with. */
  paymentId: Types.ObjectId | null;
  createdAt?: Date;
  updatedAt?: Date;
}
