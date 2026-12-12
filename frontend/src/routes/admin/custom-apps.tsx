import { createFileRoute } from '@tanstack/react-router'
import CustomAppsAdminForm from '#/components/forms/admin/CustomAppsAdminForm'
import { privatePage } from '#/lib/seo'

export const Route = createFileRoute('/admin/custom-apps')({
  head: () => privatePage('Custom apps · Admin'),
  component: AdminCustomAppsPage,
})

function AdminCustomAppsPage() {
  return (
    <div className="mx-auto w-full max-w-5xl text-[var(--ink)]">
      <div className="mb-5 sm:mb-8">
        <h1 className="text-2xl font-medium tracking-tight">Custom apps</h1>
      </div>
      <CustomAppsAdminForm />
    </div>
  )
}
