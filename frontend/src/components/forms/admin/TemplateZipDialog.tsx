import { useState } from 'react'
import toast from 'react-hot-toast'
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
import { sizeText } from '#/lib/product'
import type { Product } from '#/lib/product'
import { MAX_TEMPLATE_ZIP_BYTES } from '#/lib/template'

/** Uploads a template's site ZIP, or a newer one, straight from the list. */
export default function TemplateZipDialog({
  template,
  onSaved,
  onClose,
}: {
  template: Product
  onSaved: () => void
  onClose: () => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const current = template.templateFile

  async function handleUpload() {
    if (!file) return
    setError(null)
    setSaving(true)
    try {
      const form = new FormData()
      form.set('file', file)
      const response = await apiUpload<Product>(
        `/admin/products/${template.id}/template-file`,
        form,
      )
      if (!response.success) {
        setError(response.message || 'The ZIP could not be uploaded')
        return
      }
      toast.success(`ZIP of ${template.name} uploaded`)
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
        if (!open && !saving) onClose()
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {current ? 'Replace' : 'Upload'} the ZIP of {template.name}
          </DialogTitle>
          <DialogDescription className="break-words">
            {current
              ? `Replaces ${current.name} and makes the demo again. Websites already made from it stay as they are.`
              : 'The site exported from Instatic. The demo is made from it.'}
          </DialogDescription>
        </DialogHeader>

        <ZipDropzone
          label="Site ZIP"
          text={
            saving
              ? 'Uploading and making the demo…'
              : (file?.name ?? undefined)
          }
          hint={
            file && !saving
              ? `${sizeText(file.size)} · drop or click to choose another`
              : undefined
          }
          maxBytes={MAX_TEMPLATE_ZIP_BYTES}
          busy={saving}
          onPick={(next) => {
            setError(null)
            setFile(next)
          }}
          onProblem={setError}
        />

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!file || saving}
            onClick={() => void handleUpload()}
          >
            {current ? 'Replace ZIP' : 'Upload ZIP'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
