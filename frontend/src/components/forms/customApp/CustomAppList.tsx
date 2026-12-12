import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { AppMark } from '#/components/forms/customApp/CustomAppParts'
import { Button } from '#/components/ui/button'
import { apiFetch } from '#/lib/api'
import {
  RESOURCE_STATE_DOT,
  RESOURCE_STATE_LABELS,
  customAppPaidLine,
  customAppPrice,
  resourceNeedsAttention,
} from '#/lib/customApp'
import type { CustomApp } from '#/lib/customApp'
import { cardClassName, hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

const REFRESH_MS = 60_000
/** Resources named on a card; the rest are counted. */
const NAMED = 3

/**
 * The customer's own apps, one card each, opening the app's page. Shows
 * nothing for the many users who have none.
 */
export default function CustomAppList({
  onLoaded,
}: {
  /** Told which apps there are, each time they load. */
  onLoaded?: (apps: CustomApp[]) => void
}) {
  const [apps, setApps] = useState<CustomApp[]>([])
  const [failed, setFailed] = useState(false)

  async function load() {
    try {
      const res = await apiFetch<CustomApp[]>('/me/custom-apps')
      if (!res.success || !res.data) {
        setFailed(true)
        return
      }
      setFailed(false)
      setApps(res.data)
      onLoaded?.(res.data)
    } catch {
      setFailed(true)
    }
  }

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => void load(), REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [])

  // A failed refresh keeps what is shown.
  if (apps.length === 0) {
    return failed ? (
      <div className="mb-10 flex flex-wrap items-center gap-3">
        <p className={hintClassName}>{m.capp_load_failed()}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void load()}
        >
          {m.common_retry()}
        </Button>
      </div>
    ) : null
  }

  return (
    <section className="mb-10 space-y-3">
      <h2 className="text-sm font-medium">{m.capp_title()}</h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        {apps.map((app) => (
          <li key={app.id} className="min-w-0">
            <CustomAppCard app={app} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function CustomAppCard({ app }: { app: CustomApp }) {
  const on = app.resources.filter((item) => item.state === 'on').length
  // What is wrong comes first, so it is never among the uncounted.
  const ordered = [...app.resources].sort(
    (a, b) =>
      Number(resourceNeedsAttention(b)) - Number(resourceNeedsAttention(a)),
  )
  return (
    <Link
      to="/dashboard/apps/$appId"
      params={{ appId: app.id }}
      className={`${cardClassName} group flex h-full w-full flex-col gap-4 p-4 text-[var(--ink)] no-underline transition hover:border-[var(--ink)] sm:p-5`}
    >
      <div className="flex items-start gap-3">
        <AppMark />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{app.name}</p>
          <p className={`truncate text-sm ${hintClassName}`}>
            {customAppPrice(app)}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-[var(--line)] bg-white px-2.5 py-0.5 text-xs">
          {m.capp_count_on({ on, total: app.resources.length })}
        </span>
      </div>

      <ul className="space-y-1.5 text-sm">
        {ordered.slice(0, NAMED).map((item) => {
          const down = item.health?.state === 'down'
          return (
            <li key={item.id} className="flex items-center gap-2">
              <span
                aria-hidden
                className={cn(
                  'size-1.5 shrink-0 rounded-full',
                  down
                    ? 'bg-[var(--destructive)]'
                    : RESOURCE_STATE_DOT[item.state],
                )}
              />
              <span className="min-w-0 flex-1 truncate">{item.name}</span>
              <span
                className={cn(
                  'shrink-0 text-xs',
                  resourceNeedsAttention(item)
                    ? 'text-[var(--destructive)]'
                    : 'text-[var(--muted)]',
                )}
              >
                {down ? m.dep_list_down() : RESOURCE_STATE_LABELS[item.state]}
              </span>
            </li>
          )
        })}
        {ordered.length > NAMED ? (
          <li className="text-xs text-[var(--muted)]">
            {m.capp_more({ count: ordered.length - NAMED })}
          </li>
        ) : null}
      </ul>

      <div className="mt-auto flex items-center gap-3 text-xs text-[var(--muted)]">
        <span
          className={cn(
            'min-w-0 flex-1',
            !app.paid && 'font-medium text-[var(--destructive)]',
          )}
        >
          {customAppPaidLine(app)}
        </span>
        <ArrowRight
          className="size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </div>
    </Link>
  )
}
