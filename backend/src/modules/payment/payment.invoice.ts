import { readFile } from "node:fs/promises";
import path from "node:path";
import { findPublicFile, openPublicDownload } from "../../buckets/publicBucket";
import { env } from "../../environment/env";
import { UserModel } from "../../models/user/user.model";
import { appConfigService } from "../appConfig/appConfig.service";
import { mailer } from "../mail/mail.service";
import { notificationService } from "../notification/notification.service";
import { buildInvoicePdf } from "./invoice.pdf";
import { invoiceStateOf, type InvoiceLang } from "./invoice.text";
import { formatMoney } from "./money";
import { mongoPaymentStore, type PaymentRecord } from "./payment.service";

function siteUrl(): string {
  return env.frontendUrl.replace(/\/+$/, "");
}

/** The user's page for one invoice; also where Midtrans sends them back. */
export function invoicePageUrl(paymentId: string): string {
  return `${siteUrl()}/billing/${paymentId}`;
}

const FALLBACK_LOGO = path.join(__dirname, "../../../assets/invoice-logo.png");

/** The logo the admin uploaded (PNG/JPEG only), else the bundled one. */
async function loadLogo(): Promise<Buffer | null> {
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
    amount: payment.amount,
    currency: payment.currency ?? "IDR",
    usdQuoteCents: payment.usdQuote?.amountCents ?? null,
    payUrl: invoicePageUrl(payment.id),
  });
  return { buffer, filename: `${payment.invoiceNumber}.pdf` };
}

function emailItems(payment: PaymentRecord) {
  return payment.items.map((item) => ({
    name: item.name,
    quantity: item.quantity,
    amount: formatMoney(item.amount, payment.currency ?? "IDR"),
  }));
}

/**
 * An admin made an invoice: tell the user it is waiting, in the app and by
 * email with the PDF.
 */
export async function notifyInvoiceIssued(paymentId: string): Promise<void> {
  const payment = await mongoPaymentStore.get(paymentId);
  if (!payment || payment.status !== "pending") return;
  const total = formatMoney(payment.amount, payment.currency ?? "IDR");
  const dueAt = payment.expiresAt.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  await notificationService.send(
    {
      userId: payment.userId.toString(),
      title: `Invoice ${payment.invoiceNumber} is ready`,
      body: `${total} is due by ${dueAt}.`,
      link: `/billing/${payment.id}`,
      channels: "both",
    },
    {
      customEmail: async (to) => {
        const { buffer } = await invoicePdfFor(payment);
        return mailer.sendInvoiceIssued(to, {
          invoiceNumber: payment.invoiceNumber,
          items: emailItems(payment),
          total,
          dueAt,
          invoiceUrl: invoicePageUrl(payment.id),
          pdf: buffer,
        });
      },
    },
  );
}

/**
 * After a payment is granted: tell the user in the app, and email the
 * receipt with the invoice PDF.
 */
export async function notifyPaymentReceived(paymentId: string): Promise<void> {
  const payment = await mongoPaymentStore.get(paymentId);
  if (!payment) return;
  const total = formatMoney(payment.amount, payment.currency ?? "IDR");
  const domain = payment.items.find((item) => item.kind === "domain");
  const waived = payment.settlement?.kind === "waived";
  // A domain is registered by hand; anything else works at once.
  const next = domain
    ? `We are now taking care of ${domain.name} and will tell you when it is done.`
    : "Anything you bought is now active.";
  await notificationService.send(
    {
      userId: payment.userId.toString(),
      title: waived ? "Invoice waived" : "Payment received",
      body: waived
        ? `You do not need to pay invoice ${payment.invoiceNumber} (${total}). ${next}`
        : `Invoice ${payment.invoiceNumber} (${total}) is paid. ${next}`,
      link: `/billing/${payment.id}`,
      channels: "both",
    },
    {
      customEmail: async (to) => {
        const { buffer } = await invoicePdfFor(payment);
        return mailer.sendInvoicePaid(to, {
          waived,
          invoiceNumber: payment.invoiceNumber,
          items: emailItems(payment),
          total,
          invoiceUrl: invoicePageUrl(payment.id),
          pdf: buffer,
        });
      },
    },
  );
}
