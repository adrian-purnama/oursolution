import { useSyncExternalStore } from 'react'
import { getToken } from '#/context/authContext'
import { apiDownload, apiFetch } from '#/lib/api'
import type { ApiResponse } from '#/lib/api'
import { m } from '#/paraglide/messages'
import { getLocale } from '#/paraglide/runtime'
import type {
  CheckoutPlacement,
  PeriodPlan,
  ProductKind,
  ProductSummary,
  VariantApplyMode,
} from '#/lib/product'

export type CheckoutItem = {
  productId: string
  quantity: number
  /** Subscription only: null or missing is the base variant. */
  variantId?: string | null
  applyVariant?: VariantApplyMode
  placement?: CheckoutPlacement
  /** Website products: which of the user's websites; missing is the first. */
  slot?: number
}

/** A variant a checkout line could buy, priced now. */
export type CheckoutVariantOption = {
  id: string
  name: string
  specs: string
  unitPrice: number
  durationDays: number | null
}

/** What switching now does, as quoted; worked out again when paid. */
export type CheckoutSwitch = {
  creditIdr: number
  bonusDays: number
  endsAt: string
}

/** One product in the basket or checkout, priced now. */
export type CheckoutLine = {
  product: ProductSummary
  /** For one, with the discount of `quantity` off. */
  unitPrice: number
  /** For one, before that discount. */
  listPrice: number
  discountPercent: number
  /** Numbers of periods to pick from, fewest first; 0% when nothing is off. */
  plans: PeriodPlan[]
  quantity: number
  /** 1 for a one-time product. */
  maxQuantity: number
  durationDays: number | null
  amount: number
  /** Subscription only: the variant it buys. */
  variant: { id: string; name: string } | null
  /** Subscription only: every variant it could buy, the base first. */
  variants: CheckoutVariantOption[]
  applyVariant: VariantApplyMode | null
  placement: CheckoutPlacement | null
  /** Switching now: what it does. */
  switch: CheckoutSwitch | null
  /** Website products: the website it pays for. */
  site: { slot: number; name: string } | null
  /** Why it cannot be bought now, or null. */
  problem: string | null
}

/**
 * Which prices a customer sees: "ID" is Indonesia (rupiah), "INTL" everyone
 * else (US dollars, charged as their rupiah worth). Midtrans charges both.
 */
export type BillingRegion = 'ID' | 'INTL'
/** Amounts are whole rupiah for IDR and cents for USD. */
export type Currency = 'IDR' | 'USD'

export type CheckoutQuote = {
  lines: CheckoutLine[]
  /** The domain name chosen for a website on it. */
  domain: {
    id: string
    name: string
    years: number
    /** How many years can be picked, fewest first: not every number. */
    yearOptions: number[]
    /** For one year. */
    unitPrice: number
    amount: number
    /** Why it cannot be bought now, or null. */
    problem: string | null
  } | null
  /** The email chosen with that domain. */
  email: {
    id: string
    /** The domain it is for. */
    name: string
    /** The website it is for. */
    productId: string
    slot: number
    storageGb: number
    months: 1 | 12
    amount: number
    /** Why it cannot be bought now, or null. */
    problem: string | null
  } | null
  /** In `currency`, like every amount of the quote. */
  total: number
  totals: Totals
  canCheckout: boolean
  currency: Currency
  /**
   * USD prices only: the rupiah actually charged for `total`, and the rate
   * used. The customer's bank turns it back into their own currency.
   */
  charge: { currency: 'IDR'; total: number; usdToIdr: number } | null
  region: BillingRegion
  /** Fixed after the first checkout: only an admin changes it. */
  regionLocked: boolean
}

/** A quote with nothing in it, keeping the region of `from`. */
export function emptyQuote(from: CheckoutQuote): CheckoutQuote {
  return {
    ...from,
    lines: [],
    domain: null,
    email: null,
    total: 0,
    totals: { total: 0, discounts: [], grandTotal: 0 },
    canCheckout: false,
    charge: from.charge ? { ...from.charge, total: 0 } : null,
  }
}

export type BillingRegionInfo = {
  region: BillingRegion
  locked: boolean
}

export type PaymentStatus =
  'pending' | 'paid' | 'failed' | 'expired' | 'cancelled' | 'refunded'

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  get pending() {
    return m.pay_status_pending()
  },
  get paid() {
    return m.pay_status_paid()
  },
  get failed() {
    return m.pay_status_failed()
  },
  get expired() {
    return m.pay_status_expired()
  },
  get cancelled() {
    return m.pay_status_cancelled()
  },
  get refunded() {
    return m.pay_status_refunded()
  },
}

