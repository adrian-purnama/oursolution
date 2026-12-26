import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import toast from 'react-hot-toast'
import { LoaderCircle } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { Switch } from '#/components/ui/switch'
import { apiFetch } from '#/lib/api'
import { formatIdr, formatMoney } from '#/lib/billing'
import { withMarkup } from '#/lib/domain'
import { MAIL_PATH, storageLabel } from '#/lib/email'
import type { EmailPlan, EmailSettings } from '#/lib/email'
import { cardClassName, hintClassName } from '#/lib/ui-classes'

type PlanDraft = { enabled: boolean; month: string; year: string }
type Draft = { markup: string; plans: Record<string, PlanDraft> }

function textOf(price: number | null): string {
  return price === null ? '' : String(price)
}

function priceOf(text: string): number | null {
  return text === '' ? null : Number(text)
}

function draftOf({ markupPercent, plans }: EmailSettings): Draft {
  return {
    markup: markupPercent === null ? '' : String(markupPercent),
    plans: Object.fromEntries(
      plans.map(({ plan, enabled, manualPriceIdr, manualMonthPriceIdr }) => [
        plan,
        {
          enabled,
          month: textOf(manualMonthPriceIdr),
          year: textOf(manualPriceIdr),
        },
      ]),
    ),
  }
}

/** Why customers cannot buy real email now, or null. */
function notSelling(settings: EmailSettings): string | null {
  if (!settings.configured) {
    return 'Email is not for sale: the server has no FAIVELO_PARTNER_KEY.'
  }
  if (!settings.selling) {
    return 'Email is not for sale yet. Set a markup and turn on a plan.'
  }
  return settings.testMode
    ? 'Test key: no real email is sent. On the live site only admins see the Email tab until you use a live key.'
    : null
}

