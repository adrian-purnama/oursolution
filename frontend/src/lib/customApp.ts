import { formatIdr } from '#/lib/billing'
import { formatDate } from '#/lib/deployment'
import type { ServiceStatus } from '#/lib/deployment'
import { formatDays } from '#/lib/product'
import { m } from '#/paraglide/messages'

export type DokployResourceType =
  | 'application'
  | 'compose'
  | 'postgres'
  | 'mysql'
  | 'mariadb'
  | 'mongo'
  | 'redis'
  | 'libsql'

export type CustomAppResourceState =
  'on' | 'off' | 'busy' | 'failed' | 'missing' | 'unknown'

export type CustomAppResource = {
  type: DokployResourceType
  id: string
  name: string
  state: CustomAppResourceState
  /** It has a health check, even when there is nothing to show yet. */
  monitored: boolean
  /** The last 24 hours; null while off, or when there is nothing to show. */
  health: ServiceStatus | null
}

/** A Dokploy project set up for one customer, who pays to keep it on. */
export type CustomApp = {
  id: string
  /** The hidden product it is paid with, for checkout. */
  productId: string
  name: string
  priceIdr: number
  durationDays: number
  /** Resources can be turned on. */
  paid: boolean
  /** Null when unpaid, or paid without an end. */
  paidUntil: string | null
  /** Unpaid but still on for now: when it is turned off. */
  turnsOffAt: string | null
  resources: CustomAppResource[]
}

export type AdminCustomApp = Omit<CustomApp, 'resources'> & {
  resources: (CustomAppResource & { healthUrl: string | null })[]
  user: { id: string; email: string } | null
  projectId: string
  projectName: string
}

/** Admin: a Dokploy project and what runs in it. */
export type DokployProjectResources = {
  id: string
  name: string
  resources: (Pick<CustomAppResource, 'type' | 'id' | 'name' | 'state'> & {
    environment: string
  })[]
}

export const RESOURCE_STATE_LABELS: Record<CustomAppResourceState, string> = {
  get on() {
    return m.capp_state_on()
  },
  get off() {
    return m.capp_state_off()
  },
  get busy() {
    return m.capp_state_busy()
  },
  get failed() {
    return m.capp_state_failed()
  },
  get missing() {
    return m.capp_state_missing()
  },
  get unknown() {
    return m.capp_state_unknown()
  },
}

export const RESOURCE_STATE_DOT: Record<CustomAppResourceState, string> = {
  on: 'bg-[var(--accent)]',
  off: 'bg-[var(--muted)]',
  busy: 'bg-amber-500',
  failed: 'bg-[var(--destructive)]',
  missing: 'bg-[var(--destructive)]',
  unknown: 'bg-[var(--muted)]',
}

/** Whether it is paid, and until when. */
export function customAppPaidLine(app: CustomApp): string {
  if (app.paid) {
    return app.paidUntil
      ? m.capp_paid_until({ date: formatDate(app.paidUntil) })
      : m.capp_paid()
  }
  return app.turnsOffAt
    ? m.capp_pay_before({ date: formatDate(app.turnsOffAt) })
    : m.capp_unpaid()
}

/** Meant to be running, but broken, gone or not answering its check. */
export function resourceNeedsAttention(resource: CustomAppResource): boolean {
  return (
    resource.state === 'failed' ||
    resource.state === 'missing' ||
    resource.health?.state === 'down'
  )
}

/** e.g. "Rp 500.000 / 30 days". */
export function customAppPrice(
  app: Pick<CustomApp, 'priceIdr' | 'durationDays'>,
): string {
  return `${formatIdr(app.priceIdr)} / ${formatDays(app.durationDays)}`
}
