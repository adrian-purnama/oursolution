import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import { Download, LoaderCircle } from 'lucide-react'
import {
  QuotationBadge,
  QuotationTable,
} from '#/components/forms/quotation/QuotationParts'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { Label } from '#/components/ui/label'
import { Textarea } from '#/components/ui/textarea'
import { useAuth } from '#/context/authContext'
import { apiDownload, apiFetch } from '#/lib/api'
import { formatMoney } from '#/lib/billing'
import { customerLabel, formatDay } from '#/lib/quotation'
import type { PublicQuotation } from '#/lib/quotation'
import { m } from '#/paraglide/messages'

type State =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error' }
  | { status: 'ready'; quotation: PublicQuotation }

/**
 * A quotation as its customer sees it from the link. Reading and declining
 * need no account; accepting does, and leads to the invoice.
 */
export default function QuotationPublic({ token }: { token: string }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [downloading, setDownloading] = useState(false)
  const base = `/quotations/${encodeURIComponent(token)}`

  async function load() {
    try {
      const res = await apiFetch<PublicQuotation>(base)
      setState(
        res.success && res.data
          ? { status: 'ready', quotation: res.data }
          : { status: 'missing' },
      )
    } catch {
      setState({ status: 'error' })
    }
  }

  useEffect(() => {
    void load()
  }, [base])

  async function download(quotation: PublicQuotation) {
    setDownloading(true)
    try {
      await apiDownload(
        `${base}/quotation.pdf`,
        `${quotation.number}.pdf`,
        m.quotation_pdf_failed(),
      )
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : m.quotation_pdf_failed(),
      )
    } finally {
      setDownloading(false)
    }
  }

  if (state.status === 'loading') {
    return (
      <p className="flex items-center gap-2 py-12 text-sm text-[var(--muted)]">
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        {m.quotation_loading()}
      </p>
    )
  }

  if (state.status !== 'ready') {
    const failed = state.status === 'error'
    return (
      <div className="mx-auto max-w-md space-y-3 py-16 text-center">
        <h1 className="font-display text-2xl">
          {failed
            ? m.common_error_network_short()
            : m.quotation_missing_title()}
        </h1>
        {failed ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => window.location.reload()}
          >
            {m.invoice_try_again()}
          </Button>
        ) : (
          <>
            <p className="text-sm text-[var(--muted)]">
              {m.quotation_missing_copy()}
            </p>
            <Button asChild variant="outline">
              <Link to="/contact">{m.pricing_contact_us()}</Link>
            </Button>
          </>
        )}
      </div>
    )
  }

  const { quotation } = state
  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="font-display text-xl sm:text-2xl">
              {m.quotation_title({ number: quotation.number })}
            </h1>
            <QuotationBadge state={quotation.status} />
          </div>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {m.quotation_for({ name: customerLabel(quotation) })}
            {quotation.sentAt ? ` · ${formatDay(quotation.sentAt)}` : ''}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={downloading}
          aria-label={m.quotation_pdf()}
          className="size-9 shrink-0 px-0 sm:size-auto sm:px-4"
          onClick={() => void download(quotation)}
        >
          {downloading ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <Download className="size-4" aria-hidden />
          )}
          <span className="hidden sm:inline">{m.quotation_pdf()}</span>
        </Button>
      </div>

      <div className="grid gap-5 sm:gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="min-w-0 space-y-5">
          <QuotationTable quotation={quotation} />
          {quotation.note ? (
            <p className="text-sm whitespace-pre-line text-[var(--muted)]">
              {quotation.note}
            </p>
          ) : null}
        </div>
        <AnswerPanel
          token={token}
          base={base}
          quotation={quotation}
          onChange={(next) => setState({ status: 'ready', quotation: next })}
          onStale={() => void load()}
        />
      </div>
    </div>
  )
}

