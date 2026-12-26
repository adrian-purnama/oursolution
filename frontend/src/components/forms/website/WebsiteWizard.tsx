import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import { AlertCircle, Check, LoaderCircle } from 'lucide-react'
import CheckoutForm from '#/components/forms/billing/CheckoutForm'
import InvoiceDetail from '#/components/forms/billing/InvoiceDetail'
import ContactDetailsForm from '#/components/forms/profile/ContactDetailsForm'
import DomainOwnerForm from '#/components/forms/website/DomainOwnerForm'
import WebsiteDomainStep from '#/components/forms/website/WebsiteDomainStep'
import WebsitePaid from '#/components/forms/website/WebsitePaid'
import WebsiteTemplateStep from '#/components/forms/website/WebsiteTemplateStep'
import WizardActions from '#/components/forms/website/WizardActions'
import { Button } from '#/components/ui/button'
import { useAuth } from '#/context/authContext'
import { apiFetch } from '#/lib/api'
import { withSlot } from '#/lib/deployment'
import type { Deployment } from '#/lib/deployment'
import { chosenDomainOf, isDomainPaid, useWebsiteDomains } from '#/lib/domain'
import type { WebsiteDomainsState } from '#/lib/domain'
import { storageLabel, useWebsiteEmail } from '#/lib/email'
import type { PricingProduct } from '#/lib/product'
import { setWebsiteTemplate } from '#/lib/template'
import { hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'
import {
  WEBSITE_STEPS,
  WEBSITE_STEP_LABELS,
  fetchWebsite,
  startWebsite,
  websiteHost,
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
 * Setting up a website, one step at a time: its address, template, the
 * customer's name and phone, payment, then turning it on. Each run of the
 * wizard is one website (a draft until it is turned on), so a customer can
 * set up as many as they like. Plugins are added later, from its page.
 */
export default function WebsiteWizard({
  variantId,
  slot,
  paymentId,
  step,
  domainQuery,
}: {
  variantId?: string
  /** Which of the user's websites; missing starts or resumes one. */
  slot?: number
  /** The invoice being paid at the payment step. */
  paymentId?: string
  step: WebsiteStep
  /** A domain searched before coming here, searched again at its step. */
  domainQuery?: string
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
        search: {
          ...search(step, started.slot),
          ...(domainQuery ? { domain: domainQuery } : {}),
        },
        replace: true,
      }),
  )

  const domains = useWebsiteDomains(websiteProductId, slot)

  // Another tab may have paid or changed the choice meanwhile.
  const siteReady = site.state.status === 'ready'
  const { refresh } = site
  useEffect(() => {
    if (siteReady && (step === 'template' || step === 'payment')) {
      void refresh()
      void domains.reload()
    }
  }, [step])

  // Opened by its link: a domain is not paid for before its owner is known.
  const ownerMissing = chosenDomainOf(domains)?.owner === null
  useEffect(() => {
    if (step === 'payment' && ownerMissing) {
      void navigate({
        to: '/websites/new',
        search: search('identity'),
        replace: true,
      })
    }
  }, [step, ownerMissing])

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
        <Button type="button" variant="outline" onClick={() => void reload()}>
          {m.common_retry()}
        </Button>
      </div>
    )
  }

  if (state.status === 'none') {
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

  if (site.state.status === 'loading') {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-[var(--muted)]">
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        {m.website_loading()}
      </div>
    )
  }
  if (site.state.status === 'error') {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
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
  const domain = domains.state?.domain
  const chosen = chosenDomainOf(domains)
  const choosingTemplate =
    website.state === 'notDeployed' && !website.template?.locked
  const paidDomain = domain ? isDomainPaid(domain) : false
  return (
    <div>
      <Stepper current={step} onGo={goTo} />
      {/* The gallery uses the whole width, the checkout has two columns. */}
      <section
        aria-labelledby="website-step-title"
        className={cn(
          'mx-auto mt-8 min-w-0 sm:mt-12',
          step === 'payment' ? 'max-w-5xl' : step !== 'template' && 'max-w-2xl',
        )}
      >
        {step === 'domain' ? (
          <>
            <StepHeader
              step={step}
              title={
                paidDomain
                  ? m.website_title_domain_paid()
                  : m.website_title_domain()
              }
              body={m.website_domain_intro()}
            />
            <WebsiteDomainStep
              website={website}
              domains={domains}
              initialQuery={domainQuery}
              // Chosen: a reload should not search for it again.
              onChosen={() =>
                void navigate({
                  to: '/websites/new',
                  search: search('domain'),
                  replace: true,
                })
              }
              onSaved={site.update}
              onContinue={() => goTo('template')}
            />
          </>
        ) : null}
        {step === 'template' ? (
          <>
            <StepHeader
              step={step}
              title={m.website_title_template()}
              body={choosingTemplate ? m.website_template_body() : undefined}
            />
            {choosingTemplate ? (
              <WizardActions atTop onBack={() => goTo('domain')}>
                <Button type="button" onClick={() => goTo('identity')}>
                  {m.website_continue()}
                </Button>
              </WizardActions>
            ) : null}
            <WebsiteTemplateStep website={website} onChange={site.update} />
            <WizardActions onBack={() => goTo('domain')}>
              <Button type="button" onClick={() => goTo('identity')}>
                {m.website_continue()}
              </Button>
            </WizardActions>
          </>
        ) : null}
        {step === 'identity' ? (
          <>
            <StepHeader
              step={step}
              title={
                chosen
                  ? m.domain_owner_title({ name: chosen.name })
                  : m.website_title_identity()
              }
              body={
                chosen
                  ? m.domain_owner_account_body()
                  : m.website_identity_body()
              }
            />
            {/* A domain needs more than a name and phone: asked once, here. */}
            {chosen && domains.state ? (
              <DomainOwnerForm
                key={chosen.id}
                name={chosen.name}
                productId={product.id}
                slot={website.slot}
                suggested={domains.state.suggestedOwner}
                inWizard
                onSaved={(next) => {
                  domains.update(next)
                  goTo('payment')
                }}
                onBack={() => goTo('template')}
              />
            ) : domains.state || domains.failed ? (
              <ContactDetailsForm
                idPrefix="website"
                submitLabel={m.website_save_continue()}
                renderSubmit={(button) => (
                  <WizardActions onBack={() => goTo('template')}>
                    {button}
                  </WizardActions>
                )}
                onSaved={() => goTo('payment')}
              />
            ) : (
              <LoaderCircle
                className="mx-auto size-5 animate-spin text-[var(--muted)]"
                aria-label={m.website_loading()}
              />
            )}
          </>
        ) : null}
        {step === 'payment' ? (
          <PaymentStep
            product={product}
            website={website}
            variantId={variantId}
            paymentId={paymentId}
            domains={domains}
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
              await domains.reload()
              // Then this step shows what was paid, or asks for what is
              // left (a template chosen after an old invoice).
              if (await site.reload(true)) showPayment(undefined)
            }}
          />
        ) : null}
        {step === 'activate' ? (
          <ActivateStep
            website={website}
            domains={domains}
            onFix={goTo}
            onBack={() => goTo('payment')}
          />
        ) : null}

        {step === 'payment' ? (
          <WizardActions onBack={() => goTo('identity')}>
            {website.entitled && !unpaidTemplateOf(website) ? (
              <Button type="button" onClick={() => goTo('activate')}>
                {m.website_continue()}
              </Button>
            ) : null}
          </WizardActions>
        ) : null}
      </section>
    </div>
  )
}

