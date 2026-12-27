import { apiFetch } from '#/lib/api'
import type { ApiResponse } from '#/lib/api'
import type { Currency } from '#/lib/billing'
import { m } from '#/paraglide/messages'

export type AutoRenewalStatus = 'active' | 'off' | 'failed'

/**
 * Why the last renewal did not go through: the card was refused, there was
 * none, the product could not be bought, or the time ended first.
 */
export type AutoRenewalFailureKind = 'card' | 'noCard' | 'product' | 'ended'

/** The user's saved card as shown: the server never sends the token. */
export type SavedCard = {
  /** e.g. "481111-1114". */
  maskedCard: string | null
  expiresAt: string | null
}

/** One subscription that renews on the saved card. */
export type AutoRenewal = {
  id: string
  productId: string
  /** Which of the user's websites; 0 for other products. */
  slot: number
  /** Null when the product is gone. */
  productName: string | null
  status: AutoRenewalStatus
  /** The variant the next renewal buys; null keeps the one the user is on. */
  variantId: string | null
  variantName: string | null
  /** Periods bought at once, while that costs less. */
  quantity: number
  /** While active: when the server next looks at it, not always a charge. */
  nextAttemptAt: string | null
  failures: number
  /** The provider's own words: for admins. */
  lastFailure: string | null
  lastFailureKind: AutoRenewalFailureKind | null
  lastAttemptAt: string | null
  turnedOffBy: 'user' | 'admin' | null
}

/** A subscription the user has now, and how it renews. */
export type SubscriptionRenewal = {
  productId: string
  /** Which of the user's websites; 0 for other products. */
  slot: number
  /** Website products: the website it renews. */
  site: { slot: number; name: string } | null
  name: string
  /** Null: the time never ends. */
  paidUntil: string | null
  /** Null: never turned on. */
  renewal: AutoRenewal | null
  /**
   * When the card is charged, or would be if turned on. In the past: within
   * minutes. Null when the time never ends.
   */
  chargeAt: string | null
  /** The last charge is being confirmed. */
  confirming: boolean
  /** What the next renewal costs today; null when it cannot be bought. */
  price: {
    amount: number
    currency: Currency
    /** Periods it buys. */
    quantity: number
    /** Days all of them last. */
    durationDays: number | null
  } | null
  variants: {
    id: string
    name: string
    price: number
    durationDays: number | null
  }[]
}

export type MyAutoRenewals = {
  card: SavedCard | null
  subscriptions: SubscriptionRenewal[]
}

/** Admin: one user's card and every auto-renewal they ever had. */
export type UserAutoRenewals = {
  card: SavedCard | null
  renewals: AutoRenewal[]
}

export type AdminAutoRenewal = AutoRenewal & {
  user: { id: string; email: string } | null
}

export type AdminAutoRenewalList = {
  items: AdminAutoRenewal[]
  page: number
  pageSize: number
  total: number
  counts: Record<'all' | AutoRenewalStatus, number>
}

export const AUTO_RENEWAL_STATUS_LABELS: Record<AutoRenewalStatus, string> = {
  get active() {
    return m.renew_status_active()
  },
  get off() {
    return m.renew_status_off()
  },
  get failed() {
    return m.renew_status_failed()
  },
}

/** "•••• 1114" from Midtrans' "481111-1114". */
export function cardLabel(card: SavedCard): string {
  const last = card.maskedCard?.split('-').pop()?.slice(-4)
  return last ? `•••• ${last}` : m.renew_card_saved()
}

/** "12/2028", as printed on the card. */
export function cardExpiry(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })
}

/** The user's subscriptions, how each renews, and their saved card. */
export function fetchMyAutoRenewals(): Promise<ApiResponse<MyAutoRenewals>> {
  return apiFetch<MyAutoRenewals>('/me/auto-renewals')
}
