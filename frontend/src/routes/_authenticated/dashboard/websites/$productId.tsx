import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import WebsiteDashboard from '#/components/forms/website/WebsiteDashboard'
import { hintClassName } from '#/lib/ui-classes'
import { privatePage } from '#/lib/seo'
import { isWebsiteTab } from '#/lib/website'
import type { WebsiteTab } from '#/lib/website'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute(
  '/_authenticated/dashboard/websites/$productId',
)({
  head: () => privatePage(m.seo_website()),
  // Which of the user's websites (missing is the first), and which section
  // of its page (missing is the overview).
  validateSearch: (
    search: Record<string, unknown>,
  ): { slot?: number; tab?: WebsiteTab } => {
    const slot = Number(search.slot)
    return {
      ...(Number.isInteger(slot) && slot > 0 && slot < 100 ? { slot } : {}),
      ...(isWebsiteTab(search.tab) && search.tab !== 'overview'
        ? { tab: search.tab }
        : {}),
    }
  },
  component: WebsitePage,
})

function WebsitePage() {
  const { productId } = Route.useParams()
  const { slot = 0, tab = 'overview' } = Route.useSearch()
  return (
    <main className="mx-auto mt-0 mb-8 w-full max-w-5xl px-4 py-6 text-[var(--ink)] sm:mt-12 sm:mb-12 sm:px-6 sm:py-10">
      <Link
        to="/dashboard"
        className={`mb-6 inline-flex items-center gap-1.5 no-underline hover:text-[var(--ink)] ${hintClassName}`}
      >
        <ArrowLeft className="size-4" aria-hidden />
        {m.dash_title()}
      </Link>
      <WebsiteDashboard
        key={`${productId}:${slot}`}
        productId={productId}
        slot={slot}
        tab={tab}
      />
    </main>
  )
}