export type CheckoutResult = {
  paymentId: string
  invoiceNumber: string
  status: PaymentStatus
  provider: string
  redirectUrl: string | null
  /** Snap token, to pay inside the page. */
  snapToken: string | null
}

/**
 * A store product, a website's domain name or email by the year, or
 * "custom": billed work an admin wrote.
 */
/** `amount`: what it took off, in whole rupiah. */
export type AppliedDiscount = {
  kind: 'percent' | 'amount'
  value: number
  amount: number
}

/** What it comes to, worked out by the API (payment/totals). */
export type Totals = {
  /** Of the full prices. */
  total: number
  discounts: {
    /** The line it is for; null when it is off the total. */
    itemName: string | null
    /** Null for a fixed amount. */
    percent: number | null
    amount: number
  }[]
  /** What is left to pay. */
  grandTotal: number
}

/** "Discount 10% · Website"; no name when it is off the total. */
export function discountLabel({
  percent,
  itemName,
}: Totals['discounts'][number]): string {
  const label =
    percent === null
      ? m.invoice_discount()
      : m.invoice_discount_percent({ percent })
  return itemName ? `${label} · ${itemName}` : label
}

export type PaymentItemKind = ProductKind | 'domain' | 'email' | 'custom'

export type PaymentItem = {
  /** Null for a domain or custom line. */
  productId: string | null
  name: string
  description: string | null
  kind: PaymentItemKind
  unitPrice: number
  /** For one, before anything is taken off. */
  listPrice: number
  /** Percent already off `unitPrice`. */
  discountPercent: number
  /** From a quotation, off the whole line: `amount` is after it. */
  discount: AppliedDiscount | null
  quantity: number
  durationDays: number | null
  /** Email lines: months it pays for. */
  months: number | null
  variantId: string | null
  /** Website lines: which of the user's websites. */
  slot: number | null
  amount: number
}

/** "paid": the money came another way; "waived": given for free. */
export type SettlementKind = 'paid' | 'waived'

export type Payment = {
  id: string
  invoiceNumber: string
  status: PaymentStatus
  /** At checkout by the user, or by an admin for them. "renewal": older Paddle renewals. */
  source: 'checkout' | 'admin' | 'renewal'
  /** Every amount on it: whole rupiah for IDR, cents for USD (older Paddle invoices). */
  currency: Currency
  /** Checkouts outside Indonesia: the dollar price it was charged for. */
  usdQuote: { amountCents: number; rate: number } | null
  amount: number
  /** From a quotation, off the total of the items: `amount` is after it. */
  discount: AppliedDiscount | null
  totals: Totals
  items: PaymentItem[]
  provider: string
  paymentType: string | null
  /** Where to pay; only while unpaid and not expired. */
  redirectUrl: string | null
  /** Snap token for the inline payment form; same rule as redirectUrl. */
  snapToken: string | null
  expiresAt: string
  paidAt: string | null
  /** An admin closed it by hand. */
  settlement: {
    kind: SettlementKind
    at: string
    /** For admins only, like `by`. */
    reason: string | null
    by: string | null
  } | null
  grantedAt: string | null
  needsReview: boolean
  reviewNote: string | null
  failureReason: string | null
  createdAt: string
  user: { id: string; email: string } | null
}

export type PaymentList = {
  items: Payment[]
  page: number
  pageSize: number
  total: number
}

/** Admin status filter: each groups one or more payment statuses. */
export const PAYMENT_GROUPS = [
  {
    key: 'all',
    get label() {
      return m.pay_group_all()
    },
  },
  {
    key: 'paid',
    get label() {
      return m.pay_group_paid()
    },
  },
  {
    key: 'waived',
    get label() {
      return m.pay_group_waived()
    },
  },
  {
    key: 'pending',
    get label() {
      return m.pay_group_pending()
    },
  },
  {
    key: 'closed',
    get label() {
      return m.pay_group_closed()
    },
  },
  {
    key: 'refunded',
    get label() {
      return m.pay_group_refunded()
    },
  },
] as const
export type PaymentGroup = (typeof PAYMENT_GROUPS)[number]['key']

export type AdminPaymentList = PaymentList & {
  counts: Record<PaymentGroup, number>
}

const idr = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

/** "Rp 50.000" */
export function formatIdr(value: number): string {
  return `Rp ${idr.format(value)}`
}

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

