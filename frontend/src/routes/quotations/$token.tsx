import { createFileRoute } from '@tanstack/react-router'
import QuotationPublic from '#/components/forms/quotation/QuotationPublic'
import { privatePage } from '#/lib/seo'
import { m } from '#/paraglide/messages'

// Opened from a private link, signed in or not.
export const Route = createFileRoute('/quotations/$token')({
  head: () => privatePage(m.seo_quotation()),
  component: QuotationPage,
})

function QuotationPage() {
  const { token } = Route.useParams()
  return (
    <main className="mx-auto mb-12 w-full max-w-5xl px-4 py-6 text-[var(--ink)] sm:mt-6 sm:px-6 sm:py-10">
      <QuotationPublic key={token} token={token} />
    </main>
  )
}
