import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { LoaderCircle } from 'lucide-react'
import AddressFields from '#/components/forms/shared/AddressFields'
import PhoneInput from '#/components/forms/shared/PhoneInput'
import WizardActions from '#/components/forms/website/WizardActions'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { useAuth } from '#/context/authContext'
import { toPostalAddress } from '#/lib/address'
import { chooseDomain } from '#/lib/domain'
import type { DomainOwner, WebsiteDomains } from '#/lib/domain'
import { joinPhone, toPhoneParts } from '#/lib/phone'
import { hintClassName } from '#/lib/ui-classes'
import { saveContactDetails } from '#/lib/website'
import { m } from '#/paraglide/messages'

/** Who the domain is registered to; saving it chooses the domain. */
export default function DomainOwnerForm({
  name,
  productId,
  slot,
  suggested,
  inWizard = false,
  onSaved,
  onBack,
}: {
  name: string
  productId: string
  slot: number
  suggested: Partial<DomainOwner>
  /**
   * As the wizard's own step: it has the title, and these are the
   * customer's own details, kept on their account.
   */
  inWizard?: boolean
  onSaved: (next: WebsiteDomains) => void
  onBack: () => void
}) {
  const id = useId()
  const { refreshAuth } = useAuth()
  const [fullName, setFullName] = useState(suggested.fullName ?? '')
  const [email, setEmail] = useState(suggested.email ?? '')
  const [address, setAddress] = useState(() => toPostalAddress(suggested))
  const [phone, setPhone] = useState(() => toPhoneParts(suggested.phone))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    const contact = { fullName, phone: joinPhone(phone) }
    try {
      const response = await chooseDomain(productId, slot, {
        name,
        owner: { ...contact, email, ...address },
      })
      if (!response.success || !response.data) {
        setError(response.message || m.domain_save_failed())
        return
      }
      if (inWizard) {
        const saved = await saveContactDetails({ ...contact, address })
        if (!saved.success) {
          setError(saved.message || m.website_identity_failed())
          return
        }
      }
      // Their profile has these now too.
      await refreshAuth()
      onSaved(response.data)
    } catch {
      setError(m.common_error_network_short())
    } finally {
      setSaving(false)
    }
  }

  const button = (
    <Button type="submit" disabled={saving}>
      {saving ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
      {inWizard ? m.website_save_continue() : m.domain_use()}
    </Button>
  )

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4">
      {inWizard ? null : (
        <div>
          <p className="font-medium break-all">
            {m.domain_owner_title({ name })}
          </p>
          <p className={`text-sm ${hintClassName}`}>{m.domain_owner_body()}</p>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-name`}>{m.website_full_name()}</Label>
          <Input
            id={`${id}-name`}
            required
            maxLength={100}
            autoComplete="name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-email`}>{m.domain_owner_email()}</Label>
          <Input
            id={`${id}-email`}
            type="email"
            required
            maxLength={200}
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-phone`}>{m.website_phone()}</Label>
        <PhoneInput id={`${id}-phone`} value={phone} onChange={setPhone} />
      </div>
      <AddressFields
        idPrefix={id}
        value={address}
        required
        onChange={setAddress}
      />
      {error ? (
        <p role="alert" className="text-sm text-[var(--destructive)]">
          {error}
        </p>
      ) : null}
      {inWizard ? (
        <WizardActions onBack={onBack}>{button}</WizardActions>
      ) : (
        <div className="flex flex-wrap gap-2">
          {button}
          <Button type="button" variant="ghost" onClick={onBack}>
            {m.domain_other()}
          </Button>
        </div>
      )}
    </form>
  )
}
