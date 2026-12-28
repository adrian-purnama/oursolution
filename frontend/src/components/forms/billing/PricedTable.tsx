import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import { discountLabel, formatMoney } from '#/lib/billing'
import type { Currency, Totals } from '#/lib/billing'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/**
 * What it comes to: the total, each discount on its own row, then the grand
 * total. Only the total when nothing is taken off. The same everywhere: the
 * checkout, invoices and quotations.
 */
export function TotalsList({
  totals,
  currency,
  isEstimate = false,
  className,
}: {
  totals: Totals
  currency: Currency
  /** Dollar prices at checkout, charged as their rupiah worth. */
  isEstimate?: boolean
  className?: string
}) {
  const { total, discounts, grandTotal } = totals
  const money = (value: number) => formatMoney(value, currency)
  const hasDiscounts = discounts.length > 0
  return (
    <dl className={cn('space-y-1.5 text-sm tabular-nums', className)}>
      {hasDiscounts ? (
        <div className="flex justify-between gap-4 text-[var(--muted)]">
          <dt>{m.common_total()}</dt>
          <dd>{money(total)}</dd>
        </div>
      ) : null}
      {discounts.map((discount, index) => (
        <div key={index} className="flex justify-between gap-4">
          <dt className="min-w-0 break-words text-[var(--muted)]">
            {discountLabel(discount)}
          </dt>
          <dd className="shrink-0 text-emerald-700">
            −{money(discount.amount)}
          </dd>
        </div>
      ))}
      <div
        className={cn(
          'flex items-baseline justify-between gap-4 text-[var(--ink)]',
          hasDiscounts && 'pt-1.5',
        )}
      >
        <dt className="font-medium">
          {hasDiscounts ? m.invoice_grand_total() : m.common_total()}
        </dt>
        <dd className="text-xl font-semibold" aria-live="polite">
          {isEstimate ? '≈ ' : ''}
          {money(grandTotal)}
        </dd>
      </div>
      {/* With one discount, its own row says it already. */}
      {discounts.length > 1 ? (
        <p className="text-right text-xs font-medium text-emerald-700">
          {m.invoice_saved({ amount: money(total - grandTotal) })}
        </p>
      ) : null}
    </dl>
  )
}

export type PricedLine = {
  key: string
  name: string
  /** What it is, e.g. "12 × 30 days"; null for custom work. */
  kind: string | null
  description: string | null
  /** For one, before anything is taken off. */
  price: number
  quantity: number
}

/** The lines of an invoice or quotation at full price, and the totals. */
export default function PricedTable({
  lines,
  totals,
  currency,
}: {
  lines: PricedLine[]
  totals: Totals
  currency: Currency
}) {
  const money = (value: number) => formatMoney(value, currency)
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-white">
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
          {lines.map((line) => (
            <TableRow key={line.key}>
              <TableCell className="align-top whitespace-normal">
                <p className="font-medium">{line.name}</p>
                {line.kind ? (
                  <p className="text-xs text-[var(--muted)]">{line.kind}</p>
                ) : null}
                {line.quantity > 1 ? (
                  <p className="text-xs text-[var(--muted)] tabular-nums sm:hidden">
                    {line.quantity} × {money(line.price)}
                  </p>
                ) : null}
                {line.description ? (
                  <p className="mt-0.5 max-w-md text-xs whitespace-pre-line text-[var(--muted)]">
                    {line.description}
                  </p>
                ) : null}
              </TableCell>
              <TableCell className="hidden text-right align-top tabular-nums sm:table-cell">
                {line.quantity}
              </TableCell>
              <TableCell className="hidden text-right align-top tabular-nums sm:table-cell">
                {money(line.price)}
              </TableCell>
              <TableCell className="text-right align-top tabular-nums">
                {money(line.price * line.quantity)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="border-t border-[var(--line)] bg-[var(--surface)] px-2 py-3">
        <TotalsList
          totals={totals}
          currency={currency}
          className="ml-auto sm:max-w-xs"
        />
      </div>
    </div>
  )
}
