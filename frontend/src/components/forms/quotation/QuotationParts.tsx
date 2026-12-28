import PricedTable from '#/components/forms/billing/PricedTable'
import { periodLabel } from '#/lib/billing'
import { quotationStateLabel } from '#/lib/quotation'
import type {
  PublicQuotation,
  QuotationLine,
  QuotationState,
} from '#/lib/quotation'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

const STATE_CLASSES: Record<QuotationState, string> = {
  draft: 'bg-[var(--surface)] text-[var(--muted)]',
  sent: 'bg-sky-50 text-sky-700',
  accepted: 'bg-emerald-50 text-emerald-700',
  declined: 'bg-red-50 text-red-700',
  expired: 'bg-amber-50 text-amber-700',
}

export function QuotationBadge({ state }: { state: QuotationState }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium',
        STATE_CLASSES[state],
      )}
    >
      {quotationStateLabel(state)}
    </span>
  )
}

function lineKind(line: QuotationLine): string | null {
  if (line.kind === 'custom') return null
  if (line.kind === 'oneTime') return m.product_kind_onetime()
  return periodLabel(line.quantity, line.durationDays)
}

/** What is offered and what it comes to, with every discount shown. */
export function QuotationTable({ quotation }: { quotation: PublicQuotation }) {
  return (
    <PricedTable
      lines={quotation.lines.map((line, index) => ({
        key: `${line.productId ?? 'line'}-${index}`,
        name: line.name,
        kind: lineKind(line),
        // Like the invoice: which website it pays for comes first.
        description:
          [line.site?.name, line.description].filter(Boolean).join('\n') ||
          null,
        price: line.unitPrice,
        quantity: line.quantity,
      }))}
      totals={quotation.totals}
      currency={quotation.currency}
    />
  )
}
