import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Check, Download, LoaderCircle } from 'lucide-react'
import { paidWith } from '#/components/forms/billing/InvoiceDetail'
import { Button } from '#/components/ui/button'
import {
  downloadInvoice,
  domainLineLabel,
  emailLineLabel,
  formatDateTime,
  formatMoney,
  periodLabel,
} from '#/lib/billing'
import type { Payment, PaymentItem } from '#/lib/billing'
import { deploymentName } from '#/lib/deployment'
import type { Deployment } from '#/lib/deployment'
import { hintClassName } from '#/lib/ui-classes'
import { fetchWebsiteInvoices } from '#/lib/website'
import { m } from '#/paraglide/messages'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; invoices: Payment[] }

/** What was paid for a website and its template, with the invoices. */
export default function WebsitePaid({ website }: { website: Deployment }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const productId = website.product.id
  const { slot, template } = website
  const templateId = template?.id ?? null

  const load = useCallback(async () => {
    setState({ status: 'loading' })
    try {
      const response = await fetchWebsiteInvoices(productId, slot)
      setState(
        response.success && response.data
          ? { status: 'ready', invoices: response.data }
          : { status: 'error' },
      )
    } catch {
      setState({ status: 'error' })
    }
  }, [productId, slot, templateId])

  useEffect(() => {
    void load()
  }, [load])

  const isWebsite = (item: PaymentItem) =>
    item.productId === productId && (item.slot ?? 0) === slot
  const isTemplate = (item: PaymentItem) =>
    templateId !== null && item.productId === templateId

  const invoices = state.status === 'ready' ? state.invoices : []
  const has = (test: (item: PaymentItem) => boolean) =>
    invoices.some(({ items }) => items.some(test))

  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 text-sm text-[var(--ink)]">
        <Check className="size-4 shrink-0 text-emerald-600" aria-hidden />
        {template
          ? m.website_paid_both({
              name: deploymentName(website),
              template: template.name,
            })
          : m.website_payment_done({ name: deploymentName(website) })}
      </p>

      {state.status === 'loading' ? (
        <p
          role="status"
          className={`flex items-center gap-2 text-sm ${hintClassName}`}
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          {m.invoice_loading()}
        </p>
      ) : null}
      {state.status === 'error' ? (
        <div className="flex flex-col items-start gap-3">
          <p className={`text-sm ${hintClassName}`}>
            {m.website_paid_load_failed()}
          </p>
          <Button type="button" variant="outline" onClick={() => void load()}>
            {m.common_retry()}
          </Button>
        </div>
      ) : null}

      {invoices.map((invoice) => (
        <PaidInvoice
          key={invoice.id}
          invoice={invoice}
          isWebsite={isWebsite}
          isTemplate={isTemplate}
        />
      ))}

      {state.status === 'ready' && !has(isWebsite) ? (
        <p className={`text-sm ${hintClassName}`}>
          {m.website_paid_no_invoice({ name: deploymentName(website) })}
        </p>
      ) : null}
      {state.status === 'ready' && template && !has(isTemplate) ? (
        <p className={`text-sm ${hintClassName}`}>
          {m.website_paid_no_invoice({ name: template.name })}
        </p>
      ) : null}
    </div>
  )
}

function PaidInvoice({
  invoice,
  isWebsite,
  isTemplate,
}: {
  invoice: Payment
  isWebsite: (item: PaymentItem) => boolean
  isTemplate: (item: PaymentItem) => boolean
}) {
  const [downloading, setDownloading] = useState(false)
  const mine = invoice.items.filter(
    (item) =>
      isWebsite(item) ||
      isTemplate(item) ||
      item.kind === 'domain' ||
      item.kind === 'email',
  )
  const others = invoice.items.length - mine.length

  async function download() {
    setDownloading(true)
    try {
      await downloadInvoice(
        `/me/payments/${invoice.id}/invoice.pdf`,
        `${invoice.invoiceNumber}.pdf`,
      )
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : m.invoice_download_failed(),
      )
    } finally {
      setDownloading(false)
    }
  }

  return (
    <section
      aria-label={invoice.invoiceNumber}
      className="rounded-lg border border-[var(--line)] bg-white text-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] p-4">
        <div className="min-w-0">
          <h3 className="font-medium">{invoice.invoiceNumber}</h3>
          {invoice.paidAt ? (
            <p className={hintClassName}>
              {m.invoice_paid({
                date: formatDateTime(invoice.paidAt),
                method: paidWith(invoice),
              })}
            </p>
          ) : null}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={downloading}
          onClick={() => void download()}
        >
          {downloading ? (
            <LoaderCircle className="animate-spin" aria-hidden />
          ) : (
            <Download aria-hidden />
          )}
          {m.website_paid_download()}
        </Button>
      </div>
      <ul className="space-y-3 p-4">
        {mine.map((item, index) => (
          <li
            key={item.productId ?? index}
            className="flex items-start justify-between gap-4"
          >
            <div className="min-w-0">
              <p className="break-words">{item.name}</p>
              <p className={`text-xs break-words ${hintClassName}`}>
                {item.kind === 'domain'
                  ? domainLineLabel(item.quantity)
                  : item.kind === 'email'
                    ? emailLineLabel(item.months === 1 ? 1 : 12)
                    : isTemplate(item)
                      ? m.website_step_template()
                      : [
                          item.description,
                          periodLabel(item.quantity, item.durationDays),
                        ]
                          .filter(Boolean)
                          .join(' · ')}
              </p>
            </div>
            <p className="shrink-0 tabular-nums">
              {formatMoney(item.amount, invoice.currency)}
            </p>
          </li>
        ))}
        {others > 0 ? (
          <li className={hintClassName}>
            {others === 1
              ? m.website_paid_other()
              : m.website_paid_others({ count: others })}
          </li>
        ) : null}
        <li className="flex justify-between gap-4 border-t border-[var(--line)] pt-3 font-medium">
          <span>{m.common_total()}</span>
          <span className="tabular-nums">
            {formatMoney(invoice.amount, invoice.currency)}
          </span>
        </li>
      </ul>
    </section>
  )
}
