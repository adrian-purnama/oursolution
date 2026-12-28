import { Types } from "mongoose";
import type {
  AdminInvoiceInDto,
  AdminInvoiceLineInDto,
  BasketLinePatchInDto,
  CheckoutInDto,
  CheckoutItemInDto,
  CheckoutQuoteInDto,
  SettlePaymentInDto,
} from "../dto/payment.dto";
import {
  CHECKOUT_PLACEMENTS,
  DISCOUNT_KINDS,
  SETTLEMENT_KINDS,
  type CheckoutPlacement,
  type Discount,
  type PaymentCurrency,
} from "../models/payment/payment.interface";
import {
  VARIANT_APPLY_MODES,
  type VariantApplyMode,
} from "../models/userProductPeriod/userProductPeriod.interface";
import { MAX_CHECKOUT_LINES } from "../modules/payment/checkout.rules";
import {
  INVOICE_LANGS,
  type InvoiceLang,
} from "../modules/payment/invoice.text";
import { formatMoney } from "../modules/payment/money";
import { parseSlot } from "../utils/slot";
import { UserError } from "../utils/userError";

const MAX_SETTLE_REASON = 500;

/** Body: `{ kind: "paid" | "waived", reason }`. */
export function parseSettlePaymentDto(body: unknown): SettlePaymentInDto {
  const raw = (body ?? {}) as Record<string, unknown>;
  const kind = SETTLEMENT_KINDS.find((known) => known === raw.kind);
  if (!kind) {
    throw new UserError(`kind must be one of ${SETTLEMENT_KINDS.join(", ")}`);
  }
  const reason = typeof raw.reason === "string" ? raw.reason.trim() : "";
  if (!reason) throw new UserError("Say why");
  if (reason.length > MAX_SETTLE_REASON) {
    throw new UserError(
      `The reason can have at most ${MAX_SETTLE_REASON} characters`,
    );
  }
  return { kind, reason };
}

/** The language to write an invoice in; null when none we have is asked. */
export function parseInvoiceLang(value: unknown): InvoiceLang | null {
  return INVOICE_LANGS.find((lang) => lang === value) ?? null;
}

const VARIANT_ID = /^[A-Za-z0-9_-]{1,40}$/;

/** A variant id, or null for the base variant. */
export function parseVariantId(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || !VARIANT_ID.test(value)) {
    throw new Error("variantId is not a valid variant");
  }
  return value;
}

function parsePlacement(value: unknown): CheckoutPlacement {
  if (value === undefined || value === null) return "after";
  if (!CHECKOUT_PLACEMENTS.includes(value as CheckoutPlacement)) {
    throw new Error(
      `placement must be one of ${CHECKOUT_PLACEMENTS.join(", ")}`,
    );
  }
  return value as CheckoutPlacement;
}

function parseApplyVariant(value: unknown): VariantApplyMode {
  if (value === undefined || value === null) return "auto";
  if (!VARIANT_APPLY_MODES.includes(value as VariantApplyMode)) {
    throw new Error(
      `applyVariant must be one of ${VARIANT_APPLY_MODES.join(", ")}`,
    );
  }
  return value as VariantApplyMode;
}

export function asRecord(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Invalid request body");
  }
  return body as Record<string, unknown>;
}

function parseProductId(value: unknown): string {
  if (typeof value !== "string" || !Types.ObjectId.isValid(value)) {
    throw new Error("productId is required");
  }
  return value;
}

/** A whole number of at least 1; the product's own limit is applied later. */
export function parseQuantity(value: unknown, fallback?: number): number {
  if (value === undefined && fallback !== undefined) return fallback;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
    throw new Error("quantity must be a whole number of at least 1");
  }
  return value;
}

