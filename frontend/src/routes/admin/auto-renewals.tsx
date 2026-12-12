import { createFileRoute } from '@tanstack/react-router'
import AutoRenewalsAdminForm from '#/components/forms/admin/AutoRenewalsAdminForm'
import { privatePage } from '#/lib/seo'

export const Route = createFileRoute('/admin/auto-renewals')({
  head: () => privatePage('Auto-renew · Admin'),
  component: AdminAutoRenewalsPage,
})

function AdminAutoRenewalsPage() {
  return (
    <div className="mx-auto w-full max-w-5xl text-[var(--ink)]">
      <div className="mb-5 sm:mb-8">
        <h1 className="text-2xl font-medium tracking-tight">Auto-renew</h1>
      </div>
      <AutoRenewalsAdminForm />
    </div>
  )
}
