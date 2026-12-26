import { useId, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import ChoiceCard from '#/components/forms/website/ChoiceCard'
import WebsiteAddressForm from '#/components/forms/website/WebsiteAddressForm'
import WebsiteDomainForm from '#/components/forms/website/WebsiteDomainForm'
import WizardActions from '#/components/forms/website/WizardActions'
import type { Deployment } from '#/lib/deployment'
import { chosenDomainOf, isDomainPaid } from '#/lib/domain'
import type { WebsiteDomainsState } from '#/lib/domain'
import { hintClassName } from '#/lib/ui-classes'
import { websiteHost } from '#/lib/website'
import { m } from '#/paraglide/messages'

type Kind = 'free' | 'own'

/**
 * The wizard's first step, one choice: the free address that comes with the
 * website, or a domain of their own. Only what belongs to the choice shows.
 */
export default function WebsiteDomainStep({
  website,
  domains,
  initialQuery,
  onChosen,
  onSaved,
  onContinue,
}: {
  website: Deployment
  domains: WebsiteDomainsState
  /** Searched right away: they already said which name they want. */
  initialQuery?: string
  onChosen: () => void
  onSaved: (website: Deployment) => void
  onContinue: () => void
}) {
  const group = useId()
  const [picked, setPicked] = useState<Kind | null>(initialQuery ? 'own' : null)
  const { state, failed } = domains
  const { site } = website

  if (!site) return null
  if (!state && !failed) {
    return (
      <LoaderCircle
        className="mx-auto size-5 animate-spin text-[var(--muted)]"
        aria-label={m.website_loading()}
      />
    )
  }

  const domain = state?.domain ?? null
  const chosen = chosenDomainOf(domains)
  const paid = domain !== null && isDomainPaid(domain)
  const host = websiteHost(site)
  const kind = picked ?? (domain ? 'own' : 'free')

  /** Going on with the free address: a domain chosen before is not bought. */
  async function continueFree(saved?: Deployment) {
    if (saved) onSaved(saved)
    if (chosen && !(await domains.remove())) return
    onContinue()
  }

  const ownDomain = (
    <WebsiteDomainForm
      productId={website.product.id}
      slot={website.slot}
      domains={domains}
      wizard={{ host, initialQuery, onChosen, onContinue }}
    />
  )
  if (paid) return ownDomain

  const freeAddress = (
    <WebsiteAddressForm
      apiBase="/me/deployments"
      website={website}
      submitLabel={m.website_continue()}
      renderSubmit={(button) => <WizardActions>{button}</WizardActions>}
      onSaved={(saved) => void continueFree(saved)}
      onUnchanged={() => void continueFree()}
    />
  )
  if (!state?.selling && !chosen) return freeAddress

  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="sr-only">{m.website_title_domain()}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <ChoiceCard
            group={group}
            checked={kind === 'free'}
            title={m.website_free_address()}
            example={host}
            note={m.website_free_address_note()}
            onPick={() => setPicked('free')}
          />
          <ChoiceCard
            group={group}
            checked={kind === 'own'}
            title={m.domain_title()}
            example={
              chosen?.name ?? m.domain_example({ name: 'kopisenja.com' })
            }
            note={m.website_own_domain_note()}
            onPick={() => setPicked('own')}
          />
        </div>
      </fieldset>
      {kind === 'own' ? (
        ownDomain
      ) : (
        <div className="space-y-4">
          {chosen ? (
            <p className={`text-sm ${hintClassName}`}>
              {m.domain_free_instead({ name: chosen.name })}
            </p>
          ) : null}
          {freeAddress}
        </div>
      )}
    </div>
  )
}
