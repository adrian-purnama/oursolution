import type {
  PaymentCurrency,
  PaymentInterface,
  PaymentItem,
} from "../../models/payment/payment.interface";
import type { TotalsOutDto } from "../../dto/payment.dto";
import { formatMoney } from "./money";

/** The languages of the site (frontend/project.inlang/settings.json). */
export const INVOICE_LANGS = ["en", "id"] as const;
export type InvoiceLang = (typeof INVOICE_LANGS)[number];

/**
 * How an invoice stands for the person reading it:
 * - due: can be paid now;
 * - processing: a saved card is being charged, or the money is in and we are
 *   finishing it. Asking for payment here would make them pay twice.
 */
export type InvoiceState =
  | "due"
  | "processing"
  | "paid"
  | "waived"
  | "refunded"
  | "partlyRefunded"
  | "expired"
  | "cancelled"
  | "failed";

export function invoiceStateOf(
  payment: Pick<
    PaymentInterface,
    | "status"
    | "expiresAt"
    | "redirectUrl"
    | "snapToken"
    | "providerStatus"
    | "settlement"
  >,
  now: Date = new Date(),
): InvoiceState {
  switch (payment.status) {
    case "pending":
      if (payment.expiresAt.getTime() <= now.getTime()) return "expired";
      return payment.redirectUrl || payment.snapToken ? "due" : "processing";
    case "refunded":
      // Midtrans: "partial_refund" or "partial_chargeback".
      return payment.providerStatus?.startsWith("partial_")
        ? "partlyRefunded"
        : "refunded";
    case "paid":
      return payment.settlement?.kind === "waived" ? "waived" : "paid";
    default:
      return payment.status;
  }
}

const LOCALE: Record<InvoiceLang, string> = { en: "en-GB", id: "id-ID" };

