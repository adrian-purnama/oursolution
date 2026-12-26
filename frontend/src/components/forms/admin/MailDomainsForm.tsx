import { useEffect, useRef, useState } from 'react'
import { LoaderCircle, Mail, Search } from 'lucide-react'
import ListPagination from '#/components/forms/shared/ListPagination'
import { Button } from '#/components/ui/button'
import { apiFetch } from '#/lib/api'
import { formatDay } from '#/lib/domain'
import {
  EMAIL_GROUPS,
  MAIL_PATH,
  adminEmailStatus,
  storageLabel,
} from '#/lib/email'
import type { AdminEmail, AdminEmailList, EmailGroup } from '#/lib/email'
import { cardClassName, hintClassName, inputClassName } from '#/lib/ui-classes'
import { useDebouncedValue } from '#/lib/useDebouncedValue'
import { cn } from '#/lib/utils'

const PAGE_SIZE = 20

export function MailStatusBadge({ email }: { email: AdminEmail }) {
  const { text, tone } = adminEmailStatus(email)
  return (
    <span
      className={cn(
        'inline-flex shrink-0 rounded-full px-2 py-0.5 text-xs font-medium',
        tone === 'good'
          ? 'bg-emerald-100 text-emerald-900'
          : tone === 'warn'
            ? 'bg-amber-100 text-amber-900'
            : 'bg-neutral-100 text-neutral-700',
      )}
    >
      {text}
    </span>
  )
}

/** Admin: every customer's email domain. Clicking one opens it. */
export default function MailDomainsForm({
  onOpen,
}: {
  onOpen: (id: string) => void
}) {
  const [group, setGroup] = useState<EmailGroup>('all')
  const [query, setQuery] = useState('')
  const search = useDebouncedValue(query.trim(), 300)
  const [page, setPage] = useState(1)
  const [list, setList] = useState<AdminEmailList | null>(null)
  const [error, setError] = useState<string | null>(null)
  const latest = useRef(0)

  async function load() {
    const request = ++latest.current
    const params = new URLSearchParams({
      group,
      page: String(page),
      pageSize: String(PAGE_SIZE),
    })
    if (search) params.set('search', search)
    let next: AdminEmailList | null = null
    let message = 'Unable to reach the server'
    try {
      const response = await apiFetch<AdminEmailList>(`${MAIL_PATH}?${params}`)
      next = response.data
      message = response.message || 'Could not load email'
    } catch {
      // Told below.
    }
    // A newer filter or page was asked for meanwhile: drop this answer.
    if (request !== latest.current) return
    setError(next ? null : message)
    if (next) setList(next)
  }

  useEffect(() => {
    void load()
  }, [group, search, page])

  return (
    <div className="space-y-5">
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[var(--muted)]"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setPage(1)
          }}
          placeholder="Search domain or customer email…"
          aria-label="Search email domains"
          className={cn(inputClassName, 'w-full pl-10')}
          autoComplete="off"
        />
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Status">
        {EMAIL_GROUPS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-pressed={group === key}
            onClick={() => {
              setGroup(key)
              setPage(1)
            }}
            className={cn(
              'rounded-full border px-3 py-1 text-xs transition',
              group === key
                ? 'border-[var(--ink)] bg-[var(--ink)] text-white'
                : 'border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--ink)]/40',
            )}
          >
            {label}
            {list ? (
              <span className="ml-1.5 tabular-nums opacity-60">
                {list.counts[key]}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {error ? (
        <div className="flex flex-col items-start gap-3 py-8">
          <p className="text-sm text-[var(--muted)]">{error}</p>
          <Button type="button" variant="outline" onClick={() => void load()}>
            Retry
          </Button>
        </div>
      ) : !list ? (
        <div className="flex items-center gap-2 py-8 text-sm text-[var(--muted)]">
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          Loading…
        </div>
      ) : list.total === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--line)] px-6 py-10 text-center">
          <Mail
            className="mx-auto mb-3 size-6 text-[var(--muted)]"
            aria-hidden
          />
          <p className="text-sm font-medium">
            {search ? 'No domain matches' : 'No domains here'}
          </p>
          <p className={`mt-1 ${hintClassName}`}>
            A domain shows here once a customer orders email for it.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <ul
            className={`${cardClassName} divide-y divide-[var(--line)] overflow-hidden`}
          >
            {list.items.map((email) => (
              <li key={email.id}>
                <button
                  type="button"
                  onClick={() => onOpen(email.id)}
                  className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-4 text-left transition hover:bg-[var(--surface)]"
                >
                  <span className="min-w-0 flex-1 basis-56 space-y-1">
                    <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      <span className="break-all">{email.name}</span>
                      <MailStatusBadge email={email} />
                    </span>
                    <span
                      className={`block text-sm break-words ${hintClassName}`}
                    >
                      {email.customer.email}
                    </span>
                  </span>
                  <span className={`text-xs tabular-nums ${hintClassName}`}>
                    {storageLabel(email.storageGb)}
                    {email.status === 'unpaid'
                      ? ''
                      : ` · ${email.paidUntil ? `Paid until ${formatDay(email.paidUntil)}` : 'Free'}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <ListPagination
            page={list.page}
            pageSize={list.pageSize}
            totalItems={list.total}
            totalPages={Math.max(1, Math.ceil(list.total / list.pageSize))}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  )
}
