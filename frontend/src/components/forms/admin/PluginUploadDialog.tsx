import { useState } from 'react'
import toast from 'react-hot-toast'
import { LoaderCircle } from 'lucide-react'
import ZipDropzone from '#/components/forms/shared/ZipDropzone'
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
  const [picked, setPicked] = useState<{
    file: File
    check: PluginCheck
  } | null>(null)
  const [checking, setChecking] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const busy = checking !== null || saving

  async function handlePick(file: File) {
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

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <DialogContent
        // Once checked, a dropped file must not make the browser open it.
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => event.preventDefault()}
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
          <ZipDropzone
            label="Plugin ZIP"
            text={checking ? `Checking ${checking}…` : undefined}
            maxBytes={MAX_PLUGIN_BYTES}
            busy={busy}
            onPick={(file) => void handlePick(file)}
            onProblem={setError}
          />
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
