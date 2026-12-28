import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Ellipsis,
  LoaderCircle,
  Send,
  Trash2,
} from 'lucide-react'
import BillLines, { TotalDiscount } from '#/components/forms/admin/BillLines'
import Chips from '#/components/forms/admin/Chips'
import {
  AcceptQuotationDialog,
  DeleteQuotationDialog,
  SendQuotationDialog,
} from '#/components/forms/admin/QuotationDialogs'
import UserMultiSelect from '#/components/forms/admin/UserMultiSelect'
import InvoiceDetail from '#/components/forms/billing/InvoiceDetail'
import { TotalsList } from '#/components/forms/billing/PricedTable'
import {
  QuotationBadge,
  QuotationTable,
} from '#/components/forms/quotation/QuotationParts'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { Textarea } from '#/components/ui/textarea'
import type { AdminUserDetail } from '#/lib/adminUser'
import { apiDownload, apiFetch } from '#/lib/api'
import {
  MAX_DAYS,
  NO_DISCOUNT,
  billProblem,
  lineBodies,
  storePriceOf,
  toDiscountBody,
  toDiscountInput,
  toDraft,
  toWhole,
  totalsOf,
  typedAmount,
} from '#/lib/billDraft'
import type { BillDraft, DiscountInput, WebsitesOf } from '#/lib/billDraft'
import type { Currency } from '#/lib/billing'
import type { Product } from '#/lib/product'
import { customerLabel, formatDay } from '#/lib/quotation'
import type { Quotation, QuotationLang } from '#/lib/quotation'
import { hintClassName } from '#/lib/ui-classes'
import { useWebsitesOf } from '#/lib/useWebsitesOf'
import { cn } from '#/lib/utils'

const QUICK_DAYS = [7, 14, 30]
const LANGS: { key: QuotationLang; label: string }[] = [
  { key: 'id', label: 'Indonesia' },
  { key: 'en', label: 'English' },
]
const CURRENCIES: { key: Currency; label: string }[] = [
  { key: 'IDR', label: 'IDR (Rp)' },
  { key: 'USD', label: 'USD ($)' },
]

type Draft = BillDraft & {
  hasAccount: boolean
  user: { id: string; email: string } | null
  name: string
  company: string
  email: string
  phone: string
  lang: QuotationLang
  note: string
  validDays: string
  dueDays: string
}

const EMPTY: Draft = {
  hasAccount: true,
  user: null,
  name: '',
  company: '',
  email: '',
  phone: '',
  lang: 'id',
  currency: 'IDR',
  lines: [],
  discount: NO_DISCOUNT,
  note: '',
  validDays: '14',
  dueDays: '7',
}

function draftOf(quotation: Quotation): Draft {
  const { customer, userId, userEmail, currency } = quotation
  return {
    hasAccount: userId !== null,
    user: userId && userEmail ? { id: userId, email: userEmail } : null,
    name: customer.name ?? '',
    company: customer.company ?? '',
    email: customer.email ?? '',
    phone: customer.phone ?? '',
    lang: quotation.lang,
    currency,
    lines: quotation.lines.map((line) => toDraft(line, currency)),
    discount: toDiscountInput(quotation.discount, currency),
    note: quotation.note ?? '',
    validDays: String(quotation.validDays),
    dueDays: String(quotation.dueDays),
  }
}

/** What stops it from being saved, or null. */
function problemOf(
  draft: Draft,
  products: Product[],
  websites: WebsitesOf | null,
): string | null {
  if (draft.hasAccount && !draft.user) return 'Choose a user'
  const { name, company, email, phone } = draft
  if (!draft.hasAccount && !`${name}${company}${email}${phone}`.trim()) {
    return 'Fill in at least one of name, company, email or WhatsApp'
  }
  const problem = billProblem(draft, products, websites)
  if (problem) return problem
  for (const [label, value] of [
    ['Days valid', draft.validDays],
    ['Days to pay', draft.dueDays],
  ]) {
    const days = toWhole(value)
    if (!days || days > MAX_DAYS) return `${label} must be 1 to ${MAX_DAYS}`
  }
  return null
}

