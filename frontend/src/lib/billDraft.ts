import { formatMoney } from '#/lib/billing'
import type { AppliedDiscount, Currency, Totals } from '#/lib/billing'
import type { DeploymentSite } from '#/lib/deployment'
import { isWebsiteProduct, variantOptionsOf } from '#/lib/product'
import type { Product } from '#/lib/product'
import type { QuotationLine } from '#/lib/quotation'

/**
 * What an admin bills while it is typed: the lines and discounts of a
 * quotation or an invoice. The API works it all out again.
 */

/** Same cap as the API. */
export const MAX_LINES = 20
export const MAX_DAYS = 90

/** A discount as typed: empty is none. */
export type DiscountInput = { kind: 'percent' | 'amount'; value: string }

export const NO_DISCOUNT: DiscountInput = { kind: 'percent', value: '' }

/** The whole number in what was typed, or null when there is none. */
export function toWhole(value: string): number | null {
  const digits = value.replace(/\D/g, '')
  if (!digits) return null
  const n = Number(digits)
  return Number.isSafeInteger(n) ? n : null
}

/**
 * A typed amount in the smallest unit: "1500000" is Rp 1.500.000, "12.5" is
 * 1250 cents. Null when there is none.
 */
export function toAmount(value: string, currency: Currency): number | null {
  if (currency === 'IDR') return toWhole(value)
  const typed = cleanAmount(value, 'USD')
  if (!/\d/.test(typed)) return null
  const cents = Math.round(Number(typed) * 100)
  return Number.isSafeInteger(cents) ? cents : null
}

/** What may be typed: digits, and for dollars one point and two decimals. */
export function cleanAmount(value: string, currency: Currency): string {
  if (currency === 'IDR') return value.replace(/\D/g, '')
  const digits = value.replace(/[^\d.]/g, '')
  const point = digits.indexOf('.')
  if (point < 0) return digits
  const decimals = digits.slice(point).replaceAll('.', '').slice(0, 2)
  return `${digits.slice(0, point)}.${decimals}`
}

/** A stored amount as it would be typed. */
export function typedAmount(amount: number, currency: Currency): string {
  if (currency === 'IDR') return String(amount)
  return amount % 100 === 0 ? String(amount / 100) : (amount / 100).toFixed(2)
}

/** What was typed, with thousands apart: "1.500.000" or "1,250.5". */
export function groupedAmount(value: string, currency: Currency): string {
  const mark = currency === 'IDR' ? '.' : ','
  const point = value.indexOf('.')
  const grouped = (point < 0 ? value : value.slice(0, point))
    .replace(/^0+(?=\d)/, '')
    .replace(/\B(?=(\d{3})+$)/g, mark)
  return point < 0 ? grouped : grouped + value.slice(point)
}

/** What a typed discount takes off, in the currency's smallest unit. */
export function discountOff(
  gross: number,
  discount: DiscountInput,
  currency: Currency,
): number {
  const off =
    discount.kind === 'percent'
      ? Math.round((gross * (toWhole(discount.value) ?? 0)) / 100)
      : (toAmount(discount.value, currency) ?? 0)
  return Math.min(gross, off)
}

/** Why the API would refuse it, or null. */
export function discountProblem(
  gross: number,
  discount: DiscountInput,
  currency: Currency,
): string | null {
  if (discount.kind === 'percent') {
    return (toWhole(discount.value) ?? 0) > 100
      ? 'A discount can be at most 100%'
      : null
  }
  return (toAmount(discount.value, currency) ?? 0) > gross
    ? `The discount is more than the price (${formatMoney(gross, currency)})`
    : null
}

export function toDiscountInput(
  discount: AppliedDiscount | null,
  currency: Currency,
): DiscountInput {
  if (!discount) return NO_DISCOUNT
  const { kind, value } = discount
  return {
    kind,
    value: kind === 'percent' ? String(value) : typedAmount(value, currency),
  }
}

export function toDiscountBody(discount: DiscountInput, currency: Currency) {
  const value =
    discount.kind === 'percent'
      ? toWhole(discount.value)
      : toAmount(discount.value, currency)
  return value ? { kind: discount.kind, value } : null
}

/* ---- Lines ---- */

/** A line while it is edited: numbers as typed, so a field can be empty. */
export type LineDraft = {
  key: number
  kind: QuotationLine['kind']
  productId: string | null
  variantId: string | null
  /** Website products: the one chosen, or a new one; null: not chosen. */
  slot: number | 'new' | null
  name: string
  description: string
  /** In the bill's currency, like a discount that is not a percentage. */
  price: string
  quantity: string
  durationDays: number | null
  discount: DiscountInput
}

let nextKey = 1

export function customDraft(): LineDraft {
  return {
    key: nextKey++,
    kind: 'custom',
    productId: null,
    variantId: null,
    slot: null,
    name: '',
    description: '',
    price: '',
    quantity: '1',
    durationDays: null,
    discount: NO_DISCOUNT,
  }
}

export function toDraft(line: QuotationLine, currency: Currency): LineDraft {
  return {
    key: nextKey++,
    kind: line.kind,
    productId: line.productId,
    variantId: line.variantId,
    slot: line.site ? line.site.slot : 'new',
    name: line.name,
    description: line.description ?? '',
    price: typedAmount(line.unitPrice, currency),
    quantity: String(line.quantity),
    durationDays: line.durationDays,
    discount: toDiscountInput(line.discount, currency),
  }
}

