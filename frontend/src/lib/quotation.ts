import type { AppliedDiscount, Currency, Totals } from '#/lib/billing'
import type { ProductKind } from '#/lib/product'
import { m } from '#/paraglide/messages'
import { getLocale } from '#/paraglide/runtime'

export type QuotationState =
  'draft' | 'sent' | 'accepted' | 'declined' | 'expired'

export type QuotationLang = 'en' | 'id'

export type QuotationCustomer = {
  name: string | null
  company: string | null
  email: string | null
  phone: string | null
}

export type QuotationLine = {
  kind: ProductKind | 'custom'
  productId: string | null
  variantId: string | null
  /** Website products: which one it pays for; null for a new one. */
  site: { slot: number; name: string } | null
  name: string
  description: string | null
  /** For one, before the discount. */
  unitPrice: number
  quantity: number
  durationDays: number | null
  /** Off the whole line. */
  discount: AppliedDiscount | null
  /** After the discount. */
  amount: number
}

/** What a customer sees from the link. */
export type PublicQuotation = {
  number: string
  status: QuotationState
  /** Sent back when accepting, so nobody accepts another offer than shown. */
  version: number
  customer: QuotationCustomer
  /** Set when only this account can accept it. */
  userEmail: string | null
  lang: QuotationLang
  /** What every amount is in: whole rupiah, or US cents. */
  currency: Currency
  lines: QuotationLine[]
  discount: AppliedDiscount | null
  amount: number
  totals: Totals
  note: string | null
  sentAt: string | null
  validUntil: string | null
  dueDays: number
  paymentId: string | null
  /** Accepted, but its invoice ended unpaid: another can be made. */
  invoiceEnded: boolean
}

export type Quotation = PublicQuotation & {
  id: string
  userId: string | null
  validDays: number
  url: string
  acceptedAt: string | null
  declinedAt: string | null
  declineReason: string | null
  invoiceNumber: string | null
  createdAt: string
}

export type QuotationGroup = 'all' | QuotationState

export type QuotationList = {
  items: Quotation[]
  page: number
  pageSize: number
  total: number
  counts: Record<QuotationGroup, number>
}

export function quotationStateLabel(state: QuotationState): string {
  return {
    draft: m.quotation_status_draft,
    sent: m.quotation_status_sent,
    accepted: m.quotation_status_accepted,
    declined: m.quotation_status_declined,
    expired: m.quotation_status_expired,
  }[state]()
}

/** Company, else the name, else how to reach them. */
export function customerLabel(
  quotation: Pick<PublicQuotation, 'customer' | 'userEmail'>,
): string {
  const { customer, userEmail } = quotation
  return (
    customer.company ??
    customer.name ??
    customer.email ??
    userEmail ??
    customer.phone ??
    '—'
  )
}

/** "12 January 2027", in Jakarta like the last day itself. */
export function formatDay(
  iso: string,
  month: 'long' | 'short' = 'long',
): string {
  return new Date(iso).toLocaleDateString(getLocale(), {
    day: 'numeric',
    month,
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })
}