function parseItems(value: unknown): CheckoutItemInDto[] {
  if (!Array.isArray(value)) throw new Error("items must be a list");
  if (value.length > MAX_CHECKOUT_LINES) {
    throw new Error(`At most ${MAX_CHECKOUT_LINES} products per checkout`);
  }
  return value.map((entry) => {
    const raw = asRecord(entry);
    return {
      productId: parseProductId(raw.productId),
      quantity: parseQuantity(raw.quantity, 1),
      variantId: parseVariantId(raw.variantId),
      applyVariant: parseApplyVariant(raw.applyVariant),
      placement: parsePlacement(raw.placement),
      autoRenew: raw.autoRenew === true,
      // Website products: which of the user's websites; others ignore it.
      slot: parseSlot(raw.slot),
    };
  });
}

/** The domain or its email on a checkout, or null when there is none. */
function parseOptionalId(
  value: unknown,
  field: "domainId" | "emailId",
): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string" || !Types.ObjectId.isValid(value)) {
    throw new Error(`${field} is not valid`);
  }
  return value;
}

/** Which numbers are sold depends on the domain; checked when priced. */
function parseDomainYears(value: unknown): number {
  if (value === undefined) return 1;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
    throw new Error("domainYears must be a whole number of at least 1");
  }
  return value;
}

/**
 * Body: `{ items: [{ productId, quantity, variantId?, applyVariant?,
 * placement?, autoRenew?, slot? }], domainId?, domainYears?, emailId?,
 * fromBasket?, payWithSavedCard? }`.
 */
export function parseCheckoutInDto(body: unknown): CheckoutInDto {
  const raw = asRecord(body);
  return {
    items: parseItems(raw.items),
    domainId: parseOptionalId(raw.domainId, "domainId"),
    domainYears: parseDomainYears(raw.domainYears),
    emailId: parseOptionalId(raw.emailId, "emailId"),
    fromBasket: raw.fromBasket === true,
    payWithSavedCard: raw.payWithSavedCard === true,
  };
}

/** Body: `{ items: [{ productId, quantity }], domainId?, domainYears? }`. */
export function parseCheckoutQuoteInDto(body: unknown): CheckoutQuoteInDto {
  const raw = asRecord(body);
  return {
    items: parseItems(raw.items),
    domainId: parseOptionalId(raw.domainId, "domainId"),
    domainYears: parseDomainYears(raw.domainYears),
  };
}

/** Body: `{ productId, quantity?, variantId?, applyVariant? }`. */
export function parseBasketAddInDto(body: unknown): CheckoutItemInDto {
  const raw = asRecord(body);
  return {
    productId: parseProductId(raw.productId),
    quantity: parseQuantity(raw.quantity, 1),
    variantId: parseVariantId(raw.variantId),
    applyVariant: parseApplyVariant(raw.applyVariant),
    placement: parsePlacement(raw.placement),
  };
}

/** Body: any of `{ quantity, variantId, applyVariant, placement }`. */
export function parseBasketLinePatchInDto(body: unknown): BasketLinePatchInDto {
  const raw = asRecord(body);
  const patch: BasketLinePatchInDto = {};
  if ("quantity" in raw) patch.quantity = parseQuantity(raw.quantity);
  if ("variantId" in raw) patch.variantId = parseVariantId(raw.variantId);
  if ("applyVariant" in raw) {
    patch.applyVariant = parseApplyVariant(raw.applyVariant);
  }
  if ("placement" in raw) patch.placement = parsePlacement(raw.placement);
  if (Object.keys(patch).length === 0) throw new Error("Nothing to change");
  return patch;
}

/** Most units of one custom line. */
const MAX_CUSTOM_QUANTITY = 1000;

/** Highest price or discount: Rp 1 billion, or $50,000 in cents. */
const MAX_AMOUNT: Record<PaymentCurrency, number> = {
  IDR: 1_000_000_000,
  USD: 5_000_000,
};

export function parseAmount(
  value: unknown,
  currency: PaymentCurrency,
  what: string,
): number {
  const max = MAX_AMOUNT[currency];
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new Error(
      `${what} must be a whole number of ${currency === "USD" ? "US cents" : "rupiah"}, 0 or more`,
    );
  }
  if (value > max) {
    throw new Error(`${what} must be at most ${formatMoney(max, currency)}`);
  }
  return value;
}

