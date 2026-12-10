import { useCanGoBack, useNavigate, useRouter } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { SHOW_HOME_STATE } from '#/lib/home'
import { m } from '#/paraglide/messages'

/**
 * Shown for any URL no route matches. "Go back" returns to the previous
 * page, or to the home page when the 404 was the first page opened.
 */
export default function NotFound() {
  const router = useRouter()
  const navigate = useNavigate()
  const canGoBack = useCanGoBack()

  const goBack = () => {
    if (canGoBack) router.history.back()
    else void navigate({ to: '/', state: SHOW_HOME_STATE })
  }

  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center bg-white px-6 py-20 text-center">
      <p
        aria-hidden
        className="font-display text-[clamp(7rem,28vw,16rem)] leading-none tracking-tight text-[var(--ink)]"
      >
        404
      </p>
      <h1 className="mt-4 text-lg text-[var(--muted)] sm:text-xl">
        {m.not_found_title()}
      </h1>
      <button
        type="button"
        onClick={goBack}
        className="mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-[var(--ink)] px-6 text-sm font-medium text-white transition hover:bg-[var(--ink)]/90"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {m.not_found_back()}
      </button>
    </main>
  )
}
