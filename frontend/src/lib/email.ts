import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '#/lib/api'
import type { ApiResponse } from '#/lib/api'
import { formatMoney } from '#/lib/billing'
import type { Currency } from '#/lib/billing'
import { withSlot } from '#/lib/deployment'
import { m } from '#/paraglide/messages'

/** Mirrors backend `dto/email.dto.ts`. */
export type EmailRecord = {
  type: string
  name: string
  /** With the priority in front for MX, e.g. "10 mx.faivelo.com". */
  value: string
  verified: boolean
}

export type EmailPlan = 'STARTER' | 'GROWTH' | 'PRO' | 'BUSINESS'

/** What one payment is for: a month or a year. */
export type EmailMonths = 1 | 12

/** A plan that can be bought, for a month or a year. */
export type EmailOffer = {
  plan: EmailPlan
  months: EmailMonths
  storageGb: number
  /** Whole rupiah, or US cents. */
  price: number
  currency: Currency
}

export type EmailDomain = {
  name: string
  status: 'unpaid' | 'setup' | 'active' | 'paused'
  plan: EmailPlan
  storageGb: number
  /** We write the DNS records; else the customer does. */
  managed: boolean
  /** Paid, but its domain does not work yet: it starts after that. */
  waitsForDomain: boolean
  records: EmailRecord[]
  stuck: boolean
  checkedAt: string | null
  /** Null: free, or not paid yet. */
  paidUntil: string | null
  pausedFor: 'domain' | 'payment' | 'team' | null
  months: EmailMonths
  /** The first or next period can be paid now. */
  canPay: boolean
}

/** Email to be paid together with the domain chosen for a website. */
export type EmailChoice = {
  domainId: string
  /** The domain it is for. */
  name: string
  plan: EmailPlan
  storageGb: number
  months: EmailMonths
}

export type WebsiteEmail = {
  /** Empty while email is not for sale. */
  offers: EmailOffer[]
  /** Nothing is sent or received. */
  testMode: boolean
  ownDomain: string | null
  /** Bought here, but not working yet: email comes after it. */
  pendingDomain: string | null
  choice: EmailChoice | null
  email: EmailDomain | null
}

/** In bytes. */
export type EmailStorage = { usedBytes: number; limitBytes: number }

export type EmailServer = {
  imapServer: string
  imapPort: number
  smtpServer: string
  smtpPort: number
}

export type Mailbox = {
  address: string
  /** Before the @. */
  localPart: string
  displayName: string
  active: boolean
  storage: EmailStorage | null
}

export type MailboxList = {
  mailboxes: Mailbox[]
  storage: EmailStorage | null
  server: EmailServer | null
}

/** Answered once: a password cannot be read again. */
export type MailboxCredentials = EmailServer & {
  address: string
  /** Null when they chose it themselves. */
  password: string | null
}

