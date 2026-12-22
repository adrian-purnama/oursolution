import { createFileRoute } from '@tanstack/react-router'
import TemplateEditorForm from '#/components/forms/admin/TemplateEditorForm'
import { privatePage } from '#/lib/seo'

export const Route = createFileRoute('/admin/websites/templates/$templateId')({
  head: () => privatePage('Edit template · Admin'),
  component: AdminEditTemplatePage,
})

function AdminEditTemplatePage() {
  const { templateId } = Route.useParams()
  return <TemplateEditorForm key={templateId} templateId={templateId} />
}
