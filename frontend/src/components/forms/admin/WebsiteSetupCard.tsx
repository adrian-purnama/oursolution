import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { LoaderCircle, Pencil } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { apiFetch } from '#/lib/api'
import { formatDays, formatIdr } from '#/lib/product'
import type { AdminProduct } from '#/lib/product'
import { cardClassName, hintClassName } from '#/lib/ui-classes'

/** The image line of a compose file, e.g. "ghcr.io/…/instatic:1.0.0-fedier.3". */
function imageOf(composeFile: string): string | null {
  const match = /^\s*image:\s*["']?([^\s"'@]+)/m.exec(composeFile)
  return match ? match[1] : null
}

/**
 * Admin: the website hosting product at a glance (price, image, how
 * addresses are named) with a link to edit it. Changing its compose file
 * marks every website "update available" below, as for any product.
 */
export default function WebsiteSetupCard() {
  const [product, setProduct] = useState<AdminProduct | null | undefined>(
    undefined,
  )

  useEffect(() => {
    let active = true
    void apiFetch<AdminProduct[]>('/admin/products')
      .then((response) => {
        if (!active) return
        setProduct(
          response.data?.find(
            (item) => item.deployment?.siteSetup && !item.deletedAt,
          ) ?? null,
        )
      })
      .catch(() => active && setProduct(null))
    return () => {
      active = false
    }
  }, [])

  if (product === undefined) {
    return (
      <p className={`flex items-center gap-2 text-sm ${hintClassName}`}>
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        Loading the website product…
      </p>
    )
  }

  if (product === null) {
    return (
      <section className={`${cardClassName} space-y-2 p-4`}>
        <h2 className="text-sm font-medium">Setup</h2>
        <p className={`text-sm ${hintClassName}`}>
          No product hosts websites yet. Create one from
          deploy/instatic/product.json and tick “Website hosting”.
        </p>
        <Button asChild size="sm" variant="outline">
          <Link to="/admin/products/new">New product</Link>
        </Button>
      </section>
    )
  }

  const deployment = product.deployment
  const image = deployment ? imageOf(deployment.composeFile) : null

  return (
    <section className={`${cardClassName} space-y-3 p-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-medium">Setup · {product.name}</h2>
          <p className={`text-xs ${hintClassName}`}>
            {formatIdr(product.priceIdr)}
            {product.durationDays
              ? ` per ${formatDays(product.durationDays)}`
              : ''}
            {product.showOnPricingPage ? '' : ' · Hidden from the shop'}
          </p>
        </div>
        <Button asChild size="sm" variant="outline">
          <Link
            to="/admin/products/$productId"
            params={{ productId: product.id }}
          >
            <Pencil aria-hidden />
            Edit compose, variables and price
          </Link>
        </Button>
      </div>
      <dl className="grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className={hintClassName}>Image</dt>
        <dd className="min-w-0 truncate font-mono text-[13px]">
          {image ?? '—'}
        </dd>
        <dt className={hintClassName}>Name</dt>
        <dd className="min-w-0 truncate font-mono text-[13px]">
          {deployment?.name ?? '—'}
        </dd>
        <dt className={hintClassName}>Addresses</dt>
        <dd className="min-w-0 truncate font-mono text-[13px]">
          {deployment?.domains.map((domain) => domain.subdomain).join(', ') ||
            '—'}
        </dd>
      </dl>
      <p className={`text-xs ${hintClassName}`}>
        ${'{SITE}'} is the username for a customer's first website, then
        username-2, -3… {'${ADDRESS}'} is the subdomain the customer chooses,
        web-{'${SITE}'} until then. A saved compose change shows as “update
        available” on each website below; select them and run Update, or open
        one to redeploy it. On a customer's own domain, both {'${ADDRESS}'} and{' '}
        {'${DOMAIN}'} follow it. {'${ORIGINS}'} is every address the website
        opens on: use it for PUBLIC_ORIGIN, or forms and sign-ins only work on
        one.
      </p>
    </section>
  )
}
