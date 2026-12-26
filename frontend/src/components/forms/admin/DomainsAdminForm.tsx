import { useEffect, useRef, useState } from 'react'
import { Globe, LoaderCircle, Search } from 'lucide-react'
import DomainTaskDialog from '#/components/forms/admin/DomainTaskDialog'
import ListPagination from '#/components/forms/shared/ListPagination'
import { Button } from '#/components/ui/button'
import { apiFetch } from '#/lib/api'
import { formatIdr } from '#/lib/billing'
import {
  DOMAINS_PATH,
  DOMAIN_GROUPS,
  adminStatusText,
  formatDay,
  yearsText,
} from '#/lib/domain'
import type {
  AdminDomain,
  AdminDomainList,
  DomainGroup,
  DomainTask,
} from '#/lib/domain'
import { cardClassName, hintClassName, inputClassName } from '#/lib/ui-classes'
import { useDebouncedValue } from '#/lib/useDebouncedValue'
import { cn } from '#/lib/utils'

const PAGE_SIZE = 20
/** Asked again this often while a domain is being activated. */
const REFRESH_MS = 10_000

const TASK_LABELS: Record<DomainTask, string> = {
  buy: 'Buy it',
  connect: 'Connect it',
  wait: 'See progress',
  renew: 'Renew it',
}

function badgeClass(domain: AdminDomain): string {
  if (domain.task === 'wait') return 'bg-sky-100 text-sky-900'
  if (domain.task || domain.expiringSoon) return 'bg-amber-100 text-amber-900'
  return domain.status === 'active'
    ? 'bg-emerald-100 text-emerald-900'
    : 'bg-neutral-100 text-neutral-700'
}

function factsOf(domain: AdminDomain): string {
  return [
    domain.priceIdr === null
      ? null
      : `Sold ${yearsText(domain.years)} for ${formatIdr(domain.priceIdr)}`,
    domain.costIdr === null ? null : `Cost ${formatIdr(domain.costIdr)}`,
    domain.purchasedAt === null
      ? null
      : `Bought ${formatDay(domain.purchasedAt)}`,
    domain.expiresAt === null
      ? null
      : `${domain.status === 'expired' ? 'Expired' : 'Expires'} ${formatDay(domain.expiresAt)}`,
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Admin: every customer's domain, starting with what the team has to do. */
export default function DomainsAdminForm() {
  const [group, setGroup] = useState<DomainGroup>('tasks')
  const [query, setQuery] = useState('')
  const search = useDebouncedValue(query.trim(), 300)
  const [page, setPage] = useState(1)
  const [list, setList] = useState<AdminDomainList | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<AdminDomain | null>(null)
  const latest = useRef(0)

  async function load() {
    const request = ++latest.current
    const params = new URLSearchParams({
      group,
      page: String(page),
      pageSize: String(PAGE_SIZE),
    })
    if (search) params.set('search', search)
    let next: AdminDomainList | null = null
    let message = 'Unable to reach the server'
    try {
      const response = await apiFetch<AdminDomainList>(
        `${DOMAINS_PATH}?${params}`,
      )
      next = response.success ? response.data : null
      message = response.message || 'Could not load the domains'
    } catch {
      // Told below.
    }
    // A newer filter or page was asked for meanwhile: drop this answer.
    if (request !== latest.current) return
    setError(next ? null : message)
    if (!next) return
    const loaded = next
    setList(loaded)
    setOpen(
      (current) => loaded.items.find(({ id }) => id === current?.id) ?? current,
    )
  }

  useEffect(() => {
    void load()
  }, [group, search, page])

  const waiting = list?.items.some(({ task }) => task === 'wait') ?? false
  useEffect(() => {
    if (!waiting) return
    const timer = window.setInterval(() => void load(), REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [waiting, group, search, page])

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
          placeholder="Search domain or email…"
          aria-label="Search domains"
          className={cn(inputClassName, 'w-full pl-10')}
          autoComplete="off"
        />
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Status">
        {DOMAIN_GROUPS.map(({ key, label }) => (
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
          Loading domains…
        </div>
      ) : list.total === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--line)] px-6 py-10 text-center">
          <Globe
            className="mx-auto mb-3 size-6 text-[var(--muted)]"
            aria-hidden
          />
          <p className="text-sm font-medium">
            {search
              ? 'No domain matches'
              : group === 'tasks'
                ? 'Nothing to do'
                : 'No domains here'}
          </p>
          <p className={`mt-1 ${hintClassName}`}>
            {group === 'tasks'
              ? 'A domain shows here once a customer pays for it.'
              : 'Try another status or search.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <ul
            className={`${cardClassName} divide-y divide-[var(--line)] overflow-hidden`}
          >
            {list.items.map((domain) => (
              <li
                key={domain.id}
                className="flex flex-wrap items-center gap-3 px-4 py-4"
              >
                <div className="min-w-0 flex-1 basis-64 space-y-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    <span className="break-all">{domain.name}</span>
                    <span
                      className={cn(
                        'inline-flex shrink-0 rounded-full px-2 py-0.5 text-xs font-medium',
                        badgeClass(domain),
                      )}
                    >
                      {adminStatusText(domain)}
                    </span>
                  </p>
                  <p className={`text-sm break-words ${hintClassName}`}>
                    {domain.customer.email}
                    {domain.website.address
                      ? ` · ${domain.website.address}`
                      : ''}
                  </p>
                  <p className={`text-xs tabular-nums ${hintClassName}`}>
                    {factsOf(domain)}
                  </p>
                  {domain.problem ? (
                    <p className="text-xs break-words" aria-live="polite">
                      {domain.problem}
                    </p>
                  ) : null}
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={
                    domain.task && domain.task !== 'wait'
                      ? 'default'
                      : 'outline'
                  }
                  onClick={() => setOpen(domain)}
                >
                  {domain.task ? TASK_LABELS[domain.task] : 'Details'}
                </Button>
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

      {open ? (
        <DomainTaskDialog
          // A new step starts with its own fields.
          key={`${open.id}-${open.status}-${open.task}-${open.expiresAt}`}
          domain={open}
          onChanged={(next) => {
            // On to connecting it at once, or still to buy under its new
            // name; otherwise the step is done.
            setOpen(
              next.task === 'connect' || next.task === 'buy' ? next : null,
            )
            void load()
          }}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </div>
  )
}
