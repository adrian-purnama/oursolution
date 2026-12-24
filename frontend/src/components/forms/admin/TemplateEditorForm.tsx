import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import {
  ArrowLeft,
  FileArchive,
  LoaderCircle,
  TriangleAlert,
  Upload,
} from 'lucide-react'
import ProductImagesField, {
  saveProductImages,
  toImageItems,
} from '#/components/forms/admin/ProductImagesField'
import type { ImageItem } from '#/components/forms/admin/ProductImagesField'
import {
  usdCents,
  usdProblem,
  usdText,
} from '#/components/forms/admin/ProductVariantsField'
import CategoryPicker from '#/components/forms/shared/CategoryPicker'
import ZipDropzone, { zipProblem } from '#/components/forms/shared/ZipDropzone'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { Switch } from '#/components/ui/switch'
import { Textarea } from '#/components/ui/textarea'
import { apiFetch, apiUpload } from '#/lib/api'
import { countText, formatDateTime, sizeText } from '#/lib/product'
import type { Product } from '#/lib/product'
import {
  MAX_TEMPLATE_ZIP_BYTES,
  TEMPLATE_CATEGORY_KIND_LABELS,
} from '#/lib/template'
import type { TemplateCategory } from '#/lib/template'
import { cardClassName, hintClassName } from '#/lib/ui-classes'

/** Shown only where a product has no picture. */
const BADGE_COLOR = '#126b41'

type Draft = {
  name: string
  categoryIds: string[]
  version: string
  description: string
  priceIdr: string
  priceUsd: string
  ready: boolean
}

const EMPTY: Draft = {
  name: '',
  categoryIds: [],
  version: '1.0',
  description: '',
  priceIdr: '',
  priceUsd: '',
  ready: false,
}

function toDraft(product: Product): Draft {
  return {
    name: product.name,
    categoryIds: product.template?.categoryIds ?? [],
    version: product.template?.version ?? '',
    description: product.description,
    priceIdr: String(product.priceIdr),
    priceUsd: usdText(product.priceUsdCents),
    ready: product.showOnPricingPage,
  }
}

/** What stops saving, or null. */
function problemOf(draft: Draft): string | null {
  if (!draft.name.trim()) return 'The template needs a name'
  const price = Number(draft.priceIdr)
  if (draft.priceIdr.trim() === '' || !Number.isInteger(price) || price < 0) {
    return 'Set a price in whole rupiah, or 0 for free'
  }
  const usd = usdProblem(draft.priceUsd)
  if (usd) return usd[0].toUpperCase() + usd.slice(1)
  return null
}

/** The site export: what is stored now, and a picked one to replace it. */
function ZipField({
  file,
  picked,
  onPick,
}: {
  file: Product['templateFile']
  picked: File | null
  onPick: (file: File | null) => void
}) {
  const [choosing, setChoosing] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  return (
    <>
      <section
        className="space-y-2"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault()
          const { files } = event.dataTransfer
          if (files.length === 0) return
          const wrong = zipProblem(files, MAX_TEMPLATE_ZIP_BYTES)
          if (wrong) toast.error(wrong)
          else onPick(files[0])
        }}
      >
        <h2 className="text-sm font-medium">Site ZIP</h2>
        <p className={`text-xs ${hintClassName}`}>
          Private. In Instatic: Data, then Export site, with everything ticked.
          Remove noindex and publish first, or customers&apos; sites stay hidden
          from Google. Up to 50 MB. The demo customers can try is made from it.
        </p>
        <div
          className={`${cardClassName} flex flex-wrap items-center gap-3 px-3 py-3`}
        >
          <FileArchive
            className="size-5 shrink-0 text-[var(--muted)]"
            aria-hidden
          />
          <div className="min-w-0 flex-1 basis-48">
            <p className="truncate text-sm">
              {picked?.name ?? file?.name ?? 'No ZIP yet'}
            </p>
            <p className={`text-xs ${hintClassName}`}>
              {picked
                ? `${sizeText(picked.size)} · checked and uploaded when you save`
                : file
                  ? `${sizeText(file.sizeBytes)} · ${countText(file.pageCount, 'page')}, ${countText(file.pictureCount, 'picture')} · ${formatDateTime(file.uploadedAt)}`
                  : 'Drop it here or choose it'}
            </p>
          </div>
          {picked ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onPick(null)}
            >
              Undo
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setProblem(null)
              setChoosing(true)
            }}
          >
            <Upload aria-hidden />
            {file || picked ? 'Replace' : 'Choose ZIP'}
          </Button>
        </div>
        {!picked && file
          ? file.warnings.map((warning) => (
              <p
                key={warning}
                className="flex items-start gap-1.5 text-sm text-amber-800"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                {warning}
              </p>
            ))
          : null}
      </section>

      {/* Outside the section, which would take its drops too. */}
      <Dialog open={choosing} onOpenChange={setChoosing}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {file ? 'Replace' : 'Choose'} the site ZIP
            </DialogTitle>
            <DialogDescription>
              It is checked and uploaded when you save the template.
            </DialogDescription>
          </DialogHeader>
          <ZipDropzone
            label="Site ZIP"
            maxBytes={MAX_TEMPLATE_ZIP_BYTES}
            busy={false}
            onPick={(next) => {
              onPick(next)
              setChoosing(false)
            }}
            onProblem={setProblem}
          />
          {problem ? (
            <p role="alert" className="text-sm text-destructive">
              {problem}
            </p>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  )
}

