import { useEffect, useState } from 'react'
import { apiFetch } from '#/lib/api'
import { m } from '#/paraglide/messages'

/** The company's public contact details; empty fields are not shown. */
export type ContactDetails = {
  email: string
  phone: string
  /** Digits with the country code, e.g. 6281234567890. */
  whatsapp: string
  address: string
  hours: string
  mapUrl: string
}

export const EMPTY_CONTACT: ContactDetails = {
  email: '',
  phone: '',
  whatsapp: '',
  address: '',
  hours: '',
  mapUrl: '',
}

let contactRequest: Promise<ContactDetails> | null = null

/** The contact details from App Config, asked for once and then kept. */
export function loadContact(): Promise<ContactDetails> {
  contactRequest ??= apiFetch<ContactDetails>('/app-config/contact')
    .then((response) => {
      if (!response.success || !response.data) throw new Error(response.message)
      return { ...EMPTY_CONTACT, ...response.data }
    })
    .catch((error: unknown) => {
      contactRequest = null
      throw error
    })
  return contactRequest
}

/** Ask again next time, after an admin changed the details. */
export function forgetContact(): void {
  contactRequest = null
}

/** A WhatsApp chat with us, or null when no number is set in App Config. */
export function useWhatsAppUrl(): string | null {
  const [number, setNumber] = useState('')

  useEffect(() => {
    let cancelled = false
    loadContact().then(
      ({ whatsapp }) => {
        if (!cancelled) setNumber(whatsapp)
      },
      () => {
        // Without the details there is simply no WhatsApp button.
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  if (!number) return null
  return `https://wa.me/${number}?text=${encodeURIComponent(m.whatsapp_message())}`
}
