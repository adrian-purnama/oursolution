import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import CustomResourcePanel from '#/components/forms/customApp/CustomResourcePanel'
import { hintClassName } from '#/lib/ui-classes'
import { privatePage } from '#/lib/seo'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute(
  '/_authenticated/dashboard/apps/$appId/$resourceId',
)({
  head: () => privatePage(m.capp_title()),
  component: CustomResourcePage,
})

function CustomResourcePage() {
  const { appId, resourceId } = Route.useParams()
  return (
    <main className="mx-auto mt-0 mb-8 w-full max-w-4xl px-4 py-6 text-[var(--ink)] sm:mt-12 sm:mb-12 sm:px-6 sm:py-10">
      <Link
        to="/dashboard/apps/$appId"
        params={{ appId }}
        className={`mb-6 inline-flex items-center gap-1.5 no-underline hover:text-[var(--ink)] ${hintClassName}`}
      >
        <ArrowLeft className="size-4" aria-hidden />
        {m.capp_back()}
      </Link>
      <CustomResourcePanel
        key={resourceId}
        appId={appId}
        resourceId={resourceId}
      />
    </main>
  )
}