/** What a step asks, in one line, and why. */
function StepHeader({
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
function Stepper({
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

/** The template chosen for a new website while it is not paid for. */
function unpaidTemplateOf(website: Deployment): Deployment['template'] {
  const { template } = website
  return template?.status === 'waiting' && !template.owned ? template : null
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
  domains,
  onPaymentCreated,
  onRetry,
  onWithoutTemplate,
  onPaid,
}: {
  product: PricingProduct
  website: Deployment
  variantId?: string
  paymentId?: string
  domains: WebsiteDomainsState
  onPaymentCreated: (paymentId: string) => void
  onRetry: () => void
  /** The template was taken off the checkout: start with a blank site. */
  onWithoutTemplate: () => Promise<void>
  onPaid: () => Promise<void>
}) {
  const template = unpaidTemplateOf(website)
  const domain = chosenDomainOf(domains)
  // Priced with it from the start, not a moment later.
  if (domains.state === null && !paymentId) {
    return (
      <LoaderCircle
        className="size-4 animate-spin text-[var(--muted)]"
        aria-hidden
      />
    )
  }
  if (website.entitled && !template && !domain) {
    return (
      <>
        <StepHeader step="payment" title={m.website_title_paid()} />
        <WebsitePaid website={website} />
      </>
    )
  }
  if (paymentId) {
    return (
      <>
        <StepHeader step="payment" title={m.website_title_payment()} />
        <InvoiceDetail
          key={paymentId}
          paymentId={paymentId}
          embedded
          onGranted={() => void onPaid()}
          onRetry={onRetry}
        />
      </>
    )
  }
  return (
    <>
      <StepHeader
        step="payment"
        title={m.website_title_payment()}
        body={
          website.entitled
            ? template
              ? m.website_payment_template_body({ name: template.name })
              : m.website_payment_domain_body({ name: domain?.name ?? '' })
            : template
              ? m.website_payment_both_body({ name: template.name })
              : m.website_payment_body()
        }
      />
      {website.entitled ? (
        <CheckoutForm
          productId={template?.id}
          domainId={domain?.id}
          onRemoved={() => void onWithoutTemplate()}
          onDomainRemoved={() => void domains.remove()}
          onPaymentCreated={onPaymentCreated}
        />
      ) : (
        <CheckoutForm
          productId={product.id}
          variantId={variantId}
          slot={website.slot}
          templateId={template?.id}
          domainId={domain?.id}
          onDomainRemoved={() => void domains.remove()}
          onRemoved={(id) => {
            if (id === template?.id) void onWithoutTemplate()
          }}
          onPaymentCreated={onPaymentCreated}
        />
      )}
    </>
  )
}

/** What they get, then turning it on: the normal deploy, which also sets the site up. */
function ActivateStep({
  website,
  domains,
  onFix,
  onBack,
}: {
  website: Deployment
  domains: WebsiteDomainsState
  onFix: (step: WebsiteStep) => void
  onBack: () => void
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

  const domain = domains.state?.domain
  const email = useWebsiteEmail(productId, website.slot).state?.email
  const host = website.site ? websiteHost(website.site) : ''
  const ready = blockers.length === 0
  const summary = [
    {
      label: m.website_summary_address(),
      value: domain && isDomainPaid(domain) ? domain.name : host,
    },
    {
      label: m.website_email_title(),
      value:
        email && email.status !== 'unpaid'
          ? `${email.name} · ${storageLabel(email.storageGb)}`
          : '',
    },
    {
      label: m.website_summary_design(),
      value: website.template?.name ?? m.website_template_blank(),
    },
    {
      label: m.website_summary_contact(),
      value: [user?.fullName, user?.phone].filter(Boolean).join(' · '),
    },
  ].filter(({ value }) => value)

  return (
    <>
      <StepHeader
        step="activate"
        title={
          ready
            ? m.website_title_activate()
            : m.website_title_activate_waiting()
        }
        body={m.website_activate_body()}
      />
      <dl className="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white text-sm">
        {summary.map(({ label, value }) => (
          <div key={label} className="flex justify-between gap-6 px-4 py-3">
            <dt className="text-[var(--muted)]">{label}</dt>
            <dd className="min-w-0 text-right font-medium break-words">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {ready ? null : (
        <ul className="mt-4 space-y-2">
          {blockers.map((blocker) => (
            <li
              key={blocker.text}
              className="flex items-center gap-3 rounded-lg bg-amber-50 px-4 py-2.5 text-sm text-amber-900"
            >
              <AlertCircle className="size-4 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1">{blocker.text}</span>
              <button
                type="button"
                className="shrink-0 font-medium underline underline-offset-2"
                aria-label={`${m.website_fix()}: ${blocker.text}`}
                onClick={() => onFix(blocker.step)}
              >
                {m.website_fix()}
              </button>
            </li>
          ))}
        </ul>
      )}
      <WizardActions onBack={onBack}>
        <Button
          type="button"
          disabled={!ready || starting}
          onClick={() => void activate()}
        >
          {starting ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : null}
          {m.website_activate_button()}
        </Button>
      </WizardActions>
    </>
  )
}
