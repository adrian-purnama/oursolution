import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import toast from 'react-hot-toast'
import { LoaderCircle } from 'lucide-react'
import AddressFields from '#/components/forms/shared/AddressFields'
import PhoneInput from '#/components/forms/shared/PhoneInput'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { useAuth } from '#/context/authContext'
import { isAddressEmpty, toPostalAddress } from '#/lib/address'
import { joinPhone, toPhoneParts } from '#/lib/phone'
import { cn } from '#/lib/utils'
import { saveContactDetails } from '#/lib/website'
import { m } from '#/paraglide/messages'

/**
 * The account's full name and phone, pre-filled from it. Used by the
 * profile, with the address, and by the website wizard; saving refreshes the signed-in user.
 */
export default function ContactDetailsForm({
  idPrefix,
  submitLabel,
  withAddress = false,
  renderSubmit,
  onSaved,
}: {
  /** Keeps field ids unique when the form shows twice. */
  idPrefix: string
  submitLabel: string
  /** Asks for their address too, which they may leave empty. */
  withAddress?: boolean
  /** Puts the button in the page's own row; the form is then full width. */
  renderSubmit?: (button: ReactNode) => ReactNode
  onSaved?: () => void
}) {
  const { user, refreshAuth } = useAuth()
  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [phone, setPhone] = useState(() => toPhoneParts(user?.phone))
  const [address, setAddress] = useState(() => toPostalAddress(user?.address))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const response = await saveContactDetails({
        fullName,
        phone: joinPhone(phone),
        ...(withAddress
          ? { address: isAddressEmpty(address) ? null : address }
          : {}),
      })
      if (!response.success || !response.data) {
        setError(response.message || m.website_identity_failed())
        return
      }
      // Show it the way it was saved, e.g. without a leading 0.
      setPhone(toPhoneParts(response.data.phone))
      await refreshAuth()
      onSaved?.()
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setSaving(false)
    }
  }

  const button = (
    <Button type="submit" disabled={saving}>
      {saving ? (
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
      ) : null}
      {submitLabel}
    </Button>
  )

  return (
    <form
      className={cn('space-y-4', !renderSubmit && 'max-w-md')}
      onSubmit={(event) => void submit(event)}
    >
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-full-name`}>{m.website_full_name()}</Label>
        <Input
          id={`${idPrefix}-full-name`}
          autoComplete="name"
          required
          maxLength={100}
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-phone`}>{m.website_phone()}</Label>
        <PhoneInput
          id={`${idPrefix}-phone`}
          value={phone}
          onChange={setPhone}
        />
      </div>
      {withAddress ? (
        <AddressFields
          idPrefix={idPrefix}
          value={address}
          required={!isAddressEmpty(address)}
          onChange={setAddress}
        />
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}
      {renderSubmit?.(button) ?? button}
    </form>
  )
}
