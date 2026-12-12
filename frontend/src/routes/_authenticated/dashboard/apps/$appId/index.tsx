import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import CustomAppPanel from '#/components/forms/customApp/CustomAppPanel'
import { hintClassName } from '#/lib/ui-classes'
import { privatePage } from '#/lib/seo'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute('/_authenticated/dashboard/apps/$appId/')({
  head: () => privatePage(m.capp_title()),
  component: CustomAppPage,
})

function CustomAppPage() {
  const { appId } = Route.useParams()
  return (
    <main className="mx-auto mt-0 mb-8 w-full max-w-4xl px-4 py-6 text-[var(--ink)] sm:mt-12 sm:mb-12 sm:px-6 sm:py-10">
      <Link
        to="/dashboard"
        className={`mb-6 inline-flex items-center gap-1.5 no-underline hover:text-[var(--ink)] ${hintClassName}`}
      >
        <ArrowLeft className="size-4" aria-hidden />
        {m.dash_title()}
      </Link>
      <CustomAppPanel key={appId} appId={appId} />
    </main>
  )
}
