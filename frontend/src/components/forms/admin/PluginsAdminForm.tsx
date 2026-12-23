import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import {
  LoaderCircle,
  Pencil,
  Puzzle,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react'
import PluginEditDialog from '#/components/forms/admin/PluginEditDialog'
import PluginImage from '#/components/forms/website/PluginImage'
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
import { apiFetch, apiUpload } from '#/lib/api'
import { countText } from '#/lib/product'
import { cardClassName, hintClassName } from '#/lib/ui-classes'
import {
  MAX_PLUGIN_BYTES,
  PLUGINS_PATH,
  loadPlugins,
} from '#/lib/websitePlugin'
import type { PluginCheck, WebsitePlugin } from '#/lib/websitePlugin'

/** Asked again this often while websites are still being changed. */
const REFRESH_MS = 4_000

/** Where it is, and how the last change to all websites is going. */
function websitesNote({ websites, waiting, failed }: WebsitePlugin): string {
  return [
    `On ${countText(websites, 'website')}`,
    ...(waiting > 0
      ? [`${countText(waiting, 'website')} still to check, tried by itself`]
      : []),
    ...(failed > 0 ? [`${countText(failed, 'website')} could not change`] : []),
  ].join(' · ')
}

/** What saving the picked version does to the one we have. */
function versionNote({ version, currentVersion }: PluginCheck): string {
  if (!currentVersion) return `New plugin, version ${version}.`
  if (currentVersion === version) {
    return `Same version as now (${version}). Websites that have it keep their copy: raise the version to update them.`
  }
  return `Replaces version ${currentVersion} with ${version}. Websites keep theirs until you press Update all websites.`
}

function Names({ title, names }: { title: string; names: string[] }) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{title}</p>
      {names.length === 0 ? (
        <p className={`text-sm ${hintClassName}`}>None</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {names.map((name) => (
            <li
              key={name}
              className="rounded border border-[var(--line)] px-1.5 py-0.5 font-mono text-xs break-all"
            >
              {name}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Admin: the plugins we can put on customers' websites. */
export default function PluginsAdminForm() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [plugins, setPlugins] = useState<WebsitePlugin[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [picked, setPicked] = useState<{
    file: File
    check: PluginCheck
  } | null>(null)
  const [removing, setRemoving] = useState<WebsitePlugin | null>(null)
  const [pausing, setPausing] = useState<WebsitePlugin | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const editing = plugins.find(({ id }) => id === editingId)
  const waiting = plugins.some((plugin) => plugin.waiting > 0)

  async function load() {
    try {
      const response = await loadPlugins()
      setFailed(!response.success || !response.data)
      if (response.success && response.data) setPlugins(response.data)
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  useEffect(() => {
    if (!waiting) return
    const timer = window.setInterval(() => void load(), REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [waiting])

  function replace(next: WebsitePlugin) {
    setPlugins((current) =>
      current.map((plugin) => (plugin.id === next.id ? next : plugin)),
    )
  }

  /** Makes it active or not, or puts its newest version on all websites. */
  async function send(
    plugin: WebsitePlugin,
    rest: string,
    options: RequestInit,
  ): Promise<void> {
    setBusy(true)
    try {
      const response = await apiFetch<WebsitePlugin>(
        `${PLUGINS_PATH}/${plugin.id}${rest}`,
        options,
      )
      if (!response.success || !response.data) {
        toast.error(response.message || 'That did not work')
        return
      }
      replace(response.data)
      setPausing(null)
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setBusy(false)
    }
  }

  function setActive(plugin: WebsitePlugin, isActive: boolean) {
    return send(plugin, '', {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    })
  }

  async function handlePick(file: File | undefined) {
    if (!file) return
    if (file.size > MAX_PLUGIN_BYTES) {
      toast.error('The ZIP can be at most 20 MB')
      return
    }
    setBusy(true)
    try {
      const form = new FormData()
      form.set('file', file)
      const response = await apiUpload<PluginCheck>(
        `${PLUGINS_PATH}/check`,
        form,
      )
      if (!response.success || !response.data) {
        toast.error(response.message || 'The ZIP could not be checked')
        return
      }
      setPicked({ file, check: response.data })
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setBusy(false)
    }
  }

  async function handleApprove() {
    if (!picked) return
    setBusy(true)
    try {
      const form = new FormData()
      form.set('permissions', JSON.stringify(picked.check.permissions))
      form.set('file', picked.file)
      const response = await apiUpload(PLUGINS_PATH, form)
      if (!response.success) {
        toast.error(response.message || 'The plugin could not be saved')
        return
      }
      toast.success(`${picked.check.name} ${picked.check.version} saved`)
      setPicked(null)
      await load()
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove() {
    if (!removing) return
    setBusy(true)
    try {
      const response = await apiFetch(`${PLUGINS_PATH}/${removing.id}`, {
        method: 'DELETE',
      })
      if (!response.success) {
        toast.error(response.message || 'The plugin could not be deleted')
        return
      }
      setRemoving(null)
      await load()
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <p className={`flex items-center gap-2 py-4 text-sm ${hintClassName}`}>
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        Loading plugins…
      </p>
    )
  }

  if (failed) {
    return (
      <div className={`${cardClassName} px-4 py-8 text-center`}>
        <p className={`mb-3 ${hintClassName}`}>Plugins could not be loaded.</p>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setLoading(true)
            void load()
          }}
        >
          Retry
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={`max-w-xl text-sm ${hintClassName}`}>
          Customers add active plugins from their dashboard. For a new version,
          upload its ZIP here too. Only add plugins we made or trust.
        </p>
        <Button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy && !picked && !removing && !pausing && !editing ? (
            <LoaderCircle className="animate-spin" aria-hidden />
          ) : (
            <Upload aria-hidden />
          )}
          Upload plugin
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept=".zip,application/zip"
          aria-label="Plugin ZIP"
          hidden
          onChange={(event) => {
            void handlePick(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </div>

      {plugins.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--line)] px-6 py-10 text-center">
          <Puzzle
            className="mx-auto mb-3 size-6 text-[var(--muted)]"
            aria-hidden
          />
          <p className="text-sm font-medium">No plugins yet</p>
          <p className={`mt-1 ${hintClassName}`}>
            Upload a plugin&apos;s ZIP to start.
          </p>
        </div>
      ) : (
        <ul
          className={`${cardClassName} divide-y divide-[var(--line)] overflow-hidden`}
        >
          {plugins.map((plugin) => (
            <li
              key={plugin.id}
              className="flex flex-wrap items-start gap-3 px-4 py-4"
            >
              <PluginImage imageUrl={plugin.imageUrl} />
              <div className="min-w-0 flex-1 basis-56 space-y-1">
                <p className="text-sm font-medium">
                  {plugin.name}{' '}
                  <span className={`font-normal ${hintClassName}`}>
                    {plugin.version}
                  </span>
                </p>
                {plugin.description ? (
                  <p className="text-sm break-words">{plugin.description}</p>
                ) : null}
                <p
                  className={`text-xs tabular-nums ${hintClassName}`}
                  aria-live="polite"
                >
                  {plugin.isActive ? '' : 'Inactive · '}
                  {websitesNote(plugin)}
                </p>
                {plugin.rolledOut || !plugin.isActive ? null : (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <p className="text-xs">
                      {plugin.version} is not on all websites yet. Try it on one
                      first, under On websites.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void send(plugin, '/roll-out', { method: 'POST' })
                      }
                    >
                      <RefreshCw aria-hidden />
                      Update all websites
                    </Button>
                  </div>
                )}
              </div>
              <div className="flex items-center">
                <Switch
                  className="mr-2"
                  checked={plugin.isActive}
                  disabled={busy}
                  aria-label={`${plugin.name} is active`}
                  onCheckedChange={(isActive) => {
                    if (isActive) void setActive(plugin, true)
                    else setPausing(plugin)
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Edit ${plugin.name}`}
                  onClick={() => setEditingId(plugin.id)}
                >
                  <Pencil aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete ${plugin.name}`}
                  onClick={() => setRemoving(plugin)}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={picked !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setPicked(null)
        }}
      >
        {picked ? (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add {picked.check.name}?</DialogTitle>
              <DialogDescription>{versionNote(picked.check)}</DialogDescription>
            </DialogHeader>
            <Names
              title="What it may do on a website"
              names={picked.check.permissions}
            />
            <Names
              title="Outside addresses it uses"
              names={picked.check.hosts}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setPicked(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={busy}
                onClick={() => void handleApprove()}
              >
                Approve and save
              </Button>
            </DialogFooter>
          </DialogContent>
        ) : null}
      </Dialog>

      <Dialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {removing?.name}?</DialogTitle>
            <DialogDescription>
              It is removed from every website that has it, with its settings
              and the data it stored there. This can&apos;t be undone. To keep
              them, make it inactive instead.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRemoving(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busy}
              onClick={() => void handleRemove()}
            >
              Delete everywhere
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={pausing !== null}
        onOpenChange={(open) => {
          if (!open) setPausing(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Make {pausing?.name} inactive?</DialogTitle>
            <DialogDescription>
              It is turned off on every website that uses it, and customers
              can&apos;t add it. Settings are kept. Make it active again and it
              goes back on by itself where it was on.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPausing(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={busy}
              onClick={() => {
                if (pausing) void setActive(pausing, false)
              }}
            >
              Make inactive
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {editing ? (
        <PluginEditDialog
          key={editing.id}
          plugin={editing}
          onSaved={replace}
          onClose={() => setEditingId(null)}
        />
      ) : null}
    </div>
  )
}
