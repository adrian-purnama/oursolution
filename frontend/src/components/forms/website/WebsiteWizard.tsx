import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import { ArrowLeft, ArrowRight, Check, LoaderCircle } from 'lucide-react'
import CheckoutForm from '#/components/forms/billing/CheckoutForm'
import InvoiceDetail from '#/components/forms/billing/InvoiceDetail'
import ContactDetailsForm from '#/components/forms/profile/ContactDetailsForm'
import WebsitePaid from '#/components/forms/website/WebsitePaid'
import WebsiteTemplateStep from '#/components/forms/website/WebsiteTemplateStep'
import { Button } from '#/components/ui/button'
import { useAuth } from '#/context/authContext'
import { apiFetch } from '#/lib/api'
import { withSlot } from '#/lib/deployment'
import type { Deployment } from '#/lib/deployment'
import type { PricingProduct } from '#/lib/product'
import { setWebsiteTemplate } from '#/lib/template'
import { hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'
import {
  WEBSITE_STEPS,
  WEBSITE_STEP_LABELS,
  fetchWebsite,
  startWebsite,
  websiteLabel,
} from '#/lib/website'
import type { WebsiteStep } from '#/lib/website'
import { m } from '#/paraglide/messages'

type ProductState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'none' }
  | { status: 'ready'; product: PricingProduct }

/** The website hosting product: there is at most one. */
function useWebsiteProduct() {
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

type SiteState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; site: Deployment }

/**
 * The website being set up. Without a slot: the user's unfinished one, or
 * a new draft, whose slot then goes in the URL so a reload keeps it.
 */
function useWizardSite(
  productId: string | null,
  slot: number | undefined,
  onStarted: (site: Deployment) => void,
) {
  const [state, setState] = useState<SiteState>({ status: 'loading' })
  /** Goes up with every change, so a slow answer never undoes a newer one. */
  const version = useRef(0)

  /** Loads the website; resolves with it, or null when it failed. */
  const load = useCallback(
    async (quiet = false): Promise<Deployment | null> => {
      if (!productId) return null
      if (!quiet) setState({ status: 'loading' })
      try {
        const response =
          slot === undefined
            ? await startWebsite()
            : await fetchWebsite(productId, slot)
        if (!response.success || !response.data) {
          setState({
            status: 'error',
            message: response.message || m.website_load_failed(),
          })
          return null
        }
        version.current += 1
        setState({ status: 'ready', site: response.data })
        if (slot === undefined) onStarted(response.data)
        return response.data
      } catch {
        setState({ status: 'error', message: m.common_error_network_short() })
        return null
      }
    },
    [productId, slot],
  )

  useEffect(() => {
    void load()
  }, [load])

  const update = useCallback((site: Deployment) => {
    version.current += 1
    setState({ status: 'ready', site })
  }, [])

  /** Looks again without showing it; when that fails, nothing changes. */
  const refresh = useCallback(async () => {
    if (!productId || slot === undefined) return
    const asked = version.current
    try {
      const response = await fetchWebsite(productId, slot)
      if (response.success && response.data && version.current === asked) {
        update(response.data)
      }
    } catch {
      // The page keeps what it has.
    }
  }, [productId, slot, update])

  return { state, reload: load, refresh, update }
}

/**
 * Setting up a website, one step at a time: domain, template, the
 * customer's name and phone, payment, plugins, then turning it on. Each
 * run of the wizard is one website (a draft until it is turned on), so a
 * customer can set up as many as they like. Domain and plugins only explain
 * what is coming for now.
 */
