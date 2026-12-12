import { useEffect, useState } from 'react'
import { CreditCard, LoaderCircle } from 'lucide-react'
import { AdminRenewalList } from '#/components/forms/admin/AutoRenewalsAdminForm'
import { Button } from '#/components/ui/button'
import { apiFetch } from '#/lib/api'
import { cardLabel } from '#/lib/autoRenewal'
import type { UserAutoRenewals } from '#/lib/autoRenewal'
import { formatDateTime } from '#/lib/billing'

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: UserAutoRenewals }

/** Admin: a user's saved card and auto-renewals. */
export default function UserAutoRenewalsForm({ userId }: { userId: string }) {
  const [state, setState] = useState<State>({ status: 'loading' })

  async function load() {
    try {
      const res = await apiFetch<UserAutoRenewals>(
        `/admin/users/${userId}/auto-renewals`,
      )
      if (!res.success || !res.data) {
        setState({
          status: 'error',
          message: res.message || 'Could not load auto-renewals',
        })
        return
      }
      setState({ status: 'ready', data: res.data })
    } catch {
      setState({ status: 'error', message: 'Unable to reach the server' })
    }
  }

  useEffect(() => {
    setState({ status: 'loading' })
    void load()
  }, [userId])

  return (
    <section>
      <h2 className="mb-4 text-base font-medium">Auto-renew</h2>
      {state.status === 'loading' ? (
        <div className="flex items-center gap-2 py-4 text-sm text-[var(--muted)]">
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          Loading auto-renewals…
        </div>
      ) : state.status === 'error' ? (
        <div className="flex flex-wrap items-center gap-3 py-4">
          <p className="text-sm text-[var(--muted)]">{state.message}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void load()}
          >
            Retry
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="flex items-center gap-2 text-sm">
            <CreditCard className="size-4 text-[var(--muted)]" aria-hidden />
            {state.data.card ? (
              <>
                <span className="tabular-nums">
                  {cardLabel(state.data.card)}
                </span>
                {state.data.card.expiresAt ? (
                  <span className="text-xs text-[var(--muted)]">
                    expires {formatDateTime(state.data.card.expiresAt)}
                  </span>
                ) : null}
              </>
            ) : (
              <span className="text-[var(--muted)]">No saved card</span>
            )}
          </p>
          {state.data.renewals.length > 0 ? (
            <AdminRenewalList
              renewals={state.data.renewals}
              onChanged={() => void load()}
            />
          ) : (
            <p className="text-sm text-[var(--muted)]">
              No product renews automatically.
            </p>
          )}
        </div>
      )}
    </section>
  )
}
