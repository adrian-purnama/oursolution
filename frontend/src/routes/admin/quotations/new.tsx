import { createFileRoute } from '@tanstack/react-router'
import QuotationEditorForm from '#/components/forms/admin/QuotationEditorForm'
import { privatePage } from '#/lib/seo'

export const Route = createFileRoute('/admin/quotations/new')({
  head: () => privatePage('New quotation · Admin'),
  // From a user's page: already for them.
  validateSearch: (search: Record<string, unknown>): { userId?: string } =>
    typeof search.userId === 'string' ? { userId: search.userId } : {},
  component: AdminNewQuotationPage,
})

function AdminNewQuotationPage() {
  const { userId } = Route.useSearch()
  return <QuotationEditorForm key={userId} userId={userId} />
}
