import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import {
  AlertCircle,
  ChevronDown,
  Globe,
  LoaderCircle,
  Mail,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
} from 'lucide-react'
import ProductImage from '#/components/forms/product/ProductImage'
import { Button } from '#/components/ui/button'
import { Checkbox } from '#/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { Switch } from '#/components/ui/switch'
import { useAuth } from '#/context/authContext'
import { apiFetch } from '#/lib/api'
import type { ApiResponse } from '#/lib/api'
import { cardLabel, fetchMyAutoRenewals } from '#/lib/autoRenewal'
import type { SavedCard } from '#/lib/autoRenewal'
import {
  domainLineLabel,
  emailLineLabel,
  emptyQuote,
  formatMoney,
  syncBasket,
} from '#/lib/billing'
import type {
  CheckoutItem,
  CheckoutLine,
  CheckoutQuote,
  CheckoutResult,
  Currency,
  Payment,
  PaymentList,
} from '#/lib/billing'
import { emailApi, storageLabel } from '#/lib/email'
import { formatDateTime, PRODUCT_KIND_LABELS } from '#/lib/product'
import type { CheckoutPlacement, VariantApplyMode } from '#/lib/product'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; quote: CheckoutQuote }

/**
 * The checkout page. Without `productId` it is the user's basket; with it,
 * "Buy now" for that one product, leaving the basket alone.
 */
/** What a line can change besides its quantity. */
type LinePatch = {
  quantity?: number
  variantId?: string
  applyVariant?: VariantApplyMode
  placement?: CheckoutPlacement
}

