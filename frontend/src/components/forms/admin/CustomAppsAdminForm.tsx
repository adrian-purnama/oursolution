import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { AppWindow, LoaderCircle, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import CustomAppDialog from '#/components/forms/admin/CustomAppDialog'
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
import {
  RESOURCE_STATE_DOT,
  RESOURCE_STATE_LABELS,
  customAppPrice,
} from '#/lib/customApp'
import type { AdminCustomApp } from '#/lib/customApp'
import { formatDate, formatUptime } from '#/lib/deployment'
import { hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; apps: AdminCustomApp[] }

function paidText(app: AdminCustomApp): string {
  if (app.paid) {
    return app.paidUntil ? `Paid until ${formatDate(app.paidUntil)}` : 'Paid'
  }
  return app.turnsOffAt
    ? `Unpaid, off on ${formatDate(app.turnsOffAt)}`
    : 'Unpaid'
}

/** Admin: Dokploy projects given to customers, and whether they are paid. */
export default function CustomAppsAdminForm() {
  const [state, setState] = useState<State>({ status: 'loading' })
  /** Null when closed; 'new', or the app being edited. */
  const [editing, setEditing] = useState<AdminCustomApp | 'new' | null>(null)
  const [removing, setRemoving] = useState<AdminCustomApp | null>(null)
  const [busy, setBusy] = useState(false)

  async function load() {
    try {
      const res = await apiFetch<AdminCustomApp[]>('/admin/custom-apps')
      if (!res.success || !res.data) {
        setState({
          status: 'error',
          message: res.message || 'Could not load custom apps',
        })
        return
      }
      setState({ status: 'ready', apps: res.data })
    } catch {
      setState({ status: 'error', message: 'Unable to reach the server' })
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function remove(app: AdminCustomApp) {
    setBusy(true)
    try {
      const res = await apiFetch(`/admin/custom-apps/${app.id}`, {
        method: 'DELETE',
      })
      if (!res.success) {
        toast.error(res.message || 'Could not remove the custom app')
        return
      }
      toast.success('Custom app removed')
      setRemoving(null)
      void load()
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <Button type="button" onClick={() => setEditing('new')}>
        <Plus aria-hidden />
        New custom app
      </Button>

      {state.status === 'loading' ? (
        <p className="flex items-center gap-2 py-8 text-sm text-[var(--muted)]">
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          Loading custom apps…
        </p>
      ) : state.status === 'error' ? (
        <div className="flex flex-col items-start gap-3 py-8">
          <p className="text-sm text-[var(--muted)]">{state.message}</p>
          <Button type="button" variant="outline" onClick={() => void load()}>
            Retry
          </Button>
        </div>
      ) : state.apps.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--line)] px-6 py-12 text-center">
          <AppWindow
            className="mx-auto mb-3 size-6 text-[var(--muted)]"
            aria-hidden
          />
          <p className="text-sm font-medium">No custom apps yet</p>
          <p className={`mt-1 ${hintClassName}`}>
            Set up a project in Dokploy, then give it to a customer here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] bg-white">
          {state.apps.map((app) => (
            <li
              key={app.id}
              className="flex flex-wrap items-start justify-between gap-3 px-4 py-4"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  <span className="min-w-0 truncate">{app.name}</span>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-xs font-normal',
                      app.paid
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-red-50 text-red-700',
                    )}
                  >
                    {paidText(app)}
                  </span>
                </p>
                <p className="text-xs text-[var(--muted)]">
                  {app.user ? (
                    <Link
                      to="/admin/users/$userId"
                      params={{ userId: app.user.id }}
                      className="text-[var(--muted)] hover:underline"
                    >
                      {app.user.email}
                    </Link>
                  ) : (
                    'Deleted user'
                  )}{' '}
                  · {customAppPrice(app)} · {app.projectName}
                </p>
                <ul className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs">
                  {app.resources.map((item) => (
                    <li key={item.id} className="flex items-center gap-1.5">
                      <span
                        aria-hidden
                        className={cn(
                          'size-1.5 rounded-full',
                          RESOURCE_STATE_DOT[item.state],
                        )}
                      />
                      {item.name}
                      <span className="text-[var(--muted)]">
                        {RESOURCE_STATE_LABELS[item.state]}
                        {item.health && item.health.uptime !== null
                          ? ` · ${formatUptime(item.health.uptime)} uptime`
                          : ''}
                      </span>
                      {item.health?.state === 'down' ? (
                        <span className="text-[var(--destructive)]">
                          Not responding
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditing(app)}
                >
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-[var(--muted)]"
                  onClick={() => setRemoving(app)}
                >
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <CustomAppDialog
          app={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            void load()
          }}
        />
      ) : null}

      <Dialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove {removing?.name}?</DialogTitle>
            <DialogDescription>
              The customer can no longer see, control or pay for it. Nothing
              changes in Dokploy.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRemoving(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busy}
              onClick={() => removing && void remove(removing)}
            >
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