/** Adds a website template, or edits the one with `templateId`. */
export default function TemplateEditorForm({
  templateId,
}: {
  templateId?: string
}) {
  const navigate = useNavigate()
  /** As last saved. Also set once a new one is created, so a retry edits it. */
  const [saved, setSaved] = useState<Product | null>(null)
  const [loading, setLoading] = useState(templateId !== undefined)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [images, setImages] = useState<ImageItem[]>([])
  const [zip, setZip] = useState<File | null>(null)
  const [saving, setSaving] = useState<string | null>(null)
  const [categories, setCategories] = useState<TemplateCategory[]>([])

  useEffect(() => {
    let cancelled = false
    apiFetch<TemplateCategory[]>('/admin/template-categories')
      .then((response) => {
        if (cancelled) return
        if (response.success && response.data) setCategories(response.data)
        else toast.error(response.message || 'Failed to load the categories')
      })
      .catch(() => {
        if (!cancelled) toast.error('Unable to reach the server')
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!templateId) return
    const run = { cancelled: false }
    void (async () => {
      try {
        const response = await apiFetch<Product>(
          `/admin/products/${templateId}`,
        )
        if (run.cancelled) return
        if (!response.success || !response.data?.template) {
          toast.error(response.message || 'Failed to load the template')
          return
        }
        setSaved(response.data)
        setDraft(toDraft(response.data))
        setImages(toImageItems(response.data.images))
      } catch {
        if (!run.cancelled) toast.error('Unable to reach the server')
      } finally {
        if (!run.cancelled) setLoading(false)
      }
    })()
    return () => {
      run.cancelled = true
    }
  }, [templateId])

  const set = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch })
  const hasZip = Boolean(zip ?? saved?.templateFile)
  const ready = draft.ready && hasZip

  /** Details, then the ZIP, then pictures; ready only once all are there. */
  async function save(): Promise<string | null> {
    setSaving('Saving…')
    const body = {
      name: draft.name.trim(),
      description: draft.description,
      priceIdr: Number(draft.priceIdr),
      priceUsdCents: usdCents(draft.priceUsd),
      template: {
        categoryIds: draft.categoryIds,
        version: draft.version.trim(),
      },
      // With a new ZIP it is decided after the upload: the old one may be
      // what keeps it from being sold.
      ...(ready && zip
        ? {}
        : { showOnPricingPage: ready && Boolean(saved?.templateFile) }),
    }
    const details = saved
      ? await apiFetch<Product>(`/admin/products/${saved.id}`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        })
      : await apiFetch<Product>('/admin/products', {
          method: 'POST',
          body: JSON.stringify({
            ...body,
            kind: 'oneTime',
            color: BADGE_COLOR,
          }),
        })
    if (!details.success || !details.data) {
      return details.message || 'The template could not be saved'
    }
    let current = details.data
    setSaved(current)

    if (zip) {
      setSaving('Uploading and making the demo…')
      const formData = new FormData()
      formData.append('file', zip)
      const upload = await apiUpload<Product>(
        `/admin/products/${current.id}/template-file`,
        formData,
      )
      if (!upload.success || !upload.data) {
        return `Details saved, but not the ZIP: ${upload.message || 'try again'}`
      }
      current = upload.data
      setSaved(current)
      setZip(null)
    }

    setSaving('Saving pictures…')
    const imageError = await saveProductImages(current, images)
    const reloaded = await apiFetch<Product>(`/admin/products/${current.id}`)
    if (reloaded.success && reloaded.data) {
      current = reloaded.data
      setSaved(current)
      setImages(toImageItems(current.images))
    }
    if (imageError) return `Saved, but not every picture: ${imageError}`

    if (ready && !current.showOnPricingPage) {
      const marked = await apiFetch<Product>(`/admin/products/${current.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ showOnPricingPage: true }),
      })
      if (!marked.success) return marked.message
      if (marked.data) setSaved(marked.data)
    }
    return null
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    const problem = problemOf(draft)
    if (problem) {
      toast.error(problem)
      return
    }
    try {
      const error = await save()
      if (error) {
        toast.error(error)
        return
      }
      toast.success('Template saved')
      await navigate({ to: '/admin/websites', search: { tab: 'templates' } })
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setSaving(null)
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl text-[var(--ink)]">
      <div className="mb-8">
        <Link
          to="/admin/websites"
          search={{ tab: 'templates' }}
          className={`mb-3 inline-flex items-center gap-1.5 no-underline hover:text-[var(--ink)] ${hintClassName}`}
        >
          <ArrowLeft className="size-4" aria-hidden />
          Templates
        </Link>
        <h1 className="text-2xl font-medium tracking-tight">
          {templateId ? (saved?.name ?? 'Edit template') : 'New template'}
        </h1>
        <p className={`mt-2 ${hintClassName}`}>
          A finished site customers can start from. Paid once, then theirs for
          all their websites.
        </p>
      </div>

      {loading ? (
        <p className={`flex items-center gap-2 ${hintClassName}`}>
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          Loading template…
        </p>
      ) : templateId && !saved ? (
        <p className={hintClassName}>This template could not be loaded.</p>
      ) : (
        <form
          className="space-y-7"
          onSubmit={(event) => void handleSave(event)}
        >
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_7rem]">
            <div className="space-y-1.5">
              <Label htmlFor="template-name">Name</Label>
              <Input
                id="template-name"
                value={draft.name}
                maxLength={60}
                placeholder="Kedai Blirik"
                onChange={(event) => set({ name: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="template-version">Version</Label>
              <Input
                id="template-version"
                value={draft.version}
                maxLength={20}
                onChange={(event) => set({ version: event.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="template-categories">Categories</Label>
            <CategoryPicker
              id="template-categories"
              categories={categories.map(({ id, name, kind, isActive }) => ({
                id,
                name,
                kind,
                note: isActive ? undefined : 'Hidden',
              }))}
              value={draft.categoryIds}
              onChange={(categoryIds) => set({ categoryIds })}
              texts={{
                button: 'Choose categories',
                search: 'Search categories',
                empty: 'No category matches.',
                clear: 'Clear',
                remove: (name) => `Remove ${name}`,
                kinds: TEMPLATE_CATEGORY_KIND_LABELS,
              }}
            />
            <p className={`text-xs ${hintClassName}`}>
              {categories.length === 0
                ? 'None yet. Add them under Templates, Template category.'
                : 'Pick its styles and its lines of business. Customers filter by both.'}
            </p>
          </div>

          <ProductImagesField
            value={images}
            onChange={setImages}
            wide
            hint="Screenshots customers see first. Best at 1440x900. Drag to reorder: the first is the cover."
          />

          <ZipField
            file={saved?.templateFile ?? null}
            picked={zip}
            onPick={setZip}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="template-price">Price (IDR)</Label>
              <Input
                id="template-price"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={draft.priceIdr}
                placeholder="250000"
                onChange={(event) => set({ priceIdr: event.target.value })}
              />
              <p className={`text-xs ${hintClassName}`}>
                Paid once. 0 makes it free.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="template-price-usd">
                Price outside Indonesia (USD)
              </Label>
              <Input
                id="template-price-usd"
                type="number"
                inputMode="decimal"
                min={0.5}
                step={0.01}
                value={draft.priceUsd}
                placeholder="Not sold outside Indonesia"
                onChange={(event) => set({ priceUsd: event.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="template-description">Description</Label>
            <Textarea
              id="template-description"
              value={draft.description}
              maxLength={4000}
              rows={5}
              placeholder="Who it is for, which pages it has, and what to replace."
              onChange={(event) => set({ description: event.target.value })}
            />
            <p className={`text-xs ${hintClassName}`}>Supports Markdown.</p>
          </div>

          <div className="flex items-start gap-3">
            <Switch
              id="template-ready"
              className="mt-0.5"
              checked={ready}
              disabled={!hasZip}
              onCheckedChange={(checked) => set({ ready: checked })}
            />
            <div className="space-y-1">
              <Label htmlFor="template-ready">Ready to sell</Label>
              <p className={`text-xs ${hintClassName}`}>
                {hasZip
                  ? 'Customers can choose it for their website.'
                  : 'Add the ZIP first.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--line)] pt-5">
            <Button asChild variant="outline">
              <Link to="/admin/websites" search={{ tab: 'templates' }}>
                Cancel
              </Link>
            </Button>
            <Button type="submit" disabled={saving !== null}>
              {saving ?? 'Save template'}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
