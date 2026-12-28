import { readFileSync } from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import type { ContactDetails } from "../../models/appconfig/appconfig.interface";
import type {
  AppliedDiscount,
  PaymentCurrency,
  PaymentItem,
} from "../../models/payment/payment.interface";
import type { PostalAddress } from "../../models/user/user.interface";
import {
  countryName,
  drawable,
  drawableName,
  formatDate,
  invoiceSummary,
  itemDetail,
  totalRows,
  LABELS,
  type InvoiceLabels,
  type InvoiceLang,
  type InvoiceState,
  type InvoiceSummary,
} from "./invoice.text";
import { formatMoney } from "./money";
import { fullAmountOf, fullPriceOf, totalsOf } from "./totals";

export type InvoicePdfInput = {
  lang: InvoiceLang;
  brand: string;
  siteUrl: string;
  /** What the admin filled in; an empty field is not shown. */
  contact: Pick<ContactDetails, "email" | "phone" | "whatsapp" | "address">;
  invoiceNumber: string;
  state: InvoiceState;
  /** Set for a quotation, which looks the same but asks for a yes. */
  quotation?: {
    labels: Partial<InvoiceLabels>;
    summary: InvoiceSummary;
    /** Can be accepted now: shows the button and the code to scan. */
    isOpen: boolean;
    /** What the admin wrote for the customer, under the total. */
    note: string | null;
  };
  customer: {
    /** Null only on a quotation for someone who gave none. */
    email: string | null;
    company?: string | null;
    name: string | null;
    phone: string | null;
    address: PostalAddress | null;
  };
  createdAt: Date;
  expiresAt: Date;
  paidAt: Date | null;
  paymentType: string | null;
  items: Pick<
    PaymentItem,
    | "kind"
    | "name"
    | "description"
    | "quantity"
    | "durationDays"
    | "months"
    | "unitPrice"
    | "listPrice"
    | "discountPercent"
    | "discount"
    | "amount"
  >[];
  /** Off the total of the items; `amount` is after it. */
  discount?: AppliedDiscount | null;
  amount: number;
  /** What the amounts are in: whole rupiah, or US cents. */
  currency: PaymentCurrency;
  /** The dollar price a customer outside Indonesia was shown, in cents. */
  usdQuoteCents: number | null;
  /** The page where it is paid or accepted. Used while that is possible. */
  payUrl: string;
  /** PNG or JPEG bytes of the logo; the brand name is drawn when absent or unreadable. */
  logo?: Buffer | null;
};

/** The site's colors (frontend/src/styles.css). */
const C = {
  navy: "#002060",
  accent: "#035bfe",
  ink: "#0b1530",
  muted: "#4a5878",
  line: "#d3ddee",
  paper: "#f5f8fd",
  white: "#ffffff",
};

const BADGE: Record<InvoiceSummary["tone"], { color: string; bg: string }> = {
  good: { color: "#0f6235", bg: "#d6f3e1" },
  waiting: { color: "#744700", bg: "#ffeac2" },
  info: { color: "#0249d1", bg: "#dce7ff" },
  quiet: { color: "#4a5878", bg: "#e2e9f5" },
};

type Weight = "regular" | "semibold" | "bold";

/** The site's font. src/ and dist/ sit at the same depth. */
const FONTS = path.join(__dirname, "../../../assets/fonts");
const FONT_FILES: Record<Weight, Buffer> = {
  regular: readFileSync(path.join(FONTS, "PlusJakartaSans-Regular.ttf")),
  semibold: readFileSync(path.join(FONTS, "PlusJakartaSans-SemiBold.ttf")),
  bold: readFileSync(path.join(FONTS, "PlusJakartaSans-Bold.ttf")),
};
/** The font's line height, as a share of its size. */
const LINE = 1.26;

const PAGE_WIDTH = 595.28;
const LEFT = 48;
const RIGHT = PAGE_WIDTH - 48;
const WIDTH = RIGHT - LEFT;
/** Nothing but the footer goes below this. */
const BOTTOM = 768;
const FOOTER = 792;
const PAD = 24;

const COLUMNS = {
  item: { x: LEFT, width: 248 },
  quantity: { x: 306, width: 40 },
  unitPrice: { x: 354, width: 92 },
  amount: { x: 454, width: RIGHT - 454 },
};

