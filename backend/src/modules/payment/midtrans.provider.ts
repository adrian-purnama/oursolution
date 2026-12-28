import { createHash, timingSafeEqual } from "node:crypto";
import { logger } from "../../logger/logger";
import type {
  ChargeRequest,
  ChargeResult,
  PaymentMethod,
  PaymentProvider,
  ProviderStatus,
  SavedCardInfo,
} from "./payment.provider";

/** Midtrans refuses a payment page that stays open for more than 7 days. */
const MAX_PAGE_MINUTES = 7 * 24 * 60;
const logSource = "modules/payment/midtrans.provider.ts";
const REQUEST_TIMEOUT_MS = 15_000;

/** What Midtrans posts to the notification URL (the fields we read). */
export interface MidtransNotification {
  order_id?: unknown;
  status_code?: unknown;
  gross_amount?: unknown;
  signature_key?: unknown;
  transaction_status?: unknown;
  fraud_status?: unknown;
  payment_type?: unknown;
  transaction_id?: unknown;
  /** Set when the user saved their card with this payment. */
  saved_token_id?: unknown;
  /** "yyyy-MM-dd HH:mm:ss", Jakarta time: the card's expiry. */
  saved_token_id_expired_at?: unknown;
  masked_card?: unknown;
}

export type MidtransConfig = {
  serverKey: string;
  sandbox: boolean;
  /** Sent as X-Override-Notification, when set. */
  notificationUrl: string | null;
};

type FetchLike = typeof fetch;

