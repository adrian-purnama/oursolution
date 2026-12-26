import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import type { PostalAddress } from '#/lib/address'
import { apiFetch } from '#/lib/api'
import type { ApiResponse } from '#/lib/api'
import type { Currency } from '#/lib/billing'
import { withSlot } from '#/lib/deployment'
import { m } from '#/paraglide/messages'

/** Mirrors backend `dto/domain.dto.ts`. */
export type DomainStatus =
  | 'chosen'
  | 'buy'
  | 'connect'
  | 'activating'
  | 'active'
  | 'expired'
  | 'cancelled'

/** Longest text a domain search takes. */
export const MAX_DOMAIN_QUERY = 80

export type DomainOwner = PostalAddress & {
  fullName: string
  email: string
  phone: string
}

export type DomainResult = {
  name: string
  /** For a year, in the currency's smallest unit; null when not for sale. */
  price: number | null
  available: boolean
}

export type DomainSearch = {
  currency: Currency
  results: DomainResult[]
  /** The ending they typed that we do not sell, e.g. ".co.id". */
  unsupported: string | null
}

export type WebsiteDomain = {
  id: string
  name: string
  status: DomainStatus
  /** Null until they say who owns it. */
  owner: DomainOwner | null
  expiresAt: string | null
  /** An unpaid renewal. */
  renewalDue: boolean
  /** Paid, and being renewed by the team. */
  renewalPaid: boolean
}

export type WebsiteDomains = {
  /** New domains can be bought. */
  selling: boolean
  domain: WebsiteDomain | null
  suggestedOwner: Partial<DomainOwner>
}

/** Admin: how domains are sold. */
export type DomainSettings = {
  /** Null: not set, so none are sold. */
  markupPercent: number | null
  endings: string[]
  selling: boolean
}

export type DomainTask = 'buy' | 'connect' | 'wait' | 'renew'

export const DOMAIN_GROUPS = [
  { key: 'tasks', label: 'To do' },
  { key: 'active', label: 'Active' },
  { key: 'expiring', label: 'Expiring soon' },
  { key: 'expired', label: 'Expired or cancelled' },
  { key: 'all', label: 'All' },
] as const

export type DomainGroup = (typeof DOMAIN_GROUPS)[number]['key']

export type AdminDomain = {
  id: string
  name: string
  customer: { id: string; email: string }
  website: { productId: string; slot: number; address: string | null }
  status: DomainStatus
  expiringSoon: boolean
  task: DomainTask | null
  owner: DomainOwner | null
  supplier: string
  /** How long the customer last paid for. */
  years: number
  /** What they paid for that. */
  priceIdr: number | null
  costIdr: number | null
  expectedCostIdr: number | null
  paymentId: string | null
  paidAt: string | null
  purchasedAt: string | null
  expiresAt: string | null
  nameservers: string[]
  problem: string | null
  activatedAt: string | null
  renewal: {
    paymentId: string
    priceIdr: number
    years: number
    paidAt: string | null
  } | null
}

export type AdminDomainList = {
  items: AdminDomain[]
  counts: Record<DomainGroup, number>
  page: number
  pageSize: number
  total: number
}

export type DomainPrice = {
  id: string
  name: string
  available: boolean
  premium: boolean
  needsDocuments: boolean
  /** What a year costs us, after the first-year offer. */
  costIdr: number | null
  firstYearCostIdr: number | null
  manualPriceIdr: number | null
  /** What it sells for now. */
  priceIdr: number | null
  pricedAt: string
  freshUntil: string
}

export type DomainPriceList = {
  items: DomainPrice[]
  page: number
  pageSize: number
  total: number
}

export const DOMAINS_PATH = '/admin/domains'

/** Admin: where a domain stands, in the team's words. */
export function adminStatusText(domain: AdminDomain): string {
  if (domain.task === 'renew') return 'Renewal paid'
  switch (domain.status) {
    case 'chosen':
      return 'Not paid'
    case 'buy':
    case 'connect':
    case 'activating':
      return 'Setup needed'
    case 'active':
      return domain.expiringSoon ? 'Expiring soon' : 'Active'
    case 'expired':
      return 'Expired'
    case 'cancelled':
      return 'Cancelled'
  }
}

/** Admin: "1 year", "3 years". */
export function yearsText(years: number): string {
  return years === 1 ? '1 year' : `${years} years`
}

/** The selling price with a markup, as the backend rounds it. */
export function withMarkup(costIdr: number, percent: number): number {
  return Math.ceil((costIdr * (100 + percent)) / 100 / 1000) * 1000
}

/** An expiry date is a day, not a moment: the same everywhere. */
export function formatDay(iso: string, locale?: string): string {
  return new Date(iso).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/** A website's domain, once loaded; null until then or when that failed. */
export type WebsiteDomainsState = {
  state: WebsiteDomains | null
  failed: boolean
  reload: () => Promise<void>
  /** Takes what a change answered. */
  update: (next: WebsiteDomains) => void
  /** The customer does not want the domain they chose; false: still there. */
  remove: () => Promise<boolean>
}

/** The domain chosen for a website and not paid yet. */
export function chosenDomainOf({
  state,
}: WebsiteDomainsState): WebsiteDomain | null {
  return state?.domain?.status === 'chosen' ? state.domain : null
}

/** Bought by the customer: being set up, or running. */
export function isDomainPaid({ status }: WebsiteDomain): boolean {
  return !['chosen', 'expired', 'cancelled'].includes(status)
}

/**
 * Chooses the domain a website is to have. Its owner can be given later, by
 * choosing it again; it cannot be paid for without one.
 */
export function chooseDomain(
  productId: string,
  slot: number,
  choice: { name: string; owner?: DomainOwner },
): Promise<ApiResponse<WebsiteDomains>> {
  return apiFetch<WebsiteDomains>(
    withSlot(`/me/domains/website/${productId}`, slot),
    { method: 'PUT', body: JSON.stringify(choice) },
  )
}

/** Asked again this often while the team sets a domain up. */
const SETUP_REFRESH_MS = 30_000

/** Missing productId or slot: nothing is loaded yet. */
export function useWebsiteDomains(
  productId: string | null,
  slot: number | undefined,
): WebsiteDomainsState {
  const [state, setState] = useState<WebsiteDomains | null>(null)
  const [failed, setFailed] = useState(false)

  const path =
    productId && slot !== undefined
      ? withSlot(`/me/domains/website/${productId}`, slot)
      : null

  const reload = useCallback(async () => {
    if (!path) return
    try {
      const response = await apiFetch<WebsiteDomains>(path)
      setFailed(!response.data)
      if (response.data) setState(response.data)
    } catch {
      setFailed(true)
    }
  }, [path])

  useEffect(() => {
    setState(null)
    void reload()
  }, [reload])

  const status = state?.domain?.status
  const settingUp =
    status === 'buy' || status === 'connect' || status === 'activating'
  useEffect(() => {
    if (!settingUp) return
    const timer = window.setInterval(() => void reload(), SETUP_REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [settingUp, reload])

  const remove = useCallback(async () => {
    if (!path) return false
    try {
      const response = await apiFetch<WebsiteDomains>(path, {
        method: 'DELETE',
      })
      if (response.data) setState(response.data)
      else toast.error(response.message || m.domain_save_failed())
      return Boolean(response.data)
    } catch {
      toast.error(m.common_error_network_short())
      return false
    }
  }, [path])

  return { state, failed, reload, update: setState, remove }
}