type TextStyle = {
  size?: number;
  weight?: Weight;
  color?: string;
  width?: number;
  align?: "left" | "right" | "center";
  link?: string;
  tracking?: number;
  /** Keeps it on one line: smaller when it is too wide. */
  oneLine?: boolean;
  /** Digits of one width, so amounts line up. */
  digits?: boolean;
};

/** An A4 invoice: what to know or do first, then every line of the payment. */
export async function buildInvoicePdf(input: InvoicePdfInput): Promise<Buffer> {
  const { quotation } = input;
  const isDue = quotation ? quotation.isOpen : input.state === "due";
  const label = { ...LABELS[input.lang], ...quotation?.labels };
  const title = `${label.document} ${input.invoiceNumber}`;
  const qrPng = isDue
    ? await QRCode.toBuffer(input.payUrl, {
        type: "png",
        width: 480,
        margin: 0,
        errorCorrectionLevel: "M",
        color: { dark: C.navy, light: C.white },
      })
    : null;

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 0,
      // Page numbers are drawn once every page is there.
      bufferPages: true,
      lang: input.lang,
      displayTitle: true,
      info: {
        Title: title,
        Author: input.brand,
      },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    for (const [name, file] of Object.entries(FONT_FILES)) {
      doc.registerFont(name, file);
    }

    const money = (value: number) => formatMoney(value, input.currency);
    const { customer, contact } = input;
    const siteHost = input.siteUrl.replace(/^https?:\/\//, "");

    const widthOf = (value: string, size: number, weight: Weight): number =>
      doc.font(weight).fontSize(size).widthOfString(drawable(value));
    /** Draws text and returns where the next line starts. */
    const write = (
      value: string,
      x: number,
      y: number,
      style: TextStyle = {},
    ): number => {
      const { weight = "regular", color = C.ink } = style;
      const width = style.width ?? RIGHT - x;
      const text = drawable(value);
      let size = style.size ?? 9.5;
      if (style.oneLine) {
        const needed = widthOf(value, size, weight);
        if (needed > width) size *= (width / needed) * 0.98;
      }
      const options = {
        width,
        align: style.align ?? "left",
        characterSpacing: style.tracking ?? 0,
        lineGap: size * 0.14,
        ...(style.digits ? { features: ["tnum" as const] } : {}),
        ...(style.link ? { link: style.link } : {}),
      };
      doc
        .font(weight)
        .fontSize(size)
        .fillColor(color)
        .text(text, x, y, options);
      return y + doc.heightOfString(text, options);
    };
    const box = (
      x: number,
      y: number,
      width: number,
      height: number,
      radius: number,
      color: string,
    ) => doc.roundedRect(x, y, width, height, radius).fill(color);
    const rule = (y: number, color = C.line) =>
      doc.rect(LEFT, y, WIDTH, 0.75).fill(color);
    /** The brand's stripe, as on top of our emails. */
    const stripe = () => {
      const fade = doc.linearGradient(0, 0, PAGE_WIDTH, 0);
      fade.stop(0, C.navy).stop(1, C.accent);
      doc.rect(0, 0, PAGE_WIDTH, 6).fill(fade);
    };

    // Who it is from, and which invoice
    stripe();
    let logoDrawn = false;
    if (input.logo) {
      try {
        doc.image(input.logo, LEFT, 38, { fit: [160, 32], valign: "center" });
        logoDrawn = true;
      } catch {
        // Unsupported image format: fall back to the brand name.
      }
    }
    if (!logoDrawn) {
      write(input.brand, LEFT, 42, {
        size: 18,
        weight: "bold",
        color: C.navy,
        width: 240,
      });
    }
    write(title, 300, 38, {
      size: 12,
      weight: "bold",
      color: C.navy,
      align: "right",
    });
    write(label.issued(formatDate(input.createdAt, input.lang)), 300, 56, {
      color: C.muted,
      align: "right",
    });

    // The answer: how much, by when, and how to pay
    const summary =
      quotation?.summary ??
      invoiceSummary(
        {
          state: input.state,
          total: money(input.amount),
          expiresAt: input.expiresAt,
          paidAt: input.paidAt,
          paymentType: input.paymentType,
        },
        input.lang,
      );
    const heroTop = 94;
    const heroX = LEFT + PAD;
    const qrSize = 118;
    const qrTile = qrSize + 24;
    const qrX = RIGHT - PAD - qrTile;
    const heroWidth = (qrPng ? qrX - PAD : RIGHT - PAD) - heroX;
    const heroHeight = qrPng ? 212 : summary.hint ? 142 : 126;
    box(LEFT, heroTop, WIDTH, heroHeight, 14, C.paper);

    const badge = BADGE[summary.tone];
    const badgeWidth = widthOf(summary.badge, 9, "semibold") + 20;
    let y = heroTop + PAD;
    box(heroX, y, badgeWidth, 20, 10, badge.bg);
    write(summary.badge, heroX, y + (20 - 9 * LINE) / 2, {
      size: 9,
      weight: "semibold",
      color: badge.color,
      width: badgeWidth,
      align: "center",
    });
    y = write(summary.headline, heroX, y + 26, {
      size: 30,
      weight: "bold",
      color: C.navy,
      width: heroWidth,
      tracking: -0.6,
      oneLine: true,
    });
    y = write(summary.line, heroX, y - 1, {
      size: 10.5,
      weight: "semibold",
      width: heroWidth,
    });
    if (summary.hint) {
      write(summary.hint, heroX, y + 1, { color: C.muted, width: heroWidth });
    }

    if (qrPng) {
      const buttonWidth = widthOf(label.payNow, 11, "semibold") + 44;
      const buttonY = heroTop + heroHeight - PAD - 34;
      box(heroX, buttonY, buttonWidth, 34, 10, C.accent);
      write(label.payNow, heroX, buttonY + (34 - 11 * LINE) / 2, {
        size: 11,
        weight: "semibold",
        color: C.white,
        width: buttonWidth,
        align: "center",
      });
      doc.link(heroX, buttonY, buttonWidth, 34, input.payUrl);
      // The payment page asks them to sign in: say with which account.
      if (!quotation && customer.email) {
        const signInX = heroX + buttonWidth + 14;
        const signInWidth = heroX + heroWidth - signInX;
        write(label.signIn, signInX, buttonY + 4, {
          size: 9,
          color: C.muted,
          width: signInWidth,
        });
        write(customer.email, signInX, buttonY + 17, {
          size: 9,
          color: C.muted,
          width: signInWidth,
          oneLine: true,
        });
      }

      const qrY = heroTop + PAD;
      box(qrX, qrY, qrTile, qrTile, 10, C.white);
      doc.image(qrPng, qrX + 12, qrY + 12, { width: qrSize });
      doc.link(qrX, qrY, qrTile, qrTile, input.payUrl);
      write(label.scan, qrX - 20, qrY + qrTile + 10, {
        size: 9,
        color: C.muted,
        width: qrTile + 40,
        align: "center",
      });
    }

    // Who pays whom
    const party = (
      title: string,
      lines: string[],
      x: number,
      top: number,
    ): number => {
      let at = write(title, x, top, { size: 9, color: C.muted }) + 3;
      lines.forEach((line, index) => {
        at = write(line, x, at, {
          width: 226,
          ...(index === 0
            ? { size: 10.5, weight: "semibold" }
            : { color: C.muted }),
        });
        at += index === 0 ? 2 : 0;
      });
      return at;
    };
    const home = customer.address;
    const partyTop = heroTop + heroHeight + 28;
    const billedTo = [
      drawableName(customer.name),
      drawableName(customer.company),
      customer.email,
      customer.phone,
      ...(home
        ? [
            home.address,
            [home.city, home.province, home.postalCode]
              .filter(Boolean)
              .join(", "),
            countryName(home.country, input.lang),
          ]
        : []),
    ];
    const from = [
      input.brand,
      contact.address,
      contact.email,
      contact.phone,
      siteHost,
    ];
    const present = (lines: (string | null)[]) =>
      lines.filter((line): line is string => Boolean(line?.trim()));
    y =
      Math.max(
        party(label.billedTo, present(billedTo), LEFT, partyTop),
        party(label.from, present(from), 306, partyTop),
      ) + 26;

    // What it is for
    const tableHead = (top: number): number => {
      const style: TextStyle = { size: 9, color: C.muted };
      const right: TextStyle = { ...style, align: "right" };
      const { item, quantity, unitPrice, amount } = COLUMNS;
      write(label.item, item.x, top, { ...style, width: item.width });
      write(label.quantity, quantity.x, top, {
        ...right,
        width: quantity.width,
      });
      write(label.unitPrice, unitPrice.x, top, {
        ...right,
        width: unitPrice.width,
      });
      write(label.amount, amount.x, top, { ...right, width: amount.width });
      rule(top + 18, C.navy);
      return top + 30;
    };
    /** Starts a page that still says which invoice it belongs to. */
    const nextPage = (): number => {
      doc.addPage();
      stripe();
      write(input.brand, LEFT, 38, {
        weight: "semibold",
        color: C.navy,
        width: 240,
      });
      write(title, 300, 38, {
        color: C.muted,
        align: "right",
      });
      return 72;
    };
    const heightOf = (value: string, size: number, weight: Weight): number =>
      doc
        .font(weight)
        .fontSize(size)
        .heightOfString(drawable(value) || " ", {
          width: COLUMNS.item.width,
          lineGap: size * 0.14,
        });

    const refunded = input.state === "refunded";
    const usdQuote =
      input.usdQuoteCents === null
        ? null
        : label.usdQuote(formatMoney(input.usdQuoteCents, "USD"));
    const totals = totalsOf({ ...input, lines: input.items });
    const rows = totalRows(totals, input.lang, input.currency);
    const totalX = COLUMNS.quantity.x;
    const labelWidth = COLUMNS.amount.x - totalX - 8;
    const smallRows = rows.slice(0, -1).map((row) => ({
      ...row,
      height:
        doc
          .font("regular")
          .fontSize(9.5)
          .heightOfString(drawable(row.label), {
            width: labelWidth,
            lineGap: 9.5 * 0.14,
          }) + 3,
    }));
    // With one discount, its own row says it already.
    const saved =
      totals.discounts.length > 1 ? totals.total - totals.grandTotal : 0;
    const totalHeight =
      34 +
      smallRows.reduce((sum, row) => sum + row.height, 0) +
      (saved ? 16 : 0) +
      (refunded ? 20 : 0) +
      (usdQuote ? 16 : 0);

    // The heading never stands alone at the bottom of a page.
    if (y > BOTTOM - 90) y = nextPage();
    y = tableHead(y);
    input.items.forEach((item, index) => {
      const details = itemDetail(item, input.lang)
        .split("\n")
        .filter((line) => line.trim());
      // A line stays on one page, unless its description is long; the last
      // one takes the total with it, so no page holds only that.
      const isShort = details.length <= 5;
      const needed =
        (index > 0 ? 12 : 0) +
        heightOf(item.name, 10.5, "semibold") +
        (isShort ? details : details.slice(0, 1)).reduce(
          (sum, line) => sum + heightOf(line, 9, "regular") + 1,
          0,
        ) +
        (isShort && index === input.items.length - 1 ? 11 + totalHeight : 0);
      if (y + needed > BOTTOM) y = tableHead(nextPage());
      else if (index > 0) {
        rule(y);
        y += 12;
      }
      const { quantity, unitPrice, amount } = COLUMNS;
      write(String(item.quantity), quantity.x, y + 0.6, {
        width: quantity.width,
        align: "right",
        color: C.muted,
      });
      write(money(fullPriceOf(item)), unitPrice.x, y + 0.6, {
        width: unitPrice.width,
        align: "right",
        oneLine: true,
        digits: true,
        color: C.muted,
      });
      write(money(fullAmountOf(item)), amount.x, y + 0.6, {
        weight: "semibold",
        width: amount.width,
        align: "right",
        oneLine: true,
        digits: true,
      });
      y = write(item.name, COLUMNS.item.x, y, {
        size: 10.5,
        weight: "semibold",
        width: COLUMNS.item.width,
      });
      for (const line of details) {
        if (y + heightOf(line, 9, "regular") > BOTTOM) {
          y = tableHead(nextPage());
        }
        y = write(line, COLUMNS.item.x, y + 1, {
          size: 9,
          color: C.muted,
          width: COLUMNS.item.width,
        });
      }
      y += 11;
    });

    // What it comes to
    if (y + totalHeight > BOTTOM) y = nextPage();
    rule(y, C.navy);
    y += 13;

    // The note goes beside the total when it fits there, else under it.
    const noteLines = quotation?.note?.split("\n") ?? [];
    const noteLineHeight = (line: string, width: number) =>
      doc
        .font("regular")
        .fontSize(9.5)
        .heightOfString(drawable(line) || " ", { width, lineGap: 9.5 * 0.14 });
    const besideWidth = totalX - LEFT - PAD;
    const besideHeight = noteLines.reduce(
      (sum, line) => sum + noteLineHeight(line, besideWidth),
      0,
    );
    const isBeside = y + besideHeight <= BOTTOM;
    let noteBottom = y;
    if (isBeside) {
      for (const line of noteLines) {
        if (line.trim()) {
          write(line, LEFT, noteBottom, { color: C.muted, width: besideWidth });
        }
        noteBottom += noteLineHeight(line, besideWidth);
      }
    }

    for (const row of smallRows) {
      write(row.label, totalX, y, { color: C.muted, width: labelWidth });
      write(row.amount, COLUMNS.amount.x, y, {
        color: C.muted,
        align: "right",
        oneLine: true,
        digits: true,
      });
      y += row.height;
    }
    if (smallRows.length) y += 4;
    // Quiet when it is no longer owed.
    const isOver = ["waived", "expired", "cancelled", "failed"].includes(
      input.state,
    );
    write(rows.at(-1)!.label, totalX, y + 1.5, {
      size: 10.5,
      weight: "semibold",
      color: isOver ? C.muted : C.ink,
    });
    y =
      write(money(input.amount), totalX, y, {
        size: isOver ? 10.5 : 13,
        weight: isOver ? "regular" : "bold",
        color: isOver ? C.muted : C.navy,
        align: "right",
      }) + 2;
    if (saved && !isOver) {
      y =
        write(label.saved(money(saved)), totalX, y, {
          size: 9,
          color: BADGE.good.color,
          align: "right",
        }) + 1;
    }
    if (refunded) {
      write(label.refunded, totalX, y, { color: C.muted });
      y =
        write(`\u2212${money(input.amount)}`, totalX, y, {
          color: C.muted,
          align: "right",
        }) + 2;
    }
    if (usdQuote) {
      y = write(usdQuote, totalX, y, {
        size: 9,
        color: C.muted,
        align: "right",
      });
    }

    if (isBeside) {
      y = Math.max(y, noteBottom);
    } else {
      y += 24;
      if (y + 40 > BOTTOM) y = nextPage();
      for (const line of noteLines) {
        const height = noteLineHeight(line, WIDTH);
        if (y + height > BOTTOM) y = nextPage();
        if (line.trim()) write(line, LEFT, y, { color: C.muted });
        y += height;
      }
    }

    // What happens next
    if (quotation) {
      // Nothing is bought yet.
    } else if (input.state === "paid" || input.state === "waived") {
      const domains = input.items
        .filter((item) => item.kind === "domain")
        .map((item) => item.name);
      const inAccount = input.items.some(
        (item) => item.kind !== "domain" && item.kind !== "custom",
      );
      const height = (domains.length ? 30 : 0) + (inAccount ? 32 : 0);
      y += 26;
      if (height && y + height > BOTTOM) y = nextPage();
      if (domains.length) {
        y =
          write(label.domains(domains.join(", ")), LEFT, y, {
            color: C.muted,
          }) + 4;
      }
      if (inAccount) {
        y = write(label.account, LEFT, y, { color: C.muted });
        write(label.openAccount, LEFT, y + 2, {
          weight: "semibold",
          color: C.accent,
          width: widthOf(label.openAccount, 9.5, "semibold") + 4,
          link: `${input.siteUrl}/profile?tab=products`,
        });
      }
    }

    // Where to get help, on every page
    const help: { text: string; link: string }[] = [];
    if (contact.email) {
      help.push({ text: contact.email, link: `mailto:${contact.email}` });
    }
    if (contact.whatsapp) {
      help.push({
        text: `WhatsApp +${contact.whatsapp}`,
        link: `https://wa.me/${contact.whatsapp}`,
      });
    }
    if (help.length === 0) {
      help.push({
        text: `${siteHost}/contact`,
        link: `${input.siteUrl}/contact`,
      });
    }
    const pages = doc.bufferedPageRange().count;
    for (let page = 0; page < pages; page += 1) {
      doc.switchToPage(page);
      rule(FOOTER - 12);
      let x = LEFT;
      write(label.questions, x, FOOTER, { size: 9, color: C.muted });
      x += widthOf(label.questions, 9, "regular") + 8;
      for (const { text, link } of help) {
        const width = widthOf(text, 9, "semibold") + 2;
        write(text, x, FOOTER, {
          size: 9,
          weight: "semibold",
          color: C.navy,
          width,
          link,
        });
        x += width + 14;
      }
      if (pages > 1) {
        write(label.page(page + 1, pages), 400, FOOTER, {
          size: 9,
          color: C.muted,
          align: "right",
        });
      }
    }

    doc.end();
  });
}
