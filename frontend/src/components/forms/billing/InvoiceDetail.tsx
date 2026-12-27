import { useEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import {
  AlertCircle,
  ArrowLeft,
  CircleCheck,
  Download,
  LoaderCircle,
  RefreshCw,
} from 'lucide-react'
import {
  SettleButtons,
  SettlementNote,
} from '#/components/forms/admin/SettlePayment'
import { PaymentStatusBadge } from '#/components/forms/billing/PaymentParts'
import SnapEmbed from '#/components/forms/billing/SnapEmbed'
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
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import { useAuth } from '#/context/authContext'
import { apiFetch } from '#/lib/api'
import {
  downloadInvoice,
  domainLineLabel,
  formatDateTime,
  formatMoney,
  periodItemLabel,
} from '#/lib/billing'
import type { Payment } from '#/lib/billing'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/** While unpaid, ask the server (which asks Midtrans) this often. */
const POLL_MS = 4000

type State =
  | { status: 'loading' }
  | { status: 'missing'; message: string }
  | { status: 'ready'; payment: Payment }

/** How it was paid, in words: "qris", "Midtrans". */
function paidWith(payment: Payment): string {
  if (payment.paymentType) return payment.paymentType.replace(/_/g, ' ')
  if (payment.provider === 'paddle') return 'Paddle'
  return payment.provider === 'midtrans' ? 'Midtrans' : payment.provider
}

/** "Paid 3 Dec with qris"; an admin may have closed it by hand instead. */
export function paidLine(payment: Payment, paidAt: string): string {
  const date = formatDateTime(paidAt)
  if (payment.settlement?.kind === 'waived') return m.invoice_waived({ date })
  return payment.settlement
    ? m.invoice_paid_by_hand({ date })
    : m.invoice_paid({ date, method: paidWith(payment) })
}

/** A saved-card charge waiting for the bank: there is nothing to pay. */
function isConfirming(payment: Payment): boolean {
  return (
    payment.status === 'pending' &&
    !payment.redirectUrl &&
    !payment.snapToken &&
    new Date(payment.expiresAt) > new Date()
  )
}

/** One line under the invoice number: when it was issued and how it stands. */
function metaLine(payment: Payment): string {
  const issued = m.invoice_issued({ date: formatDateTime(payment.createdAt) })
  const who = payment.user ? ` · ${payment.user.email}` : ''
  if (payment.status === 'paid' && payment.paidAt) {
    return `${issued} · ${paidLine(payment, payment.paidAt)}${who}`
  }
  if (payment.status === 'pending' && !isConfirming(payment)) {
    return `${issued} · ${m.invoice_pay_before({
      date: formatDateTime(payment.expiresAt),
    })}${who}`
  }
  return `${issued}${who}`
}

/**
 * One invoice: its products and total. While unpaid, Midtrans' payment form
 * sits next to it and the page updates by itself once paid. Admins see any
 * user's invoice, and can mark an unpaid one as paid or waive it.
 */
export default function InvoiceDetail({
  paymentId,
  admin = false,
  embedded = false,
  onGranted,
  onRetry,
}: {
  paymentId: string
  admin?: boolean
  /** Shown inside another flow (the website wizard): no way back to billing. */
  embedded?: boolean
  /** Once paid and its products granted; called once. */
  onGranted?: () => void
  /** Embedded: the invoice can no longer be paid, start a new one. */
  onRetry?: () => void
}) {
  const { refreshAuth } = useAuth()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [refreshing, setRefreshing] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const lastStatus = useRef<Payment['status'] | null>(null)
  const grantedSeen = useRef(false)
  const base = admin
    ? `/admin/payments/${paymentId}`
    : `/me/payments/${paymentId}`

  async function load(quiet = false) {
    if (!quiet) setRefreshing(true)
    try {
      const res = await apiFetch<Payment>(base)
      if (!res.success || !res.data) {
        setState({
          status: 'missing',
          message: res.message || m.invoice_not_found(),
        })
        return
      }
      const payment = res.data
      // Embedded and opened when it can no longer be paid (a link back to
      // an old invoice): straight to a new checkout, nothing to see here.
      if (
        embedded &&
        onRetry &&
        lastStatus.current === null &&
        payment.status !== 'paid' &&
        (payment.status !== 'pending' ||
          new Date(payment.expiresAt) <= new Date())
      ) {
        onRetry()
        return
      }
      if (
        !admin &&
        lastStatus.current === 'pending' &&
        payment.status === 'paid'
      ) {
        toast.success(m.invoice_paid_toast())
        void refreshAuth()
      }
      lastStatus.current = payment.status
      setState({ status: 'ready', payment })
      if (payment.status === 'paid' && payment.grantedAt) {
        if (!grantedSeen.current) {
          grantedSeen.current = true
          if (onGranted) {
            await refreshAuth()
            onGranted()
          }
        }
      }
    } catch {
      if (!quiet) toast.error(m.common_error_network_short())
    } finally {
      if (!quiet) setRefreshing(false)
    }
  }

  useEffect(() => {
    lastStatus.current = null
    grantedSeen.current = false
    setState({ status: 'loading' })
    void load(true)
  }, [base])

  const pending = state.status === 'ready' && state.payment.status === 'pending'
  // Also wait for granting to finish, so "active" is true when shown.
  const granting =
    state.status === 'ready' &&
    state.payment.status === 'paid' &&
    !state.payment.grantedAt
  useEffect(() => {
    if ((!pending && !granting) || admin) return
    const timer = window.setInterval(() => void load(true), POLL_MS)
    return () => window.clearInterval(timer)
  }, [pending, granting, admin, base])

  async function download(payment: Payment) {
    setDownloading(true)
    try {
      await downloadInvoice(
        `${base}/invoice.pdf`,
        `${payment.invoiceNumber}.pdf`,
      )
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : m.invoice_download_failed(),
      )
    } finally {
      setDownloading(false)
    }
  }

  async function cancel() {
    setCancelling(true)
    try {
      const res = await apiFetch<Payment>(`${base}/cancel`, { method: 'POST' })
      if (!res.success || !res.data) {
        toast.error(res.message || m.invoice_cancel_failed())
        return
      }
      lastStatus.current = res.data.status
      setState({ status: 'ready', payment: res.data })
      setConfirmCancel(false)
      toast.success(m.invoice_cancelled())
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setCancelling(false)
    }
  }

  if (state.status === 'loading') {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-[var(--muted)]">
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        {m.invoice_loading()}
      </div>
    )
  }

  if (state.status === 'missing') {
    return (
      <div className="flex flex-col items-start gap-3 py-12">
        <p className="text-sm text-[var(--muted)]">{state.message}</p>
        {admin ? null : (
          <Button asChild variant="outline">
            <Link to="/profile" search={{ tab: 'billing' }}>
              {m.invoice_all()}
            </Link>
          </Button>
        )}
      </div>
    )
  }

  const { payment } = state
  const confirming = isConfirming(payment)
  const payHere = !admin && payment.status === 'pending' && !confirming

  return (
    <div className="space-y-5 sm:space-y-8">
      {admin || embedded ? null : (
        <Link
          to="/profile"
          search={{ tab: 'billing' }}
          className="inline-flex items-center gap-1.5 text-sm text-[var(--muted)] no-underline hover:text-[var(--ink)]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {m.invoice_back()}
        </Link>
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2
              className={cn(
                'text-[var(--ink)]',
                embedded
                  ? 'text-base font-medium'
                  : 'font-display text-xl sm:text-2xl',
              )}
            >
              {payment.invoiceNumber}
            </h2>
            <PaymentStatusBadge payment={payment} />
          </div>
          <p className="mt-1 text-sm text-[var(--muted)] first-letter:uppercase">
            {metaLine(payment)}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          {admin ? (
            <Button
              type="button"
              variant="ghost"
              disabled={refreshing}
              onClick={() => void load()}
            >
              <RefreshCw
                className={refreshing ? 'size-4 animate-spin' : 'size-4'}
                aria-hidden
              />
              {m.invoice_check_status()}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            disabled={downloading}
            aria-label={m.invoice_download_aria()}
            className="size-9 px-0 sm:size-auto sm:px-4"
            onClick={() => void download(payment)}
          >
            {downloading ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <Download className="size-4" aria-hidden />
            )}
            <span className="hidden sm:inline">{m.invoice_pdf()}</span>
          </Button>
        </div>
      </div>

      {payment.needsReview && payment.reviewNote ? (
        <p className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm whitespace-pre-line text-red-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {admin ? payment.reviewNote : m.invoice_review_user()}
        </p>
      ) : null}

      <div
        className={cn(
          'grid gap-5 sm:gap-8',
          payHere && 'lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start',
        )}
      >
        <div className="space-y-4 sm:space-y-5">
          <ItemsTable payment={payment} />

          {admin && payment.settlement ? (
            <SettlementNote settlement={payment.settlement} />
          ) : null}
          {admin && payment.status === 'pending' && !confirming ? (
            <SettleButtons
              payment={payment}
              onSettled={(settled) =>
                setState({ status: 'ready', payment: settled })
              }
            />
          ) : null}

          {payHere ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="-ml-3 text-[var(--muted)]"
              onClick={() => setConfirmCancel(true)}
            >
              {m.invoice_cancel()}
            </Button>
          ) : null}

          {confirming ? (
            <p className="flex items-center gap-2 text-sm text-[var(--muted)]">
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
              {m.invoice_confirming()}
            </p>
          ) : null}

          {!admin && payment.status === 'paid' ? (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--muted)]">
              {payment.grantedAt ? (
                <CircleCheck className="size-4 text-emerald-600" aria-hidden />
              ) : (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              )}
              {!payment.grantedAt
                ? m.invoice_granting()
                : payment.items.every((item) => item.kind === 'email')
                  ? m.email_invoice_paid()
                  : m.invoice_granted()}
              {payment.grantedAt ? (
                <Link
                  to="/profile"
                  search={{ tab: 'products' }}
                  className="text-[var(--ink)] underline-offset-4 hover:underline"
                >
                  {m.invoice_view_products()}
                </Link>
              ) : null}
            </p>
          ) : null}

          {payment.status !== 'pending' && payment.status !== 'paid' ? (
            <p className="text-sm text-[var(--muted)]">
              {payment.status === 'refunded'
                ? m.invoice_refunded()
                : payment.failureReason
                  ? m.invoice_not_paid_reason({
                      reason: payment.failureReason,
                    })
                  : m.invoice_not_paid()}
            </p>
          ) : null}

          {onRetry &&
          payment.status !== 'paid' &&
          (payment.status !== 'pending' ||
            new Date(payment.expiresAt) <= new Date()) ? (
            <Button type="button" variant="outline" onClick={onRetry}>
              {m.invoice_try_again()}
            </Button>
          ) : null}
        </div>

        {payHere ? (
          <section
            aria-label={m.invoice_pay_aria()}
            className="order-first overflow-hidden rounded-xl border border-[var(--line)] bg-white lg:order-none"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-2.5">
              <p className="text-sm font-medium text-[var(--ink)]">
                {m.invoice_pay_amount({
                  amount: formatMoney(payment.amount, payment.currency),
                })}
              </p>
              <p className="flex items-center gap-1.5 text-xs text-amber-700">
                <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                {m.invoice_waiting()}
              </p>
            </div>
            {payment.usdQuote ? (
              <p className="border-b border-[var(--line)] px-4 py-2 text-xs text-[var(--muted)]">
                {m.invoice_usd_quote({
                  amount: formatMoney(payment.usdQuote.amountCents, 'USD'),
                })}
              </p>
            ) : null}
            {payment.snapToken || payment.redirectUrl ? (
              <SnapEmbed
                token={payment.snapToken}
                redirectUrl={payment.redirectUrl}
                onChange={() => void load(true)}
              />
            ) : (
              <p className="p-5 text-sm text-[var(--muted)]">
                {m.invoice_no_longer()}
              </p>
            )}
          </section>
        ) : null}
      </div>

      <Dialog open={confirmCancel} onOpenChange={setConfirmCancel}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {m.invoice_cancel_title({ number: payment.invoiceNumber })}
            </DialogTitle>
            <DialogDescription>{m.invoice_cancel_copy()}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmCancel(false)}
            >
              {m.invoice_keep()}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={cancelling}
              onClick={() => void cancel()}
            >
              {cancelling ? m.invoice_cancelling() : m.invoice_cancel()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ItemsTable({ payment }: { payment: Payment }) {
  const money = (value: number) => formatMoney(value, payment.currency)
  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{m.invoice_col_item()}</TableHead>
            <TableHead className="hidden text-right sm:table-cell">
              {m.invoice_col_qty()}
            </TableHead>
            <TableHead className="hidden text-right sm:table-cell">
              {m.invoice_col_unit()}
            </TableHead>
            <TableHead className="text-right">
              {m.invoice_col_amount()}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {payment.items.map((item, index) => (
            <TableRow key={item.productId ?? `custom-${index}`}>
              <TableCell className="whitespace-normal">
                <p className="font-medium">{item.name}</p>
                {item.kind === 'custom' ? null : (
                  <p className="text-xs text-[var(--muted)]">
                    {item.kind === 'domain'
                      ? domainLineLabel(item.quantity)
                      : item.kind === 'email'
                        ? item.months === 1
                          ? m.email_line_kind_month()
                          : m.email_line_kind()
                        : item.kind === 'oneTime'
                          ? m.product_kind_onetime()
                          : periodItemLabel(item)}
                  </p>
                )}
                {item.quantity > 1 ? (
                  <p className="text-xs text-[var(--muted)] tabular-nums sm:hidden">
                    {item.quantity} × {money(item.unitPrice)}
                  </p>
                ) : null}
                {item.description ? (
                  <p className="mt-0.5 max-w-md text-xs whitespace-pre-line text-[var(--muted)]">
                    {item.description}
                  </p>
                ) : null}
              </TableCell>
              <TableCell className="hidden text-right tabular-nums sm:table-cell">
                {item.quantity}
              </TableCell>
              <TableCell className="hidden text-right tabular-nums sm:table-cell">
                {money(item.unitPrice)}
              </TableCell>
              <TableCell className="text-right align-top tabular-nums">
                {money(item.amount)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2} className="hidden sm:table-cell" />
            <TableCell className="text-right font-medium">
              {m.common_total()}
            </TableCell>
            <TableCell className="text-right font-semibold tabular-nums">
              {money(payment.amount)}
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  )
}
