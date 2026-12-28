import type { QuotationState } from "../../dto/quotation.dto";
import type {
  QuotationInterface,
  QuotationLang,
} from "../../models/quotation/quotation.interface";
import {
  formatDate,
  type InvoiceLabels,
  type InvoiceSummary,
} from "../payment/invoice.text";

/** What a quotation says differently from an invoice, on the same PDF. */
export const QUOTATION_LABELS: Record<QuotationLang, Partial<InvoiceLabels>> = {
  en: {
    document: "Quotation",
    billedTo: "Prepared for",
    payNow: "View and accept",
    scan: "Or scan to open",
  },
  id: {
    document: "Penawaran",
    billedTo: "Untuk",
    payNow: "Lihat dan setujui",
    scan: "Atau pindai untuk membuka",
  },
};

/** The one thing the reader needs to know, for the top of the PDF. */
export function quotationSummary(
  quotation: Pick<
    QuotationInterface,
    "validUntil" | "acceptedAt" | "declinedAt" | "lang" | "currency"
  >,
  state: QuotationState,
  total: string,
): InvoiceSummary {
  const { lang } = quotation;
  const en = lang === "en";
  const on = (date: Date | null) => (date ? formatDate(date, lang) : "");
  switch (state) {
    case "draft":
      return {
        tone: "quiet",
        badge: "Draft",
        headline: total,
        line: en ? "Not sent yet" : "Belum dikirim",
        hint: null,
      };
    case "sent":
      return {
        tone: "info",
        badge: en ? "Our offer" : "Penawaran kami",
        headline: total,
        line: en
          ? `Valid until ${on(quotation.validUntil)}`
          : `Berlaku sampai ${on(quotation.validUntil)}`,
        hint:
          quotation.currency === "USD"
            ? en
              ? "The price stays the same until then. Paid by card, charged in rupiah at the day's rate."
              : "Harga tidak berubah sampai tanggal tersebut. Dibayar dengan kartu, ditagih dalam rupiah sesuai kurs hari itu."
            : en
              ? "The price stays the same until then."
              : "Harga tidak berubah sampai tanggal tersebut.",
      };
    case "accepted":
      return {
        tone: "good",
        badge: en ? "Accepted" : "Disetujui",
        headline: total,
        line: en
          ? `Accepted on ${on(quotation.acceptedAt)}`
          : `Disetujui ${on(quotation.acceptedAt)}`,
        hint: null,
      };
    case "declined":
      return {
        tone: "quiet",
        badge: en ? "Declined" : "Ditolak",
        headline: total,
        line: en
          ? `Declined on ${on(quotation.declinedAt)}`
          : `Ditolak ${on(quotation.declinedAt)}`,
        hint: null,
      };
    case "expired":
      return {
        tone: "quiet",
        badge: en ? "Expired" : "Kedaluwarsa",
        headline: total,
        line: en
          ? `This offer ended on ${on(quotation.validUntil)}.`
          : `Penawaran ini berakhir pada ${on(quotation.validUntil)}.`,
        hint: en
          ? "Contact us for a new one."
          : "Hubungi kami untuk penawaran baru.",
      };
  }
}

/** The email that brings a quotation. */
export function quotationEmailText(
  lang: QuotationLang,
  values: { number: string; brand: string; name: string | null; until: string },
) {
  const { number, brand, name, until } = values;
  return lang === "en"
    ? {
        subject: `Quotation ${number} from ${brand}`,
        heading: "Our offer for you",
        intro: `${name ? `Hello ${name}, here` : "Here"} is quotation ${number}. It is valid until ${until}, and the price stays the same until then. The PDF is attached.`,
        button: "View and accept",
      }
    : {
        subject: `Penawaran ${number} dari ${brand}`,
        heading: "Penawaran kami untuk Anda",
        intro: `${name ? `Halo ${name}, berikut` : "Berikut"} penawaran ${number}. Penawaran ini berlaku sampai ${until}, dan harganya tidak berubah sampai saat itu. PDF-nya terlampir.`,
        button: "Lihat dan setujui",
      };
}
