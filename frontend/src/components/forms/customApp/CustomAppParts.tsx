import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { AppWindow, CalendarPlus, LoaderCircle } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { apiFetch } from '#/lib/api'
import { RESOURCE_STATE_DOT, RESOURCE_STATE_LABELS } from '#/lib/customApp'
import type { CustomApp, CustomAppResourceState } from '#/lib/customApp'
import { cardClassName, hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

const REFRESH_MS = 60_000

/** One custom app, kept fresh. `app` is null until it loads. */
export function useCustomApp(appId: string) {
  const [app, setApp] = useState<CustomApp | null>(null)
  const [failed, setFailed] = useState(false)

  async function load() {
    try {
      const res = await apiFetch<CustomApp>(`/me/custom-apps/${appId}`)
      if (res.success && res.data) setApp(res.data)
      setFailed(!res.success)
    } catch {
      setFailed(true)
    }
  }

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => void load(), REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [appId])

  return { app, setApp, failed, load }
}

/** Stands in for a page until its app is there. */
export function CustomAppPending({
  failed,
  onRetry,
}: {
  failed: boolean
  onRetry: () => void
}) {
  if (!failed) {
    return (
      <p className={`flex items-center gap-2 ${hintClassName}`}>
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        {m.capp_loading()}
      </p>
    )
  }
  return (
    <div className={`${cardClassName} px-5 py-8 text-center`}>
      <p className={`mb-3 ${hintClassName}`}>{m.capp_load_one_failed()}</p>
      <Button type="button" variant="outline" onClick={onRetry}>
        {m.common_retry()}
      </Button>
    </div>
  )
}

export function AppMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-lg border border-[var(--line)] bg-white',
        className,
      )}
    >
      <AppWindow className="size-5 text-[var(--accent)]" />
    </span>
  )
}

export function ResourceStateBadge({
  state,
}: {
  state: CustomAppResourceState
}) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-2.5 py-0.5 text-xs">
      <span
        aria-hidden
        className={cn('size-1.5 rounded-full', RESOURCE_STATE_DOT[state])}
      />
      {RESOURCE_STATE_LABELS[state]}
    </span>
  )
}

/** Pays for the app: the first time, or for more time. */
export function PayButton({ app }: { app: CustomApp }) {
  return (
    <Button asChild variant={app.paid ? 'outline' : 'default'}>
      <Link
        to="/checkout"
        search={{ productId: app.productId }}
        className="no-underline"
      >
        <CalendarPlus aria-hidden />
        {app.paid ? m.capp_extend() : m.capp_pay()}
      </Link>
    </Button>
  )
}