export default function CheckoutForm({
  productId,
  quantity = 1,
  variantId,
  renew = false,
  slot,
  templateId,
  domainId,
  onRemoved,
  onDomainRemoved,
  onPaymentCreated,
}: {
  productId?: string
  quantity?: number
  /** Buy now: the subscription variant; none extends the user's. */
  variantId?: string
  /** Buy now: start with "renew automatically" ticked. */
  renew?: boolean
  /** Buy now, a website product: which of the user's websites it pays for. */
  slot?: number
  /** Buy now, a website product: a website template bought with it. */
  templateId?: string
  /** Buy now: the domain chosen for a website, with it or alone. */
  domainId?: string
  /** Buy now: a product was taken off, for a page that offered it. */
  onRemoved?: (productId: string) => void
  /** The customer does not want the domain; without it, it only leaves. */
  onDomainRemoved?: () => void
  /**
   * Called with the new invoice instead of opening its page, for a flow
   * that shows the payment itself (the website wizard).
   */
  onPaymentCreated?: (paymentId: string) => void
}) {
  const direct = Boolean(productId || domainId)
  const navigate = useNavigate()
  const { refreshAuth, user } = useAuth()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [busyLine, setBusyLine] = useState<string | null>(null)
  const [paying, setPaying] = useState(false)
  // Buy now keeps its items here instead of in the basket.
  const directItems = useRef<CheckoutItem[]>(itemsToBuy())
  const directDomain = useRef(domainId)
  const domainYears = useRef(1)

  function itemsToBuy(): CheckoutItem[] {
    if (!productId) return []
    // The template first: a paid website may be turned on at once, and it
    // needs its template by then.
    return [
      ...(templateId ? [{ productId: templateId, quantity: 1 }] : []),
      { productId, quantity, variantId, slot },
    ]
  }

  function applyQuote(res: ApiResponse<CheckoutQuote>, fallback: string) {
    if (!res.success || !res.data) {
      toast.error(res.message || fallback)
      return false
    }
    setState({ status: 'ready', quote: res.data })
    if (!direct) syncBasket(res.data)
    return true
  }

  async function priceDirect() {
    return apiFetch<CheckoutQuote>('/me/checkout/quote', {
      method: 'POST',
      body: JSON.stringify({
        items: directItems.current,
        ...(directDomain.current
          ? { domainId: directDomain.current, domainYears: domainYears.current }
          : {}),
      }),
    })
  }

  async function load() {
    setState({ status: 'loading' })
    try {
      const res = direct
        ? await priceDirect()
        : await apiFetch<CheckoutQuote>('/me/basket')
      if (!res.success || !res.data) {
        setState({
          status: 'error',
          message: res.message || m.checkout_load_failed(),
        })
        return
      }
      setState({ status: 'ready', quote: res.data })
      if (!direct) syncBasket(res.data)
    } catch {
      setState({ status: 'error', message: m.common_error_network_short() })
    }
  }

  useEffect(() => {
    directItems.current = itemsToBuy()
    if (directDomain.current !== domainId) domainYears.current = 1
    directDomain.current = domainId
    void load()
  }, [productId, quantity, variantId, slot, templateId, domainId])

  // A new checkout voids the user's earlier unpaid one: say so before paying.
  const [openCheckout, setOpenCheckout] = useState<Payment | null>(null)
  // Subscriptions ticked to renew on the saved card, by product id.
  const [autoRenew, setAutoRenew] = useState<Record<string, boolean>>(
    productId && renew ? { [productId]: true } : {},
  )
  const [savedCard, setSavedCard] = useState<SavedCard | null>(null)
  const [useSavedCard, setUseSavedCard] = useState(false)
  useEffect(() => {
    let active = true
    void fetchMyAutoRenewals()
      .then((res) => {
        if (active && res.success && res.data) setSavedCard(res.data.card)
      })
      .catch(() => undefined)
    void apiFetch<PaymentList>('/me/payments?status=unpaid&pageSize=20')
      .then((res) => {
        if (!active || !res.success || !res.data) return
        setOpenCheckout(
          res.data.items.find((payment) => payment.source !== 'admin') ?? null,
        )
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  async function updateLine(line: CheckoutLine, patch: LinePatch) {
    const id = line.product.id
    setBusyLine(id)
    try {
      if (direct) {
        directItems.current = directItems.current.map((item) =>
          item.productId === id ? { ...item, ...patch } : item,
        )
        applyQuote(await priceDirect(), m.checkout_update_failed())
      } else {
        applyQuote(
          await apiFetch<CheckoutQuote>(`/me/basket/items/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(patch),
          }),
          m.checkout_update_failed(),
        )
      }
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setBusyLine(null)
    }
  }

  /** After the domain changed or something was taken off; `id` shows as busy meanwhile. */
  async function repriceDirect(id: string): Promise<boolean> {
    if (directItems.current.length === 0 && !directDomain.current) {
      setState((current) =>
        current.status === 'ready'
          ? { status: 'ready', quote: emptyQuote(current.quote) }
          : current,
      )
      return true
    }
    setBusyLine(id)
    try {
      return applyQuote(await priceDirect(), m.checkout_update_failed())
    } catch {
      toast.error(m.common_error_network_short())
      return false
    } finally {
      setBusyLine(null)
    }
  }

  async function changeYears(id: string, years: number) {
    const before = domainYears.current
    domainYears.current = years
    // Not priced: what is shown stays what is bought.
    if (!(await repriceDirect(id))) domainYears.current = before
  }

  async function removeDomain(id: string) {
    directDomain.current = undefined
    onDomainRemoved?.()
    await repriceDirect(id)
  }

  /** Email comes with the domain by itself, so it is dropped for real. */
  async function removeEmail({
    id,
    productId: website,
    slot: number,
  }: NonNullable<CheckoutQuote['email']>) {
    setBusyLine(id)
    try {
      const response = await emailApi(website, number)('', 'DELETE')
      if (!response.success) {
        toast.error(response.message || m.email_remove_failed())
      }
    } catch {
      toast.error(m.common_error_network_short())
    }
    await repriceDirect(id)
  }

  async function remove(line: CheckoutLine) {
    const id = line.product.id
    if (direct) {
      directItems.current = directItems.current.filter(
        (item) => item.productId !== id,
      )
      onRemoved?.(id)
      await repriceDirect(id)
      return
    }
    setBusyLine(id)
    try {
      applyQuote(
        await apiFetch<CheckoutQuote>(`/me/basket/items/${id}`, {
          method: 'DELETE',
        }),
        m.checkout_remove_failed(),
      )
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setBusyLine(null)
    }
  }

  async function pay(quote: CheckoutQuote) {
    setPaying(true)
    try {
      const res = await apiFetch<CheckoutResult>('/me/checkout', {
        method: 'POST',
        body: JSON.stringify({
          items: quote.lines.map((line) => ({
            productId: line.product.id,
            quantity: line.quantity,
            ...(line.site ? { slot: line.site.slot } : {}),
            ...(line.variant
              ? {
                  variantId: line.variant.id,
                  applyVariant: line.applyVariant ?? 'auto',
                  placement: line.placement ?? 'after',
                }
              : {}),
            ...(line.product.kind === 'subscription' &&
            autoRenew[line.product.id]
              ? { autoRenew: true }
              : {}),
          })),
          ...(quote.domain
            ? { domainId: quote.domain.id, domainYears: quote.domain.years }
            : {}),
          ...(quote.email ? { emailId: quote.email.id } : {}),
          fromBasket: !direct,
          ...(savedCard && useSavedCard ? { payWithSavedCard: true } : {}),
        }),
      })
      if (!res.success || !res.data) {
        toast.error(res.message || m.checkout_failed())
        // Prices or availability may have changed: show the fresh state.
        void load()
        return
      }
      if (!direct) syncBasket(emptyQuote(quote))
      if (res.data.status === 'paid') {
        toast.success(m.checkout_paid())
        await refreshAuth()
      }
      if (onPaymentCreated) {
        onPaymentCreated(res.data.paymentId)
        return
      }
      // The invoice page shows the payment form (Midtrans) and
      // waits for it.
      void navigate({
        to: '/billing/$paymentId',
        params: { paymentId: res.data.paymentId },
      })
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setPaying(false)
    }
  }

  if (state.status === 'loading') {
    return (
      <div className="flex items-center gap-2 py-16 text-sm text-[var(--muted)]">
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        {m.checkout_loading()}
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="flex flex-col items-start gap-3 py-12">
        <p className="text-sm text-[var(--muted)]">{state.message}</p>
        <Button type="button" variant="outline" onClick={() => void load()}>
          {m.common_retry()}
        </Button>
      </div>
    )
  }

  const { quote } = state
  const { domain, email } = quote

  if (quote.lines.length === 0 && !domain) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--line)] px-6 py-14 text-center">
        <ShoppingCart
          className="mx-auto mb-3 size-6 text-[var(--muted)]"
          aria-hidden
        />
        <p className="text-sm font-medium text-[var(--ink)]">
          {direct ? m.checkout_nothing() : m.checkout_empty()}
        </p>
        <p className="mt-1 text-sm text-[var(--muted)]">{m.checkout_pick()}</p>
        <Button asChild variant="outline" className="mt-5">
          <Link to="/pricing">{m.common_browse_shop()}</Link>
        </Button>
      </div>
    )
  }

  const blocked =
    quote.lines.some((line) => line.problem) ||
    Boolean(domain?.problem ?? email?.problem)
  const money = (value: number) => formatMoney(value, quote.currency)
  // Dollar prices are an estimate: Midtrans charges their rupiah worth.
  const charge = quote.charge
  const approx = charge ? '≈ ' : ''
  const payingSaved = savedCard !== null && useSavedCard
  // Saving a card for renewals limits the payment to cards.
  const savesCard =
    !payingSaved &&
    quote.lines.some(
      (line) =>
        line.product.kind === 'subscription' && autoRenew[line.product.id],
    )

  return (
    <div className="@container">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 @4xl:grid-cols-[minmax(0,1fr)_20rem] @4xl:gap-10">
        <section aria-label={m.checkout_products()} className="min-w-0">
          {/* In a flow of its own (the wizard) the basket is beside the point. */}
          {direct && !onPaymentCreated ? (
            <p className="mb-4 text-sm text-[var(--muted)]">
              {m.checkout_buying_now()}{' '}
              <Link to="/checkout" className="text-[var(--ink)] underline">
                {m.checkout_go_basket()}
              </Link>
            </p>
          ) : null}
          <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {quote.lines.map((line) => (
              <CheckoutLineRow
                key={line.product.id}
                line={line}
                subscribed={
                  user?.products.some((item) => item.id === line.product.id) ??
                  false
                }
                currency={quote.currency}
                busy={busyLine === line.product.id || paying}
                autoRenew={autoRenew[line.product.id] ?? false}
                onAutoRenew={(on) =>
                  setAutoRenew((current) => ({
                    ...current,
                    [line.product.id]: on,
                  }))
                }
                onChange={(patch) => void updateLine(line, patch)}
                onRemove={() => void remove(line)}
              />
            ))}
            {domain ? (
              <DomainRow
                domain={domain}
                currency={quote.currency}
                busy={busyLine !== null || paying}
                onYears={(years) => void changeYears(domain.id, years)}
                onRemove={() => void removeDomain(domain.id)}
              />
            ) : null}
            {email ? (
              <EmailRow
                email={email}
                currency={quote.currency}
                busy={busyLine !== null || paying}
                onRemove={() => void removeEmail(email)}
              />
            ) : null}
          </ul>
        </section>

        <aside className="h-fit min-w-0 rounded-xl border border-[var(--line)] bg-white p-5 @4xl:sticky @4xl:top-20">
          <h2 className="text-sm font-semibold text-[var(--ink)]">
            {m.checkout_summary()}
          </h2>
          <dl className="mt-4 space-y-2 text-sm">
            {quote.lines.map((line) => (
              <div key={line.product.id} className="flex justify-between gap-3">
                <dt className="min-w-0 text-[var(--muted)]">
                  {line.product.name}
                  {line.variants.length > 1 && line.variant
                    ? ` (${line.variant.name})`
                    : ''}
                  {line.quantity > 1 ? ` × ${line.quantity}` : ''}
                </dt>
                <dd className="shrink-0 tabular-nums">{money(line.amount)}</dd>
              </div>
            ))}
            {domain ? (
              <div className="flex justify-between gap-3">
                <dt className="min-w-0 truncate text-[var(--muted)]">
                  {domain.name}
                  {domain.years > 1 ? ` × ${domain.years}` : ''}
                </dt>
                <dd className="shrink-0 tabular-nums">
                  {money(domain.amount)}
                </dd>
              </div>
            ) : null}
            {email ? (
              <div className="flex justify-between gap-3">
                <dt className="min-w-0 truncate text-[var(--muted)]">
                  {emailLineLabel(email.months)}
                </dt>
                <dd className="shrink-0 tabular-nums">{money(email.amount)}</dd>
              </div>
            ) : null}
          </dl>
          <div className="mt-4 flex items-baseline justify-between border-t border-[var(--line)] pt-4">
            <span className="text-sm font-medium">{m.common_total()}</span>
            <span className="font-display text-2xl tabular-nums">
              {approx}
              {money(quote.total)}
            </span>
          </div>
          {charge ? (
            <div className="mt-1.5 flex items-baseline justify-between gap-3 text-sm text-[var(--muted)]">
              <span>{m.checkout_you_pay()}</span>
              <span className="tabular-nums">
                {formatMoney(charge.total, 'IDR')}
              </span>
            </div>
          ) : null}
          {savedCard ? (
            <label className="mt-4 flex items-center gap-2 text-sm">
              <Checkbox
                checked={useSavedCard}
                disabled={paying}
                onCheckedChange={(value) => setUseSavedCard(value === true)}
              />
              {m.checkout_pay_saved_card({ card: cardLabel(savedCard) })}
            </label>
          ) : null}
          <Button
            type="button"
            size="lg"
            className="mt-5 w-full"
            disabled={!quote.canCheckout || paying || busyLine !== null}
            onClick={() => void pay(quote)}
          >
            {paying ? (
              <>
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
                {m.checkout_starting()}
              </>
            ) : (
              m.invoice_pay_amount({
                amount: charge
                  ? formatMoney(charge.total, 'IDR')
                  : money(quote.total),
              })
            )}
          </Button>
          <p className="mt-3 text-xs text-[var(--muted)]">
            {blocked
              ? m.checkout_blocked()
              : payingSaved
                ? m.checkout_methods_saved_card()
                : savesCard
                  ? m.checkout_methods_save_card()
                  : quote.currency === 'USD'
                    ? m.checkout_methods_intl()
                    : m.checkout_methods()}
          </p>
          {charge && !blocked ? (
            <Disclosure label={m.checkout_how_converted()} className="mt-1">
              <p className="text-xs leading-relaxed text-[var(--muted)]">
                {m.checkout_you_pay_help({
                  rate: formatMoney(Math.round(charge.usdToIdr), 'IDR'),
                })}
              </p>
            </Disclosure>
          ) : null}
          {openCheckout ? (
            <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              {m.checkout_replace({
                number: openCheckout.invoiceNumber,
                amount: formatMoney(openCheckout.amount, openCheckout.currency),
              })}
            </p>
          ) : null}
        </aside>
      </div>
    </div>
  )
}

/**
 * Lengths to pick from side by side, each one click, with what is off it
 * below the number. `value` may be none of them.
 */
function LengthPicker({
  name,
  legend,
  value,
  options,
  busy,
  onChange,
}: {
  name: string
  legend: string
  value: number
  /** `label` is read out; only the number and the discount are shown. */
  options: { value: number; label: string; discountPercent?: number }[]
  busy: boolean
  onChange: (value: number) => void
}) {
  return (
    <fieldset disabled={busy} className="max-w-sm min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(2.75rem,1fr))] gap-0.5 rounded-lg border border-[var(--line)] p-0.5">
        {options.map((option) => {
          const chosen = option.value === value
          return (
            <label
              key={option.value}
              className={cn(
                'flex min-h-9 cursor-pointer flex-col items-center justify-center rounded-md px-1 py-1 text-sm leading-tight tabular-nums transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--ink)]/30',
                chosen
                  ? 'bg-[var(--ink)] text-white'
                  : 'text-[var(--ink)] hover:bg-[var(--ink)]/5',
                busy && 'cursor-not-allowed opacity-60',
              )}
            >
              <input
                type="radio"
                name={name}
                checked={chosen}
                onChange={() => onChange(option.value)}
                aria-label={
                  option.discountPercent
                    ? `${option.label}, ${m.checkout_plan_off({ percent: option.discountPercent })}`
                    : option.label
                }
                className="sr-only"
              />
              <span aria-hidden>{option.value}</span>
              {option.discountPercent ? (
                <span
                  aria-hidden
                  className={cn(
                    'text-xs font-medium',
                    chosen ? 'text-white/80' : 'text-emerald-700',
                  )}
                >
                  −{option.discountPercent}%
                </span>
              ) : null}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

/** A number from 1 to `max`: one less, one more, or typed. */
function Stepper({
  value,
  max,
  label,
  lessLabel,
  moreLabel,
  busy,
  onChange,
}: {
  value: number
  max: number
  label: string
  lessLabel: string
  moreLabel: string
  busy: boolean
  onChange: (value: number) => void
}) {
  // What is being typed; null while nobody is typing.
  const [draft, setDraft] = useState<string | null>(null)

  function commit() {
    const typed = Number.parseInt(draft ?? '', 10)
    setDraft(null)
    if (Number.isNaN(typed)) return
    const next = Math.min(max, Math.max(1, typed))
    if (next !== value) onChange(next)
  }

  return (
    <div
      className="inline-flex items-center rounded-md border border-[var(--line)] has-[input:focus-visible]:border-[var(--ink)]/40"
      role="group"
      aria-label={label}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={busy || value <= 1}
        onClick={() => onChange(value - 1)}
        aria-label={lessLabel}
      >
        <Minus className="size-3.5" aria-hidden />
      </Button>
      <input
        type="text"
        inputMode="numeric"
        aria-label={label}
        value={draft ?? value}
        disabled={busy}
        onFocus={(event) => event.target.select()}
        onChange={(event) =>
          setDraft(event.target.value.replace(/\D/g, '').slice(0, 2))
        }
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit()
          if (event.key === 'Escape') setDraft(null)
        }}
        className="w-8 bg-transparent text-center text-sm tabular-nums outline-none disabled:opacity-60"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={busy || value >= max}
        onClick={() => onChange(value + 1)}
        aria-label={moreLabel}
      >
        <Plus className="size-3.5" aria-hidden />
      </Button>
    </div>
  )
}

/** Takes a line off, at the end of its price. */
function RemoveButton({
  name,
  busy,
  onRemove,
}: {
  name: string
  busy: boolean
  onRemove: () => void
}) {
  const label = `${m.common_remove()} ${name}`
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      disabled={busy}
      onClick={onRemove}
      aria-label={label}
      title={label}
      className="-mt-1 -mr-2 shrink-0 text-[var(--muted)] hover:text-red-600"
    >
      <Trash2 className="size-4" aria-hidden />
    </Button>
  )
}

/** One setting of a line: its name, and beside it (below, on phones) its control. */
function Setting({
  label,
  htmlFor,
  children,
}: {
  label: string
  /** The control the label belongs to, when it is a single one. */
  htmlFor?: string
  children: ReactNode
}) {
  const className =
    'text-xs text-[var(--muted)] sm:flex sm:min-h-8 sm:self-start sm:items-center sm:text-sm'
  return (
    <div className="grid gap-1.5 sm:grid-cols-[5.5rem_minmax(0,1fr)] sm:gap-4">
      {htmlFor ? (
        <label htmlFor={htmlFor} className={className}>
          {label}
        </label>
      ) : (
        <span className={className}>{label}</span>
      )}
      <div className="flex min-w-0 flex-col justify-center gap-2">
        {children}
      </div>
    </div>
  )
}

/** A domain name, for as many years as its ending can be bought at once. */
function DomainRow({
  domain,
  currency,
  busy,
  onYears,
  onRemove,
}: {
  domain: NonNullable<CheckoutQuote['domain']>
  currency: Currency
  busy: boolean
  onYears: (years: number) => void
  onRemove: () => void
}) {
  const { years, yearOptions } = domain
  return (
    <li className="flex gap-3 py-5 sm:gap-4">
      <span className="flex size-16 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-white sm:size-20">
        <Globe className="size-5 text-[var(--muted)]" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-[var(--muted)]">
              {domainLineLabel(years)}
            </p>
            <p className="font-medium break-all">{domain.name}</p>
            {years > 1 && !domain.problem ? (
              <p className="mt-0.5 text-sm text-[var(--muted)]">
                {m.domain_price_year({
                  price: formatMoney(domain.unitPrice, currency),
                })}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-start gap-1">
            <p className="font-medium tabular-nums">
              {formatMoney(domain.amount, currency)}
            </p>
            <RemoveButton name={domain.name} busy={busy} onRemove={onRemove} />
          </div>
        </div>
        {yearOptions.length > 1 ? (
          <Setting label={m.checkout_years()}>
            <LengthPicker
              name={`years-${domain.id}`}
              legend={m.domain_years_of({ name: domain.name })}
              value={years}
              options={yearOptions.map((option) => ({
                value: option,
                label:
                  option === 1
                    ? m.domain_year_one()
                    : m.domain_years_count({ years: option }),
              }))}
              busy={busy}
              onChange={onYears}
            />
          </Setting>
        ) : null}
        {domain.problem ? (
          <p className="flex items-start gap-1.5 text-sm text-red-600">
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            {domain.problem}
          </p>
        ) : null}
      </div>
    </li>
  )
}

/** Email on the domain above it, for its first month or year. */
function EmailRow({
  email,
  currency,
  busy,
  onRemove,
}: {
  email: NonNullable<CheckoutQuote['email']>
  currency: Currency
  busy: boolean
  onRemove: () => void
}) {
  return (
    <li className="flex gap-3 py-5 sm:gap-4">
      <span className="flex size-16 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-white sm:size-20">
        <Mail className="size-5 text-[var(--muted)]" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-[var(--muted)]">
              {emailLineLabel(email.months)}
            </p>
            <p className="font-medium break-all">{email.name}</p>
          </div>
          <div className="flex shrink-0 items-start gap-1">
            <p className="font-medium tabular-nums">
              {formatMoney(email.amount, currency)}
            </p>
            <RemoveButton name={email.name} busy={busy} onRemove={onRemove} />
          </div>
        </div>
        <p className="text-sm text-[var(--muted)]">
          {storageLabel(email.storageGb)}
        </p>
        {email.problem ? (
          <p className="flex items-start gap-1.5 text-sm text-red-600">
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            {email.problem}
          </p>
        ) : null}
      </div>
    </li>
  )
}

function CheckoutLineRow({
  line,
  currency,
  subscribed,
  busy,
  autoRenew,
  onAutoRenew,
  onChange,
  onRemove,
}: {
  line: CheckoutLine
  currency: Currency
  /** The user has this subscription already. */
  subscribed: boolean
  busy: boolean
  /** Renew it on the saved card once paid. */
  autoRenew: boolean
  onAutoRenew: (on: boolean) => void
  onChange: (patch: LinePatch) => void
  onRemove: () => void
}) {
  const isSubscription = line.product.kind === 'subscription'
  const onQuantity = (quantity: number) => onChange({ quantity })
  const periodsLabel = m.checkout_periods_of({ name: line.product.name })
  const renewId = `renew-${line.product.id}`
  // Several periods are only renewed together while that costs less.
  const renewed = line.discountPercent > 0 ? line.quantity : 1
  const image = (
    <ProductImage
      product={line.product}
      className="size-16 rounded-lg border border-[var(--line)] sm:size-20"
      iconClassName="size-5"
    />
  )

  const periods = (
    <Setting label={m.checkout_periods()}>
      <div className="flex min-h-8 items-center gap-3">
        <Stepper
          value={line.quantity}
          max={line.maxQuantity}
          label={periodsLabel}
          lessLabel={m.checkout_one_less()}
          moreLabel={m.checkout_one_more()}
          busy={busy}
          onChange={onQuantity}
        />
        {line.durationDays !== null ? (
          <span className="text-sm text-[var(--muted)]" aria-live="polite">
            {m.pay_period_single({ days: line.quantity * line.durationDays })}
          </span>
        ) : null}
      </div>
      {line.plans.length > 0 ? (
        <LengthPicker
          name={`periods-${line.product.id}`}
          legend={periodsLabel}
          value={line.quantity}
          options={[
            { value: 1, label: m.checkout_plan_one() },
            ...line.plans.map((plan) => ({
              value: plan.periods,
              label: m.checkout_plan_periods({ periods: plan.periods }),
              discountPercent: plan.discountPercent,
            })),
          ]}
          busy={busy}
          onChange={onQuantity}
        />
      ) : null}
    </Setting>
  )

  return (
    <li className="space-y-4 py-5">
      <div className="flex gap-3 sm:gap-4">
        {line.product.websiteTemplate ? (
          <span className="shrink-0">{image}</span>
        ) : (
          <Link
            to="/products/$productId"
            params={{ productId: line.product.id }}
            tabIndex={-1}
            aria-hidden
            className="shrink-0"
          >
            {image}
          </Link>
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-[var(--muted)]">
                {line.product.websiteTemplate
                  ? m.checkout_template()
                  : PRODUCT_KIND_LABELS[line.product.kind]}
              </p>
              {line.product.websiteTemplate ? (
                <p className="font-medium">{line.product.name}</p>
              ) : (
                <Link
                  to="/products/$productId"
                  params={{ productId: line.product.id }}
                  className="font-medium text-[var(--ink)] no-underline hover:underline"
                >
                  {line.product.name}
                </Link>
              )}
              {line.site ? (
                <p className="mt-0.5 font-mono text-[13px] text-[var(--muted)]">
                  {line.site.name}
                </p>
              ) : null}
              {line.quantity > 1 ? (
                <p className="mt-0.5 text-sm text-[var(--muted)]">
                  {formatMoney(line.unitPrice, currency)}
                  {line.durationDays !== null
                    ? m.checkout_per_days({ days: line.durationDays })
                    : ''}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-start gap-1">
              <div className="text-right tabular-nums">
                <p className="font-medium">
                  {formatMoney(line.amount, currency)}
                </p>
                {line.listPrice > line.unitPrice ? (
                  <>
                    <p className="text-sm text-[var(--muted)] line-through">
                      {formatMoney(line.listPrice * line.quantity, currency)}
                    </p>
                    <p className="text-xs text-emerald-700">
                      {m.checkout_you_save({
                        amount: formatMoney(
                          line.listPrice * line.quantity - line.amount,
                          currency,
                        ),
                      })}
                    </p>
                  </>
                ) : null}
              </div>
              <RemoveButton
                name={line.product.name}
                busy={busy}
                onRemove={onRemove}
              />
            </div>
          </div>

          {isSubscription ? null : (
            <p className="text-xs text-[var(--muted)]">
              {m.checkout_quantity_one()}
            </p>
          )}
        </div>
      </div>

      {isSubscription ? (
        // In line with the name, past the picture; on phones it has the full width.
        <div className="space-y-3 sm:pl-24">
          {line.variants.length > 1 ? (
            <VariantSettings
              line={line}
              currency={currency}
              subscribed={subscribed}
              busy={busy}
              onChange={onChange}
            >
              {periods}
            </VariantSettings>
          ) : (
            periods
          )}
          <Setting label={m.checkout_auto_renew()} htmlFor={renewId}>
            <label className="flex items-center gap-2.5 text-sm">
              <Switch
                id={renewId}
                checked={autoRenew}
                disabled={busy}
                onCheckedChange={onAutoRenew}
              />
              <span className={autoRenew ? undefined : 'text-[var(--muted)]'}>
                {!autoRenew
                  ? m.checkout_auto_renew_off()
                  : m.checkout_auto_renew_on({
                      days: renewed * (line.durationDays ?? 0),
                    })}
              </span>
            </label>
          </Setting>
        </div>
      ) : null}

      {line.problem ? (
        <p className="flex items-start gap-1.5 text-sm text-red-600 sm:pl-24">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {line.problem}
        </p>
      ) : null}
    </li>
  )
}

/** A quiet "More ▾" link that shows extra detail below it when opened. */
function Disclosure({
  label,
  summary,
  className,
  children,
}: {
  label: string
  /** Shown beside the link: what is chosen now. */
  summary?: string
  className?: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className={className}>
      <div
        className={cn(
          'flex flex-wrap items-center gap-x-2',
          summary ? 'text-sm sm:min-h-8' : 'text-xs',
        )}
      >
        {summary ? (
          <span className="text-[var(--muted)]">{summary}</span>
        ) : null}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((value) => !value)}
          className="inline-flex items-center gap-0.5 rounded-sm font-medium text-[var(--ink)] underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-[var(--ink)]/30 focus-visible:outline-none"
        >
          {label}
          <ChevronDown
            className={cn(
              'size-3.5 transition-transform',
              open && 'rotate-180',
            )}
            aria-hidden
          />
        </button>
      </div>
      {open ? (
        <div id={id} className="mt-3">
          {children}
        </div>
      ) : null}
    </div>
  )
}

/** Two options side by side as one segmented control; the chosen one explained below. */
function Segmented<T extends string>({
  name,
  legend,
  value,
  options,
  disabled,
  onChange,
}: {
  name: string
  legend: string
  value: T
  options: { value: T; label: string; hint: string }[]
  disabled: boolean
  onChange: (value: T) => void
}) {
  const chosen = options.find((option) => option.value === value)
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-1.5 text-xs text-[var(--muted)]">{legend}</legend>
      <div className="inline-flex max-w-full rounded-lg border border-[var(--line)] p-0.5">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'cursor-pointer rounded-md px-3 py-1.5 text-center text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--ink)]/30',
              value === option.value
                ? 'bg-[var(--ink)] text-white'
                : 'text-[var(--muted)] hover:text-[var(--ink)]',
              disabled && 'cursor-not-allowed opacity-60',
            )}
          >
            <input
              type="radio"
              name={name}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
      {chosen ? (
        <p className="mt-1.5 text-xs text-[var(--muted)]">{chosen.hint}</p>
      ) : null}
    </fieldset>
  )
}

/**
 * A subscription line's variant and, for a subscriber, when it starts and
 * whether their service restarts on it by itself: shown as one line until
 * opened. `children` go between the two.
 */
function VariantSettings({
  line,
  currency,
  subscribed,
  busy,
  onChange,
  children,
}: {
  line: CheckoutLine
  currency: Currency
  subscribed: boolean
  busy: boolean
  onChange: (patch: LinePatch) => void
  children: ReactNode
}) {
  const id = line.product.id
  const placement = line.placement ?? 'after'
  const applyVariant = line.applyVariant ?? 'auto'

  return (
    <>
      <Setting label={m.checkout_variant()} htmlFor={`variant-${id}`}>
        <Select
          value={line.variant?.id}
          disabled={busy}
          onValueChange={(variantId) => onChange({ variantId })}
        >
          <SelectTrigger id={`variant-${id}`} className="h-8 w-full max-w-sm">
            <SelectValue placeholder={m.checkout_choose_variant()} />
          </SelectTrigger>
          <SelectContent>
            {line.variants.map((option) => (
              <SelectItem key={option.id} value={option.id}>
                {option.name} · {formatMoney(option.unitPrice, currency)}
                {option.durationDays
                  ? ` / ${m.pay_period_single({ days: option.durationDays })}`
                  : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Setting>

      {children}

      {subscribed ? (
        <Setting label={m.checkout_starts()}>
          <Disclosure
            label={m.checkout_opts_change()}
            summary={`${
              placement === 'now'
                ? m.checkout_opts_now()
                : m.checkout_opts_after()
            } · ${
              applyVariant === 'auto'
                ? m.checkout_opts_auto()
                : m.checkout_opts_manual()
            }`}
          >
            <div className="space-y-4">
              <Segmented
                name={`placement-${id}`}
                legend={m.checkout_when_starts()}
                value={placement}
                disabled={busy}
                options={[
                  {
                    value: 'after',
                    label: m.checkout_after_current(),
                    hint: m.checkout_after_current_hint(),
                  },
                  {
                    value: 'now',
                    label: m.checkout_switch_now(),
                    hint:
                      placement === 'now' && line.switch
                        ? m.checkout_switch_info({
                            credit: formatMoney(line.switch.creditIdr, 'IDR'),
                            bonus: line.switch.bonusDays,
                            date: formatDateTime(line.switch.endsAt),
                          })
                        : m.checkout_switch_now_hint(),
                  },
                ]}
                onChange={(next) => onChange({ placement: next })}
              />
              <Segmented
                name={`apply-${id}`}
                legend={m.checkout_when_changes()}
                value={applyVariant}
                disabled={busy}
                options={[
                  {
                    value: 'auto',
                    label: m.checkout_auto_restart(),
                    hint: m.checkout_auto_restart_hint(),
                  },
                  {
                    value: 'manual',
                    label: m.checkout_manual_restart(),
                    hint: m.checkout_manual_restart_hint(),
                  },
                ]}
                onChange={(next) => onChange({ applyVariant: next })}
              />
            </div>
          </Disclosure>
        </Setting>
      ) : null}
    </>
  )
}
