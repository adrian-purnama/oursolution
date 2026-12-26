import { createFileRoute, useRouter } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import SupportForm from '#/components/forms/ticket/SupportForm'
import { hintClassName } from '#/lib/ui-classes'
import { privatePage } from '#/lib/seo'
import { supportOrigin } from '#/lib/support-origin'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute('/_authenticated/support/')({
  head: () => privatePage(m.seo_support()),
  component: SupportPage,
})

function SupportPage() {
  const router = useRouter()
  return (
    <main className="mx-auto mt-0 mb-8 w-full sm:mb-12 max-w-3xl px-4 py-6 text-[var(--ink)] sm:mt-12 sm:px-6 sm:py-10">
      <button
        type="button"
        onClick={() => router.history.push(supportOrigin())}
        className={`mb-6 inline-flex items-center gap-1.5 hover:text-[var(--ink)] ${hintClassName}`}
      >
        <ArrowLeft className="size-4" aria-hidden />
        {m.common_back()}
      </button>
      <h1 className="text-2xl font-medium tracking-tight">Support</h1>
      <p className={`mt-2 mb-8 ${hintClassName}`}>
        Tell us what is wrong and we will reply here.
      </p>
      <SupportForm />
    </main>
  )
}
