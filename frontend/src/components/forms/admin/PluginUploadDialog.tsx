import { useRef, useState } from 'react'
import type { DragEvent } from 'react'
import toast from 'react-hot-toast'
import { FileArchive, LoaderCircle } from 'lucide-react'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { apiUpload } from '#/lib/api'
import { hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'
import { MAX_PLUGIN_BYTES, PLUGINS_PATH } from '#/lib/websitePlugin'
import type { PluginCheck } from '#/lib/websitePlugin'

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

/** Adds a plugin or a newer version: drop or choose its ZIP, then approve it. */
export default function PluginUploadDialog({
  onSaved,
  onClose,
}: {
  onSaved: () => void
  onClose: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [picked, setPicked] = useState<{
    file: File
    check: PluginCheck
  } | null>(null)
  const [checking, setChecking] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const busy = checking !== null || saving

  async function handlePick(files: FileList | null) {
    const file = files?.[0]
    if (!files || !file) return
    if (files.length > 1) {
      setError('Add one ZIP at a time')
      return
    }
    if (!file.name.toLowerCase().endsWith('.zip')) {
      setError('That is not a ZIP file')
      return
    }
    if (file.size > MAX_PLUGIN_BYTES) {
      setError('The ZIP can be at most 20 MB')
      return
    }
    setError(null)
    setChecking(file.name)
    try {
      const form = new FormData()
      form.set('file', file)
      const response = await apiUpload<PluginCheck>(
        `${PLUGINS_PATH}/check`,
        form,
      )
      if (!response.success || !response.data) {
        setError(response.message || 'The ZIP could not be checked')
        return
      }
      setPicked({ file, check: response.data })
    } catch {
      setError('Unable to reach the server')
    } finally {
      setChecking(null)
    }
  }

  async function handleApprove() {
    if (!picked) return
    setError(null)
    setSaving(true)
    try {
      const form = new FormData()
      form.set('permissions', JSON.stringify(picked.check.permissions))
      form.set('file', picked.file)
      const response = await apiUpload(PLUGINS_PATH, form)
      if (!response.success) {
        setError(response.message || 'The plugin could not be saved')
        return
      }
      toast.success(`${picked.check.name} ${picked.check.version} saved`)
      onSaved()
      onClose()
    } catch {
      setError('Unable to reach the server')
    } finally {
      setSaving(false)
    }
  }

  // The whole dialog takes the file, so a near miss doesn't leave the page.
  function handleDragOver(event: DragEvent) {
    event.preventDefault()
    if (!picked && !busy) setDragging(true)
  }

  function handleDragLeave(event: DragEvent) {
    const to = event.relatedTarget
    if (to instanceof Node && event.currentTarget.contains(to)) return
    setDragging(false)
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    if (!picked && !busy) void handlePick(event.dataTransfer.files)
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <DialogContent
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <DialogHeader>
          <DialogTitle>
            {picked ? `Add ${picked.check.name}?` : 'Upload plugin'}
          </DialogTitle>
          <DialogDescription>
            {picked
              ? versionNote(picked.check)
              : 'A new plugin, or a newer version of one. You approve it before it is saved.'}
          </DialogDescription>
        </DialogHeader>

        {picked ? (
          <>
            <Names
              title="What it may do on a website"
              names={picked.check.permissions}
            />
            <Names
              title="Outside addresses it uses"
              names={picked.check.hosts}
            />
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              className={cn(
                'flex w-full min-w-0 flex-col items-center gap-1 rounded-xl border border-dashed px-6 py-10 text-center transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                dragging
                  ? 'border-[var(--ink)] bg-accent'
                  : 'border-[var(--line)] enabled:cursor-pointer enabled:hover:bg-accent/50',
              )}
            >
              {checking ? (
                <LoaderCircle
                  className="mb-2 size-6 animate-spin text-[var(--muted)]"
                  aria-hidden
                />
              ) : (
                <FileArchive
                  className="mb-2 size-6 text-[var(--muted)]"
                  aria-hidden
                />
              )}
              <span
                className="max-w-full text-sm font-medium break-all"
                aria-live="polite"
              >
                {checking
                  ? `Checking ${checking}…`
                  : dragging
                    ? 'Drop the ZIP to check it'
                    : 'Drag the ZIP here, or click to choose it'}
              </span>
              <span className={`text-xs ${hintClassName}`}>
                One ZIP, up to 20 MB
              </span>
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".zip,application/zip"
              aria-label="Plugin ZIP"
              hidden
              onChange={(event) => {
                void handlePick(event.target.files)
                event.target.value = ''
              }}
            />
          </>
        )}

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </Button>
          {picked ? (
            <Button
              type="button"
              disabled={busy}
              onClick={() => void handleApprove()}
            >
              {saving ? (
                <LoaderCircle className="animate-spin" aria-hidden />
              ) : null}
              Approve and save
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