/** `{ kind: "percent" | "amount", value }`; none, or nothing off, is null. */
export function parseDiscount(
  value: unknown,
  currency: PaymentCurrency,
): Discount | null {
  if (value === undefined || value === null) return null;
  const raw = asRecord(value);
  const kind = DISCOUNT_KINDS.find((known) => known === raw.kind);
  if (!kind) {
    throw new Error(
      `A discount's kind must be one of ${DISCOUNT_KINDS.join(", ")}`,
    );
  }
  if (kind === "amount") {
    const amount = parseAmount(raw.value, currency, "A discount");
    return amount === 0 ? null : { kind, value: amount };
  }
  if (
    typeof raw.value !== "number" ||
    !Number.isInteger(raw.value) ||
    raw.value < 0 ||
    raw.value > 100
  ) {
    throw new Error("A discount must be a whole number from 0 to 100 percent");
  }
  return raw.value === 0 ? null : { kind, value: raw.value };
}

export function parseOptionalText(value: unknown, max: number, field: string) {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") throw new Error(`${field} must be text`);
  const text = value.trim();
  if (text.length > max) {
    throw new Error(`${field} must be at most ${max} characters`);
  }
  return text || null;
}

export function parseInvoiceLine(entry: unknown): AdminInvoiceLineInDto {
  const raw = asRecord(entry);
  const discount = parseDiscount(raw.discount, "IDR");
  if (raw.type === "product") {
    return {
      type: "product",
      productId: parseProductId(raw.productId),
      quantity: parseQuantity(raw.quantity, 1),
      variantId: parseVariantId(raw.variantId),
      // Unlike a checkout's: missing is not the first website.
      slot:
        raw.slot === undefined || raw.slot === null
          ? null
          : parseSlot(raw.slot),
      unitPriceIdr:
        raw.unitPriceIdr === undefined || raw.unitPriceIdr === null
          ? null
          : parseAmount(raw.unitPriceIdr, "IDR", "A price"),
      description: parseOptionalText(raw.description, 1000, "description"),
      discount,
    };
  }
  if (raw.type === "custom") {
    const name = typeof raw.name === "string" ? raw.name.trim() : "";
    if (!name) throw new Error("Each custom line needs a name");
    if (name.length > 120) {
      throw new Error("A line name must be at most 120 characters");
    }
    const quantity = parseQuantity(raw.quantity, 1);
    if (quantity > MAX_CUSTOM_QUANTITY) {
      throw new Error(`quantity must be at most ${MAX_CUSTOM_QUANTITY}`);
    }
    return {
      type: "custom",
      name,
      description: parseOptionalText(raw.description, 1000, "description"),
      unitPriceIdr: parseAmount(raw.unitPriceIdr, "IDR", "A price"),
      quantity,
      discount,
    };
  }
  throw new Error('Each line needs a type: "product" or "custom"');
}

/** Body: `{ lines: [...], discount?, dueDays?, notify? }`. */
export function parseAdminInvoiceInDto(body: unknown): AdminInvoiceInDto {
  const raw = asRecord(body);
  if (!Array.isArray(raw.lines)) throw new Error("lines must be a list");
  if (raw.lines.length > MAX_CHECKOUT_LINES) {
    throw new Error(`At most ${MAX_CHECKOUT_LINES} lines per invoice`);
  }
  const dueDays = raw.dueDays === undefined ? 7 : raw.dueDays;
  if (
    typeof dueDays !== "number" ||
    !Number.isInteger(dueDays) ||
    dueDays < 1 ||
    dueDays > 90
  ) {
    throw new Error("dueDays must be a whole number from 1 to 90");
  }
  return {
    lines: raw.lines.map(parseInvoiceLine),
    discount: parseDiscount(raw.discount, "IDR"),
    dueDays,
    notify: raw.notify !== false,
  };
}

/** `?page=&pageSize=` with sane bounds. */
export function parsePageQuery(query: Record<string, unknown>): {
  page: number;
  pageSize: number;
} {
  const page = Number(query.page);
  const pageSize = Number(query.pageSize);
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize:
      Number.isInteger(pageSize) && pageSize > 0 ? Math.min(50, pageSize) : 20,
  };
}
