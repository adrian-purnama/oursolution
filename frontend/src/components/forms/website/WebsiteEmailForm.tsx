import { useId, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import {
  Check,
  Clock,
  Copy,
  Info,
  LoaderCircle,
  Mail,
  RefreshCw,
} from 'lucide-react'
import EmailPlanPicker, {
  EmailTerms,
  useEmailPlan,
} from '#/components/forms/website/EmailPlanPicker'
import WebsiteMailboxes from '#/components/forms/website/WebsiteMailboxes'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { formatDay } from '#/lib/domain'
import { emailApi, emailPriceLabel, isWaking, storageLabel } from '#/lib/email'
import type {
  EmailApi,
  EmailChoice,
  EmailDomain,
  EmailMonths,
  EmailOffer,
  EmailRecord,
  WebsiteEmail,
  WebsiteEmailState,
} from '#/lib/email'
import { hintClassName } from '#/lib/ui-classes'
import { m } from '#/paraglide/messages'
import { getLocale } from '#/paraglide/runtime'

/** Opens the invoice for the first or next period. */
function usePayment(api: EmailApi) {
  const navigate = useNavigate()
  return async (months?: EmailMonths): Promise<void> => {
    try {
      const response = await api<{ paymentId: string }>('/payment', 'POST', {
        months,
      })
      if (!response.data) {
        toast.error(response.message || m.email_pay_failed())
        return
      }
      await navigate({
        to: '/billing/$paymentId',
        params: { paymentId: response.data.paymentId },
      })
    } catch {
      toast.error(m.common_error_network_short())
    }
  }
}

function PayButton({
  api,
  label,
  months,
  outline = false,
}: {
  api: EmailApi
  label: string
  /** Left out: as it was ordered. */
  months?: EmailMonths
  outline?: boolean
}) {
  const pay = usePayment(api)
  const [busy, setBusy] = useState(false)
  return (
    <Button
      type="button"
      size="sm"
      variant={outline ? 'outline' : 'default'}
      disabled={busy}
      onClick={() => {
        setBusy(true)
        void pay(months).finally(() => setBusy(false))
      }}
    >
      {busy ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
      {label}
    </Button>
  )
}

/** The next month or year; what they pay now comes first. */
function RenewButtons({ api, months }: { api: EmailApi; months: EmailMonths }) {
  const periods: EmailMonths[] = months === 1 ? [1, 12] : [12, 1]
  return (
    <div className="flex flex-wrap gap-2">
      {periods.map((period, index) => (
        <PayButton
          key={period}
          api={api}
          months={period}
          outline={index > 0}
          label={period === 1 ? m.email_renew_month() : m.email_renew()}
        />
      ))}
    </div>
  )
}

/** Paid, and on its way: it goes on by itself. */
function Activating() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
      <LoaderCircle className="size-3 animate-spin" aria-hidden />
      {m.email_activating()}
    </span>
  )
}

/**
 * Email on a website's domain: buy it, wait for its DNS, then its
 * mailboxes. We write the DNS of domains bought here; for others it shows
 * the records to add.
 */
