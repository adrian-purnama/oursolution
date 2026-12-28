import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { FileText, LoaderCircle, Search } from 'lucide-react'
import { QuotationBadge } from '#/components/forms/quotation/QuotationParts'
import ListPagination from '#/components/forms/shared/ListPagination'
import { Button } from '#/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import { apiFetch } from '#/lib/api'
import { formatMoney } from '#/lib/billing'
import { customerLabel, formatDay } from '#/lib/quotation'
import type { Quotation, QuotationGroup, QuotationList } from '#/lib/quotation'
import { hintClassName, inputClassName } from '#/lib/ui-classes'
import { useDebouncedValue } from '#/lib/useDebouncedValue'
import { cn } from '#/lib/utils'

const PAGE_SIZE = 20

const GROUPS: { key: QuotationGroup; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'draft', label: 'Draft' },
  { key: 'sent', label: 'Open' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'declined', label: 'Declined' },
  { key: 'expired', label: 'Expired' },
]

type State =
  | { status: 'loading'; list: QuotationList | null }
  | { status: 'error'; message: string }
  | { status: 'ready'; list: QuotationList }

function itemsOf(quotation: Quotation): string {
  return quotation.lines
    .map((line) =>
      line.quantity > 1 ? `${line.name} × ${line.quantity}` : line.name,
    )
    .join(', ')
}

/** When it matters next: until when it is open, or when it was made. */
function dayOf(quotation: Quotation): string {
  return quotation.status === 'sent' && quotation.validUntil
    ? `Until ${formatDay(quotation.validUntil, 'short')}`
    : formatDay(quotation.createdAt, 'short')
}

/** Admin: every quotation, by state and by number or customer. */
export default function QuotationsAdminForm() {
  const navigate = useNavigate()
  const [group, setGroup] = useState<QuotationGroup>('all')
  const [query, setQuery] = useState('')
  const search = useDebouncedValue(query.trim(), 250)
  const [page, setPage] = useState(1)
  const [state, setState] = useState<State>({ status: 'loading', list: null })
  const latest = useRef(0)

  async function load() {
    const request = ++latest.current
    // Keep the last list on screen while the next one loads.
    setState((prev) => ({
      status: 'loading',
      list: prev.status === 'error' ? null : prev.list,
    }))
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(PAGE_SIZE),
    })
    if (group !== 'all') params.set('status', group)
    if (search) params.set('search', search)
    try {
      const res = await apiFetch<QuotationList>(`/admin/quotations?${params}`)
      // A newer filter or page was asked for meanwhile: drop this answer.
      if (request !== latest.current) return
      setState(
        res.success && res.data
          ? { status: 'ready', list: res.data }
          : {
              status: 'error',
              message: res.message || 'Could not load quotations',
            },
      )
    } catch {
      if (request !== latest.current) return
      setState({ status: 'error', message: 'Unable to reach the server' })
    }
  }

  useEffect(() => {
    void load()
  }, [group, search, page])

  const list = state.status === 'error' ? null : state.list
  const isEmpty = list?.counts.all === 0 && !search

  function open(quotation: Quotation) {
    void navigate({
      to: '/admin/quotations/$quotationId',
      params: { quotationId: quotation.id },
    })
  }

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
          placeholder="Search number, name, company, email or phone…"
          aria-label="Search quotations"
          className={cn(inputClassName, 'w-full pl-10')}
          autoComplete="off"
        />
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Status">
        {GROUPS.map(({ key, label }) => (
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

      {state.status === 'error' ? (
        <div className="flex flex-col items-start gap-3 py-8">
          <p className="text-sm text-[var(--muted)]">{state.message}</p>
          <Button type="button" variant="outline" onClick={() => void load()}>
            Retry
          </Button>
        </div>
      ) : !list ? (
        <p className="flex items-center gap-2 py-8 text-sm text-[var(--muted)]">
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          Loading quotations…
        </p>
      ) : list.total === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--line)] px-6 py-10 text-center sm:py-12">
          <FileText
            className="mx-auto mb-3 size-6 text-[var(--muted)]"
            aria-hidden
          />
          <p className="text-sm font-medium">
            {isEmpty ? 'No quotations yet' : 'No quotation matches'}
          </p>
          <p className={cn('mt-1', hintClassName)}>
            {isEmpty
              ? 'Offer products or custom work to a user, or to anyone with a link.'
              : 'Try another status or search.'}
          </p>
          {isEmpty ? (
            <Button asChild variant="outline" className="mt-4">
              <Link to="/admin/quotations/new">New quotation</Link>
            </Button>
          ) : null}
        </div>
      ) : (
        <div
          className={cn(
            'space-y-4 transition-opacity',
            state.status === 'loading' && 'opacity-60',
          )}
          aria-busy={state.status === 'loading'}
        >
          <ul className="divide-y divide-[var(--line)] overflow-hidden rounded-xl border border-[var(--line)] bg-white sm:hidden">
            {list.items.map((quotation) => (
              <li key={quotation.id}>
                <Link
                  to="/admin/quotations/$quotationId"
                  params={{ quotationId: quotation.id }}
                  className="flex items-start gap-3 px-4 py-3 text-[var(--ink)] no-underline active:bg-[var(--surface)]"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {customerLabel(quotation)}
                    </span>
                    <span className="block truncate text-xs text-[var(--muted)]">
                      {quotation.number} · {dayOf(quotation)}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-sm tabular-nums">
                      {formatMoney(quotation.amount, quotation.currency)}
                    </span>
                    <QuotationBadge state={quotation.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto rounded-xl border border-[var(--line)] bg-white sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quotation</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="hidden xl:table-cell">Items</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.items.map((quotation) => (
                  <TableRow
                    key={quotation.id}
                    className="cursor-pointer"
                    onClick={() => open(quotation)}
                  >
                    <TableCell>
                      <Link
                        to="/admin/quotations/$quotationId"
                        params={{ quotationId: quotation.id }}
                        className="font-medium text-[var(--ink)] no-underline"
                      >
                        {quotation.number}
                      </Link>
                      <p className="text-xs text-[var(--muted)]">
                        {dayOf(quotation)}
                      </p>
                    </TableCell>
                    <TableCell className="max-w-[13rem]">
                      <p className="truncate">{customerLabel(quotation)}</p>
                      <p className="truncate text-xs text-[var(--muted)]">
                        {quotation.userEmail ?? 'No account'}
                      </p>
                    </TableCell>
                    <TableCell className="hidden max-w-[16rem] xl:table-cell">
                      <p className="truncate" title={itemsOf(quotation)}>
                        {itemsOf(quotation)}
                      </p>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMoney(quotation.amount, quotation.currency)}
                    </TableCell>
                    <TableCell>
                      <QuotationBadge state={quotation.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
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