function bodyOf(
  draft: Draft,
  products: Product[],
  websites: WebsitesOf | null,
) {
  return {
    userId: draft.hasAccount ? draft.user?.id : null,
    customer: {
      name: draft.name,
      company: draft.company,
      email: draft.hasAccount ? null : draft.email,
      phone: draft.phone,
    },
    lang: draft.lang,
    currency: draft.currency,
    lines: lineBodies(draft, products, websites),
    discount: toDiscountBody(draft.discount, draft.currency),
    note: draft.note,
    validDays: toWhole(draft.validDays),
    dueDays: toWhole(draft.dueDays),
  }
}

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready' }

/** Admin: write a quotation, send it, and turn it into an invoice. */
export default function QuotationEditorForm({
  quotationId,
  userId,
}: {
  /** Missing: a new one. */
  quotationId?: string
  /** A new one for this user. */
  userId?: string
}) {
  const navigate = useNavigate()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [products, setProducts] = useState<Product[]>([])
  const [quotation, setQuotation] = useState<Quotation | null>(null)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  /** The draft as last saved: anything else is not saved yet. */
  const [savedDraft, setSavedDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)
  const [dialog, setDialog] = useState<'send' | 'accept' | 'delete' | null>(
    null,
  )
  const [showInvoice, setShowInvoice] = useState(false)
  /** The amounts typed in the other currency, for switching back. */
  const parked = useRef<Partial<Record<Currency, Draft>>>({})

  function keep(next: Quotation) {
    const nextDraft = draftOf(next)
    setQuotation(next)
    setDraft(nextDraft)
    setSavedDraft(nextDraft)
  }

  async function load() {
    setState({ status: 'loading' })
    try {
      const [list, existing, user] = await Promise.all([
        apiFetch<Product[]>('/admin/products'),
        quotationId
          ? apiFetch<Quotation>(`/admin/quotations/${quotationId}`)
          : null,
        userId ? apiFetch<AdminUserDetail>(`/admin/users/${userId}`) : null,
      ])
      const failed = [existing, user, list].find((res) => res && !res.success)
      if (failed) {
        setState({
          status: 'error',
          message: failed.message || 'Could not load the quotation',
        })
        return
      }
      setProducts((list.data ?? []).filter((product) => !product.deletedAt))
      if (existing?.data) keep(existing.data)
      if (user?.data) {
        const { id, email } = user.data
        setDraft((current) => ({ ...current, user: { id, email } }))
      }
      setState({ status: 'ready' })
    } catch {
      setState({ status: 'error', message: 'Unable to reach the server' })
    }
  }

  useEffect(() => {
    void load()
  }, [quotationId, userId])

  const patch = (next: Partial<Draft>) =>
    setDraft((current) => ({ ...current, ...next }))

  /**
   * Store prices follow the currency. An amount that was typed cannot: it is
   * asked for again, or comes back when switching back.
   */
  function switchCurrency(currency: Currency) {
    if (currency === draft.currency) return
    parked.current[draft.currency] = draft
    const before = parked.current[currency]
    const keptPercent = (discount: DiscountInput) =>
      discount.kind === 'percent' ? discount : null
    patch({
      currency,
      lines: draft.lines.map((line) => {
        const same = before?.lines.find(({ key }) => key === line.key)
        const store = storePriceOf(products, line, currency)
        return {
          ...line,
          price:
            same?.price ?? (store === null ? '' : typedAmount(store, currency)),
          discount:
            keptPercent(line.discount) ??
            (same?.discount.kind === 'amount'
              ? same.discount
              : { kind: 'amount', value: '' }),
        }
      }),
      discount:
        keptPercent(draft.discount) ??
        (before?.discount.kind === 'amount'
          ? before.discount
          : { kind: 'amount', value: '' }),
    })
  }

  const { currency } = draft
  const websites = useWebsitesOf(
    draft.hasAccount ? (draft.user?.id ?? null) : null,
  )
  const isDirty = draft !== savedDraft

  /** Saves what changed. Null when it could not be saved. */
  async function save(): Promise<Quotation | null> {
    if (quotation && !isDirty) return quotation
    const problem = problemOf(draft, products, websites)
    if (problem) {
      toast.error(problem)
      return null
    }
    setSaving(true)
    try {
      const res = await apiFetch<Quotation>(
        quotation ? `/admin/quotations/${quotation.id}` : '/admin/quotations',
        {
          method: quotation ? 'PUT' : 'POST',
          body: JSON.stringify(bodyOf(draft, products, websites)),
        },
      )
      if (!res.success || !res.data) {
        toast.error(res.message || 'Could not save the quotation')
        return null
      }
      keep(res.data)
      return res.data
    } catch {
      toast.error('Unable to reach the server')
      return null
    } finally {
      setSaving(false)
    }
  }

  /** A new one gets its own address, so reloading keeps it. */
  function settle(saved: Quotation) {
    if (quotationId) return
    void navigate({
      to: '/admin/quotations/$quotationId',
      params: { quotationId: saved.id },
      replace: true,
    })
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const saved = await save()
    if (!saved) return
    toast.success(`${saved.number} saved`)
    settle(saved)
  }

  async function saveThen(next: 'send' | 'accept') {
    if (await save()) setDialog(next)
  }

  async function duplicate() {
    if (!quotation) return
    try {
      const res = await apiFetch<Quotation>(
        `/admin/quotations/${quotation.id}/duplicate`,
        { method: 'POST' },
      )
      if (!res.success || !res.data) {
        toast.error(res.message || 'Could not copy the quotation')
        return
      }
      toast.success(res.message)
      void navigate({
        to: '/admin/quotations/$quotationId',
        params: { quotationId: res.data.id },
      })
    } catch {
      toast.error('Unable to reach the server')
    }
  }

  async function download() {
    const saved = await save()
    if (!saved) return
    try {
      await apiDownload(
        `/admin/quotations/${saved.id}/quotation.pdf`,
        `${saved.number}.pdf`,
        'Could not download the PDF',
      )
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Could not download the PDF',
      )
    }
  }

  if (state.status === 'loading') {
    return (
      <p className="flex items-center gap-2 py-12 text-sm text-[var(--muted)]">
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        Loading…
      </p>
    )
  }
  if (state.status === 'error') {
    return (
      <div className="flex flex-col items-start gap-3 py-12">
        <p className="text-sm text-[var(--muted)]">{state.message}</p>
        <Button type="button" variant="outline" onClick={() => void load()}>
          Retry
        </Button>
      </div>
    )
  }

  const isAccepted = quotation?.status === 'accepted'
  const canInvoice = !isAccepted || quotation.invoiceEnded

  return (
    <div className="mx-auto w-full max-w-5xl text-[var(--ink)]">
      <Link
        to="/admin/quotations"
        className={cn(
          hintClassName,
          'mb-4 inline-flex items-center gap-1.5 no-underline hover:text-[var(--ink)]',
        )}
      >
        <ArrowLeft className="size-4" aria-hidden />
        All quotations
      </Link>

      <div className="mb-5 flex items-start justify-between gap-3 sm:mb-8">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-2xl font-medium tracking-tight">
              {quotation?.number ?? 'New quotation'}
            </h1>
            {quotation ? <QuotationBadge state={quotation.status} /> : null}
          </div>
          {quotation ? <StatusLine quotation={quotation} /> : null}
        </div>
        {quotation ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="More actions"
              >
                <Ellipsis className="size-4" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => void download()}>
                <Download aria-hidden />
                Download PDF
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void duplicate()}>
                <Copy aria-hidden />
                Duplicate
              </DropdownMenuItem>
              {canInvoice ? (
                <DropdownMenuItem onSelect={() => void saveThen('accept')}>
                  <Check aria-hidden />
                  {isAccepted
                    ? 'Make the invoice again'
                    : 'Customer agreed: make invoice'}
                </DropdownMenuItem>
              ) : null}
              {isAccepted ? null : (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => setDialog('delete')}
                  >
                    <Trash2 aria-hidden />
                    Delete
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      {quotation && isAccepted ? (
        <div className="space-y-5">
          <p className="text-sm">
            {customerLabel(quotation)}
            <span className="text-[var(--muted)]">
              {' · '}
              {quotation.userEmail}
            </span>
          </p>
          <QuotationTable quotation={quotation} />
          {quotation.note ? (
            <p className="text-sm whitespace-pre-line text-[var(--muted)]">
              {quotation.note}
            </p>
          ) : null}
          {quotation.invoiceEnded ? (
            <p className="text-sm text-amber-700">
              Invoice {quotation.invoiceNumber} ended without being paid.
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {quotation.invoiceEnded ? (
              <Button type="button" onClick={() => setDialog('accept')}>
                Make the invoice again
              </Button>
            ) : null}
            {quotation.paymentId ? (
              <Button
                type="button"
                variant={quotation.invoiceEnded ? 'outline' : 'default'}
                onClick={() => setShowInvoice(true)}
              >
                Open {quotation.invoiceNumber}
              </Button>
            ) : null}
          </div>
        </div>
      ) : (
        <form
          className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start"
          onSubmit={(event) => void handleSubmit(event)}
        >
          <div className="min-w-0 space-y-8">
            <CustomerFields draft={draft} onChange={patch} />

            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-medium">Items</h2>
                <Chips
                  label="Currency of the prices"
                  options={CURRENCIES}
                  value={currency}
                  onPick={(key) => switchCurrency(key as Currency)}
                />
              </div>
              {currency === 'USD' ? (
                <p className={hintClassName}>
                  The customer pays by card, charged in rupiah at the rate of
                  the day they accept.
                </p>
              ) : null}
              <BillLines
                draft={draft}
                products={products}
                websites={websites}
                onChange={(lines) => patch({ lines })}
              />
            </section>

            <section className="space-y-1.5">
              <Label htmlFor="quotation-note">
                Note for the customer{' '}
                <span className="font-normal text-[var(--muted)]">
                  (optional)
                </span>
              </Label>
              <Textarea
                id="quotation-note"
                rows={3}
                maxLength={2000}
                value={draft.note}
                placeholder="e.g. What is included, how long the work takes"
                onChange={(event) => patch({ note: event.target.value })}
              />
            </section>
          </div>

          <aside className="space-y-5 rounded-xl border border-[var(--line)] bg-white p-4 lg:sticky lg:top-24">
            <TotalDiscount
              draft={draft}
              onChange={(discount) => patch({ discount })}
            />

            <TotalsList
              totals={totalsOf(draft)}
              currency={currency}
              className="border-y border-[var(--line)] py-4"
            />

            <div className="space-y-3">
              <DaysRow
                id="quotation-valid"
                label="Valid for (days)"
                value={draft.validDays}
                onChange={(validDays) => patch({ validDays })}
              />
              <Chips
                label="Quick days valid"
                options={QUICK_DAYS.map((n) => ({
                  key: String(n),
                  label: `${n} days`,
                }))}
                value={draft.validDays}
                onPick={(validDays) => patch({ validDays })}
              />
              <DaysRow
                id="quotation-due"
                label="Days to pay"
                value={draft.dueDays}
                onChange={(dueDays) => patch({ dueDays })}
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium">Language</span>
                <Chips
                  label="Language of the quotation"
                  options={LANGS}
                  value={draft.lang}
                  onPick={(lang) => patch({ lang: lang as QuotationLang })}
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Button
                type="button"
                disabled={saving}
                onClick={() => void saveThen('send')}
              >
                <Send className="size-4" aria-hidden />
                {quotation?.status === 'sent' ? 'Send again' : 'Send'}
              </Button>
              <Button
                type="submit"
                variant="outline"
                disabled={saving || (quotation !== null && !isDirty)}
              >
                {saving
                  ? 'Saving…'
                  : quotation && !isDirty
                    ? 'Saved'
                    : quotation?.status === 'sent'
                      ? 'Save changes'
                      : 'Save draft'}
              </Button>
              {quotation?.status === 'sent' && isDirty ? (
                <p className={hintClassName}>
                  The customer sees the changes on the same link.
                </p>
              ) : null}
            </div>
          </aside>
        </form>
      )}

      {quotation ? (
        <>
          <SendQuotationDialog
            quotation={quotation}
            open={dialog === 'send'}
            onOpenChange={(open) => {
              setDialog(open ? 'send' : null)
              if (!open) settle(quotation)
            }}
            onChange={keep}
          />
          <AcceptQuotationDialog
            quotation={quotation}
            open={dialog === 'accept'}
            onOpenChange={(open) => setDialog(open ? 'accept' : null)}
            onChange={keep}
          />
          <DeleteQuotationDialog
            quotation={quotation}
            open={dialog === 'delete'}
            onOpenChange={(open) => setDialog(open ? 'delete' : null)}
            onDeleted={() => void navigate({ to: '/admin/quotations' })}
          />
          <Dialog open={showInvoice} onOpenChange={setShowInvoice}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle className="sr-only">Invoice</DialogTitle>
              </DialogHeader>
              {quotation.paymentId ? (
                <InvoiceDetail paymentId={quotation.paymentId} admin />
              ) : null}
            </DialogContent>
          </Dialog>
        </>
      ) : null}
    </div>
  )
}

function StatusLine({ quotation }: { quotation: Quotation }) {
  const { status, validUntil, acceptedAt, declinedAt, declineReason } =
    quotation
  let line = `Made ${formatDay(quotation.createdAt)}`
  if (status === 'sent' && validUntil) {
    line = `Open until ${formatDay(validUntil)}`
  } else if (status === 'expired' && validUntil) {
    line = `Ended ${formatDay(validUntil)}. Send it again to reopen it.`
  } else if (status === 'accepted' && acceptedAt) {
    line = `Accepted ${formatDay(acceptedAt)}`
  } else if (status === 'declined' && declinedAt) {
    line = `Declined ${formatDay(declinedAt)}${declineReason ? `: “${declineReason}”` : ''}`
  }
  return <p className="mt-1 text-sm text-[var(--muted)]">{line}</p>
}

function CustomerFields({
  draft,
  onChange,
}: {
  draft: Draft
  onChange: (patch: Partial<Draft>) => void
}) {
  const field = (
    key: 'name' | 'company' | 'email' | 'phone',
    label: string,
    input: React.ComponentProps<typeof Input> = {},
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={`quotation-${key}`}>{label}</Label>
      <Input
        id={`quotation-${key}`}
        autoComplete="off"
        maxLength={120}
        value={draft[key]}
        onChange={(event) => onChange({ [key]: event.target.value })}
        {...input}
      />
    </div>
  )

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-medium">Customer</h2>
        <Chips
          label="Does the customer have an account"
          options={[
            { key: 'yes', label: 'Has an account' },
            { key: 'no', label: 'No account' },
          ]}
          value={draft.hasAccount ? 'yes' : 'no'}
          onPick={(key) => onChange({ hasAccount: key === 'yes' })}
        />
      </div>
      <div className="space-y-4 rounded-xl border border-[var(--line)] bg-white p-4">
        {draft.hasAccount ? (
          <UserMultiSelect
            single
            value={draft.user ? [draft.user] : []}
            onChange={(users) => onChange({ user: users.at(0) ?? null })}
          />
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          {field('name', 'Name', {
            placeholder: draft.hasAccount ? 'From their account' : undefined,
          })}
          {field('company', 'Company')}
          {draft.hasAccount
            ? null
            : field('email', 'Email', {
                type: 'email',
                maxLength: 254,
              })}
          {field('phone', 'WhatsApp', {
            type: 'tel',
            maxLength: 40,
            placeholder: draft.hasAccount
              ? 'From their account'
              : '0812 3456 7890',
          })}
        </div>
        <p className={hintClassName}>
          {draft.hasAccount
            ? 'All optional: what is empty comes from their account.'
            : 'Fill in at least one. Add an email to send it from here.'}
        </p>
      </div>
    </section>
  )
}

/** One setting per line: its name left, its number right. */
function DaysRow({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        className="h-8 w-16 text-right tabular-nums"
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))}
      />
    </div>
  )
}
