import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import toast from 'react-hot-toast'
import {
  LoaderCircle,
  Plus,
  RefreshCw,
  Settings2,
  Trash2,
  TriangleAlert,
} from 'lucide-react'
import PluginImage from '#/components/forms/website/PluginImage'
import PluginSettingsDialog from '#/components/forms/website/PluginSettingsDialog'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { Switch } from '#/components/ui/switch'
import { apiFetch } from '#/lib/api'
import { cardClassName, hintClassName } from '#/lib/ui-classes'
import { sitePluginsPath } from '#/lib/websitePlugin'
import type { SitePlugin, SitePluginsData } from '#/lib/websitePlugin'
import { m } from '#/paraglide/messages'

function PluginCard({
  plugin,
  status,
  children,
}: {
  plugin: SitePlugin
  status?: ReactNode
  children: ReactNode
}) {
  return (
    <li className={`${cardClassName} flex flex-col gap-3 p-4`}>
      <div className="flex flex-1 gap-3">
        <PluginImage imageUrl={plugin.imageUrl} />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-medium break-words">{plugin.name}</p>
          {plugin.description ? (
            <p className={`text-xs break-words ${hintClassName}`}>
              {plugin.description}
            </p>
          ) : null}
          {status}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </li>
  )
}

/**
 * The plugins on one running website, and the ones it could have. For its
 * customer, or for an admin when `userId` says whose website it is.
 */