/** "20 December 2026" / "20 Desember 2026", in Jakarta. */
export function formatDate(date: Date, lang: InvoiceLang): string {
  return new Intl.DateTimeFormat(LOCALE[lang], {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

/** "20 December 2026, 10:12 (GMT+7)" / "20 Desember 2026, 10.12 WIB". */
export function formatDateTime(date: Date, lang: InvoiceLang): string {
  const time = new Intl.DateTimeFormat(LOCALE[lang], {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Jakarta",
  }).format(date);
  // Only Indonesians know what WIB is.
  const zone = lang === "id" ? "WIB" : "(GMT+7)";
  return `${formatDate(date, lang)}, ${time} ${zone}`;
}

export function countryName(code: string, lang: InvoiceLang): string {
  try {
    return (
      new Intl.DisplayNames(LOCALE[lang], { type: "region" }).of(code) ?? code
    );
  } catch {
    return code;
  }
}

/** Midtrans' payment_type codes, as people know them. */
const METHODS: Record<string, string | Record<InvoiceLang, string>> = {
  credit_card: { en: "Card", id: "Kartu" },
  bank_transfer: { en: "Bank transfer", id: "Transfer bank" },
  echannel: "Mandiri Bill",
  cstore: { en: "Convenience store", id: "Gerai" },
  qris: "QRIS",
  gopay: "GoPay",
  shopeepay: "ShopeePay",
  google_pay: "Google Pay",
  paypal: "PayPal",
};

export function methodName(paymentType: string, lang: InvoiceLang): string {
  const known = METHODS[paymentType];
  if (known) return typeof known === "string" ? known : known[lang];
  const words = paymentType.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * The rows at the bottom right, in words: the total, each discount, then the
 * grand total. Only the total when nothing is taken off.
 */
export function totalRows(
  { total, discounts, grandTotal }: TotalsOutDto,
  lang: InvoiceLang,
  currency: PaymentCurrency,
): { label: string; amount: string }[] {
  const label = LABELS[lang];
  const last = formatMoney(grandTotal, currency);
  if (discounts.length === 0) return [{ label: label.total, amount: last }];
  return [
    { label: label.total, amount: formatMoney(total, currency) },
    ...discounts.map(({ itemName, percent, amount }) => ({
      label: [
        percent === null ? label.discount : `${label.discount} ${percent}%`,
        itemName,
      ]
        .filter(Boolean)
        .join(" \u00b7 "),
      amount: `\u2212${formatMoney(amount, currency)}`,
    })),
    { label: label.grandTotal, amount: last },
  ];
}

/** What a line is, under its name; then what the admin wrote about it. */
export function itemDetail(
  item: Pick<
    PaymentItem,
    | "kind"
    | "quantity"
    | "durationDays"
    | "months"
    | "description"
    | "discountPercent"
    | "listPrice"
  >,
  lang: InvoiceLang,
): string {
  const en = lang === "en";
  const n = item.quantity;
  let kind: string;
  switch (item.kind) {
    case "custom":
      kind = "";
      break;
    case "domain":
      kind = en
        ? `Domain name · ${n} ${n === 1 ? "year" : "years"}`
        : `Nama domain · ${n} tahun`;
      break;
    case "email":
      if (item.months === 1) kind = en ? "Email · 1 month" : "Email · 1 bulan";
      else kind = en ? "Email · 1 year" : "Email · 1 tahun";
      break;
    case "oneTime":
      kind = en ? "One-time purchase" : "Pembelian sekali bayar";
      break;
    default: {
      const days = item.durationDays ?? 0;
      if (n > 1) {
        kind = en
          ? `Subscription · ${n} periods of ${days} days`
          : `Langganan · ${n} periode, masing-masing ${days} hari`;
      } else {
        kind = en ? `Subscription · ${days} days` : `Langganan · ${days} hari`;
      }
      // Older lines do not know the price it was off, so it is said here.
      if (item.discountPercent && !item.listPrice) {
        kind += en
          ? ` · ${item.discountPercent}% off`
          : ` · diskon ${item.discountPercent}%`;
      }
    }
  }
  return [kind, item.description].filter(Boolean).join("\n");
}

export type InvoiceLabels = {
  /** Before the number, e.g. "Invoice INV-2026-000042". */
  document: string;
  issued: (date: string) => string;
  payNow: string;
  scan: string;
  /** Before the customer's email. */
  signIn: string;
  billedTo: string;
  from: string;
  item: string;
  quantity: string;
  unitPrice: string;
  amount: string;
  discount: string;
  total: string;
  grandTotal: string;
  saved: (amount: string) => string;
  refunded: string;
  usdQuote: (dollars: string) => string;
  domains: (names: string) => string;
  account: string;
  openAccount: string;
  questions: string;
  page: (page: number, pages: number) => string;
};

export const LABELS: Record<InvoiceLang, InvoiceLabels> = {
  en: {
    document: "Invoice",
    issued: (date) => `Issued ${date}`,
    payNow: "Pay now",
    scan: "Or scan to pay",
    signIn: "Sign in as",
    billedTo: "Billed to",
    from: "From",
    item: "Item",
    quantity: "Qty",
    unitPrice: "Unit price",
    amount: "Amount",
    discount: "Discount",
    total: "Total",
    grandTotal: "Grand total",
    saved: (amount) => `You save ${amount}`,
    refunded: "Refunded",
    usdQuote: (dollars) => `About ${dollars}, charged in rupiah`,
    domains: (names) =>
      `We take care of ${names} and email you when it is done.`,
    account: "You can find what you bought in your account.",
    openAccount: "Open my account",
    questions: "Questions?",
    page: (page, pages) => `Page ${page} of ${pages}`,
  },
  id: {
    document: "Invoice",
    issued: (date) => `Diterbitkan ${date}`,
    payNow: "Bayar sekarang",
    scan: "Atau pindai untuk bayar",
    signIn: "Masuk sebagai",
    billedTo: "Ditagihkan kepada",
    from: "Dari",
    item: "Item",
    quantity: "Jml",
    unitPrice: "Harga satuan",
    amount: "Jumlah",
    discount: "Diskon",
    total: "Total",
    grandTotal: "Total akhir",
    saved: (amount) => `Anda hemat ${amount}`,
    refunded: "Dikembalikan",
    usdQuote: (dollars) => `Sekitar ${dollars}, ditagih dalam rupiah`,
    domains: (names) =>
      `Kami mengurus ${names} dan mengirim email setelah selesai.`,
    account: "Yang Anda beli bisa dilihat di akun Anda.",
    openAccount: "Buka akun saya",
    questions: "Ada pertanyaan?",
    page: (page, pages) => `Halaman ${page} dari ${pages}`,
  },
};

export type InvoiceSummary = {
  tone: "good" | "waiting" | "info" | "quiet";
  badge: string;
  /** Shown large: the amount, or that there is nothing to pay. */
  headline: string;
  /** What happened, or what to do. */
  line: string;
  /** A quieter second line. */
  hint: string | null;
};

/** The one thing the reader needs to know, for the top of the invoice. */
export function invoiceSummary(
  input: {
    state: InvoiceState;
    total: string;
    expiresAt: Date;
    paidAt: Date | null;
    paymentType: string | null;
  },
  lang: InvoiceLang,
): InvoiceSummary {
  const en = lang === "en";
  const { total } = input;
  const nothingToPay = en ? "Nothing to pay" : "Tidak perlu dibayar";
  const notCharged = en
    ? "Nothing was charged."
    : "Tidak ada biaya yang ditagihkan.";
  const deadline = formatDateTime(input.expiresAt, lang);
  const paidOn = input.paidAt
    ? `${en ? "Paid on" : "Dibayar"} ${formatDateTime(input.paidAt, lang)}`
    : null;

  switch (input.state) {
    case "due":
      return {
        tone: "waiting",
        badge: en ? "Waiting for payment" : "Menunggu pembayaran",
        headline: total,
        line: en ? `Pay by ${deadline}` : `Bayar sebelum ${deadline}`,
        hint: en
          ? "After that it expires and nothing is charged."
          : "Setelah itu invoice kedaluwarsa dan tidak ada yang ditagih.",
      };
    case "processing":
      return {
        tone: "info",
        badge: en ? "Payment in progress" : "Pembayaran diproses",
        headline: total,
        line: en
          ? "You do not need to pay again."
          : "Anda tidak perlu membayar lagi.",
        hint: en
          ? "We are waiting for the payment to be confirmed."
          : "Kami menunggu konfirmasi pembayaran.",
      };
    case "paid":
      return {
        tone: "good",
        badge: en ? "Paid" : "Lunas",
        headline: total,
        line: [
          paidOn ?? (en ? "Payment received" : "Pembayaran diterima"),
          input.paymentType ? methodName(input.paymentType, lang) : null,
        ]
          .filter(Boolean)
          .join(" · "),
        hint: en
          ? "Thank you for your payment."
          : "Terima kasih atas pembayaran Anda.",
      };
    case "waived":
      return {
        tone: "good",
        badge: en ? "Free of charge" : "Gratis",
        headline: nothingToPay,
        line: en
          ? `Waived on ${formatDateTime(input.paidAt ?? input.expiresAt, lang)}`
          : `Dibebaskan ${formatDateTime(input.paidAt ?? input.expiresAt, lang)}`,
        hint: notCharged,
      };
    case "refunded":
      return {
        tone: "quiet",
        badge: en ? "Refunded" : "Dana dikembalikan",
        headline: total,
        line: en
          ? "This payment was returned in full."
          : "Pembayaran ini dikembalikan seluruhnya.",
        hint: paidOn,
      };
    case "partlyRefunded":
      return {
        tone: "quiet",
        badge: en ? "Partly refunded" : "Dikembalikan sebagian",
        headline: total,
        line: en
          ? "Part of this payment was returned. Contact us for the exact amount."
          : "Sebagian pembayaran ini dikembalikan. Hubungi kami untuk jumlah pastinya.",
        hint: paidOn,
      };
    case "expired":
      return {
        tone: "quiet",
        badge: en ? "Expired" : "Kedaluwarsa",
        headline: nothingToPay,
        line: en
          ? `This invoice expired on ${deadline}.`
          : `Invoice ini kedaluwarsa pada ${deadline}.`,
        hint: notCharged,
      };
    case "cancelled":
      return {
        tone: "quiet",
        badge: en ? "Cancelled" : "Dibatalkan",
        headline: nothingToPay,
        line: en ? "This invoice was cancelled." : "Invoice ini dibatalkan.",
        hint: notCharged,
      };
    case "failed":
      return {
        tone: "quiet",
        badge: en ? "Payment failed" : "Pembayaran gagal",
        headline: nothingToPay,
        line: en
          ? "The payment did not go through."
          : "Pembayaran tidak berhasil.",
        hint: notCharged,
      };
  }
}

/** What the invoice font can draw (assets/fonts, a Latin subset). */
const DRAWABLE =
  /[\n\u0020-\u007e\u00a0-\u00ac\u00ae-\u00ff\u0131\u0152\u0153\u2013\u2014\u2018-\u201a\u201c-\u201e\u2022\u2026\u20ac\u2122\u2212]/u;
/** Letters that do not split into a base letter and an accent. */
const PLAIN: Record<string, string> = { đ: "d", Đ: "D", ł: "l", Ł: "L" };

/**
 * Text the font can draw: accents it lacks are dropped ("Nguyễn" becomes
 * "Nguyen"), emoji and symbols are left out, and a letter of another script
 * becomes "?".
 */
export function drawable(text: string): string {
  let out = "";
  for (const char of text.replace(/\r\n?/g, "\n").replace(/\t/g, " ")) {
    if (DRAWABLE.test(char)) {
      out += char;
      continue;
    }
    const base = PLAIN[char] ?? char.normalize("NFKD").replace(/\p{M}/gu, "");
    if (base && [...base].every((c) => DRAWABLE.test(c))) out += base;
    else if (/[\p{L}\p{N}]/u.test(char)) out += "?";
  }
  return out.replace(/ {2,}/g, " ").trim();
}

/** A person's name, or null when the font cannot write it properly. */
export function drawableName(name: string | null | undefined): string | null {
  if (!name) return null;
  const text = drawable(name);
  return text && !text.includes("?") ? text : null;
}
