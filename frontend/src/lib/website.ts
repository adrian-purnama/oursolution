import type { PostalAddress } from '#/lib/address'
import { apiFetch } from '#/lib/api'
import type { ApiResponse } from '#/lib/api'
import type { Payment } from '#/lib/billing'
import { withSlot } from '#/lib/deployment'
import type { Deployment, DeploymentSite } from '#/lib/deployment'
import { m } from '#/paraglide/messages'

/** The website wizard's steps, in order. */
export const WEBSITE_STEPS = [
  'domain',
  'template',
  'identity',
  'payment',
  'activate',
] as const
export type WebsiteStep = (typeof WEBSITE_STEPS)[number]

export function isWebsiteStep(value: unknown): value is WebsiteStep {
  return (WEBSITE_STEPS as readonly unknown[]).includes(value)
}

/** Getters, so the text follows the current language each time it is read. */
export const WEBSITE_STEP_LABELS: Record<WebsiteStep, string> = {
  get domain() {
    return m.website_step_domain()
  },
  get template() {
    return m.website_step_template()
  },
  get identity() {
    return m.website_step_identity()
  },
  get payment() {
    return m.website_step_payment()
  },
  get activate() {
    return m.website_step_activate()
  },
}

/**
 * The steps open without an account: nothing is saved before signing in,
 * which visitors do at "identity".
 */
export const VISITOR_STEPS = ['domain', 'template', 'identity'] as const
export type VisitorStep = (typeof VISITOR_STEPS)[number]

export function isVisitorStep(step: WebsiteStep): step is VisitorStep {
  return (VISITOR_STEPS as readonly WebsiteStep[]).includes(step)
}

/**
 * What a visitor picked, kept in the URL so it survives signing in, with
 * Google too. Missing: the free address, a blank site.
 */
export type VisitorChoices = {
  /** The domain, e.g. "kopisenja.com". */
  pick?: string
  /** The template's id. */
  template?: string
}

/** The website page's sections, in the order its menu lists them. */
export const WEBSITE_TABS = [
  'overview',
  'domains',
  'email',
  'templates',
  'plugins',
  'settings',
] as const

export type WebsiteTab = (typeof WEBSITE_TABS)[number]

export function isWebsiteTab(value: unknown): value is WebsiteTab {
  return (WEBSITE_TABS as readonly unknown[]).includes(value)
}

/**
 * Saves the user's full name and phone (E.164 on the server), and their
 * address when given: null removes it.
 */
export function saveContactDetails(input: {
  fullName: string
  phone: string
  address?: PostalAddress | null
}): Promise<ApiResponse<{ fullName: string; phone: string }>> {
  return apiFetch<{ fullName: string; phone: string }>('/auth/contact', {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

/**
 * The website the wizard sets up: the user's unfinished one, or a new
 * draft with its own name.
 */
export function startWebsite(): Promise<ApiResponse<Deployment>> {
  return apiFetch<Deployment>('/me/deployments/websites', { method: 'POST' })
}

export type AddressProblem =
  'tooShort' | 'tooLong' | 'invalid' | 'reserved' | 'taken'

/** Whether a website could have an address, and if not, why. */
export type AddressCheck = {
  /** The name as it would be saved. */
  name: string
  available: boolean
  problem: AddressProblem | null
}

/**
 * Asks whether a website could have `name` as its subdomain. `apiBase`:
 * "/me/deployments", or "/admin/users/:id/deployments".
 */
export function checkWebsiteAddress(
  apiBase: string,
  productId: string,
  slot: number,
  name: string,
): Promise<ApiResponse<AddressCheck>> {
  const query = new URLSearchParams({
    name,
    ...(slot ? { slot: String(slot) } : {}),
  })
  return apiFetch<AddressCheck>(
    `${apiBase}/${productId}/address-check?${query.toString()}`,
  )
}

/** The whole free address, e.g. "kopisenja.example.com". */
export function websiteHost(
  { address, domain }: DeploymentSite,
  name = address,
): string {
  return domain ? `${name}.${domain}` : name
}

/** Saves a website's subdomain; a running website moves to it at once. */
export function changeWebsiteAddress(
  apiBase: string,
  productId: string,
  slot: number,
  name: string,
): Promise<ApiResponse<Deployment>> {
  return apiFetch<Deployment>(
    withSlot(`${apiBase}/${productId}/address`, slot),
    { method: 'PUT', body: JSON.stringify({ name }) },
  )
}

/** One of the user's websites. */
export function fetchWebsite(
  productId: string,
  slot: number,
): Promise<ApiResponse<Deployment>> {
  return apiFetch<Deployment>(withSlot(`/me/deployments/${productId}`, slot))
}

/** Emails the customer a new link to choose their website's password. */
export function sendWebsiteInvitation(
  productId: string,
  slot: number,
): Promise<ApiResponse<null>> {
  return apiFetch<null>(
    withSlot(`/me/deployments/${productId}/website-invitation`, slot),
    { method: 'POST' },
  )
}

/** A new link to choose the website's password; the emailed one stops working. */
export function fetchWebsitePasswordLink(
  productId: string,
  slot: number,
): Promise<ApiResponse<{ url: string; expiresAt: string }>> {
  return apiFetch<{ url: string; expiresAt: string }>(
    withSlot(`/me/deployments/${productId}/website-password-link`, slot),
    { method: 'POST' },
  )
}

/**
 * A one-hour link to choose a new website password, for a customer who
 * forgot theirs. Opened straight away, never emailed.
 */
export function fetchWebsitePasswordReset(
  productId: string,
  slot: number,
): Promise<ApiResponse<{ url: string; expiresAt: string }>> {
  return apiFetch<{ url: string; expiresAt: string }>(
    withSlot(`/me/deployments/${productId}/website-password-reset`, slot),
    { method: 'POST' },
  )
}

/** The paid invoices of a website, newest first, its template's too. */
export function fetchWebsiteInvoices(
  productId: string,
  slot: number,
): Promise<ApiResponse<Payment[]>> {
  return apiFetch<Payment[]>(
    withSlot(`/me/deployments/${productId}/website-invoices`, slot),
  )
}

/**
 * Gives up on a website still being set up: its unpaid invoices are
 * cancelled, then it is deleted and its name freed.
 */
export function cancelWebsiteDraft(
  productId: string,
  slot: number,
): Promise<ApiResponse<{ cancelledInvoices: string[] }>> {
  return apiFetch<{ cancelledInvoices: string[] }>(
    withSlot(`/me/deployments/${productId}/draft`, slot),
    { method: 'DELETE' },
  )
}

/**
 * Whether the customer has chosen their website's password, read live from
 * the site. `reachable` false: the site did not answer.
 */
export interface WebsiteStatus {
  reachable: boolean
  siteCreated: boolean
  customer: 'none' | 'pending' | 'expired' | 'active' | 'suspended' | null
  invitationExpiresAt: string | null
}

export function fetchWebsiteStatus(
  productId: string,
  slot: number,
): Promise<ApiResponse<WebsiteStatus>> {
  return apiFetch<WebsiteStatus>(
    withSlot(`/me/deployments/${productId}/website-status`, slot),
  )
}

/** Admin: a one-time link into the website's admin as its owner (us). */
export function websiteOwnerLink(
  apiBase: string,
  productId: string,
  slot: number,
): Promise<ApiResponse<{ url: string; expiresAt: string }>> {
  return apiFetch<{ url: string; expiresAt: string }>(
    withSlot(`${apiBase}/${productId}/website-owner-link`, slot),
    {
      method: 'POST',
    },
  )
}
