import { createFileRoute } from '@tanstack/react-router'
import QuotationEditorForm from '#/components/forms/admin/QuotationEditorForm'
import { privatePage } from '#/lib/seo'

export const Route = createFileRoute('/admin/quotations/$quotationId')({
  head: () => privatePage('Quotation · Admin'),
  component: AdminQuotationPage,
})

function AdminQuotationPage() {
  const { quotationId } = Route.useParams()
  return <QuotationEditorForm key={quotationId} quotationId={quotationId} />
}
