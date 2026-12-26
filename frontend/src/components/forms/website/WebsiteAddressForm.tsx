import { useEffect, useId, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import toast from 'react-hot-toast'
import { Check, LoaderCircle, X } from 'lucide-react'
import { Button } from '#/components/ui/button'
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
import { BUSY_STATES } from '#/lib/deployment'
import type { Deployment } from '#/lib/deployment'
import { formatDateTime } from '#/lib/product'
import { hintClassName } from '#/lib/ui-classes'
import { useDebouncedValue } from '#/lib/useDebouncedValue'
import { cn } from '#/lib/utils'
import {
  changeWebsiteAddress,
  checkWebsiteAddress,
  websiteHost,
} from '#/lib/website'
import type { AddressProblem } from '#/lib/website'
import { m } from '#/paraglide/messages'

/** How long after the last key the address is checked. */
const CHECK_DELAY_MS = 500

const PROBLEMS: Record<AddressProblem, () => string> = {
  tooShort: () => m.website_address_too_short(),
  tooLong: () => m.website_address_too_long(),
  invalid: () => m.website_address_invalid(),
  reserved: () => m.website_address_reserved(),
  taken: () => m.website_address_taken(),
}

/** What the server said about one name. */
type Answer = { name: string; ok: boolean; error: string | null }

/**
 * A website's subdomain: the one it has, or another the customer types,
 * checked once they stop typing. Used by the wizard, where it changes
 * freely, by the website's Domains tab, once a day, and by admins, who can
 * skip that wait. Moving a running website asks first.
 */
export default function WebsiteAddressForm({
  apiBase,
  website,
  submitLabel,
  admin = false,
  rowNote,
  renderSubmit,
  onSaved,
  onUnchanged,
}: {
  /** "/me/deployments", or "/admin/users/:id/deployments". */
  apiBase: string
  website: Deployment
  submitLabel: string
  admin?: boolean
  /** Shown as one line saying this, until they press Change. */
  rowNote?: string
  /** Puts the button in the page's own row; the form is then full width. */
  renderSubmit?: (button: ReactNode) => ReactNode
  onSaved: (website: Deployment) => void
  /** Submitting the address it already has; without it that is disabled. */
  onUnchanged?: () => void
}) {
  const id = useId()
  const { site, slot, state } = website
  const productId = website.product.id
  const current = site?.address ?? ''
  const [typed, setTyped] = useState(current)
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)
  const now = useNow(site?.nextAddressChangeAt ?? null)

  const name = typed.trim().toLowerCase()
  const settled = useDebouncedValue(name, CHECK_DELAY_MS)
  const changed = name !== current

  // The website moved, here or in another tab: show where it is.
  useEffect(() => setTyped(current), [current])

  useEffect(() => {
    if (!settled || settled === current) return
    let stale = false
    void checkWebsiteAddress(apiBase, productId, slot, settled)
      .then((response) => {
        if (stale) return
        const data = response.success ? response.data : null
        setAnswer({
          name: settled,
          ok: data?.available ?? false,
          error: data
            ? data.problem && PROBLEMS[data.problem]()
            : response.message || m.website_address_check_failed(),
        })
      })
      .catch(() => {
        if (stale) return
        setAnswer({
          name: settled,
          ok: false,
          error: m.common_error_network_short(),
        })
      })
    return () => {
      stale = true
    }
  }, [apiBase, productId, slot, settled, current])

  if (!site) return null

  const host = (address: string) => websiteHost(site, address)
  const nextChange = site.nextAddressChangeAt
  const waitMs = nextChange ? Date.parse(nextChange) - now : 0
  const waiting = waitMs > 0
  const busy = BUSY_STATES.includes(state)
  const live = state === 'running'
  const locked = !site.canChooseAddress || busy || (waiting && !admin)
  // An answer about an earlier name says nothing about this one.
  const known = answer?.name === name ? answer : null
  const checking = changed && name !== '' && known === null
  const ready = changed ? known?.ok === true : onUnchanged !== undefined

  async function save() {
    setConfirming(false)
    setSaving(true)
    try {
      const response = await changeWebsiteAddress(
        apiBase,
        productId,
        slot,
        name,
      )
      if (!response.success || !response.data) {
        toast.error(response.message || m.website_address_failed())
        // Taken since it was checked, say: ask again on the next key.
        setAnswer({
          name,
          ok: false,
          error: response.message || m.website_address_failed(),
        })
        return
      }
      toast.success(
        live ? m.website_address_moving() : m.website_address_saved(),
      )
      setAnswer(null)
      setEditing(false)
      onSaved(response.data)
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setSaving(false)
    }
  }

  const button = (
    <Button type="submit" disabled={!ready || saving}>
      {saving ? (
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
      ) : null}
      {submitLabel}
    </Button>
  )

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!ready || saving) return
    if (!changed) onUnchanged?.()
    else if (live) setConfirming(true)
    else void save()
  }

  if (rowNote !== undefined && !editing) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <p className="font-medium break-all">{host(current)}</p>
          <p className={`text-sm ${hintClassName}`}>{rowNote}</p>
          {site.canChooseAddress && waiting && nextChange ? (
            <p className={`text-sm ${hintClassName}`}>
              {m.website_address_wait({
                time: formatWait(waitMs),
                date: formatDateTime(nextChange),
              })}
            </p>
          ) : null}
        </div>
        {site.canChooseAddress && !waiting ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            aria-label={m.website_address_change()}
            onClick={() => setEditing(true)}
          >
            {m.website_address_edit()}
          </Button>
        ) : null}
      </div>
    )
  }

  return (
    <form
      className={cn('space-y-4', !renderSubmit && 'max-w-md')}
      onSubmit={submit}
    >
      <div className="space-y-1.5">
        <Label htmlFor={id}>{m.website_address_label()}</Label>
        <div className="flex items-stretch overflow-hidden rounded-md border border-input bg-white shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 has-aria-invalid:border-destructive">
          <Input
            id={id}
            className="h-10 rounded-none border-0 shadow-none focus-visible:ring-0"
            value={typed}
            disabled={locked || saving}
            autoFocus={editing}
            maxLength={60}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={changed && known?.ok === false}
            aria-describedby={`${id}-status`}
            onChange={(event) => setTyped(event.target.value)}
          />
          {site.domain ? (
            <span
              className={`flex shrink-0 items-center border-l border-input px-3 text-sm ${hintClassName}`}
            >
              .{site.domain}
            </span>
          ) : null}
        </div>
        <p
          id={`${id}-status`}
          aria-live="polite"
          className="flex min-h-5 items-start gap-1.5 text-sm empty:hidden"
        >
          {!changed ? (
            editing ? null : (
              <span className={`min-w-0 break-words ${hintClassName}`}>
                {site.draft
                  ? m.website_address_opens({ host: host(current) })
                  : m.website_address_current()}
              </span>
            )
          ) : checking ? (
            <span className={`flex items-center gap-1.5 ${hintClassName}`}>
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
              {m.website_address_checking()}
            </span>
          ) : known?.ok ? (
            <span className="flex min-w-0 items-start gap-1.5 text-emerald-700">
              <Check className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span className="min-w-0 break-all">
                {m.website_address_available({ host: host(name) })}
              </span>
            </span>
          ) : (
            <span className="flex items-start gap-1.5 text-[var(--destructive)]">
              <X className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {known?.error ?? m.website_address_too_short()}
            </span>
          )}
        </p>
        {!locked && name !== site.defaultAddress ? (
          <button
            type="button"
            className="text-sm text-[var(--ink)] underline underline-offset-2"
            onClick={() => setTyped(site.defaultAddress)}
          >
            {m.website_address_default({ address: site.defaultAddress })}
          </button>
        ) : null}
      </div>

      {site.draft || !site.canChooseAddress ? null : (
        <div className={`space-y-1 text-sm ${hintClassName}`}>
          <p>
            {busy
              ? m.website_address_busy()
              : waiting && nextChange
                ? (admin
                    ? m.website_address_wait_admin
                    : m.website_address_wait)({
                    time: formatWait(waitMs),
                    date: formatDateTime(nextChange),
                  })
                : m.website_address_once()}
          </p>
          {!live && !busy && !locked ? <p>{m.website_address_off()}</p> : null}
        </div>
      )}

      {editing ? (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => {
              setTyped(current)
              setEditing(false)
            }}
          >
            {m.common_cancel()}
          </Button>
          {button}
        </div>
      ) : locked && !onUnchanged ? null : (
        (renderSubmit?.(button) ?? button)
      )}

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="break-all">
              {m.website_address_confirm_title({ host: host(name) })}
            </DialogTitle>
            <DialogDescription>
              {m.website_address_confirm_body({ old: host(current) })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirming(false)}
            >
              {m.common_cancel()}
            </Button>
            <Button type="button" onClick={() => void save()}>
              {m.website_address_change()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  )
}

/** The time, kept fresh until `until` has passed. */
function useNow(until: string | null): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    setNow(Date.now())
    if (!until || Date.parse(until) <= Date.now()) return
    const timer = window.setInterval(() => {
      setNow(Date.now())
      if (Date.parse(until) <= Date.now()) window.clearInterval(timer)
    }, 15_000)
    return () => window.clearInterval(timer)
  }, [until])
  return now
}

/** "23 h 41 min", rounded up so it never says 0. */
function formatWait(ms: number): string {
  const total = Math.max(1, Math.ceil(ms / 60_000))
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  return hours > 0
    ? m.website_address_hours({ hours, minutes })
    : m.website_address_minutes({ minutes })
}
