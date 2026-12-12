import { useState } from 'react'
import { LoaderCircle, Power } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  CustomAppPending,
  PayButton,
  ResourceStateBadge,
  useCustomApp,
} from '#/components/forms/customApp/CustomAppParts'
import {
  BeatBar,
  CHECK_COLOR,
  EmptyBeatBar,
  Stat,
} from '#/components/forms/deployment/ServiceStatus'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { apiFetch } from '#/lib/api'
import { RESOURCE_STATE_LABELS, customAppPaidLine } from '#/lib/customApp'
import type { CustomApp } from '#/lib/customApp'
import { CHECK_STATE_LABELS, formatSince, formatUptime } from '#/lib/deployment'
import { cardClassName, hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/** One resource of a custom app: its switch, and how it did today. */
export default function CustomResourcePanel({
  appId,
  resourceId,
}: {
  appId: string
  resourceId: string
}) {
  const { app, setApp, failed, load } = useCustomApp(appId)
  const [switching, setSwitching] = useState(false)
  const [confirming, setConfirming] = useState(false)

  if (!app) {
    return <CustomAppPending failed={failed} onRetry={() => void load()} />
  }
  const resource = app.resources.find((item) => item.id === resourceId)
  if (!resource) return <p className={hintClassName}>{m.capp_not_found()}</p>
  const { health, name, state } = resource

  async function set(on: boolean) {
    setConfirming(false)
    setSwitching(true)
    try {
      const res = await apiFetch<CustomApp>(
        `/me/custom-apps/${appId}/resources/${resourceId}`,
        { method: 'PUT', body: JSON.stringify({ on }) },
      )
      if (!res.success || !res.data) {
        toast.error(res.message || m.capp_switch_failed())
        return
      }
      setApp(res.data)
      toast.success(
        on ? m.capp_turned_on({ name }) : m.capp_turned_off({ name }),
      )
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setSwitching(false)
    }
  }

  const icon = switching ? (
    <LoaderCircle className="animate-spin" aria-hidden />
  ) : (
    <Power aria-hidden />
  )

  return (
    <section className={`${cardClassName} overflow-hidden`}>
      <header className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1 className="text-lg leading-snug font-medium tracking-tight break-words sm:text-xl">
              {name}
            </h1>
            <ResourceStateBadge state={state} />
          </div>
          <p
            className={cn(
              'mt-0.5 text-sm',
              app.paid ? 'text-[var(--muted)]' : 'text-[var(--destructive)]',
            )}
          >
            {customAppPaidLine(app)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 *:flex-1 sm:shrink-0 sm:*:flex-none">
          {app.paid ? null : <PayButton app={app} />}
          {state === 'off' || state === 'failed' ? (
            <Button
              type="button"
              variant={app.paid ? 'default' : 'outline'}
              disabled={!app.paid || switching}
              onClick={() => void set(true)}
            >
              {icon}
              {m.capp_turn_on()}
            </Button>
          ) : null}
          {state === 'on' || state === 'failed' ? (
            <Button
              type="button"
              variant="outline"
              disabled={switching}
              onClick={() => setConfirming(true)}
            >
              {icon}
              {m.capp_turn_off()}
            </Button>
          ) : null}
        </div>
      </header>

      {resource.monitored ? (
        <>
          <dl className="grid grid-cols-3 gap-px border-t border-[var(--line)] bg-[var(--line)]">
            <Stat label={m.panel_stat_status()}>
              <span className="inline-flex items-center gap-2">
                {health ? (
                  <span
                    aria-hidden
                    className={cn(
                      'size-2 rounded-full',
                      CHECK_COLOR[health.state],
                    )}
                  />
                ) : null}
                {health
                  ? CHECK_STATE_LABELS[health.state]
                  : RESOURCE_STATE_LABELS[state]}
              </span>
            </Stat>
            <Stat label={m.panel_stat_uptime()}>
              {health && health.uptime !== null
                ? formatUptime(health.uptime)
                : '—'}
            </Stat>
            <Stat label={m.panel_stat_response()}>
              {health && health.responseMs !== null
                ? `${health.responseMs} ms`
                : '—'}
            </Stat>
          </dl>
          <div className="space-y-2 border-t border-[var(--line)] px-5 py-4">
            {health && health.beats.length > 0 ? (
              <>
                <p className="truncate text-sm">{health.host}</p>
                <BeatBar status={health} />
                <div className="flex justify-between text-xs text-[var(--muted)]">
                  <span>
                    {m.panel_ago({ time: formatSince(health.beats[0].at) })}
                  </span>
                  <span>{m.panel_now()}</span>
                </div>
              </>
            ) : (
              <>
                <EmptyBeatBar />
                <p className="text-xs text-[var(--muted)]">
                  {state === 'on'
                    ? m.capp_waiting()
                    : RESOURCE_STATE_LABELS[state]}
                </p>
              </>
            )}
          </div>
        </>
      ) : null}

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{m.capp_off_title({ name })}</DialogTitle>
            <DialogDescription>
              {app.paid ? m.capp_off_copy() : m.capp_off_copy_unpaid()}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirming(false)}
            >
              {m.common_cancel()}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void set(false)}
            >
              {m.capp_turn_off()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
