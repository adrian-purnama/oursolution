import { useEffect, useState } from 'react'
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
import PluginUploadDialog from '#/components/forms/admin/PluginUploadDialog'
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
import { apiFetch } from '#/lib/api'
import { countText } from '#/lib/product'
import { cardClassName, hintClassName } from '#/lib/ui-classes'
import { PLUGINS_PATH, loadPlugins } from '#/lib/websitePlugin'
import type { WebsitePlugin } from '#/lib/websitePlugin'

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

/** Admin: the plugins we can put on customers' websites. */
export default function PluginsAdminForm() {
  const [plugins, setPlugins] = useState<WebsitePlugin[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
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

  /** Makes it active or private or not, or puts its newest version on all websites. */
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

  function change(
    plugin: WebsitePlugin,
    patch: { isActive: boolean } | { isPrivate: boolean },
  ) {
    return send(plugin, '', { method: 'PATCH', body: JSON.stringify(patch) })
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
          Customers add active plugins from their dashboard. A private one only
          shows on websites you assign it to, under On websites. For a new
          version, upload its ZIP here too. Only add plugins we made or trust.
        </p>
        <Button type="button" onClick={() => setUploading(true)}>
          <Upload aria-hidden />
          Upload plugin
        </Button>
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
                <div className="mr-2 flex items-center gap-4">
                  <label className="flex items-center gap-2 text-xs">
                    Active
                    <Switch
                      checked={plugin.isActive}
                      disabled={busy}
                      aria-label={`${plugin.name} is active`}
                      onCheckedChange={(isActive) => {
                        if (isActive) void change(plugin, { isActive })
                        else setPausing(plugin)
                      }}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs">
                    Private
                    <Switch
                      checked={plugin.isPrivate}
                      disabled={busy}
                      aria-label={`${plugin.name} is private`}
                      onCheckedChange={(isPrivate) =>
                        void change(plugin, { isPrivate })
                      }
                    />
                  </label>
                </div>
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

      {uploading ? (
        <PluginUploadDialog
          onSaved={() => void load()}
          onClose={() => setUploading(false)}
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
                if (pausing) void change(pausing, { isActive: false })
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
