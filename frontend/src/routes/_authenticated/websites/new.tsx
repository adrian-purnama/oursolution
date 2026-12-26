import { createFileRoute } from '@tanstack/react-router'
import WebsiteWizard from '#/components/forms/website/WebsiteWizard'
import { privatePage } from '#/lib/seo'
import { MAX_DOMAIN_QUERY } from '#/lib/domain'
import { isWebsiteStep } from '#/lib/website'
import type { WebsiteStep } from '#/lib/website'
import { m } from '#/paraglide/messages'

type WebsiteWizardSearch = {
  productId?: string
  /** A subscription variant to buy at the payment step. */
  variantId?: string
  /** Which of the user's websites is being set up; missing starts one. */
  slot?: number
  /** The invoice being paid at the payment step. */
  paymentId?: string
  step?: WebsiteStep
  /** A domain searched on the home page, looked up at the domain step. */
  domain?: string
}

export const Route = createFileRoute('/_authenticated/websites/new')({
  head: () => privatePage(m.seo_website_new()),
  validateSearch: (search: Record<string, unknown>): WebsiteWizardSearch => ({
    ...(typeof search.productId === 'string' &&
    /^[0-9a-f]{24}$/i.test(search.productId)
      ? { productId: search.productId }
      : {}),
    ...(typeof search.variantId === 'string' &&
    /^[A-Za-z0-9_-]{1,40}$/.test(search.variantId)
      ? { variantId: search.variantId }
      : {}),
    ...(Number.isInteger(search.slot) &&
    (search.slot as number) >= 0 &&
    (search.slot as number) < 100
      ? { slot: search.slot as number }
      : {}),
    ...(typeof search.paymentId === 'string' &&
    /^[0-9a-f]{24}$/i.test(search.paymentId)
      ? { paymentId: search.paymentId }
      : {}),
    ...(isWebsiteStep(search.step) ? { step: search.step } : {}),
    ...(typeof search.domain === 'string' && search.domain.trim()
      ? { domain: search.domain.trim().slice(0, MAX_DOMAIN_QUERY) }
      : {}),
  }),
  component: WebsiteWizardPage,
})

function WebsiteWizardPage() {
  // productId stays in links from the shop; the wizard finds the product.
  const { variantId, slot, paymentId, step, domain } = Route.useSearch()
  return (
    <main className="mx-auto mb-8 w-full max-w-6xl px-4 py-6 text-[var(--ink)] sm:mb-12 sm:px-6 sm:py-10">
      <h1 className="mb-6 text-center text-sm font-medium text-[var(--muted)]">
        {m.website_wizard_title()}
      </h1>
      <WebsiteWizard
        variantId={variantId}
        slot={slot}
        paymentId={paymentId}
        step={step ?? 'domain'}
        domainQuery={domain}
      />
    </main>
  )
}