/** Admin: what email costs us, and what customers pay for it. */
export default function MailPricingForm() {
  const [settings, setSettings] = useState<EmailSettings | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)

  function show(next: EmailSettings) {
    setSettings(next)
    setDraft(draftOf(next))
  }

  async function load() {
    try {
      const response = await apiFetch<EmailSettings>(`${MAIL_PATH}/settings`)
      setFailed(!response.data)
      if (response.data) show(response.data)
    } catch {
      setFailed(true)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  function change(plan: EmailPlan, next: Partial<PlanDraft>) {
    setDraft(
      (current) =>
        current && {
          ...current,
          plans: {
            ...current.plans,
            [plan]: { ...current.plans[plan], ...next },
          },
        },
    )
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!settings || !draft) return
    setBusy(true)
    try {
      const response = await apiFetch<EmailSettings>(`${MAIL_PATH}/settings`, {
        method: 'PUT',
        body: JSON.stringify({
          markupPercent: draft.markup === '' ? null : Number(draft.markup),
          plans: settings.plans.map(({ plan }) => {
            const { enabled, month, year } = draft.plans[plan]
            return {
              plan,
              enabled,
              manualMonthPriceIdr: priceOf(month),
              manualPriceIdr: priceOf(year),
            }
          }),
        }),
      })
      if (!response.data) {
        toast.error(response.message || 'Could not save')
        return
      }
      show(response.data)
      toast.success('Saved')
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setBusy(false)
    }
  }

  if (failed) {
    return (
      <div className={`${cardClassName} px-4 py-8 text-center`}>
        <p className={`mb-3 ${hintClassName}`}>Prices could not be loaded.</p>
        <Button type="button" variant="outline" onClick={() => void load()}>
          Retry
        </Button>
      </div>
    )
  }
  if (!settings || !draft) {
    return (
      <p className={`flex items-center gap-2 py-4 text-sm ${hintClassName}`}>
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        Loading prices…
      </p>
    )
  }

  const warning = notSelling(settings)
  return (
    <form onSubmit={(event) => void save(event)} className="space-y-5">
      {warning ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {warning}
        </p>
      ) : null}

      <div className={`${cardClassName} space-y-1.5 p-4`}>
        <Label htmlFor="mail-markup">Markup (%)</Label>
        <Input
          id="mail-markup"
          className="max-w-40"
          inputMode="numeric"
          placeholder="Not set"
          value={draft.markup}
          onChange={(event) =>
            setDraft({
              ...draft,
              markup: event.target.value.replace(/\D/g, '').slice(0, 3),
            })
          }
        />
        <p className={`text-xs ${hintClassName}`}>
          Added to Faivelo&apos;s price, rounded up to the nearest Rp 1.000.
          {settings.usdToIdr
            ? ` $1 is ${formatIdr(Math.round(settings.usdToIdr))} today.`
            : " Today's dollar rate is unknown: only fixed prices are sold."}
        </p>
      </div>

      <ul
        className={`${cardClassName} divide-y divide-[var(--line)] overflow-hidden`}
      >
        {settings.plans.map((row) => {
          const { plan } = row
          const { enabled, month, year } = draft.plans[plan]
          const name = storageLabel(row.storageGb)
          const markup = priceOf(draft.markup)
          return (
            <li key={plan} className="space-y-3 px-4 py-4">
              <div className="flex items-center gap-3">
                <Switch
                  checked={enabled}
                  aria-label={`Sell ${name}`}
                  onCheckedChange={(value) => change(plan, { enabled: value })}
                />
                <p className="text-sm font-medium">{name}</p>
              </div>
              <div className="space-y-3">
                <PriceRow
                  id={`mail-${plan}-month`}
                  period="Month"
                  costUsdCents={row.costUsdCentsMonth}
                  costIdr={row.monthCostIdr}
                  markup={markup}
                  sold={enabled}
                  value={month}
                  onChange={(value) => change(plan, { month: value })}
                />
                <PriceRow
                  id={`mail-${plan}-year`}
                  period="Year"
                  costUsdCents={row.costUsdCentsYear}
                  costIdr={row.costIdr}
                  markup={markup}
                  sold={enabled}
                  value={year}
                  onChange={(value) => change(plan, { year: value })}
                />
              </div>
            </li>
          )
        })}
      </ul>
      <p className={`text-xs ${hintClassName}`}>
        Prices are for one domain. Customers choose monthly or yearly. Type a
        fixed price in rupiah to skip the markup. Faivelo bills us each month in
        dollars. New prices count for new orders and renewals.
      </p>
      <Button type="submit" disabled={busy}>
        {busy ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
        Save
      </Button>
    </form>
  )
}

/** What a month or a year costs us, and what the customer pays for it. */
function PriceRow({
  id,
  period,
  costUsdCents,
  costIdr,
  markup,
  sold,
  value,
  onChange,
}: {
  id: string
  period: 'Month' | 'Year'
  costUsdCents: number
  costIdr: number | null
  markup: number | null
  sold: boolean
  /** The fixed price as typed; empty: the markup decides. */
  value: string
  onChange: (next: string) => void
}) {
  const price =
    priceOf(value) ??
    (costIdr !== null && markup !== null ? withMarkup(costIdr, markup) : null)
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm tabular-nums">
      <Label htmlFor={id} className="w-12">
        {period}
      </Label>
      <Input
        id={id}
        className="w-36"
        inputMode="numeric"
        placeholder="Use markup"
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))}
      />
      <p className={`min-w-48 flex-1 text-xs ${hintClassName}`}>
        Costs {formatMoney(costUsdCents, 'USD')}
        {costIdr === null ? '' : ` (${formatIdr(costIdr)})`}
      </p>
      <div className="w-44">
        <p className={sold ? 'font-medium' : hintClassName}>
          Sells for {price === null ? '—' : formatIdr(price)}
        </p>
        {price !== null && costIdr !== null && price < costIdr ? (
          <p className="text-xs text-amber-800">Less than it costs</p>
        ) : null}
      </div>
    </div>
  )
}
