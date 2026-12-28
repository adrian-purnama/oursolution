import { logger } from "../../logger/logger";
import { appConfigService } from "../appConfig/appConfig.service";
import { env } from "../../environment/env";
import { notifyTeam } from "../domain/domain.notices";
import { mailer } from "../mail/mail.service";
import { notificationService } from "../notification/notification.service";
import { buildInvoicePdf } from "../payment/invoice.pdf";
import { lineDetail } from "../payment/checkout.rules";
import { formatDate, type InvoiceLang } from "../payment/invoice.text";
import { formatMoney } from "../payment/money";
import { emailTable, loadLogo } from "../payment/payment.invoice";
import { quotationStateOf } from "./quotation.rules";
import {
  quotationPath,
  quotationUrl,
  type QuotationRecord,
} from "./quotation.service";
import {
  QUOTATION_LABELS,
  quotationEmailText,
  quotationSummary,
} from "./quotation.text";

const SOURCE = "modules/quotation/quotation.document.ts";

/** The quotation as a PDF, in its own language unless asked otherwise. */
export async function quotationPdfFor(
  quotation: QuotationRecord,
  lang: InvoiceLang = quotation.lang,
): Promise<{ buffer: Buffer; filename: string }> {
  const state = quotationStateOf(quotation);
  const buffer = await buildInvoicePdf({
    lang,
    logo: await loadLogo(),
    brand: appConfigService.appName,
    siteUrl: env.appBaseUrl,
    contact: appConfigService.getContact(),
    invoiceNumber: quotation.number,
    // Only makes the total quiet once it can no longer be accepted.
    state: state === "expired" || state === "declined" ? "expired" : "due",
    quotation: {
      labels: QUOTATION_LABELS[lang],
      summary: quotationSummary(
        { ...quotation, lang },
        state,
        formatMoney(quotation.amount, quotation.currency),
      ),
      isOpen: state === "sent",
      note: quotation.note,
    },
    customer: { ...quotation.customer, address: null },
    createdAt: quotation.sentAt ?? quotation.createdAt ?? new Date(),
    expiresAt: quotation.validUntil ?? new Date(),
    paidAt: null,
    paymentType: null,
    items: quotation.lines.map((line) => ({
      ...line,
      description: lineDetail(line.site?.name, line.description),
    })),
    discount: quotation.discount,
    amount: quotation.amount,
    currency: quotation.currency,
    usdQuoteCents: null,
    payUrl: quotationUrl(quotation),
  });
  return { buffer, filename: `${quotation.number}.pdf` };
}

/** Emails it to the customer. Returns whether the mail server took it. */
export async function emailQuotation(
  quotation: QuotationRecord,
): Promise<boolean> {
  const to = quotation.customer.email;
  if (!to || !quotation.validUntil) return false;
  const { lang } = quotation;
  const text = quotationEmailText(lang, {
    number: quotation.number,
    brand: appConfigService.appName,
    name: quotation.customer.name,
    until: formatDate(quotation.validUntil, lang),
  });
  return mailer.sendQuotation(to, {
    ...text,
    lang,
    number: quotation.number,
    table: emailTable({ ...quotation, items: quotation.lines }, lang),
    url: quotationUrl(quotation),
    pdf: await quotationPdfFor(quotation),
  });
}

/** Someone with an account also sees it in the app. Never throws. */
export async function notifyQuotationSent(
  quotation: QuotationRecord,
): Promise<void> {
  if (!quotation.userId || !quotation.validUntil) return;
  const en = quotation.lang === "en";
  const until = formatDate(quotation.validUntil, quotation.lang);
  try {
    await notificationService.send({
      userId: quotation.userId.toString(),
      title: en
        ? `Quotation ${quotation.number}`
        : `Penawaran ${quotation.number}`,
      body: en
        ? `${formatMoney(quotation.amount, quotation.currency)}, valid until ${until}.`
        : `${formatMoney(quotation.amount, quotation.currency)}, berlaku sampai ${until}.`,
      link: quotationPath(quotation),
      channels: "in_app",
    });
  } catch (error) {
    logger.error(
      `Could not notify about ${quotation.number}: ${error instanceof Error ? error.message : String(error)}`,
      SOURCE,
      "notifyQuotationSent",
    );
  }
}

/** Tells the admins what the customer answered. */
export async function notifyQuotationAnswered(
  quotation: QuotationRecord,
): Promise<void> {
  const who =
    quotation.customer.company ||
    quotation.customer.name ||
    quotation.userEmail ||
    quotation.customer.email ||
    quotation.customer.phone ||
    "The customer";
  const accepted = quotation.status === "accepted";
  await notifyTeam(
    `Quotation ${quotation.number} ${accepted ? "accepted" : "declined"}`,
    accepted
      ? `${who} accepted ${formatMoney(quotation.amount, quotation.currency)}. Invoice ${quotation.invoiceNumber} is waiting to be paid.`
      : `${who} declined ${formatMoney(quotation.amount, quotation.currency)}.${quotation.declineReason ? ` Reason: ${quotation.declineReason}` : ""}`,
    `/admin/quotations/${quotation.id}`,
    "Open the quotation",
  );
}
