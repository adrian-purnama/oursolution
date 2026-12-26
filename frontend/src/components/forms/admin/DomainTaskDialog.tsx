import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import { Copy, ExternalLink, LoaderCircle, Pencil } from 'lucide-react'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { apiFetch } from '#/lib/api'
import { formatIdr } from '#/lib/billing'
import { DOMAINS_PATH, formatDay, yearsText } from '#/lib/domain'
import type { AdminDomain, DomainTask } from '#/lib/domain'
import { hintClassName } from '#/lib/ui-classes'

const HOSTINGER_URL = 'https://hpanel.hostinger.com/domains'

/** "2027-12-25", so many years after `from`. */
function yearsAfter(from: Date, years: number): string {
  const date = new Date(from)
  date.setUTCFullYear(date.getUTCFullYear() + years)
  return date.toISOString().slice(0, 10)
}

function CopyRow({ label, value }: { label: string; value: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(`${label} copied`)
    } catch {
      toast.error('Could not copy. Select the text instead')
    }
  }

  return (
    <div className="flex items-center gap-2 py-1">
      <dt className={`w-28 shrink-0 text-sm ${hintClassName}`}>{label}</dt>
      <dd className="min-w-0 flex-1 text-sm break-words">{value}</dd>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Copy ${label.toLowerCase()}`}
        onClick={() => void copy()}
      >
        <Copy aria-hidden />
      </Button>
    </div>
  )
}

function OwnerDetails({ domain }: { domain: AdminDomain }) {
  const { owner } = domain
  if (!owner) return null
  return (
    <dl>
      <CopyRow label="Full name" value={owner.fullName} />
      <CopyRow label="Email" value={owner.email} />
      <CopyRow label="Phone" value={owner.phone} />
      <CopyRow label="Address" value={owner.address} />
      <CopyRow label="City" value={owner.city} />
      <CopyRow label="Province" value={owner.province} />
      <CopyRow label="Postal code" value={owner.postalCode} />
      <CopyRow label="Country" value={owner.country} />
    </dl>
  )
}

const DESCRIPTIONS = {
  buy: (years) =>
    `Buy it for ${years} in Hostinger with this customer as the registered owner, then enter what it says there.`,
  connect: () =>
    'In Hostinger, change its nameservers to these two. Then press Activate: the rest happens by itself.',
  wait: () =>
    'Nothing to do. The website moves once the domain opens, and the customer is told.',
  renew: (years) =>
    `The customer paid for another ${years}. Renew it in Hostinger, then enter the new expiry date.`,
} satisfies Record<DomainTask, (years: string) => string>

/** One domain: what to do for it now, and its details. */
export default function DomainTaskDialog({
  domain,
  onChanged,
  onClose,
}: {
  domain: AdminDomain
  onChanged: (next: AdminDomain) => void
  onClose: () => void
}) {
  const { task } = domain
  const renewing = task === 'renew' || domain.status === 'expired'
  // Paid for now: the renewal's, else what it was bought for.
  const years = renewing ? (domain.renewal?.years ?? 1) : domain.years
  const held = domain.status !== 'expired' && domain.status !== 'cancelled'
  const [expiry, setExpiry] = useState(
    renewing && domain.expiresAt
      ? yearsAfter(new Date(domain.expiresAt), years)
      : (domain.expiresAt?.slice(0, 10) ?? yearsAfter(new Date(), years)),
  )
  const [cost, setCost] = useState(
    String(
      (renewing || domain.costIdr === null
        ? domain.expectedCostIdr
        : domain.costIdr) ?? '',
    ),
  )
  const [busy, setBusy] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  /** The other name being typed; null while that form is closed. */
  const [newName, setNewName] = useState<string | null>(null)
  // Active, connecting: only to correct what was entered.
  const [editing, setEditing] = useState(false)
  const showForm =
    task === 'buy' || task === 'renew' || domain.status === 'expired' || editing

  async function send(path: string, options: RequestInit, done: string) {
    setBusy(true)
    try {
      const response = await apiFetch<AdminDomain>(
        `${DOMAINS_PATH}/${domain.id}/${path}`,
        options,
      )
      if (!response.success || !response.data) {
        toast.error(response.message || 'That did not work')
        return
      }
      toast.success(done)
      setNewName(null)
      onChanged(response.data)
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setBusy(false)
    }
  }

  function handleSave(event: FormEvent) {
    event.preventDefault()
    const costIdr = Number(cost)
    if (!cost.trim() || !Number.isInteger(costIdr) || costIdr < 0) {
      toast.error('Enter what it cost, in whole rupiah')
      return
    }
    const body = JSON.stringify({ expiresAt: expiry, costIdr })
    void (renewing
      ? send('renewed', { method: 'POST', body }, 'Renewal saved')
      : send(
          'purchase',
          { method: 'PUT', body },
          task === 'buy' ? 'Saved. Next: connect it' : 'Saved',
        ))
  }

  const facts: [string, string | null][] = [
    [
      'Selling price',
      domain.priceIdr
        ? `${formatIdr(domain.priceIdr)} for ${yearsText(domain.years)}`
        : null,
    ],
    ['Cost', domain.costIdr === null ? null : formatIdr(domain.costIdr)],
    ['Supplier', domain.supplier],
    ['Paid', domain.paidAt && formatDay(domain.paidAt)],
    ['Bought', domain.purchasedAt && formatDay(domain.purchasedAt)],
    ['Expires', domain.expiresAt && formatDay(domain.expiresAt)],
  ]

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] grid-cols-1 overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="break-all">
            {task === 'buy'
              ? `Buy ${domain.name}`
              : task === 'connect'
                ? `Connect ${domain.name}`
                : task === 'renew'
                  ? `Renew ${domain.name}`
                  : domain.name}
          </DialogTitle>
          <DialogDescription>
            {task
              ? DESCRIPTIONS[task](yearsText(years))
              : domain.status === 'expired'
                ? 'It expired and the website is on its free address. If you renewed it after all, enter the new expiry date.'
                : 'For '}
            {task || domain.status === 'expired' ? null : domain.customer.email}
          </DialogDescription>
        </DialogHeader>

        {domain.problem ? (
          <p
            className="rounded-lg bg-amber-50 px-3 py-2 text-sm break-words text-amber-900"
            aria-live="polite"
          >
            {domain.problem}
          </p>
        ) : null}

        {task === 'buy' || task === 'connect' || task === 'renew' ? (
          <div className="flex flex-wrap gap-2">
            <Button
              asChild
              variant="outline"
              className="max-sm:flex-1 max-sm:px-2 max-sm:[&_svg]:hidden"
            >
              <a href={HOSTINGER_URL} target="_blank" rel="noreferrer">
                <ExternalLink aria-hidden />
                Open Hostinger
              </a>
            </Button>
            {task === 'buy' && newName === null ? (
              <Button
                type="button"
                variant="outline"
                className="max-sm:flex-1 max-sm:px-2 max-sm:[&_svg]:hidden"
                onClick={() => setNewName(domain.name)}
              >
                <Pencil aria-hidden />
                Change name
              </Button>
            ) : null}
          </div>
        ) : null}

        {task === 'buy' && newName !== null ? (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              void send(
                'name',
                { method: 'PUT', body: JSON.stringify({ name: newName }) },
                'Name changed',
              )
            }}
            className="space-y-3 rounded-lg border border-[var(--line)] p-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="domain-name">Domain</Label>
              <Input
                id="domain-name"
                required
                autoFocus
                autoComplete="off"
                spellCheck={false}
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
              />
              <p className={`text-xs ${hintClassName}`}>
                For a typing mistake, or a domain you already own. The website
                will open there. The customer is not told and the invoice keeps
                the old name, so agree it with them first.
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setNewName(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                Save name
              </Button>
            </div>
          </form>
        ) : null}

        {task === 'buy' ? <OwnerDetails domain={domain} /> : null}

        {task === 'connect' ? (
          <>
            {domain.nameservers.length > 0 ? (
              <dl>
                {domain.nameservers.map((nameserver, index) => (
                  <CopyRow
                    key={nameserver}
                    label={`Nameserver ${index + 1}`}
                    value={nameserver}
                  />
                ))}
              </dl>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {domain.nameservers.length > 0 ? (
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void send('activate', { method: 'POST' }, 'Activating')
                  }
                >
                  {busy ? (
                    <LoaderCircle className="animate-spin" aria-hidden />
                  ) : null}
                  Activate
                </Button>
              ) : (
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void send(
                      'cloudflare',
                      { method: 'POST' },
                      'Asked Cloudflare again',
                    )
                  }
                >
                  Try again
                </Button>
              )}
            </div>
          </>
        ) : null}

        {showForm ? (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="domain-expiry">
                  {renewing ? 'New expiry date' : 'Expiry date'}
                </Label>
                <Input
                  id="domain-expiry"
                  type="date"
                  required
                  value={expiry}
                  onChange={(event) => setExpiry(event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="domain-cost">What it cost (Rp)</Label>
                <Input
                  id="domain-cost"
                  inputMode="numeric"
                  required
                  value={cost}
                  onChange={(event) =>
                    setCost(event.target.value.replace(/\D/g, ''))
                  }
                />
                {domain.expectedCostIdr !== null && (task || renewing) ? (
                  <p className={`text-xs ${hintClassName}`}>
                    Hostinger said {formatIdr(domain.expectedCostIdr)}
                  </p>
                ) : null}
              </div>
            </div>
            {/* While cancelling, only that question's own buttons show. */}
            {cancelling ? null : (
              <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--line)] pt-4">
                {task === 'buy' ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => setCancelling(true)}
                  >
                    It can&apos;t be bought
                  </Button>
                ) : null}
                <Button type="submit" disabled={busy}>
                  {task === 'buy'
                    ? 'I bought it'
                    : renewing
                      ? 'I renewed it'
                      : 'Save'}
                </Button>
              </div>
            )}
          </form>
        ) : null}

        {task !== 'buy' ? (
          <details className="group" open={task === null}>
            <summary className="cursor-pointer text-sm font-medium">
              Details
            </summary>
            <dl className="mt-2 grid grid-cols-[7rem_1fr] gap-x-2 gap-y-1 text-sm">
              {facts.map(([label, value]) =>
                value ? (
                  <div key={label} className="contents">
                    <dt className={hintClassName}>{label}</dt>
                    <dd className="tabular-nums">{value}</dd>
                  </div>
                ) : null,
              )}
              <dt className={hintClassName}>Customer</dt>
              <dd className="min-w-0 break-words">
                <Link
                  to="/admin/users/$userId"
                  params={{ userId: domain.customer.id }}
                  className="underline underline-offset-2"
                >
                  {domain.customer.email}
                </Link>
              </dd>
            </dl>
            <p className="mt-3 text-sm font-medium">Registered owner</p>
            <OwnerDetails domain={domain} />
          </details>
        ) : null}

        {held && !showForm ? (
          <Button
            type="button"
            variant="outline"
            className="w-fit"
            onClick={() => setEditing(true)}
          >
            Correct the date or cost
          </Button>
        ) : null}

        {task === 'buy' && cancelling ? (
          <div className="space-y-3 border-t border-[var(--line)] pt-4">
            <p className="text-sm">
              The customer is told it could not be registered and will be
              refunded. Refund the payment yourself: it is marked for review
              under Payments.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setCancelling(false)}
              >
                Keep it
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={busy}
                onClick={() =>
                  void send('cancel', { method: 'POST' }, 'Order cancelled')
                }
              >
                Cancel the order
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