/** "Rp 50.000" for rupiah, "$9.00" for US cents. */
export function formatMoney(value: number, currency: Currency = 'IDR'): string {
  return currency === 'USD' ? usd.format(value / 100) : formatIdr(value)
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(getLocale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** "3 × 30 days" for a subscription line; empty for a one-time product. */
export function periodLabel(
  quantity: number,
  durationDays: number | null,
): string {
  if (durationDays === null) return ''
  const total = quantity * durationDays
  return quantity > 1
    ? m.pay_period_multi({ quantity, days: durationDays, total })
    : m.pay_period_single({ days: durationDays })
}

/** A subscription line on an invoice: its periods and any discount. */
export function periodItemLabel(item: PaymentItem): string {
  const period = periodLabel(item.quantity, item.durationDays)
  return item.discountPercent
    ? `${period} · ${m.checkout_plan_off({ percent: item.discountPercent })}`
    : period
}

/** "Domain · 3 years", for a domain's line. */
export function domainLineLabel(years: number): string {
  return years === 1
    ? m.domain_line_kind()
    : m.domain_line_kind_years({ years })
}

/** What an email line pays for: "Email · 1 month". */
export function emailLineLabel(months: 1 | 12): string {
  return months === 1 ? m.email_line_kind_month() : m.email_line_kind()
}

/** Save an invoice PDF, in the language the site is in. */
export async function downloadInvoice(path: string, filename: string) {
  await apiDownload(
    `${path}?lang=${getLocale()}`,
    filename,
    m.pay_invoice_download_failed(),
  )
}

/* ---- Basket count, shared by the header and the buy buttons ---- */

let basketCount = 0
const listeners = new Set<() => void>()

function setBasketCount(count: number) {
  basketCount = count
  for (const listener of listeners) listener()
}

/** Keep the header badge in step with a basket the page just loaded. */
export function syncBasket(quote: CheckoutQuote) {
  setBasketCount(quote.lines.length)
}

export function useBasketCount(): number {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => basketCount,
    () => 0,
  )
}

export async function refreshBasket(): Promise<void> {
  if (!getToken()) {
    setBasketCount(0)
    return
  }
  try {
    const res = await apiFetch<CheckoutQuote>('/me/basket')
    if (res.success && res.data) syncBasket(res.data)
  } catch {
    // The badge is a hint; leave it as it was.
  }
}

/** Add a product; another variant of one already there replaces it. */
export async function addToBasket(
  productId: string,
  quantity = 1,
  variantId: string | null = null,
): Promise<ApiResponse<CheckoutQuote>> {
  const res = await apiFetch<CheckoutQuote>('/me/basket/items', {
    method: 'POST',
    body: JSON.stringify({ productId, quantity, variantId }),
  })
  if (res.success && res.data) syncBasket(res.data)
  return res
}

/* ---- Midtrans Snap, shown inside our page ---- */

type SnapCallbacks = {
  embedId: string
  onSuccess?: () => void
  onPending?: () => void
  onError?: () => void
  onClose?: () => void
}

export type Snap = {
  embed: (token: string, options: SnapCallbacks) => void
  hide: () => void
}

declare global {
  interface Window {
    snap?: Snap
  }
}

type PaymentConfig = {
  provider: string | null
  snap: { scriptUrl: string; clientKey: string } | null
}

let configLoading: Promise<PaymentConfig | null> | null = null

/** The public payment settings, fetched once. */
function paymentConfig(): Promise<PaymentConfig | null> {
  configLoading ??= apiFetch<PaymentConfig>('/payments/config')
    .then((res) => (res.success ? (res.data ?? null) : null))
    .catch(() => {
      configLoading = null
      return null
    })
  return configLoading
}

let snapLoading: Promise<Snap | null> | null = null

/**
 * Load Midtrans' snap.js once. Null when the server has no Snap set up (for
 * example development without Midtrans keys) or the script cannot load.
 */
export function loadSnap(): Promise<Snap | null> {
  if (typeof window === 'undefined') return Promise.resolve(null)
  if (window.snap) return Promise.resolve(window.snap)
  snapLoading ??= (async () => {
    try {
      const config = (await paymentConfig())?.snap
      if (!config) return null
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement('script')
        script.src = config.scriptUrl
        script.dataset.clientKey = config.clientKey
        script.async = true
        script.onload = () => resolve()
        script.onerror = () => reject(new Error('snap.js failed to load'))
        document.head.appendChild(script)
      })
      return window.snap ?? null
    } catch {
      snapLoading = null
      return null
    }
  })()
  return snapLoading
}
