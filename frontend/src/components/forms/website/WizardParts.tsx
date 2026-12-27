import { useCallback, useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Check, LoaderCircle } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { apiFetch } from '#/lib/api'
import type { PricingProduct } from '#/lib/product'
import { hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'
import { WEBSITE_STEPS, WEBSITE_STEP_LABELS } from '#/lib/website'
import type { WebsiteStep } from '#/lib/website'
import { m } from '#/paraglide/messages'

type ProductState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'none' }
  | { status: 'ready'; product: PricingProduct }

/** The website hosting product: there is at most one. */
export function useWebsiteProduct() {
  const [state, setState] = useState<ProductState>({ status: 'loading' })

  const load = useCallback(async () => {
    setState({ status: 'loading' })
    try {
      const response = await apiFetch<PricingProduct | null>(
        '/products/website',
      )
      if (!response.success) {
        setState({ status: 'error' })
        return
      }
      // None, or not sold where the visitor is.
      const product = response.data
      setState(
        product && product.price !== null
          ? { status: 'ready', product }
          : { status: 'none' },
      )
    } catch {
      setState({ status: 'error' })
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return { state, reload: load }
}

/** Instead of the wizard: the product is loading, failed or not sold. */
export function WebsiteProductNotice({
  state,
  onRetry,
}: {
  state: Exclude<ProductState, { status: 'ready' }>
  onRetry: () => void
}) {
  if (state.status === 'loading') {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-[var(--muted)]">
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        {m.website_loading()}
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <p className="text-sm text-[var(--muted)]">{m.website_load_failed()}</p>
        <Button type="button" variant="outline" onClick={onRetry}>
          {m.common_retry()}
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center">
      <p className="text-sm text-[var(--muted)]">{m.website_not_sold()}</p>
      <Button asChild variant="outline">
        <Link to="/pricing" className="no-underline">
          {m.dash_shop()}
        </Link>
      </Button>
    </div>
  )
}

/** What a step asks, in one line, and why. */
export function StepHeader({
  step,
  title,
  body,
}: {
  step: WebsiteStep
  title: string
  body?: string
}) {
  return (
    <div className="mb-8 text-center">
      {/* Wider screens name the steps along the top. */}
      <p className={`mb-1 text-sm sm:hidden ${hintClassName}`}>
        {m.website_step_count({
          step: WEBSITE_STEPS.indexOf(step) + 1,
          total: WEBSITE_STEPS.length,
        })}
      </p>
      <h2
        id="website-step-title"
        className="text-2xl font-medium tracking-tight text-balance"
      >
        {title}
      </h2>
      {body ? (
        <p
          className={`mx-auto mt-2 max-w-xl text-sm text-pretty ${hintClassName}`}
        >
          {body}
        </p>
      ) : null}
    </div>
  )
}

/**
 * The steps as one connected path, filled in up to where the customer is;
 * a step behind them opens again. On a phone only the dots show.
 */
export function Stepper({
  current,
  onGo,
}: {
  current: WebsiteStep
  onGo: (step: WebsiteStep) => void
}) {
  const at = WEBSITE_STEPS.indexOf(current)
  return (
    <nav aria-label={m.website_steps_aria()} className="mx-auto max-w-2xl">
      <ol className="grid grid-cols-5">
        {WEBSITE_STEPS.map((step, index) => {
          const done = index < at
          const active = index === at
          const content = (
            <>
              <span
                className={cn(
                  'flex size-7 items-center justify-center rounded-full border text-xs font-medium tabular-nums transition-colors duration-300 motion-reduce:transition-none',
                  done && 'border-primary bg-primary text-primary-foreground',
                  active &&
                    'border-primary bg-white text-primary ring-4 ring-primary/15',
                  !done &&
                    !active &&
                    'border-[var(--line)] bg-white text-[var(--muted)]',
                )}
                aria-hidden
              >
                {done ? <Check className="size-3.5" /> : index + 1}
              </span>
              <span
                className={cn(
                  'sr-only sm:not-sr-only',
                  active
                    ? 'font-medium text-[var(--ink)]'
                    : done
                      ? 'text-[var(--ink)]'
                      : 'text-[var(--muted)]',
                )}
              >
                {WEBSITE_STEP_LABELS[step]}
              </span>
            </>
          )
          const className =
            'relative flex w-full flex-col items-center gap-2 text-center text-sm'
          return (
            <li
              key={step}
              aria-current={active ? 'step' : undefined}
              className="relative"
            >
              {index === WEBSITE_STEPS.length - 1 ? null : (
                <span
                  className="absolute top-[13px] left-[calc(50%+1.375rem)] h-0.5 w-[calc(100%-2.75rem)] overflow-hidden rounded-full bg-[var(--line)]"
                  aria-hidden
                >
                  <span
                    className={cn(
                      'block size-full origin-left bg-primary transition-transform duration-500 ease-out motion-reduce:transition-none',
                      done ? 'scale-x-100' : 'scale-x-0',
                    )}
                  />
                </span>
              )}
              {done ? (
                <button
                  type="button"
                  className={cn(className, 'cursor-pointer hover:underline')}
                  onClick={() => onGo(step)}
                >
                  {content}
                </button>
              ) : (
                <span className={className}>{content}</span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
