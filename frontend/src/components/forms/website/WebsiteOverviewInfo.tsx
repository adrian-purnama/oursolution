import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import StorageBar from '#/components/forms/website/StorageBar'
import { formatDay, useWebsiteDomains } from '#/lib/domain'
import type { WebsiteDomain } from '#/lib/domain'
import { emailApi, isWaking, storageLabel } from '#/lib/email'
import type { EmailDomain, EmailStorage, MailboxList } from '#/lib/email'
import { hintClassName } from '#/lib/ui-classes'
import type { WebsiteTab } from '#/lib/website'
import { m } from '#/paraglide/messages'
import { getLocale } from '#/paraglide/runtime'

/**
 * The last row of the service card: when the website's own domain expires, and how
 * full its email is. Each only once the customer has it.
 */
export default function WebsiteOverviewInfo({
  productId,
  slot,
  email,
}: {
  productId: string
  slot: number
  email: EmailDomain | null
}) {
  const { state } = useWebsiteDomains(productId, slot)
  const domain = state?.domain?.status === 'active' ? state.domain : null
  const bought = email && email.status !== 'unpaid' ? email : null
  if (!domain && !bought) return null
  return (
    <div className="grid gap-px border-t border-[var(--line)] bg-[var(--line)] sm:auto-cols-fr sm:grid-flow-col">
      {domain ? (
        <InfoCell
          productId={productId}
          slot={slot}
          tab="domains"
          title={m.website_info_domain()}
        >
          <DomainInfo domain={domain} />
        </InfoCell>
      ) : null}
      {bought ? (
        <InfoCell
          productId={productId}
          slot={slot}
          tab="email"
          title={m.website_email_title()}
        >
          <EmailInfo productId={productId} slot={slot} email={bought} />
        </InfoCell>
      ) : null}
    </div>
  )
}

/** As the numbers above it in the card. */
const valueClassName = 'text-base font-medium tracking-tight sm:text-lg'

/** The whole cell opens its section. */
function InfoCell({
  productId,
  slot,
  tab,
  title,
  children,
}: {
  productId: string
  slot: number
  tab: WebsiteTab
  title: string
  children: ReactNode
}) {
  return (
    <Link
      to="/dashboard/websites/$productId"
      params={{ productId }}
      search={{ ...(slot > 0 ? { slot } : {}), tab }}
      className="block min-w-0 space-y-1 bg-white px-3 py-3 text-[var(--ink)] no-underline transition-colors hover:bg-[var(--surface)] sm:px-5 sm:py-4"
    >
      <span className="flex items-center justify-between text-[11px] leading-tight text-[var(--muted)] sm:text-xs">
        {title}
        <ChevronRight className="size-4" aria-hidden />
      </span>
      {children}
    </Link>
  )
}

function DomainInfo({ domain }: { domain: WebsiteDomain }) {
  if (!domain.expiresAt) return null
  const date = formatDay(domain.expiresAt, getLocale())
  return (
    <div className="space-y-1 text-sm">
      <p className={valueClassName}>{m.website_info_expires({ date })}</p>
      {domain.renewalPaid ? (
        <p className={hintClassName}>{m.domain_renewal_paid()}</p>
      ) : domain.renewalDue ? (
        <p className="text-amber-700">{m.domain_renewal_due({ date })}</p>
      ) : null}
    </div>
  )
}

function EmailInfo({
  productId,
  slot,
  email,
}: {
  productId: string
  slot: number
  email: EmailDomain
}) {
  const active = email.status === 'active'
  /** Null until known, or when it could not be asked. */
  const [storage, setStorage] = useState<EmailStorage | null>(null)

  useEffect(() => {
    if (!active) return
    let stale = false
    emailApi(
      productId,
      slot,
    )<MailboxList>('/mailboxes')
      .then(({ data }) => {
        if (!stale) setStorage(data?.storage ?? null)
      })
      .catch(() => undefined)
    return () => {
      stale = true
    }
  }, [active, productId, slot])

  if (!active) {
    return (
      <p className={`${valueClassName} text-amber-700`}>
        {email.status === 'setup' || isWaking(email)
          ? m.email_activating()
          : m.website_info_paused()}
      </p>
    )
  }
  return (
    <div className="space-y-2 text-sm">
      {storage ? (
        <StorageBar storage={storage} textClassName={valueClassName} />
      ) : (
        <p className={valueClassName}>
          {m.website_info_storage({ total: storageLabel(email.storageGb) })}
        </p>
      )}
      {email.paidUntil ? (
        <p className={hintClassName}>
          {m.email_paid_until({
            date: formatDay(email.paidUntil, getLocale()),
          })}
        </p>
      ) : null}
    </div>
  )
}