/** One website's email API: `call('/mailboxes')`. */
export function emailApi(productId: string, slot: number) {
  return <T>(
    path = '',
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET',
    body?: unknown,
  ): Promise<ApiResponse<T>> =>
    apiFetch<T>(withSlot(`/me/email/website/${productId}${path}`, slot), {
      method,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
}

export type EmailApi = ReturnType<typeof emailApi>

/** "10 GB", "1 TB". */
export function storageLabel(gb: number): string {
  return gb < 1024 ? `${gb} GB` : `${gb / 1024} TB`
}

/** "Rp72.000 / month". */
export function emailPriceLabel({
  price,
  currency,
  months,
}: Pick<EmailOffer, 'price' | 'currency' | 'months'>): string {
  return (months === 1 ? m.email_price_month : m.email_price_year)({
    price: formatMoney(price, currency),
  })
}

export function mailboxPath({ localPart }: Mailbox, action = ''): string {
  return `/mailboxes/${encodeURIComponent(localPart)}${action}`
}

/** "0 MB", "350 MB", "1.2 GB". */
export function formatStorage(bytes: number, locale?: string): string {
  const mb = bytes / 1024 ** 2
  const [value, unit] = mb < 1000 ? [mb, 'MB'] : [mb / 1024, 'GB']
  const digits = unit === 'GB' && value < 100 ? 1 : 0
  return `${value.toLocaleString(locale, { maximumFractionDigits: digits })} ${unit}`
}

/** Asked again this often while the DNS is on its way. */
const DNS_REFRESH_MS = 30_000
/** And while a payment or the first step comes in: a matter of seconds. */
const SOON_REFRESH_MS = 8_000

/** Paused, but the reason is gone, such as just paid: it goes on by itself. */
export function isWaking({ status, pausedFor }: EmailDomain): boolean {
  return status === 'paused' && pausedFor === null
}

function refreshMs(state: WebsiteEmail | null): number | null {
  if (state?.pendingDomain && !state.email) return DNS_REFRESH_MS
  if (state?.email?.status === 'unpaid') return SOON_REFRESH_MS
  if (state?.email && isWaking(state.email)) return SOON_REFRESH_MS
  if (state?.email?.status !== 'setup') return null
  if (state.email.waitsForDomain) return DNS_REFRESH_MS
  return state.email.records.length === 0 ? SOON_REFRESH_MS : DNS_REFRESH_MS
}

export type WebsiteEmailState = {
  state: WebsiteEmail | null
  failed: boolean
  reload: () => Promise<void>
  update: (next: WebsiteEmail) => void
}

export function useWebsiteEmail(
  productId: string,
  slot: number,
): WebsiteEmailState {
  const [state, setState] = useState<WebsiteEmail | null>(null)
  const [failed, setFailed] = useState(false)

  const reload = useCallback(async () => {
    try {
      const response = await emailApi(productId, slot)<WebsiteEmail>()
      setFailed(!response.data)
      if (response.data) setState(response.data)
    } catch {
      setFailed(true)
    }
  }, [productId, slot])

  useEffect(() => {
    void reload()
  }, [reload])

  const every = refreshMs(state)
  useEffect(() => {
    if (every === null) return
    const timer = window.setInterval(() => void reload(), every)
    return () => window.clearInterval(timer)
  }, [every, reload])

  return { state, failed, reload, update: setState }
}

/* ---- Admin ---- */

export const MAIL_PATH = '/admin/mail'

export const EMAIL_PLANS: { plan: EmailPlan; storageGb: number }[] = [
  { plan: 'STARTER', storageGb: 10 },
  { plan: 'GROWTH', storageGb: 50 },
  { plan: 'PRO', storageGb: 200 },
  { plan: 'BUSINESS', storageGb: 1024 },
]

export const EMAIL_GROUPS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'setup', label: 'Activating' },
  { key: 'unpaid', label: 'Not paid' },
  { key: 'paused', label: 'Paused' },
] as const
export type EmailGroup = (typeof EMAIL_GROUPS)[number]['key']

export type AdminEmail = EmailDomain & {
  id: string
  customer: { id: string; email: string }
  priceIdr: number | null
  /** The invoice that waits to be paid. */
  invoiceId: string | null
  problem: string | null
  /** Faivelo could not charge our card; the customer has paid us. */
  cardRefused: boolean
  createdAt: string
}

export type AdminEmailList = {
  items: AdminEmail[]
  counts: Record<EmailGroup, number>
  page: number
  pageSize: number
  total: number
}

export type EmailSettings = {
  markupPercent: number | null
  plans: {
    plan: EmailPlan
    storageGb: number
    /** Set by hand, else null; for a month and a year. */
    manualMonthPriceIdr: number | null
    manualPriceIdr: number | null
    costUsdCentsMonth: number
    monthCostIdr: number | null
    monthPriceIdr: number | null
    costUsdCentsYear: number
    costIdr: number | null
    enabled: boolean
    priceIdr: number | null
  }[]
  usdToIdr: number | null
  configured: boolean
  testMode: boolean
  selling: boolean
}

/** The same mailbox calls as a customer's, for the team. */
export function adminEmailApi(id: string): EmailApi {
  return (path = '', method = 'GET', body) =>
    apiFetch(`${MAIL_PATH}/${id}${path}`, {
      method,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
}

/** Admin: where an email domain stands, in the team's words. */
export function adminEmailStatus(email: AdminEmail): {
  text: string
  tone: 'good' | 'warn' | 'calm'
} {
  if (email.cardRefused)
    return { text: 'Payment to Faivelo needed', tone: 'warn' }
  if (isWaking(email)) {
    return { text: email.stuck ? 'Needs a look' : 'Activating', tone: 'warn' }
  }
  switch (email.status) {
    case 'unpaid':
      return { text: 'Not paid', tone: 'calm' }
    case 'setup':
      return email.stuck
        ? { text: 'Needs a look', tone: 'warn' }
        : { text: 'Activating', tone: 'warn' }
    case 'active':
      return { text: 'Active', tone: 'good' }
    case 'paused':
      return {
        text:
          email.pausedFor === 'payment'
            ? 'Paused: not renewed'
            : email.pausedFor === 'domain'
              ? 'Paused: domain expired'
              : 'Paused',
        tone: 'warn',
      }
  }
}
