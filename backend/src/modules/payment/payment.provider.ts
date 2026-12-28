/**
 * The seam for a payment gateway. A provider is told what to charge and
 * answers whether the money is in, still on its way, or refused; later it can
 * be asked how a payment stands.
 */
import type { PaymentCurrency } from "../../models/payment/payment.interface";

export type ChargeLine = {
  id: string;
  name: string;
  /**
   * In the request's currency (whole rupiah, or US cents). Below zero for a
   * discount.
   */
  unitPrice: number;
  quantity: number;
};

export type ChargeRequest = {
  paymentId: string;
  invoiceNumber: string;
  userId: string;
  customerEmail: string;
  currency: PaymentCurrency;
  /** In `currency`. */
  amount: number;
  lines: ChargeLine[];
  expiresAt: Date;
  /** Where the provider sends the user back after paying. */
  finishUrl: string;
  /** Only these ways to pay; null offers every one the account has. */
  methods: PaymentMethod[] | null;
  /**
   * Save the card the user pays with, for auto-renewal: cards only, and
   * `customerRef` is who the user is to the provider.
   */
  saveCard?: { customerRef: string } | null;
  /**
   * Charge this saved card at once, without the user: a renewal or a
   * purchase paid with the saved card. The result is paid or failed.
   */
  savedCardToken?: string | null;
};

/** A card the provider saved for charging again later. */
export type SavedCardInfo = {
  /** The provider's reference to charge it with; never sent to the browser. */
  token: string;
  /** e.g. "481111-1114". */
  maskedCard: string | null;
  /** When the card expires, when the provider says. */
  expiresAt: Date | null;
};

/**
 * Ways to pay that work from abroad, unlike Indonesian bank transfers and
 * e-wallets:
 * - "card": Visa, Mastercard, JCB, Amex;
 * - "googlePay": a card saved in Google Pay. Shown only once the provider
 *   has turned it on for the account.
 */
export type PaymentMethod = "card" | "googlePay";

export type ChargeResult =
  /** Money is in: the products are granted right away. */
  | { status: "paid"; reference: string; savedCard?: SavedCardInfo | null }
  /** The user must finish paying elsewhere; a notification or poll confirms it. */
  | {
      status: "pending";
      reference: string | null;
      /** Null for a saved-card charge still settling: nothing to open. */
      redirectUrl: string | null;
      /** Midtrans Snap's token, to show its payment form inline; null otherwise. */
      snapToken: string | null;
      /**
       * When the page to pay on closes, if that is before the invoice does.
       * Charging the same payment again then gives a new page.
       */
      pageExpiresAt?: Date | null;
    }
  | { status: "failed"; reason: string };

/** How a payment stands at the provider, in our terms. */
export type ProviderState =
  | "paid"
  | "pending"
  | "failed"
  | "expired"
  | "cancelled"
  | "refunded"
  /** Captured but not accepted by fraud checks: an admin decides. */
  | "review";

export type ProviderStatus = {
  state: ProviderState;
  /** The provider's raw status, e.g. "settlement". */
  raw: string;
  /** Amount the provider saw, when it says. */
  amount: number | null;
  reference: string | null;
  paymentType: string | null;
  /** The card saved with this payment, when one was. */
  savedCard?: SavedCardInfo | null;
};

export interface PaymentProvider {
  /** Stored on each payment, e.g. "allow-all", "midtrans". */
  readonly name: string;
  charge(request: ChargeRequest): Promise<ChargeResult>;
  /**
   * How the payment stands now. Null when the provider has no record of it
   * yet (e.g. the user has not picked a way to pay). Throws when it cannot
   * tell right now.
   */
  fetchStatus(
    paymentId: string,
    reference: string | null,
  ): Promise<ProviderStatus | null>;
  /**
   * Stop a pending payment from being paid (e.g. close its virtual
   * account). Optional; nothing to do when the user never picked a way to
   * pay. Throws when the provider refuses.
   */
  expire?(paymentId: string, reference: string | null): Promise<void>;
}

/**
 * Approves every checkout without taking money. Used in development when no
 * Midtrans key is set.
 */
export const allowAllProvider: PaymentProvider = {
  name: "allow-all",
  async charge(request) {
    return {
      status: "paid",
      reference: `allow-all-${request.paymentId}`,
      // A pretend card, so auto-renewal can be tried in development.
      savedCard: request.saveCard
        ? {
            token: "allow-all-card",
            maskedCard: "411111-1111",
            expiresAt: null,
          }
        : null,
    };
  },
  async fetchStatus() {
    return null;
  },
};
