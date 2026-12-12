import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import {
  AppMark,
  CustomAppPending,
  PayButton,
  ResourceStateBadge,
  useCustomApp,
} from '#/components/forms/customApp/CustomAppParts'
import {
  BeatBar,
  EmptyBeatBar,
} from '#/components/forms/deployment/ServiceStatus'
import {
  RESOURCE_STATE_LABELS,
  customAppPaidLine,
  customAppPrice,
} from '#/lib/customApp'
import type { CustomAppResource } from '#/lib/customApp'
import { formatUptime } from '#/lib/deployment'
import { cardClassName, hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/** One custom app: whether it is paid, and a card for every resource. */
export default function CustomAppPanel({ appId }: { appId: string }) {
  const { app, failed, load } = useCustomApp(appId)
  if (!app) {
    return <CustomAppPending failed={failed} onRetry={() => void load()} />
  }
  return (
    <div className="space-y-6">
      <header
        className={`${cardClassName} flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5`}
      >
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
          <AppMark className="sm:size-12" />
          <div className="min-w-0 flex-1">
            <h1 className="text-lg leading-snug font-medium tracking-tight break-words sm:text-xl">
              {app.name}
            </h1>
            <p
              className={cn(
                'mt-0.5 text-sm',
                app.paid ? 'text-[var(--muted)]' : 'text-[var(--destructive)]',
              )}
            >
              {customAppPaidLine(app)}
            </p>
            <p className="text-xs text-[var(--muted)]">{customAppPrice(app)}</p>
          </div>
        </div>
        <PayButton app={app} />
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">{m.capp_resources()}</h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
          {app.resources.map((resource) => (
            <li key={resource.id} className="min-w-0">
              <ResourceCard appId={app.id} resource={resource} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

/** Why there are no checks to show. */
function quietLine(resource: CustomAppResource): string {
  if (!resource.monitored) return m.capp_no_check()
  return resource.state === 'on'
    ? m.capp_waiting()
    : RESOURCE_STATE_LABELS[resource.state]
}

function ResourceCard({
  appId,
  resource,
}: {
  appId: string
  resource: CustomAppResource
}) {
  const { health } = resource
  return (
    <Link
      to="/dashboard/apps/$appId/$resourceId"
      params={{ appId, resourceId: resource.id }}
      className={`${cardClassName} group flex h-full w-full flex-col gap-4 p-4 text-[var(--ink)] no-underline transition hover:border-[var(--ink)] sm:p-5`}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{resource.name}</p>
          {health ? (
            <p className={`truncate text-sm ${hintClassName}`}>{health.host}</p>
          ) : null}
        </div>
        <ResourceStateBadge state={resource.state} />
      </div>

      {health && health.beats.length > 0 ? (
        <BeatBar status={health} />
      ) : resource.monitored ? (
        <EmptyBeatBar />
      ) : null}

      <div className="mt-auto flex items-center gap-3 text-xs text-[var(--muted)]">
        <span className="min-w-0 flex-1 truncate">
          {health?.state === 'down' ? (
            <span className="font-medium text-[var(--destructive)]">
              {m.dep_list_down()}
            </span>
          ) : health && health.uptime !== null ? (
            <>
              {m.dep_list_uptime({ uptime: formatUptime(health.uptime) })}
              {health.responseMs !== null
                ? m.dep_list_ms({ ms: health.responseMs })
                : ''}
            </>
          ) : (
            quietLine(resource)
          )}
        </span>
        <ArrowRight
          className="size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </div>
    </Link>
  )
}
