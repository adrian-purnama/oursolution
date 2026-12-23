import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import ExtendLink from '#/components/ExtendLink'
import { ProductMark } from '#/components/ProductBadge'
import BulkDeploymentActions, {
  bulkKey,
} from '#/components/forms/admin/BulkDeploymentActions'
import {
  BeatBar,
  EmptyBeatBar,
  Stat,
  StateBadge,
} from '#/components/forms/deployment/ServiceStatus'
import { Button } from '#/components/ui/button'
import { Checkbox } from '#/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#/components/ui/tabs'
import { apiFetch } from '#/lib/api'
import ExpiryNotice from '#/components/forms/deployment/ExpiryNotice'
import {
  BUSY_STATES,
  expiryOf,
  formatDate,
  formatDaysLeft,
  formatUptime,
  deploymentTitle,
  refOf,
} from '#/lib/deployment'
import type { Deployment } from '#/lib/deployment'
import { cardClassName, hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'
import { cancelWebsiteDraft, websiteLabel } from '#/lib/website'
import { m } from '#/paraglide/messages'

const REFRESH_MS = 60_000

/** True when the customer should look at it. */
function needsAttention(deployment: Deployment): boolean {
  return (
    deployment.state === 'failed' ||
    deployment.status.some((item) => item.state === 'down')
  )
}

/** What to say about a service that has no checks to show. */
function quietLine(deployment: Deployment): string {
  if (BUSY_STATES.includes(deployment.state)) return m.dep_list_working()
  switch (deployment.state) {
    case 'notDeployed':
      return deployment.entitled
        ? m.dep_list_ready()
        : m.dep_list_expired_deploy()
    case 'stopped':
      return m.dep_list_stopped()
    case 'failed':
      return m.dep_list_failed()
    default:
      return m.dep_list_running()
  }
}

const CARD_CLASS = `${cardClassName} group flex h-full w-full flex-col gap-4 p-4 text-left sm:p-5 text-[var(--ink)] no-underline transition hover:border-[var(--ink)]`

/** The customer's own page, or (admin) a click that opens it in place. */
function CardShell({
  deployment,
  onSelect,
  children,
}: {
  deployment: Deployment
  onSelect?: (ref: string) => void
  children: ReactNode
}) {
  if (onSelect) {
    return (
      <button
        type="button"
        data-tour="service"
        className={CARD_CLASS}
        onClick={() => onSelect(refOf(deployment))}
      >
        {children}
      </button>
    )
  }
  if (deployment.product.website) {
    return (
      <Link
        to="/dashboard/websites/$productId"
        params={{ productId: deployment.product.id }}
        search={deployment.slot ? { slot: deployment.slot } : {}}
        data-tour="service"
        className={CARD_CLASS}
      >
        {children}
      </Link>
    )
  }
  return (
    <Link
      to="/dashboard/deployments/$productId"
      params={{ productId: deployment.product.id }}
      data-tour="service"
      className={CARD_CLASS}
    >
      {children}
    </Link>
  )
}

function ServiceCard({
  deployment,
  onSelect,
}: {
  deployment: Deployment
  onSelect?: (ref: string) => void
}) {
  const status = deployment.status.at(0)
  const expiry = expiryOf(deployment)
  // Not for an admin, who opens cards with `onSelect`.
  const extend =
    expiry && !onSelect && !deployment.productDeleted ? (
      <ExtendLink
        productId={deployment.product.id}
        name={deploymentTitle(deployment)}
        // One that ended has no variant running: the one it last ran on.
        variantId={
          expiry.kind === 'expired'
            ? deployment.variant.deployed?.id
            : undefined
        }
        slot={deployment.slot}
      />
    ) : null
  const card = (
    <CardShell deployment={deployment} onSelect={onSelect}>
      <div className="flex items-start gap-3">
        <ProductMark
          product={deployment.product}
          className="size-10 rounded-lg"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">
            {deployment.site
              ? websiteLabel(deployment.site.name)
              : deployment.product.name}
          </p>
          <p className={`truncate text-sm ${hintClassName}`}>
            {deployment.hosts.at(0) ??
              (deployment.site
                ? deployment.product.name
                : m.dep_list_no_address())}
          </p>
        </div>
        <StateBadge state={deployment.state} />
      </div>

      {status && status.beats.length > 0 ? (
        <BeatBar status={status} />
      ) : (
        <div className="space-y-2">
          <EmptyBeatBar />
          <p
            className={
              deployment.state === 'failed'
                ? 'text-xs text-[var(--destructive)]'
                : `text-xs ${hintClassName}`
            }
          >
            {quietLine(deployment)}
          </p>
        </div>
      )}

      <div
        className={cn(
          'mt-auto flex items-center gap-3 text-xs text-[var(--muted)]',
          // Clear of the Extend button, which lies over this row.
          extend && 'min-h-6 pl-28',
        )}
      >
        {status?.state === 'down' ? (
          <span className="font-medium text-[var(--destructive)]">
            {m.dep_list_down()}
          </span>
        ) : status && status.uptime !== null ? (
          <span className={cn('min-w-0 truncate', extend && 'max-sm:hidden')}>
            {m.dep_list_uptime({ uptime: formatUptime(status.uptime) })}
            {status.responseMs !== null
              ? m.dep_list_ms({ ms: status.responseMs })
              : ''}
          </span>
        ) : null}
        <span
          className={cn(
            'ml-auto truncate',
            expiry && 'shrink-0',
            expiry?.kind === 'expired' &&
              'font-medium text-[var(--destructive)]',
            expiry?.kind === 'expiring' && 'font-medium text-amber-700',
          )}
        >
          {expiry?.kind === 'expired'
            ? m.dep_list_expired()
            : expiry?.kind === 'expiring'
              ? m.dep_list_ends({ when: formatDaysLeft(expiry.daysLeft) })
              : deployment.subscriptionEndsAt
                ? m.dep_list_until({
                    date: formatDate(deployment.subscriptionEndsAt),
                  })
                : ''}
        </span>
        <ArrowRight
          className="size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </div>
    </CardShell>
  )
  if (!extend) return card
  // Beside the card's link, not inside it: links cannot be nested.
  return (
    <div className="relative h-full">
      {card}
      <div className="absolute bottom-4 left-4 flex sm:bottom-5 sm:left-5">
        {extend}
      </div>
    </div>
  )
}

/**
 * Services at a glance, each opening its own page. Customers see their
 * own; an admin passes a user's `apiBase` and opens cards with `onSelect`.
 */
export default function DeploymentList({
  apiBase = '/me/deployments',
  onSelect,
  admin = false,
  bulkUserId,
}: {
  apiBase?: string
  onSelect?: (ref: string) => void
  admin?: boolean
  /** Admin: whose deployments, so they can be selected and acted on at once. */
  bulkUserId?: string
}) {
  const [deployments, setDeployments] = useState<Deployment[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())

  async function load(quiet: boolean) {
    if (!quiet) setFailed(false)
    try {
      const response = await apiFetch<Deployment[]>(apiBase)
      if (!response.success || !response.data) {
        if (!quiet) setFailed(true)
        return
      }
      setDeployments(response.data)
    } catch {
      if (!quiet) setFailed(true)
    }
  }

  useEffect(() => {
    void load(false)
    const timer = window.setInterval(() => void load(true), REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [apiBase])

  if (failed) {
    return (
      <div className={`${cardClassName} px-5 py-8 text-center`}>
        <p className={`mb-3 ${hintClassName}`}>
          {admin ? m.dep_list_failed_load_admin() : m.dep_list_failed_load()}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => void load(false)}
        >
          {m.common_retry()}
        </Button>
      </div>
    )
  }
  if (!deployments) {
    return (
      <p className={`flex items-center gap-2 ${hintClassName}`}>
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        {admin ? m.dep_list_loading_admin() : m.dep_list_loading()}
      </p>
    )
  }
  // Websites still being set up get their own section, not "expired".
  const unfinished = admin ? [] : deployments.filter(isUnfinishedWebsite)
  const services = admin
    ? deployments
    : deployments.filter((item) => !isUnfinishedWebsite(item))
  const withUnfinished = (node: ReactNode) =>
    unfinished.length > 0 ? (
      <div className="space-y-6">
        <UnfinishedWebsites
          websites={unfinished}
          onCancelled={() => void load(true)}
        />
        {node}
      </div>
    ) : (
      node
    )

  if (services.length === 0 && admin) {
    return <p className={hintClassName}>{m.dep_list_user_none()}</p>
  }
  if (services.length === 0 && unfinished.length > 0) {
    return (
      <UnfinishedWebsites
        websites={unfinished}
        onCancelled={() => void load(true)}
      />
    )
  }
  if (services.length === 0) {
    return (
      <div className={`${cardClassName} px-5 py-10 text-center`}>
        <p className="font-medium">{m.dep_list_none_title()}</p>
        <p className={`mt-1 mb-4 ${hintClassName}`}>{m.dep_list_none_copy()}</p>
        <Button asChild>
          <Link to="/pricing" className="no-underline">
            {m.dep_list_see_products()}
          </Link>
        </Button>
      </div>
    )
  }

  const selection: Selection | undefined = bulkUserId
    ? {
        has: (deployment) =>
          selected.has(
            bulkKey(bulkUserId, deployment.product.id, deployment.slot),
          ),
        toggle: (deployment, on) => {
          const next = new Set(selected)
          const key = bulkKey(
            bulkUserId,
            deployment.product.id,
            deployment.slot,
          )
          if (on) next.add(key)
          else next.delete(key)
          setSelected(next)
        },
      }
    : undefined

  const expired = admin
    ? []
    : services.filter((item) => expiryOf(item)?.kind === 'expired')
  if (expired.length === 0) {
    return withUnfinished(
      <div className="space-y-4">
        {bulkUserId ? (
          <BulkDeploymentActions
            shown={services.map((item) => ({
              key: bulkKey(bulkUserId, item.product.id, item.slot),
              userId: bulkUserId,
              productId: item.product.id,
              slot: item.slot,
            }))}
            selected={selected}
            onSelectedChange={setSelected}
            onDone={() => load(true)}
          />
        ) : null}
        <Overview
          deployments={services}
          onSelect={onSelect}
          admin={admin}
          selection={selection}
        />
      </div>,
    )
  }
  const active = services.filter((item) => !expired.includes(item))

  return withUnfinished(
    <Tabs defaultValue="active">
      <TabsList className="mb-4">
        <TabsTrigger value="active">
          {m.dep_list_tab_active()}
          <span className="text-[var(--muted)]">{active.length}</span>
        </TabsTrigger>
        <TabsTrigger value="expired">
          {m.dep_list_tab_expired()}
          <span className="text-[var(--muted)]">{expired.length}</span>
        </TabsTrigger>
      </TabsList>
      <TabsContent value="active">
        {active.length > 0 ? (
          <Overview deployments={active} onSelect={onSelect} admin={admin} />
        ) : (
          <div className={`${cardClassName} px-5 py-10 text-center`}>
            <p className="font-medium">{m.dep_list_no_active_title()}</p>
            <p className={`mt-1 ${hintClassName}`}>
              {m.dep_list_no_active_copy()}
            </p>
          </div>
        )}
      </TabsContent>
      <TabsContent value="expired">
        <ServiceGrid deployments={expired} onSelect={onSelect} />
      </TabsContent>
    </Tabs>,
  )
}

/** A website never turned on yet: paid for or not, it is still set up. */
function isUnfinishedWebsite(deployment: Deployment): boolean {
  return deployment.site?.draft === true
}

/** Websites left halfway in the wizard, each with a way back in. */
function UnfinishedWebsites({
  websites,
  onCancelled,
}: {
  websites: Deployment[]
  onCancelled: () => void
}) {
  const [cancelling, setCancelling] = useState<Deployment | null>(null)
  const [busy, setBusy] = useState(false)

  async function cancel(website: Deployment) {
    setBusy(true)
    try {
      const response = await cancelWebsiteDraft(
        website.product.id,
        website.slot,
      )
      if (!response.success) {
        toast.error(response.message || m.dep_list_unfinished_cancel_failed())
        return
      }
      toast.success(m.dep_list_unfinished_cancelled())
      setCancelling(null)
      onCancelled()
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium">{m.dep_list_unfinished_title()}</h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        {websites.map((website) => (
          <li
            key={refOf(website)}
            className={`${cardClassName} flex items-center gap-3 p-4`}
          >
            <ProductMark
              product={website.product}
              className="size-10 rounded-lg"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">
                {websiteLabel(website.site?.name ?? '')}
              </p>
              <p className={`truncate text-sm ${hintClassName}`}>
                {website.entitled
                  ? m.dep_list_unfinished_paid()
                  : m.dep_list_unfinished_unpaid()}
              </p>
            </div>
            <Button asChild size="sm">
              <Link
                to="/websites/new"
                search={{
                  slot: website.slot,
                  step: website.entitled ? 'activate' : 'payment',
                }}
                className="no-underline"
              >
                {m.dep_list_unfinished_continue()}
              </Link>
            </Button>
            {/* Paid time is never thrown away: a paid one is turned on instead. */}
            {website.entitled ? null : (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setCancelling(website)}
              >
                {m.dep_list_unfinished_cancel()}
              </Button>
            )}
          </li>
        ))}
      </ul>

      <Dialog
        open={cancelling !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setCancelling(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {m.dep_list_unfinished_cancel_title({
                name: websiteLabel(cancelling?.site?.name ?? ''),
              })}
            </DialogTitle>
            <DialogDescription>
              {m.dep_list_unfinished_cancel_copy()}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setCancelling(null)}
            >
              {m.dep_list_unfinished_keep()}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busy}
              onClick={() => cancelling && void cancel(cancelling)}
            >
              {busy
                ? m.dep_list_unfinished_cancelling()
                : m.dep_list_unfinished_cancel()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}

/** Admin: which cards are ticked for a bulk action. */
type Selection = {
  has: (deployment: Deployment) => boolean
  toggle: (deployment: Deployment, on: boolean) => void
}

function ServiceGrid({
  deployments,
  onSelect,
  selection,
}: {
  deployments: Deployment[]
  onSelect?: (ref: string) => void
  selection?: Selection
}) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
      {deployments.map((deployment) => (
        <li
          key={refOf(deployment)}
          className={cn('min-w-0', selection && 'flex items-start gap-3')}
        >
          {selection ? (
            <Checkbox
              className="mt-5 bg-white"
              checked={selection.has(deployment)}
              aria-label={m.dep_list_select({
                name: deploymentTitle(deployment),
              })}
              onCheckedChange={(checked) =>
                selection.toggle(deployment, checked === true)
              }
            />
          ) : null}
          <div className="h-full min-w-0 flex-1">
            <ServiceCard deployment={deployment} onSelect={onSelect} />
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Stats, the ending-soon reminder, and the cards. */
function Overview({
  deployments,
  onSelect,
  admin,
  selection,
}: {
  deployments: Deployment[]
  onSelect?: (ref: string) => void
  admin: boolean
  selection?: Selection
}) {
  const running = deployments.filter((item) => item.state === 'running').length
  const uptimes = deployments
    .flatMap((item) => item.status)
    .flatMap((item) => (item.uptime === null ? [] : [item.uptime]))
  const attention = deployments.filter(needsAttention).length

  return (
    <div className="space-y-4">
      {admin ? null : <ExpiryNotice deployments={deployments} />}
      <dl
        className={`${cardClassName} grid grid-cols-3 gap-px overflow-hidden bg-[var(--line)]`}
      >
        <Stat label={m.dep_list_stat_running()}>
          {running}
          <span className="text-sm font-normal text-[var(--muted)]">
            {m.dep_list_of({ count: deployments.length })}
          </span>
        </Stat>
        <Stat label={m.dep_list_stat_uptime()}>
          {uptimes.length > 0
            ? formatUptime(
                uptimes.reduce((sum, uptime) => sum + uptime, 0) /
                  uptimes.length,
              )
            : '—'}
        </Stat>
        <Stat label={m.dep_list_stat_attention()}>
          {attention > 0 ? (
            <span className="text-[var(--destructive)]">{attention}</span>
          ) : (
            <span>
              0
              <span className="hidden text-sm font-normal text-[var(--muted)] sm:inline">
                {m.dep_list_all_good()}
              </span>
            </span>
          )}
        </Stat>
      </dl>

      <ServiceGrid
        deployments={deployments}
        onSelect={onSelect}
        selection={selection}
      />
    </div>
  )
}