export default function WebsiteEmailForm({
  productId,
  slot,
  email: loaded,
}: {
  productId: string
  slot: number
  email: WebsiteEmailState
}) {
  const api = emailApi(productId, slot)
  const { state } = loaded
  if (!state) {
    return loaded.failed ? (
      <div className="flex flex-col items-start gap-3">
        <p className={`text-sm ${hintClassName}`}>{m.email_load_failed()}</p>
        <Button
          type="button"
          variant="outline"
          onClick={() => void loaded.reload()}
        >
          {m.common_retry()}
        </Button>
      </div>
    ) : (
      <LoaderCircle
        className={`size-4 animate-spin ${hintClassName}`}
        aria-hidden
      />
    )
  }

  const { email } = state
  return (
    <div className="space-y-5">
      {!email ? (
        state.pendingDomain ? (
          <EmailCard
            title={state.pendingDomain}
            badge={<Activating />}
            text={m.email_pending_domain()}
          />
        ) : state.choice ? (
          <ChosenEmail
            api={api}
            choice={state.choice}
            price={priceOf(state.offers, state.choice)}
            onDone={loaded.update}
          />
        ) : state.offers.length > 0 ? (
          <StartEmail
            api={api}
            ownDomain={state.ownDomain}
            offers={state.offers}
            onDone={loaded.update}
          />
        ) : (
          <p className={`text-sm ${hintClassName}`}>
            {m.email_not_available()}
          </p>
        )
      ) : email.status === 'unpaid' ? (
        <EmailOrder
          api={api}
          email={email}
          price={priceOf(state.offers, email)}
          onDone={loaded.update}
        />
      ) : email.waitsForDomain ? (
        <EmailCard
          title={email.name}
          badge={<Activating />}
          text={m.email_waits_domain()}
        />
      ) : email.status === 'setup' ? (
        <EmailSetup api={api} email={email} onDone={loaded.update} />
      ) : isWaking(email) ? (
        <EmailCard
          title={email.name}
          badge={<Activating />}
          text={email.stuck ? m.email_stuck() : m.email_activating_body()}
        />
      ) : email.status === 'paused' ? (
        <div className="flex max-w-2xl flex-col items-start gap-3">
          <p className="text-sm">
            {email.pausedFor === 'payment'
              ? m.email_paused_payment({ name: email.name })
              : email.pausedFor === 'team'
                ? m.email_paused_team({ name: email.name })
                : m.email_paused({ name: email.name })}
          </p>
          {email.pausedFor === 'payment' ? (
            <RenewButtons api={api} months={email.months} />
          ) : null}
        </div>
      ) : (
        <>
          {email.paidUntil ? (
            <div className="flex max-w-2xl flex-wrap items-center gap-3">
              <p className={`text-sm ${hintClassName}`}>
                {m.email_paid_until({
                  date: formatDay(email.paidUntil, getLocale()),
                })}
              </p>
              {email.canPay ? (
                <RenewButtons api={api} months={email.months} />
              ) : null}
            </div>
          ) : null}
          <WebsiteMailboxes
            api={api}
            domain={email.name}
            canOpen
            testMode={state.testMode}
          />
          <details className="max-w-2xl text-sm">
            <summary className={`cursor-pointer ${hintClassName}`}>
              {m.email_records_title()}
            </summary>
            <div className="mt-3">
              <Records records={email.records} />
            </div>
          </details>
        </>
      )}
      {state.testMode ? (
        <p className="flex max-w-2xl items-start gap-2 text-sm text-amber-800">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          {m.email_test_mode()}
        </p>
      ) : null}
    </div>
  )
}

/** The email of one domain and how it stands, with what can be done. */
function EmailCard({
  title,
  badge,
  text,
  children,
}: {
  title: string
  badge?: ReactNode
  text: ReactNode
  children?: ReactNode
}) {
  return (
    <section className="flex max-w-2xl items-start gap-4 rounded-lg border border-[var(--line)] bg-white p-4 sm:p-5">
      <MailIcon />
      <div className="min-w-0 flex-1 space-y-4">
        <div>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
            <span className="break-all">{title}</span>
            {badge}
          </p>
          <div
            className={`mt-1 space-y-1 text-sm ${hintClassName}`}
            aria-live="polite"
          >
            {text}
          </div>
        </div>
        {children}
      </div>
    </section>
  )
}

function MailIcon() {
  return (
    <span
      className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
      aria-hidden
    >
      <Mail className="size-5" />
    </span>
  )
}

type Bought = Pick<EmailDomain, 'plan' | 'months' | 'storageGb'>

/** "10 GB · Rp72.000 / month"; without a price that is no longer asked. */
function priceOf(offers: EmailOffer[], bought: Bought): string {
  const offer = offers.find(
    ({ plan, months }) => plan === bought.plan && months === bought.months,
  )
  return [
    storageLabel(bought.storageGb),
    offer
      ? emailPriceLabel(offer)
      : bought.months === 1
        ? m.email_monthly()
        : m.email_yearly(),
  ].join(' · ')
}

function WaitingForPayment() {
  return (
    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
      {m.email_waiting_payment()}
    </span>
  )
}