function str(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

/** Midtrans' "yyyy-MM-dd HH:mm:ss" in Jakarta time (UTC+7), or null. */
function jakartaTime(value: unknown): Date | null {
  const text = str(value);
  const match = text?.match(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/);
  if (!match) return null;
  const date = new Date(`${match[1]}T${match[2]}+07:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function savedCardOf(n: MidtransNotification): SavedCardInfo | null {
  const token = str(n.saved_token_id);
  if (!token) return null;
  return {
    token,
    maskedCard: str(n.masked_card),
    expiresAt: jakartaTime(n.saved_token_id_expired_at),
  };
}

/** Midtrans' transaction status, in our terms. Pure; exported for tests. */
export function midtransStatus(n: MidtransNotification): ProviderStatus {
  const raw = str(n.transaction_status) ?? "";
  const fraud = str(n.fraud_status);
  const gross = str(n.gross_amount);
  const amount = gross === null ? null : Number(gross);

  let state: ProviderStatus["state"];
  switch (raw) {
    case "settlement":
      state = "paid";
      break;
    case "capture":
      // Card payments: only "accept" means the money is in.
      state = fraud === "accept" || fraud === null ? "paid" : "review";
      break;
    case "pending":
    case "authorize":
      state = "pending";
      break;
    case "expire":
      state = "expired";
      break;
    case "cancel":
      state = "cancelled";
      break;
    case "deny":
    case "failure":
      state = "failed";
      break;
    case "refund":
    case "partial_refund":
    case "chargeback":
    case "partial_chargeback":
      state = "refunded";
      break;
    default:
      state = "pending";
  }

  return {
    state,
    raw,
    amount: amount !== null && Number.isFinite(amount) ? amount : null,
    reference: str(n.transaction_id),
    paymentType: str(n.payment_type),
    savedCard: state === "paid" ? savedCardOf(n) : null,
  };
}

/** Snap's `enabled_payments` codes for our payment methods. */
const SNAP_METHODS: Record<PaymentMethod, string> = {
  card: "credit_card",
  googlePay: "google_pay",
};

/** Snap's item name is at most 50 characters. */
function itemName(name: string): string {
  return name.length <= 50 ? name : `${name.slice(0, 47)}...`;
}

export class MidtransProvider implements PaymentProvider {
  readonly name = "midtrans";
  private fetchImpl: FetchLike = fetch;

  constructor(private readonly config: MidtransConfig) {}

  /** Test seam: inject a fake fetch. */
  setFetch(fn: FetchLike): void {
    this.fetchImpl = fn;
  }

  private get snapBase(): string {
    return this.config.sandbox
      ? "https://app.sandbox.midtrans.com"
      : "https://app.midtrans.com";
  }

  private get coreBase(): string {
    return this.config.sandbox
      ? "https://api.sandbox.midtrans.com"
      : "https://api.midtrans.com";
  }

  private async request(
    url: string,
    init: RequestInit & { headers?: Record<string, string> },
  ): Promise<{ ok: boolean; status: number; body: unknown }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const res = await this.fetchImpl(url, {
        ...init,
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Basic ${Buffer.from(`${this.config.serverKey}:`).toString("base64")}`,
          ...init.headers,
        },
      });
      let body: unknown = null;
      try {
        body = await res.json();
      } catch {
        body = null;
      }
      return { ok: res.ok, status: res.status, body };
    } finally {
      clearTimeout(timer);
    }
  }

  async charge(request: ChargeRequest): Promise<ChargeResult> {
    if (request.savedCardToken) {
      return this.chargeSavedCard(request, request.savedCardToken);
    }
    const minutes = Math.max(
      5,
      Math.ceil((request.expiresAt.getTime() - Date.now()) / 60_000),
    );
    const pageMinutes = Math.min(minutes, MAX_PAGE_MINUTES);
    const payload = {
      transaction_details: {
        order_id: request.paymentId,
        gross_amount: request.amount,
      },
      customer_details: { email: request.customerEmail },
      item_details: request.lines.map((line) => ({
        id: line.id.slice(0, 50),
        price: line.unitPrice,
        quantity: line.quantity,
        name: itemName(line.name),
      })),
      expiry: { unit: "minutes", duration: minutes },
      page_expiry: { unit: "minutes", duration: pageMinutes },
      callbacks: { finish: request.finishUrl },
      ...(request.saveCard
        ? {
            // Only a card can be charged again; 3-D Secure on the first
            // payment is what makes Midtrans keep it as a one-click token.
            enabled_payments: [SNAP_METHODS.card],
            credit_card: { secure: true, save_card: true },
            user_id: request.saveCard.customerRef,
          }
        : request.methods
          ? {
              enabled_payments: request.methods.map((m) => SNAP_METHODS[m]),
              // 3-D Secure: Google Pay needs it, and foreign cards expect it.
              credit_card: { secure: true },
            }
          : {}),
    };

    let res: { ok: boolean; status: number; body: unknown };
    try {
      res = await this.request(`${this.snapBase}/snap/v1/transactions`, {
        method: "POST",
        body: JSON.stringify(payload),
        headers: this.config.notificationUrl
          ? { "X-Override-Notification": this.config.notificationUrl }
          : {},
      });
    } catch (error) {
      const reason =
        error instanceof Error && error.name === "AbortError"
          ? "Midtrans did not answer in time"
          : "Could not reach Midtrans";
      logger.error(reason, logSource, "charge");
      return { status: "failed", reason };
    }

    const data = (res.body ?? {}) as {
      token?: unknown;
      redirect_url?: unknown;
      error_messages?: unknown;
    };
    const redirectUrl = str(data.redirect_url);
    if (!res.ok || !redirectUrl) {
      const messages = Array.isArray(data.error_messages)
        ? data.error_messages.filter((m) => typeof m === "string").join("; ")
        : "";
      logger.error(
        `Snap create failed (HTTP ${res.status})${messages ? `: ${messages}` : ""}`,
        logSource,
        "charge",
      );
      return {
        status: "failed",
        reason: "The payment provider could not start the payment",
      };
    }

    return {
      status: "pending",
      reference: null,
      redirectUrl,
      snapToken: str(data.token),
      pageExpiresAt:
        pageMinutes < minutes
          ? new Date(Date.now() + pageMinutes * 60_000)
          : null,
    };
  }

  /**
   * Charge a saved one-click card through the Core API, initiated by us
   * (MIT): no 3-D Secure, the result is known at once. The payment id is
   * the order id and the idempotency key, so a retried request never
   * charges twice. Without a clear answer the payment stays pending: the
   * card may have been charged, and the notification or the poll will say.
   */
  private async chargeSavedCard(
    request: ChargeRequest,
    token: string,
  ): Promise<ChargeResult> {
    const payload = {
      payment_type: "credit_card",
      transaction_details: {
        order_id: request.paymentId,
        gross_amount: request.amount,
      },
      customer_details: { email: request.customerEmail },
      item_details: request.lines.map((line) => ({
        id: line.id.slice(0, 50),
        price: line.unitPrice,
        quantity: line.quantity,
        name: itemName(line.name),
      })),
      credit_card: { token_id: token, initiated_by: "merchant" },
    };

    const open = (reference: string | null): ChargeResult => ({
      status: "pending",
      reference,
      redirectUrl: null,
      snapToken: null,
    });

    let res: { ok: boolean; status: number; body: unknown };
    try {
      res = await this.request(`${this.coreBase}/v2/charge`, {
        method: "POST",
        body: JSON.stringify(payload),
        headers: {
          "Idempotency-Key": request.paymentId,
          ...(this.config.notificationUrl
            ? { "X-Override-Notification": this.config.notificationUrl }
            : {}),
        },
      });
    } catch (error) {
      const reason =
        error instanceof Error && error.name === "AbortError"
          ? "Midtrans did not answer in time"
          : "Could not reach Midtrans";
      logger.error(reason, logSource, "chargeSavedCard");
      return open(null);
    }

    const body = (res.body ?? {}) as MidtransNotification & {
      status_message?: unknown;
    };
    const status = midtransStatus(body);
    if (status.state === "paid" && status.reference) {
      return { status: "paid", reference: status.reference };
    }
    if (
      str(body.transaction_status) &&
      ["pending", "paid", "review"].includes(status.state)
    ) {
      // Not settled yet, or held by the fraud check for an admin to decide.
      return open(status.reference);
    }
    if (res.status >= 500 || str(body.status_code)?.startsWith("5")) {
      logger.error(
        `Saved card charge for ${request.invoiceNumber}: no clear answer (HTTP ${res.status})`,
        logSource,
        "chargeSavedCard",
      );
      return open(null);
    }
    const reason = str(body.status_message) ?? `HTTP ${res.status}`;
    logger.warn(
      `Saved card charge for ${request.invoiceNumber} refused: ${reason}`,
      logSource,
      "chargeSavedCard",
    );
    return { status: "failed", reason: `The card was not charged: ${reason}` };
  }

  async fetchStatus(paymentId: string): Promise<ProviderStatus | null> {
    const res = await this.request(
      `${this.coreBase}/v2/${encodeURIComponent(paymentId)}/status`,
      { method: "GET" },
    );
    const body = (res.body ?? {}) as MidtransNotification & {
      status_code?: unknown;
    };
    // Midtrans answers HTTP 200 with status_code "404" for unknown orders.
    if (res.status === 404 || body.status_code === "404") return null;
    if (res.status === 401 || body.status_code === "401") {
      throw new Error("Midtrans refused the server key");
    }
    if (!res.ok) throw new Error(`Midtrans status HTTP ${res.status}`);
    return midtransStatus(body);
  }

  /** Expire a pending transaction so it can no longer be paid. */
  async expire(paymentId: string): Promise<void> {
    const res = await this.request(
      `${this.coreBase}/v2/${encodeURIComponent(paymentId)}/expire`,
      { method: "POST" },
    );
    const body = (res.body ?? {}) as { status_code?: unknown };
    const code = typeof body.status_code === "string" ? body.status_code : "";
    // 404: the user never picked a way to pay, so there is nothing to close.
    // 407/412: already expired or no longer pending.
    if (res.status === 404 || ["404", "407", "412"].includes(code)) return;
    if (!res.ok || (code && !code.startsWith("2"))) {
      throw new Error(`Midtrans expire HTTP ${res.status} (${code || "-"})`);
    }
  }

  /** True when a notification was really signed by Midtrans with our key. */
  verifySignature(n: MidtransNotification): boolean {
    const orderId = str(n.order_id);
    const statusCode = str(n.status_code);
    const gross = str(n.gross_amount);
    const signature = str(n.signature_key);
    if (!orderId || !statusCode || !gross || !signature) return false;

    const expected = createHash("sha512")
      .update(`${orderId}${statusCode}${gross}${this.config.serverKey}`)
      .digest("hex");
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(signature, "utf8");
    return a.length === b.length && timingSafeEqual(a, b);
  }
}
