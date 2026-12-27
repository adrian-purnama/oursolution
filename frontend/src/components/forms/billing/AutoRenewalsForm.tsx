import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import { AlertCircle, ArrowRight, CreditCard, LoaderCircle } from 'lucide-react'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { Switch } from '#/components/ui/switch'
import { apiFetch } from '#/lib/api'
import { cardExpiry, cardLabel, fetchMyAutoRenewals } from '#/lib/autoRenewal'
import type {
  MyAutoRenewals,
  SavedCard,
  SubscriptionRenewal,
} from '#/lib/autoRenewal'
import { formatMoney } from '#/lib/billing'
import { formatDate, withSlot } from '#/lib/deployment'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/** Select value for "keep the variant I'm on" (Select has no empty value). */
const CURRENT = '__current'

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: MyAutoRenewals }

type Patch = { active?: boolean; variantId?: string | null }

/**
 * Billing: each subscription's next charge, and the saved card it goes to.
 * Users turn renewing on or off, pick the variant the next renewal buys,
 * and change or remove the card.
 */
export default function AutoRenewalsForm() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [busy, setBusy] = useState<string | null>(null)
  const [dialog, setDialog] = useState<'change' | 'remove' | null>(null)
  /** Turning this one on charges the card at once: ask first. */
  const [chargeNow, setChargeNow] = useState<SubscriptionRenewal | null>(null)

  async function load() {
    setState({ status: 'loading' })
    try {
      const res = await fetchMyAutoRenewals()
      if (!res.success || !res.data) {
        setState({
          status: 'error',
          message: res.message || m.renew_load_failed(),
        })
        return
      }
      setState({ status: 'ready', data: res.data })
    } catch {
      setState({ status: 'error', message: m.common_error_network_short() })
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function patch(item: SubscriptionRenewal, body: Patch) {
    setBusy(renewalKey(item))
    try {
      const res = await apiFetch<MyAutoRenewals>(
        withSlot(`/me/auto-renewals/${item.productId}`, item.slot),
        { method: 'PATCH', body: JSON.stringify(body) },
      )
      if (!res.success || !res.data) {
        toast.error(res.message || m.renew_update_failed())
        return
      }
      setState({ status: 'ready', data: res.data })
      setChargeNow(null)
      if (body.active !== undefined) {
        toast.success(body.active ? m.renew_turned_on() : m.renew_turned_off())
      }
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setBusy(null)
    }
  }

  function toggle(item: SubscriptionRenewal, active: boolean) {
    const due = item.chargeAt !== null && isPast(item.chargeAt)
    if (active && due && !item.confirming && item.price) setChargeNow(item)
    else void patch(item, { active })
  }

  async function removeCard() {
    setBusy('card')
    try {
      const res = await apiFetch<MyAutoRenewals>('/me/auto-renewals/card', {
        method: 'DELETE',
      })
      if (!res.success || !res.data) {
        toast.error(res.message || m.renew_card_remove_failed())
        return
      }
      setState({ status: 'ready', data: res.data })
      setDialog(null)
      toast.success(m.renew_card_removed())
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setBusy(null)
    }
  }

  if (state.status === 'loading') {
    return (
      <section className="flex items-center gap-2 py-4 text-sm text-[var(--muted)]">
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        {m.renew_loading()}
      </section>
    )
  }

  if (state.status === 'error') {
    return (
      <section className="flex flex-wrap items-center gap-3 py-4">
        <p className="text-sm text-[var(--muted)]">{state.message}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void load()}
        >
          {m.common_retry()}
        </Button>
      </section>
    )
  }

  const { card } = state.data
  // Time that never ends has nothing to renew.
  const subscriptions = state.data.subscriptions.filter(
    (item) => item.paidUntil !== null || item.renewal?.status === 'active',
  )

  // Nothing to show yet: one line on how to start.
  if (!card && subscriptions.length === 0) {
    return (
      <section className="rounded-xl border border-dashed border-[var(--line)] px-4 py-3 text-sm text-[var(--muted)]">
        {m.renew_none()}
      </section>
    )
  }

  const payable = subscriptions.filter((item) => item.price)

  return (
    <section aria-labelledby="auto-renew-heading" className="space-y-3">
      <h2 id="auto-renew-heading" className="text-base font-medium">
        {m.renew_title()}
      </h2>

      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-white">
        <CardRow
          card={card}
          subscriptions={subscriptions}
          onChange={payable.length > 0 ? () => setDialog('change') : null}
          onRemove={() => setDialog('remove')}
        />
        {subscriptions.length > 0 ? (
          <ul className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
            {subscriptions.map((item) => (
              <SubscriptionRow
                key={renewalKey(item)}
                item={item}
                hasCard={card !== null}
                busy={busy === renewalKey(item)}
                onToggle={(active) => toggle(item, active)}
                onVariant={(variantId) => void patch(item, { variantId })}
              />
            ))}
          </ul>
        ) : null}
      </div>

      <Dialog
        open={dialog === 'change'}
        onOpenChange={(open) => !open && setDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{m.renew_card_change()}</DialogTitle>
            <DialogDescription>{m.renew_card_change_copy()}</DialogDescription>
          </DialogHeader>
          <ul className="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)]">
            {payable.map((item) => (
              <li key={renewalKey(item)}>
                <Link
                  to="/checkout"
                  search={{
                    productId: item.productId,
                    renew: true,
                    ...buySearch(item),
                  }}
                  className="group flex items-center gap-3 px-4 py-3 text-sm text-[var(--ink)] no-underline hover:bg-[var(--surface)]"
                >
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {renewalName(item)}
                  </span>
                  <span className="shrink-0 text-[var(--muted)] tabular-nums">
                    {priceLabel(item)}
                  </span>
                  <ArrowRight
                    className="size-3.5 shrink-0 text-[var(--muted)]"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialog === 'remove'}
        onOpenChange={(open) => !open && setDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{m.renew_card_remove_title()}</DialogTitle>
            <DialogDescription>{m.renew_card_remove_copy()}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialog(null)}
            >
              {m.common_cancel()}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busy === 'card'}
              onClick={() => void removeCard()}
            >
              {busy === 'card' ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : null}
              {m.renew_card_remove()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={chargeNow !== null}
        onOpenChange={(open) => !open && setChargeNow(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{m.renew_charge_now_title()}</DialogTitle>
            <DialogDescription>
              {chargeNow?.price && chargeNow.paidUntil && card
                ? m.renew_charge_now_copy({
                    name: chargeNow.name,
                    date: formatDate(chargeNow.paidUntil),
                    amount: formatMoney(
                      chargeNow.price.amount,
                      chargeNow.price.currency,
                    ),
                    card: cardLabel(card),
                  })
                : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setChargeNow(null)}
            >
              {m.common_cancel()}
            </Button>
            <Button
              type="button"
              disabled={busy !== null}
              onClick={() =>
                chargeNow && void patch(chargeNow, { active: true })
              }
            >
              {busy !== null ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : null}
              {m.renew_charge_now_confirm()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}

function isPast(iso: string): boolean {
  return new Date(iso).getTime() <= Date.now()
}

/** "Rp 99.000 / 30 days", or empty when it cannot be bought. */
function priceLabel({ price }: SubscriptionRenewal): string {
  if (!price) return ''
  const amount = formatMoney(price.amount, price.currency)
  return price.durationDays
    ? m.renew_price_period({ amount, days: price.durationDays })
    : amount
}

function CardRow({
  card,
  subscriptions,
  onChange,
  onRemove,
}: {
  card: SavedCard | null
  subscriptions: SubscriptionRenewal[]
  /** Null when there is nothing to pay for with a new card. */
  onChange: (() => void) | null
  onRemove: () => void
}) {
  const expiresAt = card?.expiresAt ?? null
  const expiring =
    expiresAt !== null &&
    subscriptions.some(
      (item) =>
        item.renewal?.status === 'active' &&
        item.chargeAt !== null &&
        new Date(item.chargeAt) >= new Date(expiresAt),
    )
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-[var(--surface)] px-4 py-3">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <CreditCard
          className="size-4 shrink-0 text-[var(--muted)]"
          aria-hidden
        />
        <div className="min-w-0">
          <p className="text-sm font-medium tabular-nums">
            {card ? cardLabel(card) : m.renew_no_card()}
          </p>
          {!card ? (
            <p className="text-xs text-[var(--muted)]">
              {m.renew_no_card_hint()}
            </p>
          ) : expiresAt ? (
            <p
              className={cn(
                'text-xs',
                expiring ? 'text-[var(--destructive)]' : 'text-[var(--muted)]',
              )}
            >
              {expiring
                ? m.renew_card_expiring({ date: cardExpiry(expiresAt) })
                : m.renew_card_used({ date: cardExpiry(expiresAt) })}
            </p>
          ) : null}
        </div>
      </div>
      {card ? (
        <div className="-mr-2 flex shrink-0 items-center">
          {onChange ? (
            <Button type="button" variant="ghost" size="sm" onClick={onChange}>
              {m.renew_card_change()}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRemove}
            className="text-[var(--muted)]"
          >
            {m.renew_card_remove()}
          </Button>
        </div>
      ) : null}
    </div>
  )
}

/** One subscription's key: the product, and which website for websites. */
function renewalKey(item: SubscriptionRenewal): string {
  return `${item.productId}:${item.slot}`
}

/** The product's name, and the website's for a website. */
function renewalName(item: SubscriptionRenewal): string {
  return item.site ? `${item.name} · ${item.site.name}` : item.name
}

/** Checkout search for extending this website, if it is one. */
function slotSearch(item: SubscriptionRenewal): { slot?: number } {
  return item.slot ? { slot: item.slot } : {}
}

/** The same, for the periods its price is for. */
function buySearch(item: SubscriptionRenewal): {
  slot?: number
  quantity?: number
} {
  const quantity = item.price?.quantity ?? 1
  return { ...slotSearch(item), ...(quantity > 1 ? { quantity } : {}) }
}

function SubscriptionRow({
  item,
  hasCard,
  busy,
  onToggle,
  onVariant,
}: {
  item: SubscriptionRenewal
  hasCard: boolean
  busy: boolean
  onToggle: (active: boolean) => void
  onVariant: (variantId: string | null) => void
}) {
  const { renewal, productId } = item
  const active = renewal?.status === 'active'
  const switchId = `renew-${renewalKey(item)}`
  const trouble = troubleOf(item)

  return (
    <li className="space-y-3 px-4 py-4">
      <div className="flex items-center justify-between gap-4">
        <label
          htmlFor={switchId}
          className="min-w-0 text-sm font-medium break-words"
        >
          {renewalName(item)}
        </label>
        {active || hasCard ? (
          <div className="flex shrink-0 items-center gap-2">
            {busy ? (
              <LoaderCircle
                className="size-3.5 animate-spin text-[var(--muted)]"
                aria-hidden
              />
            ) : (
              <span className="text-xs text-[var(--muted)]" aria-hidden>
                {active ? m.renew_status_active() : m.renew_status_off()}
              </span>
            )}
            <Switch
              id={switchId}
              checked={active}
              disabled={busy}
              onCheckedChange={onToggle}
              aria-label={m.renew_toggle({ name: item.name })}
            />
          </div>
        ) : item.price ? (
          <Button asChild variant="outline" size="sm" className="shrink-0">
            <Link
              to="/checkout"
              search={{ productId, renew: true, ...buySearch(item) }}
            >
              {m.renew_setup()}
            </Link>
          </Button>
        ) : null}
      </div>

      {item.paidUntil === null ? (
        <p className="text-xs text-[var(--muted)]">{m.renew_no_end()}</p>
      ) : (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
          {active ? (
            <Fact
              label={
                renewal.failures > 0
                  ? m.renew_next_try()
                  : m.renew_next_charge()
              }
            >
              {item.confirming
                ? m.renew_confirming()
                : item.chargeAt && !isPast(item.chargeAt)
                  ? formatDate(item.chargeAt)
                  : m.renew_soon()}
            </Fact>
          ) : null}
          <Fact label={m.renew_paid_until()}>{formatDate(item.paidUntil)}</Fact>
          {item.price ? (
            <Fact label={m.renew_price()}>{priceLabel(item)}</Fact>
          ) : null}
        </dl>
      )}

      {trouble ? (
        <div
          className={cn(
            'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg px-3 py-2 text-sm',
            trouble.stopped
              ? 'bg-red-50 text-red-700'
              : 'bg-amber-50 text-amber-800',
          )}
        >
          <p className="flex min-w-0 flex-1 basis-56 items-start gap-2">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            {trouble.text}
          </p>
          {trouble.pay ? (
            <Button asChild size="sm" className="shrink-0">
              <Link to="/checkout" search={{ productId, ...buySearch(item) }}>
                {m.renew_pay_now()}
              </Link>
            </Button>
          ) : null}
        </div>
      ) : null}

      {item.variants.length > 1 ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {active ? (
            <>
              <label
                htmlFor={`renew-variant-${renewalKey(item)}`}
                className="text-xs text-[var(--muted)]"
              >
                {m.renew_next_variant()}
              </label>
              <Select
                // A variant no longer sold shows as nothing chosen.
                value={renewal.variantId ?? CURRENT}
                disabled={busy}
                onValueChange={(value) =>
                  onVariant(value === CURRENT ? null : value)
                }
              >
                <SelectTrigger
                  id={`renew-variant-${renewalKey(item)}`}
                  className="h-8 w-full sm:w-72"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={CURRENT}>
                    {m.renew_variant_current()}
                  </SelectItem>
                  {item.variants.map((variant) => (
                    <SelectItem key={variant.id} value={variant.id}>
                      {variant.name}
                      {item.price
                        ? ` · ${formatMoney(variant.price, item.price.currency)}`
                        : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          ) : null}
          <Button
            asChild
            variant="ghost"
            size="sm"
            className={active ? 'max-sm:-ml-3' : '-ml-3'}
          >
            <Link to="/checkout" search={{ productId, ...slotSearch(item) }}>
              {m.renew_upgrade_now()}
            </Link>
          </Button>
        </div>
      ) : null}
    </li>
  )
}

function Fact({ label, children }: { label: string; children: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-[var(--muted)]">{label}</dt>
      <dd className="tabular-nums">{children}</dd>
    </div>
  )
}

/** What needs the user's attention, in plain words; null when all is well. */
function troubleOf(
  item: SubscriptionRenewal,
): { text: string; stopped: boolean; pay: boolean } | null {
  const { renewal, price, confirming } = item
  if (!renewal || renewal.status === 'off' || confirming) {
    return renewal?.status === 'off' && renewal.turnedOffBy === 'admin'
      ? { text: m.renew_off_by_admin(), stopped: false, pay: false }
      : null
  }
  const pay = price !== null
  if (renewal.status === 'failed') {
    const text =
      renewal.lastFailureKind === 'product'
        ? m.renew_fail_product()
        : renewal.lastFailureKind === 'ended'
          ? m.renew_fail_ended()
          : m.renew_fail_card()
    return { text, stopped: true, pay }
  }
  if (!price) {
    const gone =
      renewal.variantId !== null &&
      item.variants.length > 1 &&
      item.variants.every((variant) => variant.id !== renewal.variantId)
    return {
      text: gone ? m.renew_unavailable_pick() : m.renew_unavailable(),
      stopped: false,
      pay: false,
    }
  }
  if (renewal.failures > 0 && item.chargeAt) {
    return {
      text: m.renew_fail_retry({ date: formatDate(item.chargeAt) }),
      stopped: false,
      pay,
    }
  }
  return null
}