export default function WebsiteWizard({
  variantId,
  slot,
  paymentId,
  step,
}: {
  variantId?: string
  /** Which of the user's websites; missing starts or resumes one. */
  slot?: number
  /** The invoice being paid at the payment step. */
  paymentId?: string
  step: WebsiteStep
}) {
  const navigate = useNavigate()
  const { state, reload } = useWebsiteProduct()
  const websiteProductId = state.status === 'ready' ? state.product.id : null

  const search = (
    next: WebsiteStep,
    nextSlot = slot,
    nextPayment?: string,
  ) => ({
    ...(websiteProductId ? { productId: websiteProductId } : {}),
    ...(variantId ? { variantId } : {}),
    ...(nextSlot !== undefined ? { slot: nextSlot } : {}),
    ...(nextPayment ? { paymentId: nextPayment } : {}),
    step: next,
  })
  const goTo = (next: WebsiteStep) =>
    void navigate({ to: '/websites/new', search: search(next) })
  const showPayment = (id: string | undefined) =>
    void navigate({
      to: '/websites/new',
      search: search('payment', slot, id),
      replace: true,
    })

  const site = useWizardSite(
    websiteProductId,
    slot,
    (started) =>
      void navigate({
        to: '/websites/new',
        search: search(step, started.slot),
        replace: true,
      }),
  )

  // Another tab may have paid or changed the choice meanwhile.
  const siteReady = site.state.status === 'ready'
  const { refresh } = site
  useEffect(() => {
    if (siteReady && (step === 'template' || step === 'payment')) {
      void refresh()
    }
  }, [step])

  if (state.status === 'loading') {
    return (
      <div className="flex items-center gap-2 py-16 text-sm text-[var(--muted)]">
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        {m.website_loading()}
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="flex flex-col items-start gap-3 py-12">
        <p className="text-sm text-[var(--muted)]">{m.website_load_failed()}</p>
        <Button type="button" variant="outline" onClick={() => void reload()}>
          {m.common_retry()}
        </Button>
      </div>
    )
  }

  if (state.status === 'none') {
    return (
      <div className="flex flex-col items-start gap-3 py-12">
        <p className="text-sm text-[var(--muted)]">{m.website_not_sold()}</p>
        <Button asChild variant="outline">
          <Link to="/pricing" className="no-underline">
            {m.dash_shop()}
          </Link>
        </Button>
      </div>
    )
  }

  if (site.state.status === 'loading') {
    return (
      <div className="flex items-center gap-2 py-16 text-sm text-[var(--muted)]">
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        {m.website_loading()}
      </div>
    )
  }
  if (site.state.status === 'error') {
    return (
      <div className="flex flex-col items-start gap-3 py-12">
        <p className="text-sm text-[var(--muted)]">{site.state.message}</p>
        <Button
          type="button"
          variant="outline"
          onClick={() => void site.reload()}
        >
          {m.common_retry()}
        </Button>
      </div>
    )
  }

  const product = state.product
  const website = site.state.site
  const index = WEBSITE_STEPS.indexOf(step)
  const next = WEBSITE_STEPS[index + 1] as WebsiteStep | undefined
  const back = index > 0 ? WEBSITE_STEPS[index - 1] : undefined

  return (
    <div className="grid gap-8 md:grid-cols-[13rem_minmax(0,1fr)]">
      <Stepper current={step} />
      {/* The template gallery uses the whole width; the rest reads better narrow. */}
      <section
        aria-labelledby="website-step-title"
        className={cn('min-w-0', step !== 'template' && 'max-w-[38rem]')}
      >
        {website.site ? (
          <p className={`mb-3 font-mono text-[13px] ${hintClassName}`}>
            {m.website_wizard_address({
              address: websiteLabel(website.site.name),
            })}
          </p>
        ) : null}
        <h2 id="website-step-title" className="mb-1 text-lg font-medium">
          {WEBSITE_STEP_LABELS[step]}
        </h2>
        {step === 'domain' ? (
          <Placeholder
            text={m.website_domain_body()}
            soon={m.website_domain_soon()}
          />
        ) : null}
        {step === 'template' ? (
          <WebsiteTemplateStep website={website} onChange={site.update} />
        ) : null}
        {step === 'identity' ? (
          <IdentityStep onDone={() => goTo('payment')} />
        ) : null}
        {step === 'payment' ? (
          <PaymentStep
            product={product}
            website={website}
            variantId={variantId}
            paymentId={paymentId}
            onPaymentCreated={(id) => showPayment(id)}
            onRetry={() => {
              void site.refresh().then(() => showPayment(undefined))
            }}
            onWithoutTemplate={async () => {
              const response = await setWebsiteTemplate(
                product.id,
                website.slot,
                null,
              )
              if (response.success && response.data) {
                site.update(response.data)
                return
              }
              toast.error(response.message || m.website_template_failed())
              await site.reload()
            }}
            onPaid={async () => {
              // Then this step shows what was paid, or asks for what is
              // left (a template chosen after an old invoice).
              if (await site.reload(true)) showPayment(undefined)
            }}
          />
        ) : null}
        {step === 'plugins' ? (
          <Placeholder
            text={m.website_plugins_body()}
            soon={m.website_plugins_soon()}
          />
        ) : null}
        {step === 'activate' ? (
          <ActivateStep website={website} onFix={(fix) => goTo(fix)} />
        ) : null}

        {/* The identity form has its own submit button; payment has Continue once paid. */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-6">
          {back ? (
            <Button type="button" variant="ghost" onClick={() => goTo(back)}>
              <ArrowLeft className="size-4" aria-hidden />
              {m.website_back()}
            </Button>
          ) : (
            <span />
          )}
          {next && step !== 'identity' && step !== 'payment' ? (
            <Button type="button" onClick={() => goTo(next)}>
              {m.website_continue()}
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          ) : null}
          {step === 'payment' &&
          website.entitled &&
          !unpaidTemplateOf(website) ? (
            <Button type="button" onClick={() => goTo('plugins')}>
              {m.website_continue()}
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          ) : null}
        </div>
      </section>
    </div>
  )
}

/**
 * The steps as one connected path, filled in up to where the customer is.
 * On a phone only the dots show: the step's title is right below them.
 */
function Stepper({ current }: { current: WebsiteStep }) {
  const at = WEBSITE_STEPS.indexOf(current)
  return (
    <nav aria-label={m.website_steps_aria()} className="min-w-0">
      <ol className="flex md:flex-col">
        {WEBSITE_STEPS.map((step, index) => {
          const done = index < at
          const active = index === at
          const last = index === WEBSITE_STEPS.length - 1
          return (
            <li
              key={step}
              aria-current={active ? 'step' : undefined}
              className={cn(
                'relative flex items-center text-sm md:items-start md:gap-3',
                !last && 'flex-1 md:pb-7',
              )}
            >
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums transition-colors duration-300 motion-reduce:transition-none',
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
              {last ? null : (
                <span
                  className="mx-1.5 h-0.5 flex-1 overflow-hidden rounded-full bg-[var(--line)] md:absolute md:top-8 md:bottom-1 md:left-[13px] md:mx-0 md:h-auto md:w-0.5"
                  aria-hidden
                >
                  <span
                    className={cn(
                      'block size-full origin-top-left bg-primary transition-transform duration-500 ease-out motion-reduce:transition-none',
                      done
                        ? 'scale-100'
                        : 'scale-x-0 md:scale-x-100 md:scale-y-0',
                    )}
                  />
                </span>
              )}
              <span
                className={cn(
                  'sr-only md:not-sr-only md:leading-7',
                  active
                    ? 'font-medium text-[var(--ink)]'
                    : done
                      ? 'text-[var(--ink)]'
                      : 'text-[var(--muted)]',
                )}
              >
                {WEBSITE_STEP_LABELS[step]}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** The template chosen for a new website while it is not paid for. */
function unpaidTemplateOf(website: Deployment): Deployment['template'] {
  const { template } = website
  return template?.status === 'waiting' && !template.owned ? template : null
}

/** A step that only explains what is coming. */
function Placeholder({ text, soon }: { text: string; soon: string }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-[var(--ink)]">{text}</p>
      <p className={`text-xs ${hintClassName}`}>{soon}</p>
    </div>
  )
}

/** Full name and phone, kept on the account and pre-filled next time. */
function IdentityStep({ onDone }: { onDone: () => void }) {
  return (
    <div className="space-y-4">
      <p className={`text-sm ${hintClassName}`}>{m.website_identity_body()}</p>
      <ContactDetailsForm
        idPrefix="website"
        submitLabel={m.website_save_continue()}
        onSaved={onDone}
      />
    </div>
  )
}

/**
 * Paying for this website, without leaving the wizard: the checkout, then
 * its invoice (Snap or the saved card) until it is paid, then what was paid.
 */
function PaymentStep({
  product,
  website,
  variantId,
  paymentId,
  onPaymentCreated,
  onRetry,
  onWithoutTemplate,
  onPaid,
}: {
  product: PricingProduct
  website: Deployment
  variantId?: string
  paymentId?: string
  onPaymentCreated: (paymentId: string) => void
  onRetry: () => void
  /** The template was taken off the checkout: start with a blank site. */
  onWithoutTemplate: () => Promise<void>
  onPaid: () => Promise<void>
}) {
  const template = unpaidTemplateOf(website)
  if (website.entitled && !template) {
    return <WebsitePaid website={website} />
  }
  if (paymentId) {
    return (
      <InvoiceDetail
        key={paymentId}
        paymentId={paymentId}
        embedded
        onGranted={() => void onPaid()}
        onRetry={onRetry}
      />
    )
  }
  return (
    <div className="space-y-4">
      <p className={`text-sm ${hintClassName}`}>
        {website.entitled
          ? m.website_payment_template_body({ name: template?.name ?? '' })
          : template
            ? m.website_payment_both_body({ name: template.name })
            : m.website_payment_body()}
      </p>
      {website.entitled && template ? (
        <CheckoutForm
          productId={template.id}
          onRemoved={() => void onWithoutTemplate()}
          onPaymentCreated={onPaymentCreated}
        />
      ) : (
        <CheckoutForm
          productId={product.id}
          variantId={variantId}
          slot={website.slot}
          templateId={template?.id}
          onRemoved={(id) => {
            if (id === template?.id) void onWithoutTemplate()
          }}
          onPaymentCreated={onPaymentCreated}
        />
      )}
    </div>
  )
}

/** Turns the website on: the normal deploy, which also sets the site up. */
function ActivateStep({
  website,
  onFix,
}: {
  website: Deployment
  onFix: (step: WebsiteStep) => void
}) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const productId = website.product.id
  const [starting, setStarting] = useState(false)
  const template = unpaidTemplateOf(website)
  const missingIdentity = !user?.fullName || !user.phone

  async function activate() {
    setStarting(true)
    try {
      const response = await apiFetch(
        withSlot(`/me/deployments/${productId}/actions`, website.slot),
        {
          method: 'POST',
          body: JSON.stringify({ action: 'deploy' }),
        },
      )
      if (!response.success) {
        toast.error(response.message || m.website_activate_failed())
        return
      }
      void navigate({
        to: '/dashboard/websites/$productId',
        params: { productId },
        search: website.slot ? { slot: website.slot } : {},
      })
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setStarting(false)
    }
  }

  const blockers: { text: string; step: WebsiteStep }[] = [
    ...(missingIdentity
      ? [
          {
            text: m.website_activate_need_identity(),
            step: 'identity' as const,
          },
        ]
      : []),
    ...(website.entitled
      ? []
      : [
          { text: m.website_activate_need_payment(), step: 'payment' as const },
        ]),
    ...(website.entitled && template
      ? [
          {
            text: m.website_activate_need_template({ name: template.name }),
            step: 'payment' as const,
          },
        ]
      : []),
  ]

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--ink)]">{m.website_activate_body()}</p>
      {blockers.length > 0 ? (
        <ul className="space-y-2">
          {blockers.map((blocker) => (
            <li key={blocker.text}>
              <Fix onClick={() => onFix(blocker.step)}>{blocker.text}</Fix>
            </li>
          ))}
        </ul>
      ) : (
        <Button
          type="button"
          size="lg"
          disabled={starting}
          onClick={() => void activate()}
        >
          {starting ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : null}
          {m.website_activate_button()}
        </Button>
      )}
    </div>
  )
}

function Fix({
  children,
  onClick,
}: {
  children: ReactNode
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-sm text-[var(--ink)] underline underline-offset-2"
    >
      {children}
    </button>
  )
}
