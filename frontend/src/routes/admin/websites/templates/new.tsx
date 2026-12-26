import { createFileRoute } from '@tanstack/react-router'
import TemplateEditorForm from '#/components/forms/admin/TemplateEditorForm'
import { privatePage } from '#/lib/seo'

export const Route = createFileRoute('/admin/websites/templates/new')({
  head: () => privatePage('New template · Admin'),
  component: AdminNewTemplatePage,
})

function AdminNewTemplatePage() {
  return <TemplateEditorForm />
}
