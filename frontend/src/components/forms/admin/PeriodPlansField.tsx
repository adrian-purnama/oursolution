import { Plus, Trash2 } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { formatIdr } from '#/lib/product'
import type { PeriodPlan } from '#/lib/product'
import { hintClassName } from '#/lib/ui-classes'

/** Same limits as the server (validation/product.ts). */
const MAX_PERIODS = 12
const MAX_DISCOUNT = 90
const QUICK_PERIODS = [3, 6, 12]

/** A plan as typed. */
export type PlanDraft = { key: string; periods: string; discount: string }

let nextKey = 0
function newPlan(periods = '', discount = ''): PlanDraft {
  nextKey += 1
  return { key: `plan-${nextKey}`, periods, discount }
}

export function toPlanDrafts(plans: PeriodPlan[]): PlanDraft[] {
  return plans.map((plan) =>
    newPlan(String(plan.periods), String(plan.discountPercent)),
  )
}

/** An empty discount is no discount. */
export function toPlansBody(plans: PlanDraft[]): PeriodPlan[] {
  return plans.map((plan) => ({
    periods: Number(plan.periods),
    discountPercent: Number(plan.discount),
  }))
}

function isWhole(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max
}

/** What is wrong with a plan, or null. */
function planProblem(plan: PlanDraft, all: PlanDraft[]): string | null {
  if (!isWhole(Number(plan.periods), 2, MAX_PERIODS)) {
    return `Periods must be a whole number from 2 to ${MAX_PERIODS}`
  }
  if (!isWhole(Number(plan.discount), 0, MAX_DISCOUNT)) {
    return `The discount must be a whole number from 0 to ${MAX_DISCOUNT}`
  }
  return all.some(
    (other) =>
      other.key !== plan.key && Number(other.periods) === Number(plan.periods),
  )
    ? `There are two plans of ${Number(plan.periods)} periods`
    : null
}

/** The first thing to fix before saving, or null. */
export function plansProblem(plans: PlanDraft[]): string | null {
  for (const plan of plans) {
    const problem = planProblem(plan, plans)
    if (problem) return problem
  }
  return null
}

/** Quick choices for paying several periods at once, with or without a discount. */
export default function PeriodPlansField({
  value,
  onChange,
  priceIdr,
  durationDays,
}: {
  value: PlanDraft[]
  onChange: (next: PlanDraft[]) => void
  /** The base variant's, for the example of what customers pay. */
  priceIdr: number
  durationDays: number
}) {
  const used = new Set(value.map((plan) => Number(plan.periods)))

  function patch(key: string, change: Partial<PlanDraft>) {
    onChange(
      value.map((plan) => (plan.key === key ? { ...plan, ...change } : plan)),
    )
  }

  /** What the customer sees for it, with the base variant's price. */
  function preview(plan: PlanDraft): string {
    const periods = Number(plan.periods)
    const discount = Number(plan.discount)
    if (discount === 0) {
      // As the server: past a discounted plan, its discount stays.
      const before = value
        .filter(
          (other) =>
            Number(other.discount) > 0 && Number(other.periods) < periods,
        )
        .sort((a, b) => Number(a.periods) - Number(b.periods))
        .at(-1)
      return before
        ? `A button that keeps the ${Number(before.discount)}% off of ${Number(before.periods)} periods`
        : 'A button at the normal price'
    }
    const each = Math.round((priceIdr * (100 - discount)) / 100)
    const days = durationDays > 0 ? ` for ${periods * durationDays} days` : ''
    return `${formatIdr(each * periods)}${days}, instead of ${formatIdr(priceIdr * periods)}`
  }

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">Payment plans</legend>
      <p className={`text-xs ${hintClassName}`}>
        Buttons at checkout for paying several periods at once, on every
        variant. A discount applies from that many periods up to the next one;
        leave it empty for no discount.
      </p>

      {value.length > 0 ? (
        <ul className="divide-y divide-[var(--line)] rounded-md border border-[var(--line)] bg-white">
          {value.map((plan, index) => {
            const problem = planProblem(plan, value)
            const touched = plan.periods !== '' && plan.discount !== ''
            return (
              <li
                key={plan.key}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5"
              >
                <label className="flex items-center gap-2 text-sm">
                  <Input
                    aria-label={`Plan ${index + 1}: periods`}
                    type="number"
                    inputMode="numeric"
                    min={2}
                    max={MAX_PERIODS}
                    step={1}
                    className="w-20"
                    value={plan.periods}
                    onChange={(event) =>
                      patch(plan.key, { periods: event.target.value })
                    }
                  />
                  periods
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Input
                    aria-label={`Plan ${index + 1}: discount in percent`}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={MAX_DISCOUNT}
                    step={1}
                    placeholder="0"
                    className="w-20"
                    value={plan.discount}
                    onChange={(event) =>
                      patch(plan.key, { discount: event.target.value })
                    }
                  />
                  % off
                </label>
                <p
                  className={`order-last w-full text-xs sm:order-none sm:w-auto sm:flex-1 ${
                    problem && touched ? 'text-red-600' : hintClassName
                  }`}
                >
                  {problem ? (touched ? problem : null) : preview(plan)}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="ml-auto text-[var(--muted)]"
                  aria-label={`Remove plan ${index + 1}`}
                  onClick={() =>
                    onChange(value.filter((other) => other.key !== plan.key))
                  }
                >
                  <Trash2 className="size-3.5" aria-hidden />
                </Button>
              </li>
            )
          })}
        </ul>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {QUICK_PERIODS.filter((periods) => !used.has(periods)).map(
          (periods) => (
            <Button
              key={periods}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onChange([...value, newPlan(String(periods))])}
            >
              <Plus className="size-3.5" aria-hidden />
              {periods} periods
            </Button>
          ),
        )}
        {value.length < MAX_PERIODS - 1 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange([...value, newPlan()])}
          >
            <Plus className="size-3.5" aria-hidden />
            Other
          </Button>
        ) : null}
      </div>
    </fieldset>
  )
}