/** Drops what is not paid yet; then they can choose again. */
function CancelButton({
  api,
  label,
  onDone,
}: {
  api: EmailApi
  label: string
  onDone: (next: WebsiteEmail) => void
}) {
  const [busy, setBusy] = useState(false)

  async function cancel() {
    setBusy(true)
    try {
      const response = await api<WebsiteEmail>('', 'DELETE')
      if (response.data) onDone(response.data)
      else toast.error(response.message || m.email_change_failed())
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={busy}
      onClick={() => void cancel()}
    >
      {label}
    </Button>
  )
}

/** Chosen in the wizard with a domain that is not paid yet either. */
function ChosenEmail({
  api,
  choice,
  price,
  onDone,
}: {
  api: EmailApi
  choice: EmailChoice
  price: string
  onDone: (next: WebsiteEmail) => void
}) {
  return (
    <EmailCard
      title={choice.name}
      badge={<WaitingForPayment />}
      text={
        <>
          <p className="tabular-nums">{price}</p>
          <p>{m.email_with_domain()}</p>
        </>
      }
    >
      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm">
          <Link
            to="/checkout"
            search={{ domainId: choice.domainId }}
            className="no-underline"
          >
            {m.email_pay()}
          </Link>
        </Button>
        <CancelButton api={api} label={m.common_remove()} onDone={onDone} />
      </div>
    </EmailCard>
  )
}

function StartEmail({
  api,
  ownDomain,
  offers,
  onDone,
}: {
  api: EmailApi
  ownDomain: string | null
  offers: EmailOffer[]
  onDone: (next: WebsiteEmail) => void
}) {
  const id = useId()
  const [name, setName] = useState('')
  const plan = useEmailPlan(offers)
  const [accepted, setAccepted] = useState(false)
  const [busy, setBusy] = useState(false)
  const pay = usePayment(api)

  async function start(event: FormEvent) {
    event.preventDefault()
    if (busy || !accepted) return
    setBusy(true)
    try {
      const response = await api<WebsiteEmail>('', 'POST', {
        ...(ownDomain ? {} : { name: name.trim() }),
        plan: plan.offer.plan,
        months: plan.offer.months,
        acceptTerms: true,
      })
      if (!response.data) {
        toast.error(response.message || m.email_start_failed())
        return
      }
      if (response.data.email?.status === 'unpaid') await pay()
      onDone(response.data)
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={(event) => void start(event)}
      className="max-w-2xl rounded-lg border border-[var(--line)] bg-white"
    >
      <div className="space-y-5 p-4 sm:p-5">
        <div className="flex items-start gap-4">
          <MailIcon />
          <div className="min-w-0">
            <p className="font-medium break-words">
              {ownDomain
                ? m.email_for({ name: ownDomain })
                : m.email_choice_add()}
            </p>
            <p className={`mt-1 text-sm break-words ${hintClassName}`}>
              {m.email_body({ name: ownDomain ?? 'kopisenja.com' })}
            </p>
          </div>
        </div>
        {ownDomain ? null : (
          <div className="space-y-1.5">
            <Label htmlFor={id}>{m.email_domain_label()}</Label>
            <Input
              id={id}
              value={name}
              required
              placeholder="kopisenja.com"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-describedby={`${id}-hint`}
              onChange={(event) => setName(event.target.value)}
            />
            <p id={`${id}-hint`} className={`text-xs ${hintClassName}`}>
              {m.email_domain_hint()}
            </p>
          </div>
        )}
        <EmailPlanPicker offers={offers} plan={plan} />
        <EmailTerms accepted={accepted} onChange={setAccepted} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] px-4 py-3 sm:px-5">
        <p className="font-medium tabular-nums" aria-live="polite">
          {emailPriceLabel(plan.offer)}
        </p>
        <Button type="submit" disabled={busy || !accepted}>
          {busy ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          {m.email_continue()}
        </Button>
      </div>
    </form>
  )
}

/** Ordered, but not paid yet. */
function EmailOrder({
  api,
  email,
  price,
  onDone,
}: {
  api: EmailApi
  email: EmailDomain
  price: string
  onDone: (next: WebsiteEmail) => void
}) {
  return (
    <EmailCard
      title={email.name}
      badge={<WaitingForPayment />}
      text={
        <>
          <p className="tabular-nums">{price}</p>
          <p>{m.email_unpaid()}</p>
        </>
      }
    >
      <div className="flex flex-wrap gap-2">
        <PayButton api={api} label={m.email_pay()} />
        <CancelButton api={api} label={m.common_cancel()} onDone={onDone} />
      </div>
    </EmailCard>
  )
}

function EmailSetup({
  api,
  email,
  onDone,
}: {
  api: EmailApi
  email: EmailDomain
  onDone: (next: WebsiteEmail) => void
}) {
  const id = useId()
  const [busy, setBusy] = useState<'check' | 'cancel' | 'move' | null>(null)
  /** Another domain being typed; null while not asked. */
  const [other, setOther] = useState<string | null>(null)
  // What is paid stays, so then only the domain can change.
  const paid = email.paidUntil !== null

  async function run(action: 'check' | 'cancel' | 'move') {
    setBusy(action)
    try {
      const response =
        action === 'check'
          ? await api<WebsiteEmail>('/check', 'POST')
          : action === 'cancel'
            ? await api<WebsiteEmail>('', 'DELETE')
            : await api<WebsiteEmail>('/domain', 'PUT', { name: other })
      if (!response.data) {
        toast.error(response.message || m.email_check_failed())
        return
      }
      onDone(response.data)
      setOther(null)
      const next = response.data.email
      if (action === 'check' && next?.status === 'setup') {
        toast(next.stuck ? m.email_stuck() : m.email_not_found_yet())
      }
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setBusy(null)
    }
  }

  return (
    <EmailCard
      title={email.name}
      badge={<Activating />}
      text={
        email.stuck
          ? m.email_stuck()
          : email.records.length === 0
            ? m.email_activating_body()
            : email.managed
              ? m.email_setup_managed()
              : m.email_setup_manual()
      }
    >
      {email.records.length > 0 ? <Records records={email.records} /> : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={busy !== null}
          onClick={() => void run('check')}
        >
          <RefreshCw
            className={busy === 'check' ? 'animate-spin' : undefined}
            aria-hidden
          />
          {m.website_status_check_again()}
        </Button>
        {paid && email.managed ? null : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy !== null}
            onClick={() => (paid ? setOther('') : void run('cancel'))}
          >
            {email.managed ? m.common_cancel() : m.email_other_domain()}
          </Button>
        )}
      </div>
      {other === null ? null : (
        <form
          className="space-y-1.5"
          onSubmit={(event) => {
            event.preventDefault()
            void run('move')
          }}
        >
          <Label htmlFor={id}>{m.email_domain_label()}</Label>
          <div className="flex gap-2">
            <Input
              id={id}
              value={other}
              required
              autoFocus
              placeholder="kopisenja.com"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              onChange={(event) => setOther(event.target.value.trim())}
            />
            <Button type="submit" disabled={busy !== null || !other}>
              {m.common_save()}
            </Button>
          </div>
        </form>
      )}
    </EmailCard>
  )
}

/** An MX value holds its priority, which most DNS pages ask for apart. */
function splitPriority({ type, value }: EmailRecord) {
  const match = type === 'MX' ? /^(\d+)\s+(\S+)$/.exec(value) : null
  return { priority: match?.[1] ?? null, value: match?.[2] ?? value }
}

export function Records({ records }: { records: EmailRecord[] }) {
  return (
    <ul className="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)]">
      {records.map((record) => {
        const { priority, value } = splitPriority(record)
        return (
          <li
            key={`${record.type} ${record.name} ${record.value}`}
            className="space-y-1 px-4 py-3"
          >
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium">
                {record.type}
                {priority ? (
                  <span className={`font-normal ${hintClassName}`}>
                    {' · '}
                    {m.email_record_priority({ priority })}
                  </span>
                ) : null}
              </span>
              <span
                className={`flex shrink-0 items-center gap-1 text-xs ${record.verified ? 'text-emerald-700' : hintClassName}`}
              >
                {record.verified ? (
                  <Check className="size-3.5" aria-hidden />
                ) : (
                  <Clock className="size-3.5" aria-hidden />
                )}
                {record.verified
                  ? m.email_record_found()
                  : m.email_record_waiting()}
              </span>
            </div>
            <CopyRow label={m.email_record_name()} value={record.name} />
            <CopyRow label={m.email_record_value()} value={value} />
          </li>
        )
      })}
    </ul>
  )
}

export function CopyRow({ label, value }: { label: string; value: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(m.email_copied())
    } catch {
      toast.error(m.email_copy_failed())
    }
  }

  return (
    <div className="flex items-center gap-2 text-sm">
      <span className={`w-24 shrink-0 ${hintClassName}`}>{label}</span>
      <span className="min-w-0 flex-1 font-mono text-xs break-all">
        {value}
      </span>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-8 shrink-0 border-input"
        aria-label={m.email_copy({ label })}
        onClick={() => void copy()}
      >
        <Copy aria-hidden />
      </Button>
    </div>
  )
}
