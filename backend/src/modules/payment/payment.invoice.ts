import { readFile } from "node:fs/promises";
import path from "node:path";
import { findPublicFile, openPublicDownload } from "../../buckets/publicBucket";
import { env } from "../../environment/env";
import { logger } from "../../logger/logger";
import { UserModel } from "../../models/user/user.model";
import { appConfigService } from "../appConfig/appConfig.service";
import type {
  AppliedDiscount,
  PaymentCurrency,
} from "../../models/payment/payment.interface";
import type { QuotationLine } from "../../models/quotation/quotation.interface";
import { mailer, type MailTable } from "../mail/mail.service";
import { notificationService } from "../notification/notification.service";
import { buildInvoicePdf } from "./invoice.pdf";
import { invoiceStateOf, totalRows, type InvoiceLang } from "./invoice.text";
import { formatMoney } from "./money";
import { fullAmountOf, totalsOf } from "./totals";
import { mongoPaymentStore } from "./payment.store";
import type { PaymentRecord } from "./payment.types";
import { afterPaidText } from "./sold";

const SOURCE = "modules/payment/payment.invoice.ts";

function siteUrl(): string {
  return env.frontendUrl.replace(/\/+$/, "");
}

/** The user's page for one invoice; also where Midtrans sends them back. */
export function invoicePageUrl(paymentId: string): string {
  return `${siteUrl()}/billing/${paymentId}`;
}

const FALLBACK_LOGO = path.join(__dirname, "../../../assets/invoice-logo.png");

/** The logo the admin uploaded (PNG/JPEG only), else the bundled one. */
export async function loadLogo(): Promise<Buffer | null> {
  const id = appConfigService.appLogo;
  if (id) {
    try {
      const file = await findPublicFile(id);
      const type = String(file?.metadata?.contentType ?? "");
      if (file && /^image\/(png|jpe?g)$/i.test(type)) {
        const chunks: Buffer[] = [];
        for await (const chunk of openPublicDownload(id)) {
          chunks.push(chunk as Buffer);
        }
        return Buffer.concat(chunks);
      }
    } catch {
      // Fall through to the bundled logo.
    }
  }
  try {
    return await readFile(FALLBACK_LOGO);
  } catch {
    return null;
  }
}

/**
 * The invoice as a PDF. Without a language (an email, sent with nobody on
 * the site) customers in Indonesia get Indonesian, everyone else English.
 */
export async function invoicePdfFor(
  payment: PaymentRecord,
  lang: InvoiceLang | null = null,
): Promise<{ buffer: Buffer; filename: string }> {
  const [user, logo] = await Promise.all([
    UserModel.findById(payment.userId)
      .select("email fullName phone address billingRegion")
      .lean()
      .exec(),
    loadLogo(),
  ]);
  const buffer = await buildInvoicePdf({
    lang: lang ?? (user?.billingRegion === "INTL" ? "en" : "id"),
    logo,
    brand: appConfigService.appName,
    siteUrl: siteUrl(),
    contact: appConfigService.getContact(),
    invoiceNumber: payment.invoiceNumber,
    state: invoiceStateOf(payment),
    customer: {
      email: user?.email ?? "-",
      name: user?.fullName ?? null,
      phone: user?.phone ?? null,
      address: user?.address ?? null,
    },
    createdAt: payment.createdAt ?? new Date(),
    expiresAt: payment.expiresAt,
    paidAt: payment.paidAt,
    paymentType: payment.paymentType,
    items: payment.items,
    discount: payment.discount ?? null,
    amount: payment.amount,
    currency: payment.currency ?? "IDR",
    usdQuoteCents: payment.usdQuote?.amountCents ?? null,
    payUrl: invoicePageUrl(payment.id),
  });
  return { buffer, filename: `${payment.invoiceNumber}.pdf` };
}

/** The items and totals of an email, worked out as on the PDF. */
export function emailTable(
  priced: {
    items: PaymentRecord["items"] | QuotationLine[];
    discount?: AppliedDiscount | null;
    amount: number;
    currency?: PaymentCurrency;
  },
  lang: InvoiceLang,
): MailTable {
  const { items, currency = "IDR" } = priced;
  return {
    items: items.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      amount: formatMoney(fullAmountOf(item), currency),
    })),
    totals: totalRows(totalsOf({ ...priced, lines: items }), lang, currency),
  };
}

/**
 * Tells the user an invoice is waiting, in the app and by email with the PDF.
 * `about` says why, e.g. what ends when it is not paid; without it the
 * invoice speaks for itself. Never throws: the invoice is there either way.
 */
export async function notifyInvoiceIssued(
  paymentId: string,
  about?: { title: string; body: string; buttonLabel: string },
): Promise<void> {
  try {
    const payment = await mongoPaymentStore.get(paymentId);
    if (!payment || payment.status !== "pending") return;
    const { invoiceNumber } = payment;
    const total = formatMoney(payment.amount, payment.currency ?? "IDR");
    const dueAt = payment.expiresAt.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    await notificationService.send(
      {
        userId: payment.userId.toString(),
        title: about?.title ?? `Invoice ${invoiceNumber} is ready`,
        body: about?.body ?? `${total} is due by ${dueAt}.`,
        link: `/billing/${payment.id}`,
        channels: "both",
      },
      {
        customEmail: async (to) => {
          const { buffer } = await invoicePdfFor(payment);
          return mailer.sendInvoiceIssued(to, {
            subject: about?.title ?? `Invoice ${invoiceNumber}: ${total}`,
            title: about?.title ?? "You have a new invoice",
            body: about?.body ?? `Invoice ${invoiceNumber} is ready.`,
            buttonLabel: about?.buttonLabel ?? "View and pay",
            invoiceNumber,
            table: emailTable(payment, "en"),
            dueAt,
            invoiceUrl: invoicePageUrl(payment.id),
            pdf: buffer,
          });
        },
      },
    );
  } catch (error) {
    logger.error(
      `Could not tell about invoice ${paymentId}: ${error instanceof Error ? error.message : String(error)}`,
      SOURCE,
      "notifyInvoiceIssued",
    );
  }
}

/**
 * After a payment is granted: tell the user in the app, and email the
 * receipt with the invoice PDF.
 */
export async function notifyPaymentReceived(paymentId: string): Promise<void> {
  const payment = await mongoPaymentStore.get(paymentId);
  if (!payment) return;
  const total = formatMoney(payment.amount, payment.currency ?? "IDR");
  const waived = payment.settlement?.kind === "waived";
  const next = afterPaidText(payment.items);
  await notificationService.send(
    {
      userId: payment.userId.toString(),
      title: waived ? "Invoice waived" : "Payment received",
      body: waived
        ? `You do not need to pay invoice ${payment.invoiceNumber} (${total}). ${next}`.trim()
        : `Invoice ${payment.invoiceNumber} (${total}) is paid. ${next}`.trim(),
      link: `/billing/${payment.id}`,
      channels: "both",
    },
    {
      customEmail: async (to) => {
        const { buffer } = await invoicePdfFor(payment);
        return mailer.sendInvoicePaid(to, {
          waived,
          next,
          invoiceNumber: payment.invoiceNumber,
          table: emailTable(payment, "en"),
          invoiceUrl: invoicePageUrl(payment.id),
          pdf: buffer,
        });
      },
    },
  );
}
