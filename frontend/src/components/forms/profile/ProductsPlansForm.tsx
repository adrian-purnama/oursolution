import { useCallback, useEffect, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import ExtendLink from '#/components/ExtendLink'
import PlanGantt from '#/components/PlanGantt'
import PurchaseList from '#/components/PurchaseList'
import { Button } from '#/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#/components/ui/tabs'
import { apiFetch } from '#/lib/api'
import type { Purchase, UserPlan, UserProductRow } from '#/lib/product'
import { hintClassName } from '#/lib/ui-classes'
import { m } from '#/paraglide/messages'

type PlanFilter = 'active' | 'all' | 'ended'

/** How far back the timeline of running products goes. */
const ACTIVE_HISTORY_DAYS = 30

/** Running, scheduled, or owned for good. */
function isLive(row: UserProductRow, now: number): boolean {
  return row.periods.some(
    (period) => period.endsAt === null || Date.parse(period.endsAt) > now,
  )
}

/**
 * Anything with an end date can be extended, also once it ended or left the
 * pricing page, unless the product was deleted.
 */
function canExtend(row: UserProductRow): boolean {
  return (
    row.product.kind === 'subscription' &&
    !row.productDeleted &&
    row.periods.length > 0 &&
    row.periods.every((period) => period.endsAt !== null)
  )
}

/** The user's subscriptions on a timeline, and the one-time products they own. */
export default function ProductsPlansForm() {
  const [overview, setOverview] = useState<UserPlan | null>(null)
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [filter, setFilter] = useState<PlanFilter>('active')

  const load = useCallback(async (run = { cancelled: false }) => {
    setLoading(true)
    setFailed(false)
    try {
      const [planRes, purchasesRes] = await Promise.all([
        apiFetch<UserPlan>('/me/plan'),
        apiFetch<Purchase[]>('/me/purchases'),
      ])
      if (run.cancelled) return
      if (
        !planRes.success ||
        !planRes.data ||
        !purchasesRes.success ||
        !purchasesRes.data
      ) {
        setFailed(true)
        return
      }
      setOverview(planRes.data)
      setPurchases(purchasesRes.data)
    } catch {
      if (!run.cancelled) setFailed(true)
    } finally {
      if (!run.cancelled) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const run = { cancelled: false }
    void load(run)
    return () => {
      run.cancelled = true
    }
  }, [load])

  if (loading) {
    return (
      <div className={`flex items-center gap-2 ${hintClassName}`}>
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        {m.profile_products_loading()}
      </div>
    )
  }

  if (failed || !overview) {
    return (
      <div className="flex items-center gap-3">
        <p className={hintClassName}>{m.profile_products_failed()}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void load()}
        >
          {m.common_retry()}
        </Button>
      </div>
    )
  }

  const now = Date.parse(overview.now)
  // A deleted product that ended is gone for good: nothing left to do with it.
  const all = overview.rows.filter(
    (row) => isLive(row, now) || !row.productDeleted,
  )
  const active = all.filter((row) => isLive(row, now))
  const ended = all.filter((row) => !isLive(row, now))
  const filters: { key: PlanFilter; label: string; rows: UserProductRow[] }[] =
    [
      { key: 'active', label: m.profile_plan_active(), rows: active },
      { key: 'all', label: m.profile_plan_all(), rows: all },
      { key: 'ended', label: m.profile_plan_ended(), rows: ended },
    ]
  const emptyText = {
    active: m.profile_plan_active_empty(),
    all: m.profile_plan_empty(),
    ended: m.profile_plan_ended_empty(),
  }

  return (
    <div className="space-y-10">
      <Tabs
        value={filter}
        onValueChange={(value) => setFilter(value as PlanFilter)}
        className="gap-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium">{m.profile_plan()}</h2>
          <TabsList>
            {filters.map(({ key, label, rows }) => (
              <TabsTrigger key={key} value={key}>
                {label}
                <span className="text-[var(--muted)]">{rows.length}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        {filters.map(({ key, rows }) => (
          <TabsContent key={key} value={key}>
            <PlanGantt
              plan={{ ...overview, rows }}
              historyDays={key === 'active' ? ACTIVE_HISTORY_DAYS : undefined}
              rowActions={(row) =>
                canExtend(row) ? (
                  <ExtendLink
                    productId={row.product.id}
                    name={row.product.name}
                    variantId={row.periods.at(-1)?.variantId}
                    slot={row.slot}
                  />
                ) : null
              }
              emptyText={emptyText[key]}
            />
          </TabsContent>
        ))}
      </Tabs>
      <section className="space-y-3">
        <h2 className="text-sm font-medium">{m.profile_purchases()}</h2>
        <PurchaseList
          purchases={purchases}
          emptyText={m.profile_purchases_empty()}
        />
      </section>
    </div>
  )
}
