import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode, Ref } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import { Check, ExternalLink, LoaderCircle, Search } from 'lucide-react'
import DomainOwnerForm from '#/components/forms/website/DomainOwnerForm'
import WebsiteEmailChoice from '#/components/forms/website/WebsiteEmailChoice'
import WizardActions from '#/components/forms/website/WizardActions'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { apiFetch } from '#/lib/api'
import { formatMoney } from '#/lib/billing'
import { chooseDomain, formatDay } from '#/lib/domain'
import type {
  DomainSearch,
  WebsiteDomain,
  WebsiteDomainsState,
} from '#/lib/domain'
import { hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'
import { getLocale } from '#/paraglide/runtime'

/** In the wizard, which has its own payment step and row of buttons. */
type InWizard = {
  /** The free address, used until the domain is ready. */
  host: string
  /** A name to search right away. */
  initialQuery?: string
  onChosen: () => void
  onContinue: () => void
}

/**
 * A website's own domain: search a name, choose it and say who owns it;
 * afterwards, how it stands. Shows nothing when domains are not for sale
 * and the website has none.
 */
export default function WebsiteDomainForm({
  productId,
  slot,
  domains,
  wizard,
}: {
  productId: string
  slot: number
  domains: WebsiteDomainsState
  wizard?: InWizard
}) {
  /** The name whose owner is being filled in. */
  const [choosing, setChoosing] = useState<string | null>(null)
  // A new name to look up goes before the one chosen earlier.
  const [searching, setSearching] = useState(
    Boolean(wizard?.initialQuery) &&
      wizard?.initialQuery?.toLowerCase() !== domains.state?.domain?.name,
  )
  /** The wizard: the name being chosen. */
  const [saving, setSaving] = useState<string | null>(null)
  const shell = useRef<HTMLElement>(null)
  const { state } = domains

  /** What replaces a long list or form starts above: back to its top. */
  function show() {
    requestAnimationFrame(() => {
      const top = shell.current?.getBoundingClientRect().top ?? 0
      if (top < 0) shell.current?.scrollIntoView({ block: 'start' })
    })
  }

  /** The wizard asks who owns it at its own step. */
  async function pick(name: string) {
    setSaving(name)
    try {
      const response = await chooseDomain(productId, slot, { name })
      if (!response.data) {
        toast.error(response.message || m.domain_save_failed())
        return
      }
      domains.update(response.data)
      setSearching(false)
      wizard?.onChosen()
      show()
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setSaving(null)
    }
  }

  if (!state) {
    // In the wizard it is optional: never in the way.
    if (!domains.failed || wizard) return null
    return (
      <div className="flex flex-col items-start gap-3 p-4 sm:p-5">
        <p className={`text-sm ${hintClassName}`}>{m.domain_search_failed()}</p>
        <Button
          type="button"
          variant="outline"
          onClick={() => void domains.reload()}
        >
          {m.common_retry()}
        </Button>
      </div>
    )
  }

  const { domain } = state
  const over = domain?.status === 'expired' || domain?.status === 'cancelled'
  if (domain && !over && !(domain.status === 'chosen' && searching)) {
    return (
      <Shell ref={shell} plain={wizard !== undefined} titled={false}>
        <DomainStanding
          productId={productId}
          slot={slot}
          domain={domain}
          wizard={wizard}
          onOther={() => setSearching(true)}
          onOwner={() => {
            setChoosing(domain.name)
            setSearching(true)
          }}
          onRemove={domains.remove}
        />
      </Shell>
    )
  }
  if (!state.selling) return null

  return (
    <Shell ref={shell} plain={wizard !== undefined} titled={!wizard}>
      {choosing ? (
        <DomainOwnerForm
          name={choosing}
          productId={productId}
          slot={slot}
          suggested={state.suggestedOwner}
          onSaved={(next) => {
            domains.update(next)
            setChoosing(null)
            setSearching(false)
            show()
          }}
          onBack={() => {
            setChoosing(null)
            show()
          }}
        />
      ) : (
        <>
          {over || !wizard ? (
            <p className={`text-sm ${hintClassName}`}>
              {domain?.status === 'expired'
                ? m.domain_expired({ name: domain.name })
                : domain?.status === 'cancelled'
                  ? m.domain_cancelled({ name: domain.name })
                  : m.domain_body()}
            </p>
          ) : null}
          <DomainSearchForm
            initialQuery={wizard?.initialQuery}
            saving={saving}
            onChoose={(name) => {
              if (wizard) {
                void pick(name)
                return
              }
              setChoosing(name)
              show()
            }}
          />
          {wizard ? (
            <WizardActions note={m.domain_choose_to_continue()}>
              <Button type="button" disabled>
                {m.website_continue()}
              </Button>
            </WizardActions>
          ) : null}
        </>
      )}
    </Shell>
  )
}

function Shell({
  ref,
  plain,
  titled,
  children,
}: {
  ref: Ref<HTMLElement>
  /** Without room around it: the page has that already. */
  plain: boolean
  titled: boolean
  children: ReactNode
}) {
  return (
    <section
      ref={ref}
      aria-label={m.domain_title()}
      className={cn('scroll-mt-24 space-y-4', !plain && 'p-4 sm:p-5')}
    >
      {titled ? (
        <h3 className="text-sm font-medium">{m.domain_title()}</h3>
      ) : null}
      {children}
    </section>
  )
}

/** The domain the website has: chosen, being set up, or running. */
function DomainStanding({
  productId,
  slot,
  domain,
  wizard,
  onOther,
  onOwner,
  onRemove,
}: {
  productId: string
  slot: number
  domain: WebsiteDomain
  wizard?: InWizard
  onOther: () => void
  /** To say who owns it, when that was not done yet. */
  onOwner: () => void
  onRemove: () => Promise<unknown>
}) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const { name, status } = domain
  const date = domain.expiresAt
    ? formatDay(domain.expiresAt, getLocale())
    : null

  async function renew() {
    setBusy(true)
    try {
      const response = await apiFetch<{ paymentId: string }>(
        `/me/domains/${domain.id}/renewal-payment`,
        { method: 'POST' },
      )
      if (!response.success || !response.data) {
        toast.error(response.message || m.domain_renew_failed())
        return
      }
      void navigate({
        to: '/billing/$paymentId',
        params: { paymentId: response.data.paymentId },
      })
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setBusy(false)
    }
  }

  if (wizard) {
    return (
      <>
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--line)] bg-white p-4">
          <span
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
            aria-hidden
          >
            <Check className="size-4" />
          </span>
          <div className="min-w-0 flex-1 basis-40">
            <p className="font-medium break-all">{name}</p>
            <p className={`text-sm ${hintClassName}`}>
              {status === 'chosen' ? m.domain_chosen() : m.domain_is_paid()}
            </p>
          </div>
          {status === 'chosen' ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="border-input"
              onClick={onOther}
            >
              {m.domain_other()}
            </Button>
          ) : null}
        </div>
        {status === 'active' ? null : (
          <p className={`text-sm ${hintClassName}`}>
            {m.domain_until_ready({ host: wizard.host })}
          </p>
        )}
        {status === 'chosen' ? (
          <WebsiteEmailChoice
            key={domain.id}
            productId={productId}
            slot={slot}
            name={name}
            onContinue={wizard.onContinue}
          />
        ) : (
          <WizardActions>
            <Button type="button" onClick={wizard.onContinue}>
              {m.website_continue()}
            </Button>
          </WizardActions>
        )}
      </>
    )
  }

  if (status === 'chosen') {
    return (
      <>
        <div>
          <p className="font-medium break-all">{name}</p>
          <p className={`text-sm ${hintClassName}`}>
            {m.domain_chosen_unpaid()}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {domain.owner ? (
            <Button asChild size="sm">
              <Link
                to="/checkout"
                search={{ domainId: domain.id }}
                className="no-underline"
              >
                {m.domain_pay()}
              </Link>
            </Button>
          ) : (
            <Button type="button" size="sm" onClick={onOwner}>
              {m.website_continue()}
            </Button>
          )}
          <Button type="button" size="sm" variant="outline" onClick={onOther}>
            {m.domain_other()}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => {
              setBusy(true)
              void onRemove().finally(() => setBusy(false))
            }}
          >
            {m.common_remove()}
          </Button>
        </div>
      </>
    )
  }

  if (status !== 'active') {
    return (
      <div>
        <p className="font-medium break-all">{name}</p>
        <p className={`text-sm ${hintClassName}`} aria-live="polite">
          {m.domain_setup()}
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <a
          href={`https://${name}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 font-medium break-all text-[var(--ink)]"
        >
          {name}
          <ExternalLink className="size-3.5 shrink-0" aria-hidden />
        </a>
        {date ? (
          <p className={`text-sm ${hintClassName}`}>
            {domain.renewalPaid
              ? m.domain_renewal_paid()
              : domain.renewalDue
                ? m.domain_renewal_due({ date })
                : m.domain_active_until({ date })}
          </p>
        ) : null}
      </div>
      {domain.renewalDue ? (
        <Button
          type="button"
          size="sm"
          disabled={busy}
          onClick={() => void renew()}
        >
          {busy ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          {m.domain_renew()}
        </Button>
      ) : null}
    </div>
  )
}

/** Looks a name up and lists what is free. Works without an account. */
export function DomainSearchForm({
  initialQuery = '',
  saving,
  onChoose,
}: {
  /** Searched as soon as the form opens. */
  initialQuery?: string
  /** The name being saved, if any. */
  saving: string | null
  onChoose: (name: string) => void
}) {
  const id = useId()
  const [query, setQuery] = useState(initialQuery)
  /** The name being looked up, if any. */
  const [lookingFor, setLookingFor] = useState<string | null>(null)
  const busy = lookingFor !== null
  const [found, setFound] = useState<DomainSearch | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (initialQuery) void search()
  }, [])

  async function search(event?: FormEvent) {
    event?.preventDefault()
    const name = query.trim()
    if (!name || busy) return
    setLookingFor(name)
    setError(null)
    try {
      const response = await apiFetch<DomainSearch>(
        `/me/domains/search?q=${encodeURIComponent(name)}`,
      )
      setFound(response.data ?? null)
      if (!response.data) {
        setError(response.message || m.domain_search_failed())
      }
    } catch {
      setFound(null)
      setError(m.common_error_network_short())
    } finally {
      setLookingFor(null)
    }
  }

  // While looking, the last answer makes room for the loading state.
  const shown = busy ? null : found
  const free = shown?.results.filter(({ available }) => available) ?? []
  const taken = shown?.results.filter(({ available }) => !available) ?? []

  return (
    <>
      <form onSubmit={(event) => void search(event)} className="space-y-1.5">
        <Label htmlFor={id}>{m.domain_search_label()}</Label>
        <div className="flex gap-2">
          <Input
            id={id}
            className="h-10 bg-white"
            type="search"
            value={query}
            maxLength={80}
            placeholder="kopisenja.com"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            onChange={(event) => setQuery(event.target.value)}
          />
          <Button type="submit" size="lg" disabled={busy || !query.trim()}>
            {busy ? (
              <LoaderCircle className="animate-spin" aria-hidden />
            ) : (
              <Search aria-hidden />
            )}
            {m.domain_search_button()}
          </Button>
        </div>
      </form>
      <div aria-live="polite" className="space-y-2 empty:mt-0!">
        {error ? (
          <p className="text-sm text-[var(--destructive)]">{error}</p>
        ) : null}
        {lookingFor ? <LookingFor name={lookingFor} /> : null}
        {shown?.unsupported ? (
          <p className={`text-sm ${hintClassName}`}>
            {m.domain_unsupported({ ending: shown.unsupported })}
          </p>
        ) : null}
        {taken.length > 0 ? (
          <p className={`text-sm break-words ${hintClassName}`}>
            {m.domain_taken_list({
              names: taken.map(({ name }) => name).join(', '),
            })}
          </p>
        ) : null}
        {shown && free.length === 0 && taken.length > 0 ? (
          <p className="text-sm">{m.domain_none_free()}</p>
        ) : null}
        {free.length > 0 ? (
          <ul className="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
            {free.map(({ name, price }) => (
              <li key={name} className="flex items-center gap-4 px-4 py-3">
                <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:justify-between sm:gap-4">
                  <p className="font-medium break-all">{name}</p>
                  {price !== null && shown ? (
                    <p
                      className={`shrink-0 text-sm tabular-nums ${hintClassName}`}
                    >
                      {m.domain_price_year({
                        price: formatMoney(price, shown.currency),
                      })}
                    </p>
                  ) : null}
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="border-input"
                  aria-label={m.domain_choose_named({ name })}
                  disabled={saving !== null}
                  onClick={() => onChoose(name)}
                >
                  {saving === name ? (
                    <LoaderCircle className="animate-spin" aria-hidden />
                  ) : null}
                  {m.domain_choose()}
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </>
  )
}

/** Where the names will be: asking the registrar takes a few seconds. */
function LookingFor({ name }: { name: string }) {
  return (
    <div className="rounded-lg border border-[var(--line)] bg-white">
      <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
        <LoaderCircle
          className="size-9 animate-spin text-primary"
          aria-hidden
        />
        <p className="text-xl font-medium text-balance break-words">
          {m.domain_looking_for({ name })}
        </p>
        <p className={`text-sm ${hintClassName}`}>{m.domain_looking_wait()}</p>
      </div>
      <div
        className="animate-pulse divide-y divide-[var(--line)] border-t border-[var(--line)] motion-reduce:animate-none"
        aria-hidden
      >
        {['w-36', 'w-28', 'w-32'].map((width) => (
          <div key={width} className="flex items-center gap-4 px-4 py-3">
            <span className={cn('h-4 rounded bg-[var(--line)]', width)} />
            <span className="ml-auto h-8 w-18 rounded-md bg-[var(--line)]" />
          </div>
        ))}
      </div>
    </div>
  )
}
