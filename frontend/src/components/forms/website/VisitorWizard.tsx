import { useEffect, useId, useState } from 'react'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { Check, LoaderCircle } from 'lucide-react'
import LoginForm from '#/components/forms/auth/LoginForm'
import RegisterForm from '#/components/forms/auth/RegisterForm'
import ChoiceCard from '#/components/forms/website/ChoiceCard'
import TemplateChoiceButton from '#/components/forms/website/TemplateChoiceButton'
import TemplateGallery from '#/components/forms/website/TemplateGallery'
import { DomainSearchForm } from '#/components/forms/website/WebsiteDomainForm'
import WizardActions from '#/components/forms/website/WizardActions'
import {
  StepHeader,
  Stepper,
  WebsiteProductNotice,
  useWebsiteProduct,
} from '#/components/forms/website/WizardParts'
import { Button } from '#/components/ui/button'
import { apiFetch } from '#/lib/api'
import { hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'
import { isVisitorStep } from '#/lib/website'
import type { VisitorChoices, VisitorStep } from '#/lib/website'
import { m } from '#/paraglide/messages'

/**
 * The website wizard before signing in: the web address and the design,
 * kept in the URL, then an account, made without leaving the page. The
 * wizard then saves the choices on the new website (see WebsiteWizard).
 */
export default function VisitorWizard({
  productId,
  variantId,
  step,
  domainQuery,
  choices,
}: {
  productId?: string
  variantId?: string
  step: VisitorStep
  /** A domain searched before coming here, searched again. */
  domainQuery?: string
  choices: VisitorChoices
}) {
  const navigate = useNavigate()
  const router = useRouter()
  const { state, reload } = useWebsiteProduct()

  const search = (next: VisitorStep, picked = choices) => ({
    ...(productId ? { productId } : {}),
    ...(variantId ? { variantId } : {}),
    ...(picked.pick ? { pick: picked.pick } : {}),
    ...(picked.template ? { template: picked.template } : {}),
    step: next,
  })
  const go = (next: VisitorStep, picked = choices, replace = false) =>
    void navigate({
      to: '/websites/new',
      search: search(next, picked),
      replace,
      resetScroll: next !== step,
    })

  if (state.status !== 'ready') {
    return <WebsiteProductNotice state={state} onRetry={() => void reload()} />
  }

  const toAccount = (
    <Button type="button" onClick={() => go('identity')}>
      {m.website_continue()}
    </Button>
  )

  return (
    <div>
      <Stepper
        current={step}
        onGo={(next) => {
          if (isVisitorStep(next)) go(next)
        }}
      />
      <section
        aria-labelledby="website-step-title"
        className={cn(
          'mx-auto mt-8 min-w-0 sm:mt-12',
          step === 'domain' && 'max-w-2xl',
          step === 'identity' && 'max-w-md',
        )}
      >
        {step === 'domain' ? (
          <>
            <StepHeader
              step={step}
              title={m.website_title_domain()}
              body={m.website_domain_intro()}
            />
            <VisitorDomainStep
              pick={choices.pick}
              initialQuery={domainQuery}
              // Chosen: a reload should not search for it again.
              onPick={(pick) => go('domain', { ...choices, pick }, true)}
              onContinue={(pick) => go('template', { ...choices, pick })}
            />
          </>
        ) : null}
        {step === 'template' ? (
          <>
            <StepHeader
              step={step}
              title={m.website_title_template()}
              body={m.website_template_body()}
            />
            <WizardActions atTop onBack={() => go('domain')}>
              {toAccount}
            </WizardActions>
            <TemplateGallery
              selectedId={choices.template ?? null}
              blankAction={
                <TemplateChoiceButton
                  name={m.website_template_blank()}
                  selected={!choices.template}
                  onChoose={() =>
                    go('template', { ...choices, template: undefined }, true)
                  }
                />
              }
              action={({ id, name }) => (
                <TemplateChoiceButton
                  name={name}
                  selected={choices.template === id}
                  onChoose={() =>
                    go('template', { ...choices, template: id }, true)
                  }
                />
              )}
            />
            <WizardActions onBack={() => go('domain')}>
              {toAccount}
            </WizardActions>
          </>
        ) : null}
        {step === 'identity' ? (
          <VisitorAccountStep
            // Google leaves the page, and comes back here.
            redirect={
              router.buildLocation({
                to: '/websites/new',
                search: search('identity'),
              }).href
            }
            // Signed in: the page now shows the customer's own wizard.
            onDone={() => router.invalidate()}
            onBack={() => go('template')}
          />
        ) : null}
      </section>
    </div>
  )
}

/** Making an account, or signing in to one, as a step of the wizard. */
function VisitorAccountStep({
  redirect,
  onDone,
  onBack,
}: {
  redirect: string
  onDone: () => Promise<void>
  onBack: () => void
}) {
  const [hasAccount, setHasAccount] = useState(false)
  const Form = hasAccount ? LoginForm : RegisterForm
  return (
    <>
      <StepHeader
        step="identity"
        title={hasAccount ? m.auth_signin_title() : m.auth_register_title()}
        body={
          hasAccount
            ? m.auth_signin_website_hint()
            : m.auth_register_website_hint()
        }
      />
      <Form
        redirect={redirect}
        wizard={{ onDone, onSwitch: () => setHasAccount(!hasAccount) }}
      />
      <WizardActions onBack={onBack} />
    </>
  )
}

/** The free address, or a domain of their own when those are sold. */
function VisitorDomainStep({
  pick,
  initialQuery,
  onPick,
  onContinue,
}: {
  pick?: string
  initialQuery?: string
  onPick: (name: string) => void
  /** With the domain, or without one for the free address. */
  onContinue: (pick?: string) => void
}) {
  const group = useId()
  /** Null until known. */
  const [selling, setSelling] = useState<boolean | null>(null)
  const [own, setOwn] = useState(Boolean(pick || initialQuery))
  // A new name to look up goes before the one chosen earlier.
  const [searching, setSearching] = useState(!pick || Boolean(initialQuery))

  useEffect(() => {
    let cancelled = false
    apiFetch<{ selling: boolean }>('/app-config/domains').then(
      ({ data }) => {
        if (!cancelled) setSelling(data?.selling ?? false)
      },
      () => {
        // Not known: the free address still works.
        if (!cancelled) setSelling(false)
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  if (selling === null) {
    return (
      <LoaderCircle
        className="mx-auto size-5 animate-spin text-[var(--muted)]"
        aria-label={m.website_loading()}
      />
    )
  }

  const wantsOwn = own && selling
  const chosen = wantsOwn && !searching ? pick : undefined
  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="sr-only">{m.website_title_domain()}</legend>
        <div className={cn('grid gap-3', selling && 'sm:grid-cols-2')}>
          <ChoiceCard
            group={group}
            checked={!wantsOwn}
            title={m.website_free_address()}
            note={m.website_free_address_note()}
            onPick={() => setOwn(false)}
          />
          {selling ? (
            <ChoiceCard
              group={group}
              checked={wantsOwn}
              title={m.domain_title()}
              example={pick ?? m.domain_example({ name: 'kopisenja.com' })}
              note={m.website_own_domain_note()}
              onPick={() => setOwn(true)}
            />
          ) : null}
        </div>
      </fieldset>

      {chosen ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--line)] bg-white p-4">
          <span
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
            aria-hidden
          >
            <Check className="size-4" />
          </span>
          <div className="min-w-0 flex-1 basis-40">
            <p className="font-medium break-all">{chosen}</p>
            <p className={`text-sm ${hintClassName}`}>{m.domain_chosen()}</p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="border-input"
            onClick={() => setSearching(true)}
          >
            {m.domain_other()}
          </Button>
        </div>
      ) : wantsOwn ? (
        <div className="space-y-4">
          <DomainSearchForm
            initialQuery={initialQuery}
            saving={null}
            onChoose={(name) => {
              setSearching(false)
              onPick(name)
            }}
          />
        </div>
      ) : (
        <p className={`text-sm ${hintClassName}`}>
          {m.website_free_address_later()}
        </p>
      )}

      <WizardActions
        note={wantsOwn && !chosen ? m.domain_choose_to_continue() : undefined}
      >
        <Button
          type="button"
          disabled={wantsOwn && !chosen}
          onClick={() => onContinue(chosen)}
        >
          {m.website_continue()}
        </Button>
      </WizardActions>
    </div>
  )
}
