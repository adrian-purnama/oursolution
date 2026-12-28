import { Link, createFileRoute } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import QuotationsAdminForm from '#/components/forms/admin/QuotationsAdminForm'
import { Button } from '#/components/ui/button'
import { privatePage } from '#/lib/seo'

export const Route = createFileRoute('/admin/quotations/')({
  head: () => privatePage('Quotations · Admin'),
  component: AdminQuotationsPage,
})

function AdminQuotationsPage() {
  return (
    <div className="mx-auto w-full max-w-5xl text-[var(--ink)]">
      <div className="mb-5 flex items-center justify-between gap-3 sm:mb-8">
        <h1 className="text-2xl font-medium tracking-tight">Quotations</h1>
        <Button asChild>
          <Link to="/admin/quotations/new">
            <Plus className="size-4" aria-hidden />
            New quotation
          </Link>
        </Button>
      </div>
      <QuotationsAdminForm />
    </div>
  )
}