/** Same caps as the API. */
export function maxQuantity(line: LineDraft): number {
  if (line.kind === 'custom') return 1000
  return line.kind === 'oneTime' ? 1 : 12
}

/** Before the line's discount. */
export function grossOf(line: LineDraft, currency: Currency): number {
  return (toAmount(line.price, currency) ?? 0) * (toWhole(line.quantity) ?? 0)
}

export function netOf(line: LineDraft, currency: Currency): number {
  const gross = grossOf(line, currency)
  return gross - discountOff(gross, line.discount, currency)
}

/** The store price in this currency; null when it has none in dollars. */
export function storePriceIn(
  option: { priceIdr: number; priceUsdCents: number | null },
  currency: Currency,
): number | null {
  return currency === 'USD' ? option.priceUsdCents : option.priceIdr
}

/** Today's store price of a line; null for custom work, or without one. */
export function storePriceOf(
  products: Product[],
  line: LineDraft,
  currency: Currency,
): number | null {
  const product = products.find(({ id }) => id === line.productId)
  if (!product) return null
  const options = variantOptionsOf(product)
  return storePriceIn(
    options.find(({ id }) => id === line.variantId) ?? options[0],
    currency,
  )
}

/** Which websites a user has, by product. */
export type WebsitesOf = Record<string, DeploymentSite[]>

/**
 * The website a line pays for: the one chosen, else the only one there is.
 * Null when it must still be chosen, or is not for a website.
 */
export function websiteOf(
  line: LineDraft,
  products: Product[],
  websites: WebsitesOf,
): LineDraft['slot'] {
  const product = products.find(({ id }) => id === line.productId)
  if (!product || !isWebsiteProduct(product)) return null
  const sites = websites[product.id] ?? []
  if (sites.length === 0) return 'new'
  if (line.slot === 'new' || sites.some(({ slot }) => slot === line.slot)) {
    return line.slot
  }
  return sites.length === 1 ? sites[0].slot : null
}

export type BillDraft = {
  currency: Currency
  lines: LineDraft[]
  /** Off the total of the lines. */
  discount: DiscountInput
}

/** What the lines come to, each with its own discount off. */
export function subtotalOf({ lines, currency }: BillDraft): number {
  return lines.reduce((sum, line) => sum + netOf(line, currency), 0)
}

export function totalsOf(draft: BillDraft): Totals {
  const { currency, discount, lines } = draft
  const subtotal = subtotalOf(draft)
  const rowOf = (
    itemName: string | null,
    gross: number,
    typed: DiscountInput,
  ) => ({
    itemName,
    percent: typed.kind === 'percent' ? Number(typed.value) : null,
    amount: discountOff(gross, typed, currency),
  })
  const discounts = [
    ...lines.map((line) =>
      rowOf(
        line.name.trim() || 'Custom work',
        grossOf(line, currency),
        line.discount,
      ),
    ),
    rowOf(null, subtotal, discount),
  ].filter(({ amount }) => amount > 0)
  return {
    total: lines.reduce((sum, line) => sum + grossOf(line, currency), 0),
    discounts,
    grandTotal: subtotal - discountOff(subtotal, discount, currency),
  }
}

/** Why the API would refuse the lines or the discount, or null. */
export function billProblem(
  draft: BillDraft,
  products: Product[],
  websites: WebsitesOf | null,
): string | null {
  const { lines, currency, discount } = draft
  if (lines.length === 0) return 'Add at least one item'
  const seen = new Set<string>()
  for (const [index, line] of lines.entries()) {
    const label = line.name.trim() || `Item ${index + 1}`
    if (!line.name.trim()) return `${label}: say what it is`
    if (toAmount(line.price, currency) === null)
      return `${label}: enter a price`
    const quantity = toWhole(line.quantity)
    const max = maxQuantity(line)
    if (!quantity || quantity > max) {
      return `${label}: the quantity must be 1 to ${max}`
    }
    const problem = discountProblem(
      grossOf(line, currency),
      line.discount,
      currency,
    )
    if (problem) return `${label}: ${problem}`
    const product = products.find(({ id }) => id === line.productId)
    if (!product) continue
    const isWebsite = isWebsiteProduct(product)
    if (isWebsite && !websites) {
      return `${label}: the user's websites are not loaded yet. Try again.`
    }
    const site = websiteOf(line, products, websites ?? {})
    if (isWebsite && site === null) {
      return `${label}: choose which website it is for`
    }
    const key = `${product.id}:${site}`
    if (seen.has(key)) return `${label}: it is on here twice`
    seen.add(key)
  }
  return discountProblem(subtotalOf(draft), discount, currency)
}

/** The lines as the API takes them; an invoice calls the price unitPriceIdr. */
export function lineBodies(
  { lines, currency }: BillDraft,
  products: Product[],
  websites: WebsitesOf | null,
  priceField: 'unitPrice' | 'unitPriceIdr' = 'unitPrice',
) {
  return lines.map((line) => {
    const site = websiteOf(line, products, websites ?? {})
    return {
      ...(line.productId
        ? {
            type: 'product',
            productId: line.productId,
            variantId: line.variantId,
            slot: typeof site === 'number' ? site : null,
          }
        : { type: 'custom', name: line.name }),
      description: line.description,
      [priceField]: toAmount(line.price, currency),
      quantity: toWhole(line.quantity),
      discount: toDiscountBody(line.discount, currency),
    }
  })
}
