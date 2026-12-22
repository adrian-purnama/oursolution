import { useState } from 'react'
import type { FormEvent } from 'react'
import toast from 'react-hot-toast'
import { LoaderCircle } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { useAuth } from '#/context/authContext'
import { hintClassName } from '#/lib/ui-classes'
import { saveContactDetails } from '#/lib/website'
import { m } from '#/paraglide/messages'

/**
 * The account's full name and phone, pre-filled from it. Used by the
 * profile and by the website wizard; saving refreshes the signed-in user.
 */
export default function ContactDetailsForm({
  idPrefix,
  submitLabel,
  onSaved,
}: {
  /** Keeps field ids unique when the form shows twice. */
  idPrefix: string
  submitLabel: string
  onSaved?: () => void
}) {
  const { user, refreshAuth } = useAuth()
  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const response = await saveContactDetails({ fullName, phone })
      if (!response.success || !response.data) {
        setError(response.message || m.website_identity_failed())
        return
      }
      // The server writes the phone in full (+62…): show it that way.
      setPhone(response.data.phone)
      await refreshAuth()
      onSaved?.()
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      className="max-w-md space-y-4"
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
        <Input
          id={`${idPrefix}-phone`}
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          required
          placeholder="+62 812 3456 7890"
          value={phone}
          aria-describedby={`${idPrefix}-phone-hint`}
          onChange={(event) => setPhone(event.target.value)}
        />
        <p id={`${idPrefix}-phone-hint`} className={`text-xs ${hintClassName}`}>
          {m.website_phone_hint()}
        </p>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={saving}>
        {saving ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
        ) : null}
        {submitLabel}
      </Button>
    </form>
  )
}
