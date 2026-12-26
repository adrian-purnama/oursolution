import { useId, useState } from 'react'
import { Link } from '@tanstack/react-router'
import ChoiceCard from '#/components/forms/website/ChoiceCard'
import { Checkbox } from '#/components/ui/checkbox'
import { emailPriceLabel, storageLabel } from '#/lib/email'
import type { EmailMonths, EmailOffer, EmailPlan } from '#/lib/email'
import { hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

type Picked = { plan: EmailPlan; months: EmailMonths }

/** The plan being picked: always one that is sold. */
export function useEmailPlan(offers: EmailOffer[], before?: Picked | null) {
  const [picked, setPicked] = useState<Picked>(before ?? offers[0])
  const same = offers.filter(({ months }) => months === picked.months)
  // A plan may be sold for one of the two periods only.
  const shown = same.length > 0 ? same : offers
  const offer = shown.find(({ plan }) => plan === picked.plan) ?? shown[0]
  return { offer, shown, setPicked }
}

/** How much storage, paid by the month or the year. */
export default function EmailPlanPicker({
  offers,
  plan: { offer, shown, setPicked },
}: {
  offers: EmailOffer[]
  plan: ReturnType<typeof useEmailPlan>
}) {
  const id = useId()
  const periods = ([1, 12] as const).filter((period) =>
    offers.some(({ months }) => months === period),
  )
  return (
    <fieldset>
      <legend className="sr-only">{m.email_plan()}</legend>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium" aria-hidden>
          {m.email_plan()}
        </p>
        {periods.length > 1 ? (
          <div
            role="radiogroup"
            aria-label={m.email_period()}
            className="inline-flex rounded-lg border border-[var(--line)] bg-white p-0.5"
          >
            {periods.map((months) => (
              <label
                key={months}
                className={cn(
                  'cursor-pointer rounded-md px-3 py-1.5 text-sm transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring',
                  offer.months === months
                    ? 'bg-primary text-primary-foreground'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]',
                )}
              >
                <input
                  type="radio"
                  name={`${id}-period`}
                  className="sr-only"
                  checked={offer.months === months}
                  onChange={() => setPicked({ plan: offer.plan, months })}
                />
                {months === 1 ? m.email_monthly() : m.email_yearly()}
              </label>
            ))}
          </div>
        ) : null}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {shown.map((item) => (
          <ChoiceCard
            key={item.plan}
            group={`${id}-plan`}
            checked={offer.plan === item.plan}
            title={storageLabel(item.storageGb)}
            note={emailPriceLabel(item)}
            onPick={() => setPicked({ plan: item.plan, months: item.months })}
          />
        ))}
      </div>
      <p className={`mt-2 text-sm ${hintClassName}`}>{m.email_plan_hint()}</p>
    </fieldset>
  )
}

export function EmailTerms({
  accepted,
  onChange,
}: {
  accepted: boolean
  onChange: (accepted: boolean) => void
}) {
  const id = useId()
  return (
    <div className="flex items-start gap-2.5 text-sm">
      <Checkbox
        id={id}
        className="mt-0.5"
        checked={accepted}
        onCheckedChange={(value) => onChange(value === true)}
      />
      <label htmlFor={id}>
        {m.email_accept()}{' '}
        <Link
          to="/terms"
          hash="email"
          target="_blank"
          className="underline underline-offset-2"
        >
          {m.email_terms_link()}
        </Link>
        {' · '}
        <Link
          to="/sending-rules"
          target="_blank"
          className="underline underline-offset-2"
        >
          {m.email_sending_link()}
        </Link>
      </label>
    </div>
  )
}