export default function SitePlugins({
  userId,
  productId,
  slot,
}: {
  userId?: string
  productId: string
  slot: number
}) {
  const [data, setData] = useState<SitePluginsData | null>(null)
  const [failed, setFailed] = useState(false)
  /** The plugin being changed; one change at a time per website. */
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [settingsOf, setSettingsOf] = useState<SitePlugin | null>(null)
  const [removing, setRemoving] = useState<SitePlugin | null>(null)
  const isAdmin = userId !== undefined
  const path = (rest = '') => sitePluginsPath({ userId, productId, slot }, rest)
  const listPath = path()

  const load = useCallback(async () => {
    try {
      const response = await apiFetch<SitePluginsData>(listPath)
      setFailed(!response.success || !response.data)
      if (response.success && response.data) setData(response.data)
    } catch {
      setFailed(true)
    }
  }, [listPath])

  useEffect(() => {
    void load()
  }, [load])

  /** Resolves true when it worked; the list is current either way. */
  async function change(
    key: string,
    url: string,
    method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    body?: object,
  ): Promise<boolean> {
    setBusyKey(key)
    try {
      const response = await apiFetch(url, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {}),
      })
      if (!response.success) {
        toast.error(response.message || m.website_plugin_failed())
      }
      await load()
      return response.success
    } catch {
      toast.error(m.common_error_network_short())
      return false
    } finally {
      setBusyKey(null)
    }
  }

  async function handleInstall(plugin: SitePlugin) {
    const done = await change(plugin.key, listPath, 'POST', {
      pluginId: plugin.id,
    })
    if (!done) return
    toast.success(m.website_plugin_added({ name: plugin.name }))
    if (!plugin.installed && plugin.hasSettings) setSettingsOf(plugin)
  }

  function retry() {
    setFailed(false)
    setData(null)
    void load()
  }

  if (failed && !data) {
    return (
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <p>{m.website_plugins_load_failed()}</p>
        <Button type="button" variant="outline" size="sm" onClick={retry}>
          {m.website_plugins_retry()}
        </Button>
      </div>
    )
  }
  if (!data) {
    return (
      <p className={`flex items-center gap-2 text-sm ${hintClassName}`}>
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        {m.website_plugins_loading()}
      </p>
    )
  }

  const installed = data.plugins.filter((plugin) => plugin.installed)
  const others = data.plugins.filter((plugin) => !plugin.installed)
  const busy = busyKey !== null
  const spinner = (key: string, icon: ReactNode) =>
    busyKey === key ? (
      <LoaderCircle className="animate-spin" aria-hidden />
    ) : (
      icon
    )

  return (
    <div className="space-y-6">
      {data.problem ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          <p className="min-w-0 flex-1 basis-60">{data.problem}</p>
          <Button type="button" variant="outline" size="sm" onClick={retry}>
            {m.website_plugins_retry()}
          </Button>
        </div>
      ) : null}

      {installed.length > 0 ? (
        <section className="space-y-3">
          <h3 className="text-sm font-medium">
            {m.website_plugins_installed()}
          </h3>
          <ul className="grid gap-3 lg:grid-cols-2">
            {installed.map((plugin) => {
              const { version, enabled, problem } = plugin.installed!
              const update =
                isAdmin &&
                plugin.available &&
                plugin.latestVersion !== null &&
                plugin.latestVersion !== version
              return (
                <PluginCard
                  key={plugin.key}
                  plugin={plugin}
                  status={
                    !plugin.available ? (
                      <p className="text-xs">
                        {m.website_plugin_unavailable()}
                      </p>
                    ) : problem ? (
                      <p className="text-xs break-words text-[var(--destructive)]">
                        {m.website_plugin_broken()}
                        {isAdmin ? ` ${problem}` : null}
                      </p>
                    ) : null
                  }
                >
                  {plugin.available ? (
                    <label className="mr-auto flex items-center gap-2 text-xs">
                      <Switch
                        checked={enabled}
                        disabled={busy}
                        aria-label={m.website_plugin_toggle_aria({
                          name: plugin.name,
                        })}
                        onCheckedChange={(next) =>
                          void change(
                            plugin.key,
                            path(`/${plugin.key}`),
                            'PATCH',
                            { enabled: next },
                          )
                        }
                      />
                      {enabled ? m.website_plugin_on() : m.website_plugin_off()}
                      {isAdmin ? (
                        <span className={hintClassName}>{version}</span>
                      ) : null}
                    </label>
                  ) : (
                    <span className="mr-auto" />
                  )}
                  {update ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => void handleInstall(plugin)}
                    >
                      {spinner(plugin.key, <RefreshCw aria-hidden />)}
                      {m.website_plugin_update({
                        version: plugin.latestVersion ?? '',
                      })}
                    </Button>
                  ) : null}
                  {plugin.hasSettings ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      aria-label={m.website_plugin_settings_aria({
                        name: plugin.name,
                      })}
                      onClick={() => setSettingsOf(plugin)}
                    >
                      <Settings2 aria-hidden />
                      {m.website_plugin_settings()}
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={busy}
                    aria-label={m.website_plugin_remove_aria({
                      name: plugin.name,
                    })}
                    onClick={() => setRemoving(plugin)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </PluginCard>
              )
            })}
          </ul>
        </section>
      ) : null}

      {others.length > 0 ? (
        <section className="space-y-3">
          <h3 className="text-sm font-medium">{m.website_plugins_catalog()}</h3>
          <ul className="grid gap-3 lg:grid-cols-2">
            {others.map((plugin) => (
              <PluginCard key={plugin.key} plugin={plugin}>
                {plugin.assigned === undefined ? null : (
                  <label className="flex items-center gap-2 text-xs">
                    <Switch
                      checked={plugin.assigned}
                      disabled={busy}
                      aria-label={`${plugin.name} is assigned to this website`}
                      onCheckedChange={(assigned) =>
                        void change(
                          plugin.key,
                          path(`/${plugin.key}/assigned`),
                          'PUT',
                          { assigned },
                        )
                      }
                    />
                    {plugin.assigned
                      ? 'Private · customer can add it'
                      : 'Private · hidden from customer'}
                  </label>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="ml-auto"
                  disabled={busy || data.problem !== null}
                  onClick={() => void handleInstall(plugin)}
                >
                  {spinner(plugin.key, <Plus aria-hidden />)}
                  {m.website_plugin_add()}
                </Button>
              </PluginCard>
            ))}
          </ul>
        </section>
      ) : null}

      {data.plugins.length === 0 && !data.problem ? (
        <p className={`text-sm ${hintClassName}`}>
          {m.website_plugins_empty()}
        </p>
      ) : null}

      {settingsOf ? (
        <PluginSettingsDialog
          name={settingsOf.name}
          path={path(`/${settingsOf.key}/settings`)}
          onClose={() => setSettingsOf(null)}
        />
      ) : null}

      <Dialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {m.website_plugin_remove_title({ name: removing?.name ?? '' })}
            </DialogTitle>
            <DialogDescription>
              {m.website_plugin_remove_body()}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRemoving(null)}
            >
              {m.website_plugin_cancel()}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busy}
              onClick={() => {
                if (!removing) return
                void change(
                  removing.key,
                  path(`/${removing.key}`),
                  'DELETE',
                ).then(() => setRemoving(null))
              }}
            >
              {m.website_plugin_remove()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
