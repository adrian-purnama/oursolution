import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { LoaderCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import DokployProjectCombobox from '#/components/forms/admin/DokployProjectCombobox'
import UserMultiSelect from '#/components/forms/admin/UserMultiSelect'
import { Button } from '#/components/ui/button'
import { Checkbox } from '#/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { apiFetch } from '#/lib/api'
import { formatIdr } from '#/lib/billing'
import type { BroadcastRecipient } from '#/lib/broadcast'
import { RESOURCE_STATE_LABELS } from '#/lib/customApp'
import type { AdminCustomApp, DokployProjectResources } from '#/lib/customApp'

const HINT = 'text-xs text-[var(--muted)]'

/** "500.000" or "500000" as a number; null when empty. */
function toWhole(value: string): number | null {
  const digits = value.replace(/[^\d]/g, '')
  return digits ? Number(digits) : null
}

/**
 * Admin: give a Dokploy project to a user with a price and period, or edit
 * that. The user and project are fixed once made.
 */
export default function CustomAppDialog({
  app,
  onClose,
  onSaved,
}: {
  /** The one to edit; null makes a new one. */
  app: AdminCustomApp | null
  onClose: () => void
  onSaved: () => void
}) {
  const [users, setUsers] = useState<BroadcastRecipient[]>([])
  const [projectId, setProjectId] = useState(app?.projectId ?? '')
  const [project, setProject] = useState<DokployProjectResources | null>(null)
  const [projectError, setProjectError] = useState<string | null>(null)
  const [picked, setPicked] = useState<Set<string>>(
    new Set(app?.resources.map((item) => item.id)),
  )
  /** Health check links by resource, also of ones not ticked now. */
  const [healthUrls, setHealthUrls] = useState<Record<string, string>>(
    Object.fromEntries(
      (app?.resources ?? []).map((item) => [item.id, item.healthUrl ?? '']),
    ),
  )
  const [name, setName] = useState(app?.name ?? '')
  const [price, setPrice] = useState(app ? String(app.priceIdr) : '')
  const [days, setDays] = useState(String(app?.durationDays ?? 30))
  const [grace, setGrace] = useState('7')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setProject(null)
    setProjectError(null)
    if (!projectId) return
    let cancelled = false
    apiFetch<DokployProjectResources>(`/admin/dokploy/projects/${projectId}`)
      .then((res) => {
        if (cancelled) return
        const found = res.data
        if (!res.success || !found) {
          setProjectError(res.message || 'Could not load the project')
          return
        }
        setProject(found)
        // Keeps the ticks of one being edited, except what Dokploy deleted.
        const live = new Set(found.resources.map((item) => item.id))
        setPicked(
          (current) => new Set([...current].filter((id) => live.has(id))),
        )
        setName((current) => current || found.name)
      })
      .catch(() => {
        if (!cancelled) setProjectError('Unable to reach the server')
      })
    return () => {
      cancelled = true
    }
  }, [projectId])

  const priceIdr = toWhole(price)
  const durationDays = toWhole(days)
  const graceDays = toWhole(grace)
  const ready =
    (app !== null || (users.length === 1 && graceDays !== null)) &&
    project !== null &&
    picked.size > 0 &&
    name.trim() !== '' &&
    priceIdr !== null &&
    durationDays !== null

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!ready) return
    setSaving(true)
    try {
      const body = {
        name: name.trim(),
        priceIdr,
        durationDays,
        resources: project.resources
          .filter((item) => picked.has(item.id))
          .map(({ type, id }) => ({
            type,
            id,
            healthUrl: (healthUrls[id] ?? '').trim() || null,
          })),
      }
      const res = app
        ? await apiFetch<AdminCustomApp>(`/admin/custom-apps/${app.id}`, {
            method: 'PUT',
            body: JSON.stringify(body),
          })
        : await apiFetch<AdminCustomApp>('/admin/custom-apps', {
            method: 'POST',
            body: JSON.stringify({
              ...body,
              userId: users[0].id,
              projectId,
              graceDays,
            }),
          })
      if (!res.success) {
        toast.error(res.message || 'Could not save the custom app')
        return
      }
      toast.success(app ? 'Saved' : 'Custom app added')
      onSaved()
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <form onSubmit={(event) => void save(event)} className="space-y-5">
          <DialogHeader>
            <DialogTitle>
              {app ? 'Edit custom app' : 'New custom app'}
            </DialogTitle>
            <DialogDescription>
              {app
                ? `${app.projectName} · ${app.user?.email ?? 'Deleted user'}`
                : 'Give a Dokploy project to a customer, who pays to keep it on.'}
            </DialogDescription>
          </DialogHeader>

          {app ? null : (
            <>
              <div className="space-y-1.5">
                <p className="text-sm font-medium">Customer</p>
                <UserMultiSelect single value={users} onChange={setUsers} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="custom-app-project">Dokploy project</Label>
                <DokployProjectCombobox
                  id="custom-app-project"
                  value={projectId}
                  onChange={setProjectId}
                />
              </div>
            </>
          )}

          {projectId ? (
            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium">
                What the customer controls
              </legend>
              <p className={HINT}>
                Ticked ones are turned off when unpaid. Leave databases unticked
                to keep them on. A health check link is checked by Uptime Kuma
                every 5 minutes, and the customer sees the uptime.
              </p>
              {projectError ? (
                <p className="text-sm text-[var(--destructive)]">
                  {projectError}
                </p>
              ) : !project ? (
                <p className="flex items-center gap-2 text-sm text-[var(--muted)]">
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                  Loading resources…
                </p>
              ) : project.resources.length === 0 ? (
                <p className="text-sm text-[var(--muted)]">
                  This project is empty. Add resources in Dokploy first.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
                  {project.resources.map((item) => (
                    <li key={item.id}>
                      <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm">
                        <Checkbox
                          checked={picked.has(item.id)}
                          onCheckedChange={(checked) => {
                            const next = new Set(picked)
                            if (checked === true) next.add(item.id)
                            else next.delete(item.id)
                            setPicked(next)
                          }}
                        />
                        <span className="min-w-0 flex-1 truncate">
                          {item.name}
                        </span>
                        <span className={`shrink-0 ${HINT}`}>
                          {item.type} · {item.environment} ·{' '}
                          {RESOURCE_STATE_LABELS[item.state]}
                        </span>
                      </label>
                      {picked.has(item.id) ? (
                        <div className="pr-3 pb-3 pl-10">
                          <Input
                            type="url"
                            aria-label={`Health check link for ${item.name}`}
                            placeholder="Health check link (optional), https://…"
                            value={healthUrls[item.id] ?? ''}
                            onChange={(event) =>
                              setHealthUrls({
                                ...healthUrls,
                                [item.id]: event.target.value,
                              })
                            }
                          />
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </fieldset>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="custom-app-name">Name</Label>
            <Input
              id="custom-app-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <p className={HINT}>On the customer's dashboard and invoices.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="custom-app-price">Price (Rp)</Label>
              <Input
                id="custom-app-price"
                inputMode="numeric"
                placeholder="500000"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
              />
              {priceIdr !== null ? (
                <p className={HINT}>{formatIdr(priceIdr)}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="custom-app-days">Days per payment</Label>
              <Input
                id="custom-app-days"
                inputMode="numeric"
                value={days}
                onChange={(event) => setDays(event.target.value)}
              />
            </div>
          </div>

          {app ? null : (
            <div className="space-y-1.5">
              <Label htmlFor="custom-app-grace">Days to first payment</Label>
              <Input
                id="custom-app-grace"
                inputMode="numeric"
                className="sm:w-40"
                value={grace}
                onChange={(event) => setGrace(event.target.value)}
              />
              <p className={HINT}>
                {graceDays === 0
                  ? 'It is turned off within minutes until the customer pays.'
                  : 'Stays on this long without paying, then it is turned off.'}
              </p>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!ready || saving}>
              {saving ? (
                <LoaderCircle className="animate-spin" aria-hidden />
              ) : null}
              {app ? 'Save' : 'Add custom app'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
