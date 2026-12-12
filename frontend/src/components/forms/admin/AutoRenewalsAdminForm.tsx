import { useEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import { LoaderCircle, RefreshCw } from 'lucide-react'
import ListPagination from '#/components/forms/shared/ListPagination'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { apiFetch } from '#/lib/api'
import { AUTO_RENEWAL_STATUS_LABELS } from '#/lib/autoRenewal'
import type {
  AdminAutoRenewal,
  AdminAutoRenewalList,
  AutoRenewal,
  AutoRenewalStatus,
} from '#/lib/autoRenewal'
import { formatDateTime } from '#/lib/billing'
import { hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'

const PAGE_SIZE = 20

const FILTERS: { key: 'all' | AutoRenewalStatus; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'failed', label: 'Failed' },
  { key: 'off', label: 'Off' },
]

type State =
  | { status: 'loading'; list: AdminAutoRenewalList | null }
  | { status: 'error'; message: string }
  | { status: 'ready'; list: AdminAutoRenewalList }

/** Admin: every auto-renewal, filtered by status. */
export default function AutoRenewalsAdminForm() {
  const [filter, setFilter] = useState<'all' | AutoRenewalStatus>('all')
  const [page, setPage] = useState(1)
  const [state, setState] = useState<State>({ status: 'loading', list: null })
  const latest = useRef(0)

  async function load() {
    const request = ++latest.current
    setState((prev) => ({
      status: 'loading',
      list: prev.status === 'error' ? null : prev.list,
    }))
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(PAGE_SIZE),
    })
    if (filter !== 'all') params.set('status', filter)
    try {
      const res = await apiFetch<AdminAutoRenewalList>(
        `/admin/auto-renewals?${params}`,
      )
      if (request !== latest.current) return
      if (!res.success || !res.data) {
        setState({
          status: 'error',
          message: res.message || 'Could not load auto-renewals',
        })
        return
      }
      setState({ status: 'ready', list: res.data })
    } catch {
      if (request !== latest.current) return
      setState({ status: 'error', message: 'Unable to reach the server' })
    }
  }

  useEffect(() => {
    void load()
  }, [filter, page])

  const list = state.status === 'error' ? null : state.list

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Status">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => {
              setFilter(key)
              setPage(1)
            }}
            className={cn(
              'rounded-full border px-3 py-1 text-xs transition',
              filter === key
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
        <div className="flex items-center gap-2 py-8 text-sm text-[var(--muted)]">
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          Loading auto-renewals…
        </div>
      ) : list.total === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--line)] px-6 py-10 text-center sm:py-12">
          <RefreshCw
            className="mx-auto mb-3 size-6 text-[var(--muted)]"
            aria-hidden
          />
          <p className="text-sm font-medium text-[var(--ink)]">
            {list.counts.all === 0 ? 'No auto-renewals yet' : 'None here'}
          </p>
          <p className={`mt-1 ${hintClassName}`}>
            {list.counts.all === 0
              ? 'They show here once a customer ticks auto-renew at checkout.'
              : 'Try another status.'}
          </p>
        </div>
      ) : (
        <div
          className={cn(
            'space-y-4 transition-opacity',
            state.status === 'loading' && 'opacity-60',
          )}
          aria-busy={state.status === 'loading'}
        >
          <AdminRenewalList
            renewals={list.items}
            showCustomer
            onChanged={() => void load()}
          />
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

/**
 * Auto-renewals with admin actions: turn one off, or try its charge now.
 * Used by the global list and a user's Payments tab.
 */
export function AdminRenewalList({
  renewals,
  showCustomer = false,
  onChanged,
}: {
  renewals: (AutoRenewal | AdminAutoRenewal)[]
  showCustomer?: boolean
  onChanged: () => void
}) {
  const [busy, setBusy] = useState<string | null>(null)
  const [confirmOff, setConfirmOff] = useState<AutoRenewal | null>(null)

  async function act(renewal: AutoRenewal, action: 'off' | 'retry') {
    setBusy(renewal.id)
    try {
      const res = await apiFetch<AutoRenewal>(
        `/admin/auto-renewals/${renewal.id}/${action}`,
        { method: 'POST' },
      )
      if (!res.success || !res.data) {
        toast.error(res.message || 'Could not update the auto-renewal')
        return
      }
      const after = res.data
      if (action === 'off') toast.success('Auto-renewal turned off')
      else if (after.failures > 0 || after.status === 'failed') {
        toast.error(after.lastFailure ?? 'The charge failed')
      } else toast.success('Retried')
      setConfirmOff(null)
      onChanged()
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <ul className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] bg-white">
        {renewals.map((renewal) => {
          const user = 'user' in renewal ? renewal.user : null
          return (
            <li
              key={renewal.id}
              className="flex flex-wrap items-start justify-between gap-3 px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  <span className="min-w-0 truncate">
                    {renewal.productName ?? 'Deleted product'}
                    {renewal.variantName ? ` · ${renewal.variantName}` : ''}
                  </span>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-xs font-normal',
                      renewal.status === 'active' &&
                        'bg-emerald-50 text-emerald-700',
                      renewal.status === 'off' &&
                        'bg-[var(--surface)] text-[var(--muted)]',
                      renewal.status === 'failed' && 'bg-red-50 text-red-700',
                    )}
                  >
                    {AUTO_RENEWAL_STATUS_LABELS[renewal.status]}
                  </span>
                </p>
                {showCustomer && user ? (
                  <Link
                    to="/admin/users/$userId"
                    params={{ userId: user.id }}
                    search={{ tab: 'payments' }}
                    className="block truncate text-xs text-[var(--muted)] hover:underline"
                  >
                    {user.email}
                  </Link>
                ) : null}
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {detailLine(renewal)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {renewal.status !== 'off' ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy === renewal.id}
                    onClick={() => void act(renewal, 'retry')}
                  >
                    {busy === renewal.id ? (
                      <LoaderCircle
                        className="size-3.5 animate-spin"
                        aria-hidden
                      />
                    ) : null}
                    Retry now
                  </Button>
                ) : null}
                {renewal.status === 'active' ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={busy === renewal.id}
                    onClick={() => setConfirmOff(renewal)}
                    className="text-[var(--muted)]"
                  >
                    Turn off
                  </Button>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>

      <Dialog
        open={confirmOff !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmOff(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Turn off auto-renewal?</DialogTitle>
            <DialogDescription>
              {confirmOff?.productName ?? 'This product'} stops renewing on the
              customer's card. They can turn it back on.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOff(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={confirmOff !== null && busy === confirmOff.id}
              onClick={() => confirmOff && void act(confirmOff, 'off')}
            >
              Turn off
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

/** Next charge, failures, and who turned it off. */
function detailLine(renewal: AutoRenewal): string {
  const parts: string[] = []
  if (renewal.status === 'active' && renewal.nextAttemptAt) {
    parts.push(`Next try ${formatDateTime(renewal.nextAttemptAt)}`)
  }
  if (renewal.failures > 0) {
    parts.push(
      `${renewal.failures} failed${renewal.lastFailure ? `: ${renewal.lastFailure}` : ''}`,
    )
  }
  if (renewal.status === 'off' && renewal.turnedOffBy) {
    parts.push(`Turned off by ${renewal.turnedOffBy}`)
  }
  if (renewal.lastAttemptAt) {
    parts.push(`Last charged ${formatDateTime(renewal.lastAttemptAt)}`)
  }
  return parts.join(' · ') || 'Not charged yet'
}
