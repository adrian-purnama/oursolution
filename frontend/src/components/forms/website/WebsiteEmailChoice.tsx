import { useId, useState } from 'react'
import toast from 'react-hot-toast'
import { LoaderCircle } from 'lucide-react'
import ChoiceCard from '#/components/forms/website/ChoiceCard'
import EmailPlanPicker, {
  EmailTerms,
  useEmailPlan,
} from '#/components/forms/website/EmailPlanPicker'
import WizardActions from '#/components/forms/website/WizardActions'
import { Button } from '#/components/ui/button'
import { emailApi, emailPriceLabel, useWebsiteEmail } from '#/lib/email'
import type { WebsiteEmail } from '#/lib/email'
import { hintClassName } from '#/lib/ui-classes'
import { m } from '#/paraglide/messages'

type Props = {
  productId: string
  slot: number
  /** The domain chosen for the website. */
  name: string
  onContinue: () => void
}

/**
 * The wizard: email with the domain they chose, if they like. Both go on
 * one invoice. Never in the way: without it, this is only the button.
 */
export default function WebsiteEmailChoice(props: Props) {
  const { state, failed } = useWebsiteEmail(props.productId, props.slot)
  if (state && !state.email && state.offers.length > 0) {
    return <EmailChoice {...props} state={state} />
  }
  return (
    <WizardActions>
      <Button
        type="button"
        disabled={!state && !failed}
        onClick={props.onContinue}
      >
        {m.website_continue()}
      </Button>
    </WizardActions>
  )
}

function EmailChoice({
  productId,
  slot,
  name,
  onContinue,
  state: { offers, choice, testMode },
}: Props & { state: WebsiteEmail }) {
  const group = useId()
  const [wanted, setWanted] = useState(choice !== null)
  const [accepted, setAccepted] = useState(choice !== null)
  const [saving, setSaving] = useState(false)
  const plan = useEmailPlan(offers, choice)
  const cheapest = offers.reduce((least, offer) =>
    offer.price < least.price ? offer : least,
  )

  async function save() {
    const { offer } = plan
    const changed = wanted
      ? choice?.plan !== offer.plan || choice.months !== offer.months
      : choice !== null
    if (!changed) {
      onContinue()
      return
    }
    setSaving(true)
    try {
      const api = emailApi(productId, slot)
      const response = wanted
        ? await api<WebsiteEmail>('/choice', 'PUT', {
            plan: offer.plan,
            months: offer.months,
            acceptTerms: true,
          })
        : await api<WebsiteEmail>('', 'DELETE')
      if (response.data) onContinue()
      else toast.error(response.message || m.email_change_failed())
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <section className="space-y-4 border-t border-[var(--line)] pt-5">
        <fieldset>
          <legend className="font-medium">{m.email_choice_title()}</legend>
          <p className={`mt-1 text-sm ${hintClassName}`}>
            {m.email_choice_body()}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <ChoiceCard
              group={group}
              checked={!wanted}
              title={m.email_choice_none()}
              note={m.email_choice_none_note()}
              onPick={() => setWanted(false)}
            />
            <ChoiceCard
              group={group}
              checked={wanted}
              title={m.email_choice_add()}
              example={`hello@${name}`}
              note={m.email_choice_from({ price: emailPriceLabel(cheapest) })}
              onPick={() => setWanted(true)}
            />
          </div>
        </fieldset>
        {wanted ? (
          <>
            <EmailPlanPicker offers={offers} plan={plan} />
            <EmailTerms accepted={accepted} onChange={setAccepted} />
            {testMode ? (
              <p className="text-sm text-amber-800">{m.email_test_mode()}</p>
            ) : null}
          </>
        ) : null}
      </section>
      <WizardActions>
        <Button
          type="button"
          disabled={saving || (wanted && !accepted)}
          onClick={() => void save()}
        >
          {saving ? (
            <LoaderCircle className="animate-spin" aria-hidden />
          ) : null}
          {m.website_continue()}
        </Button>
      </WizardActions>
    </>
  )
}
