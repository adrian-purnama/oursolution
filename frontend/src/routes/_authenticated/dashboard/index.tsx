import { useEffect, useState } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ShoppingBag } from 'lucide-react'
import ProductBadge from '#/components/ProductBadge'
import UnpaidNotice from '#/components/forms/billing/UnpaidNotice'
import SupportButton from '#/components/forms/ticket/SupportButton'
import CustomAppList from '#/components/forms/customApp/CustomAppList'
import DeploymentList from '#/components/forms/deployment/DeploymentList'
import DashboardTours from '#/components/forms/tour/DashboardTours'
import { Button } from '#/components/ui/button'
import { useAuth } from '#/context/authContext'
import { apiFetch } from '#/lib/api'
import type { CustomApp } from '#/lib/customApp'
import type { Deployment } from '#/lib/deployment'
import type { ProductSummary } from '#/lib/product'
import { privatePage } from '#/lib/seo'
import type { TourId } from '#/lib/tours'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute('/_authenticated/dashboard/')({
  head: () => privatePage(m.seo_dashboard()),
  /** `tour` replays a tour, from the profile. */
  validateSearch: (search: Record<string, unknown>): { tour?: TourId } =>
    search.tour === 'welcome' || search.tour === 'firstService'
      ? { tour: search.tour }
      : {},
  component: DashboardPage,
})

/** The user's services; null until loaded (or when they fail to load). */
function useMyDeployments(): Deployment[] | null {
  const [deployments, setDeployments] = useState<Deployment[] | null>(null)
  useEffect(() => {
    let cancelled = false
    apiFetch<Deployment[]>('/me/deployments')
      .then((response) => {
        if (cancelled || !response.success || !response.data) return
        setDeployments(response.data)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])
  return deployments
}

/**
 * A product the user has: its deployment page when it is deployed,
 * otherwise the products tab of the profile.
 */
function OwnedProductLink({
  product,
  deployable,
}: {
  product: ProductSummary
  deployable: boolean
}) {
  const className =
    'inline-flex max-w-full rounded-full no-underline transition hover:opacity-80'
  if (product.kind === 'subscription' && deployable) {
    return (
      <Link
        to="/dashboard/deployments/$productId"
        params={{ productId: product.id }}
        className={className}
      >
        <ProductBadge product={product} />
      </Link>
    )
  }
  return (
    <Link to="/profile" search={{ tab: 'products' }} className={className}>
      <ProductBadge product={product} />
    </Link>
  )
}

function DashboardPage() {
  const { user } = useAuth()
  const { tour } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const deployments = useMyDeployments()
  const [customApps, setCustomApps] = useState<CustomApp[]>([])
  const customIds = new Set(customApps.map((app) => app.productId))
  const deployableIds = new Set(
    (deployments ?? []).map((item) => item.product.id),
  )
  // Services already listed above are not repeated here.
  const others = deployments
    ? (user?.products ?? []).filter(
        (product) =>
          !deployableIds.has(product.id) && !customIds.has(product.id),
      )
    : []

  return (
    <main className="mx-auto mt-0 mb-8 w-full sm:mb-12 max-w-4xl px-4 py-6 text-[var(--ink)] sm:mt-12 sm:px-6 sm:py-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 sm:mb-8">
        <h1 className="text-2xl font-medium tracking-tight">
          {m.dash_title()}
        </h1>
        <div className="flex gap-2">
          <SupportButton />
          <Button asChild size="sm" data-tour="shop">
            <Link to="/pricing" className="no-underline">
              <ShoppingBag aria-hidden />
              {m.dash_shop()}
            </Link>
          </Button>
        </div>
      </header>

      <UnpaidNotice className="mb-8" />

      <CustomAppList onLoaded={setCustomApps} />

      {/* Someone with only a custom app needs no "you have nothing yet". */}
      {customApps.length > 0 && deployments?.length === 0 ? null : (
        <section className="space-y-3">
          <h2 className="text-sm font-medium">{m.dash_your_services()}</h2>
          <DeploymentList />
        </section>
      )}

      {others.length > 0 ? (
        <section className="mt-10 space-y-3">
          <h2 className="text-sm font-medium">{m.dash_everything()}</h2>
          <ul className="flex flex-wrap gap-1.5">
            {others.map((product) => (
              <li key={product.id} className="max-w-full min-w-0">
                <OwnedProductLink
                  product={product}
                  deployable={deployableIds.has(product.id)}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <DashboardTours
        deployments={deployments}
        replay={tour}
        onReplayEnd={() => void navigate({ search: {}, replace: true })}
      />
    </main>
  )
}
