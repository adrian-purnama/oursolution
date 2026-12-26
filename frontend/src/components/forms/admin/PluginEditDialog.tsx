import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import toast from 'react-hot-toast'
import { LoaderCircle, Upload } from 'lucide-react'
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
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { Textarea } from '#/components/ui/textarea'
import { apiFetch, apiUpload } from '#/lib/api'
import type { ApiResponse } from '#/lib/api'
import { hintClassName } from '#/lib/ui-classes'
import { PLUGINS_PATH } from '#/lib/websitePlugin'
import type { WebsitePlugin } from '#/lib/websitePlugin'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

/** What customers see of a plugin: its picture, name and description. */
export default function PluginEditDialog({
  plugin,
  onSaved,
  onClose,
}: {
  plugin: WebsitePlugin
  onSaved: (plugin: WebsitePlugin) => void
  onClose: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(plugin.name)
  const [description, setDescription] = useState(plugin.description)
  const [busy, setBusy] = useState(false)
  const path = `${PLUGINS_PATH}/${plugin.id}`

  async function send(
    request: () => Promise<ApiResponse<WebsitePlugin>>,
  ): Promise<boolean> {
    setBusy(true)
    try {
      const response = await request()
      if (!response.success || !response.data) {
        toast.error(response.message || 'That did not work')
        return false
      }
      onSaved(response.data)
      return true
    } catch {
      toast.error('Unable to reach the server')
      return false
    } finally {
      setBusy(false)
    }
  }

  function handleImage(file: File | undefined) {
    if (!file) return
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error('The image can be at most 5 MB')
      return
    }
    const form = new FormData()
    form.set('file', file)
    void send(() => apiUpload<WebsitePlugin>(`${path}/image`, form))
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    const saved = await send(() =>
      apiFetch<WebsitePlugin>(path, {
        method: 'PATCH',
        body: JSON.stringify({ name, description }),
      }),
    )
    if (saved) onClose()
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <DialogContent>
        <form
          className="space-y-4"
          onSubmit={(event) => void handleSave(event)}
        >
          <DialogHeader>
            <DialogTitle>Edit plugin</DialogTitle>
            <DialogDescription>
              How customers see it in their dashboard. Newer versions keep it.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-4">
            <PluginImage imageUrl={plugin.imageUrl} className="size-20" />
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => inputRef.current?.click()}
                >
                  <Upload aria-hidden />
                  {plugin.imageUrl ? 'Replace image' : 'Add image'}
                </Button>
                {plugin.imageUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      void send(() =>
                        apiFetch<WebsitePlugin>(`${path}/image`, {
                          method: 'DELETE',
                        }),
                      )
                    }
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
              <p className={`text-xs ${hintClassName}`}>
                Square works best. Saved right away.
              </p>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
              aria-label="Plugin image"
              hidden
              onChange={(event) => {
                handleImage(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="plugin-name">Name</Label>
            <Input
              id="plugin-name"
              value={name}
              maxLength={60}
              required
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plugin-description">Description</Label>
            <Textarea
              id="plugin-description"
              value={description}
              maxLength={300}
              rows={3}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !name.trim()}>
              {busy ? (
                <LoaderCircle className="animate-spin" aria-hidden />
              ) : null}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
