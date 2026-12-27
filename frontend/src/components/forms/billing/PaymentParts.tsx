import type { ReactNode } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import {
  PAYMENT_STATUS_LABELS,
  formatDateTime,
  formatMoney,
} from '#/lib/billing'
import type { Payment, PaymentStatus } from '#/lib/billing'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

const STATUS_CLASSES: Record<PaymentStatus, string> = {
  paid: 'bg-emerald-50 text-emerald-700',
  pending: 'bg-amber-50 text-amber-700',
  failed: 'bg-red-50 text-red-700',
  expired: 'bg-[var(--surface)] text-[var(--muted)]',
  cancelled: 'bg-[var(--surface)] text-[var(--muted)]',
  refunded: 'bg-violet-50 text-violet-700',
}

export function PaymentStatusBadge({
  payment,
  className,
}: {
  payment: Pick<Payment, 'status' | 'settlement'>
  className?: string
}) {
  const { status } = payment
  const waived = status === 'paid' && payment.settlement?.kind === 'waived'
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium',
        waived ? 'bg-sky-50 text-sky-700' : STATUS_CLASSES[status],
        className,
      )}
    >
      {waived ? m.pay_status_waived() : PAYMENT_STATUS_LABELS[status]}
    </span>
  )
}

/** "n8n hosting × 3, Lead scraper" */
export function itemsSummary(payment: Payment): string {
  return payment.items
    .map((item) =>
      item.quantity > 1 ? `${item.name} × ${item.quantity}` : item.name,
    )
    .join(', ')
}

/** Payments, newest first. `actions` renders the last cell of each row. */
export function PaymentTable({
  payments,
  actions,
  onOpen,
  showCustomer = false,
}: {
  payments: Payment[]
  actions?: (payment: Payment) => ReactNode
  onOpen?: (payment: Payment) => void
  /** Adds a column with who the invoice is for (admin lists). */
  showCustomer?: boolean
}) {
  return (
    <>
      {/* Phones: one stacked row per invoice instead of a wide table. */}
      <ul className="divide-y divide-[var(--line)] overflow-hidden rounded-xl border border-[var(--line)] bg-white sm:hidden">
        {payments.map((payment) => (
          <li
            key={payment.id}
            className={cn(
              'flex items-start gap-3 px-4 py-3',
              onOpen && 'cursor-pointer active:bg-[var(--surface)]',
            )}
            onClick={onOpen ? () => onOpen(payment) : undefined}
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {itemsSummary(payment)}
              </p>
              <p className="truncate text-xs text-[var(--muted)]">
                {showCustomer && payment.user?.email
                  ? `${payment.user.email} · `
                  : ''}
                {payment.invoiceNumber} · {formatDateTime(payment.createdAt)}
              </p>
              {payment.needsReview ? (
                <p className="text-xs text-red-600">
                  {m.payment_needs_review()}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className="text-sm tabular-nums">
                {formatMoney(payment.amount, payment.currency)}
              </span>
              <PaymentStatusBadge payment={payment} />
              {actions ? (
                <div onClick={(event) => event.stopPropagation()}>
                  {actions(payment)}
                </div>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto rounded-xl border border-[var(--line)] bg-white sm:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{m.payment_col_invoice()}</TableHead>
              {showCustomer ? (
                <TableHead>{m.payment_col_customer()}</TableHead>
              ) : null}
              <TableHead>{m.payment_col_products()}</TableHead>
              <TableHead className="text-right">
                {m.payment_col_total()}
              </TableHead>
              <TableHead>{m.payment_col_status()}</TableHead>
              {actions ? (
                <TableHead>
                  <span className="sr-only">{m.payment_col_actions()}</span>
                </TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.map((payment) => (
              <TableRow
                key={payment.id}
                className={onOpen ? 'cursor-pointer' : undefined}
                onClick={onOpen ? () => onOpen(payment) : undefined}
              >
                <TableCell className="align-middle">
                  <p className="font-medium">{payment.invoiceNumber}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {formatDateTime(payment.createdAt)}
                  </p>
                </TableCell>
                {showCustomer ? (
                  <TableCell className="max-w-[14rem] align-middle">
                    <p className="truncate" title={payment.user?.email}>
                      {payment.user?.email ?? '—'}
                    </p>
                  </TableCell>
                ) : null}
                <TableCell className="max-w-[18rem] align-middle">
                  <p className="truncate" title={itemsSummary(payment)}>
                    {itemsSummary(payment)}
                  </p>
                  {payment.needsReview ? (
                    <p className="text-xs text-red-600">
                      {m.payment_needs_review()}
                    </p>
                  ) : null}
                </TableCell>
                <TableCell className="text-right align-middle tabular-nums">
                  {formatMoney(payment.amount, payment.currency)}
                </TableCell>
                <TableCell className="align-middle">
                  <PaymentStatusBadge payment={payment} />
                </TableCell>
                {actions ? (
                  <TableCell
                    className="text-right align-middle"
                    onClick={(event) => event.stopPropagation()}
                  >
                    {actions(payment)}
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  )
}