/** The total, until when it holds, and the customer's answer. */
function AnswerPanel({
  token,
  base,
  quotation,
  onChange,
  onStale,
}: {
  token: string
  base: string
  quotation: PublicQuotation
  onChange: (quotation: PublicQuotation) => void
  /** The API refused an answer: what is shown may be old. */
  onStale: () => void
}) {
  const { user, isLoading, refreshAuth } = useAuth()
  const navigate = useNavigate()
  const [accepting, setAccepting] = useState(false)
  const [declining, setDeclining] = useState(false)
  const { status, userEmail, validUntil, dueDays, invoiceEnded } = quotation
  const isStillValid =
    validUntil === null || new Date(validUntil).getTime() > Date.now()
  /** Accepted, but the invoice ended unpaid: the price still holds. */
  const canRemake = status === 'accepted' && invoiceEnded && isStillValid
  const redirect = `/quotations/${token}`
  const isOther =
    user !== null && userEmail !== null && user.email !== userEmail

  async function accept() {
    setAccepting(true)
    try {
      const res = await apiFetch<{ paymentId: string }>(`${base}/accept`, {
        method: 'POST',
        body: JSON.stringify({ version: quotation.version }),
      })
      if (!res.success || !res.data) {
        toast.error(res.message || m.quotation_accept_failed())
        onStale()
        return
      }
      toast.success(m.quotation_accepted_toast())
      // A free one is granted at once.
      void refreshAuth()
      await navigate({
        to: '/billing/$paymentId',
        params: { paymentId: res.data.paymentId },
      })
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setAccepting(false)
    }
  }

  return (
    <section className="order-first space-y-4 rounded-xl border border-[var(--line)] bg-white p-5 lg:sticky lg:top-24 lg:order-none">
      <div>
        <p className="text-sm text-[var(--muted)]">{m.common_total()}</p>
        <p className="text-2xl font-semibold tabular-nums">
          {formatMoney(quotation.amount, quotation.currency)}
        </p>
        {(status === 'sent' || canRemake) && validUntil ? (
          <p className="mt-2 text-sm">
            {m.quotation_valid_until({ date: formatDay(validUntil) })}
            <span className="block text-xs text-[var(--muted)]">
              {m.quotation_price_fixed()}
            </span>
            {quotation.currency === 'USD' ? (
              <span className="mt-1 block text-xs text-[var(--muted)]">
                {m.quotation_usd_charge()}
              </span>
            ) : null}
          </p>
        ) : null}
      </div>

      {canRemake ? (
        <p className="text-sm">{m.quotation_invoice_ended()}</p>
      ) : null}

      {status === 'accepted' && invoiceEnded && !isStillValid ? (
        <p className="text-sm text-[var(--muted)]">
          {m.quotation_invoice_ended_late({
            date: validUntil ? formatDay(validUntil) : '',
          })}
        </p>
      ) : status === 'accepted' && !invoiceEnded ? (
        <>
          <p className="text-sm">{m.quotation_was_accepted()}</p>
          {quotation.paymentId ? (
            <Button asChild className="w-full">
              <Link
                to="/billing/$paymentId"
                params={{ paymentId: quotation.paymentId }}
              >
                {m.quotation_open_invoice()}
              </Link>
            </Button>
          ) : null}
        </>
      ) : status === 'declined' ? (
        <p className="text-sm text-[var(--muted)]">
          {m.quotation_was_declined()}
        </p>
      ) : status === 'expired' ? (
        <p className="text-sm text-[var(--muted)]">
          {m.quotation_was_expired({
            date: validUntil ? formatDay(validUntil) : '',
          })}
        </p>
      ) : (
        <div className="space-y-3">
          {isLoading ? null : !user ? (
            <>
              <Button asChild className="w-full">
                <Link to="/login" search={{ redirect }}>
                  {m.quotation_sign_in()}
                </Link>
              </Button>
              {userEmail ? null : (
                <Button asChild variant="outline" className="w-full">
                  <Link to="/register" search={{ redirect }}>
                    {m.quotation_register()}
                  </Link>
                </Button>
              )}
              <p className="text-xs text-[var(--muted)]">
                {userEmail
                  ? m.quotation_sign_in_as({ email: userEmail })
                  : m.quotation_sign_in_hint()}
              </p>
            </>
          ) : isOther ? (
            <p className="text-sm text-amber-700">
              {m.quotation_other_account({ email: userEmail })}
            </p>
          ) : (
            <>
              <Button
                type="button"
                className="w-full"
                disabled={accepting}
                onClick={() => void accept()}
              >
                {accepting
                  ? m.quotation_accepting()
                  : canRemake
                    ? m.quotation_remake()
                    : m.quotation_accept()}
              </Button>
              <p className="text-xs text-[var(--muted)]">
                {dueDays === 1
                  ? m.quotation_accept_hint_day()
                  : m.quotation_accept_hint({ days: dueDays })}{' '}
                {m.quotation_billed_to({ email: user.email })}
              </p>
            </>
          )}
          {canRemake ? null : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full text-[var(--muted)]"
              onClick={() => setDeclining(true)}
            >
              {m.quotation_decline()}
            </Button>
          )}
        </div>
      )}

      <DeclineDialog
        base={base}
        open={declining}
        onOpenChange={setDeclining}
        onDeclined={onChange}
      />
    </section>
  )
}

function DeclineDialog({
  base,
  open,
  onOpenChange,
  onDeclined,
}: {
  base: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeclined: (quotation: PublicQuotation) => void
}) {
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)

  async function decline(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    try {
      const res = await apiFetch<PublicQuotation>(`${base}/decline`, {
        method: 'POST',
        body: JSON.stringify({ reason: reason.trim() || null }),
      })
      if (!res.success || !res.data) {
        toast.error(res.message || m.quotation_decline_failed())
        return
      }
      onDeclined(res.data)
      onOpenChange(false)
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form className="space-y-4" onSubmit={(e) => void decline(e)}>
          <DialogHeader>
            <DialogTitle>{m.quotation_decline_title()}</DialogTitle>
            <DialogDescription>{m.quotation_decline_copy()}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="decline-reason">
              {m.quotation_decline_reason()}
            </Label>
            <Textarea
              id="decline-reason"
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {m.quotation_back()}
            </Button>
            <Button type="submit" variant="destructive" disabled={saving}>
              {saving ? m.quotation_declining() : m.quotation_decline()}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
