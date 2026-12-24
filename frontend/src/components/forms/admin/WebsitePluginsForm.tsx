import { useEffect, useState } from 'react'
import { ChevronDown, LoaderCircle } from 'lucide-react'
import SitePlugins from '#/components/forms/website/SitePlugins'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { apiFetch } from '#/lib/api'
import { deploymentName, refOf } from '#/lib/deployment'
import type { AdminDeploymentRow } from '#/lib/deployment'
import { cardClassName, hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'

/** Admin: every running website, each opening to its plugins. */
export default function WebsitePluginsForm() {
  const [rows, setRows] = useState<AdminDeploymentRow[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [openKey, setOpenKey] = useState<string | null>(null)

  async function load() {
    setFailed(false)
    try {
      const response =
        await apiFetch<AdminDeploymentRow[]>('/admin/deployments')
      if (!response.data) {
        setFailed(true)
        return
      }
      setRows(
        response.data.filter(
          ({ deployment }) => deployment.site && deployment.state === 'running',
        ),
      )
    } catch {
      setFailed(true)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  if (failed) {
    return (
      <div className={`${cardClassName} px-4 py-8 text-center`}>
        <p className={`mb-3 ${hintClassName}`}>Websites could not be loaded.</p>
        <Button type="button" variant="outline" onClick={() => void load()}>
          Retry
        </Button>
      </div>
    )
  }
  if (!rows) {
    return (
      <p className={`flex items-center gap-2 py-4 text-sm ${hintClassName}`}>
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        Loading websites…
      </p>
    )
  }

  const needle = query.trim().toLowerCase()
  const shown = rows.filter(({ user, deployment }) =>
    [user.email, deploymentName(deployment), ...deployment.hosts].some((text) =>
      text.toLowerCase().includes(needle),
    ),
  )

  return (
    <div className="space-y-4">
      <p className={`max-w-xl text-sm ${hintClassName}`}>
        Open a website to install, set up or turn off its plugins, or to assign
        private ones. Changes are live at once. Only websites that are on are
        listed.
      </p>
      <Input
        type="search"
        value={query}
        aria-label="Search websites"
        placeholder="Search email or address…"
        autoComplete="off"
        onChange={(event) => setQuery(event.target.value)}
      />
      {shown.length === 0 ? (
        <p className={`py-4 text-sm ${hintClassName}`}>
          {rows.length === 0
            ? 'No website is on right now.'
            : 'No website matches.'}
        </p>
      ) : (
        <ul
          className={`${cardClassName} divide-y divide-[var(--line)] overflow-hidden`}
        >
          {shown.map((row) => {
            const key = `${row.user.id}/${refOf(row.deployment)}`
            const open = openKey === key
            return (
              <li key={key}>
                <button
                  type="button"
                  aria-expanded={open}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-[var(--ink)]/[0.03]"
                  onClick={() => setOpenKey(open ? null : key)}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {row.deployment.hosts[0] ??
                        deploymentName(row.deployment)}
                    </span>
                    <span className={`block truncate text-xs ${hintClassName}`}>
                      {row.user.email}
                    </span>
                  </span>
                  <ChevronDown
                    className={cn(
                      'size-4 shrink-0 text-[var(--muted)] transition-transform',
                      open && 'rotate-180',
                    )}
                    aria-hidden
                  />
                </button>
                {open ? (
                  <div className="border-t border-[var(--line)] px-4 py-4">
                    <SitePlugins
                      userId={row.user.id}
                      productId={row.deployment.product.id}
                      slot={row.deployment.slot}
                    />
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
