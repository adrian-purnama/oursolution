import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import {
  Download,
  ExternalLink,
  ImageOff,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  TriangleAlert,
  Upload,
} from 'lucide-react'
import TemplateZipDialog from '#/components/forms/admin/TemplateZipDialog'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { apiDownload, apiFetch, toAbsoluteMediaUrl } from '#/lib/api'
import { formatMoney } from '#/lib/billing'
import { countText, formatDateTime, formatIdr } from '#/lib/product'
import type { Product } from '#/lib/product'
import type { TemplateCategory } from '#/lib/template'
import { cardClassName, hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'

const pillClassName = 'shrink-0 rounded-full border px-2 py-0.5 text-xs'

function priceText(template: Product): string {
  if (template.priceIdr === 0) return 'Free'
  const usd =
    template.priceUsdCents === null
      ? ''
      : ` · ${formatMoney(template.priceUsdCents, 'USD')}`
  return `${formatIdr(template.priceIdr)}${usd}`
}

function StatePill({ template }: { template: Product }) {
  if (template.showOnPricingPage) {
    return (
      <span
        className={cn(
          pillClassName,
          'border-emerald-200 bg-emerald-50 text-emerald-800',
        )}
      >
        Ready
      </span>
    )
  }
  return (
    <span
      className={cn(pillClassName, 'border-[var(--line)] text-[var(--muted)]')}
    >
      {template.templateFile ? 'Draft' : 'No ZIP yet'}
    </span>
  )
}

function Cover({
  template,
  className,
}: {
  template: Product
  className?: string
}) {
  const src = toAbsoluteMediaUrl(template.imageUrl)
  return (
    <div
      className={cn(
        'flex aspect-16/10 w-28 shrink-0 items-center self-start justify-center overflow-hidden rounded-md border border-[var(--line)] bg-[var(--surface)] sm:w-44',
        className,
      )}
    >
      {src ? (
        <img src={src} alt="" className="size-full object-cover object-top" />
      ) : (
        <ImageOff className="size-5 text-[var(--muted)]" aria-hidden />
      )}
    </div>
  )
}

/**
 * Admin: the website designs customers can start from. Each is a one-time
 * product with a site export, so prices and invoices work as for any other.
 */
export default function TemplatesAdminForm() {
  const [templates, setTemplates] = useState<Product[]>([])
  const [categories, setCategories] = useState<TemplateCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  /** The template being asked about: delete it, or a deleted one for good. */
  const [removing, setRemoving] = useState<Product | null>(null)
  /** The template getting a ZIP. */
  const [uploading, setUploading] = useState<Product | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  async function load() {
    try {
      const [response, categoryResponse] = await Promise.all([
        apiFetch<Product[]>('/admin/products'),
        apiFetch<TemplateCategory[]>('/admin/template-categories'),
      ])
      if (!response.success || !response.data) {
        setFailed(true)
        toast.error(response.message || 'Failed to load templates')
        return
      }
      setFailed(false)
      setCategories(categoryResponse.data ?? [])
      setTemplates(response.data.filter((product) => product.template))
    } catch {
      setFailed(true)
      toast.error('Unable to reach the server')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function change(
    template: Product,
    path: string,
    method: 'POST' | 'DELETE',
    done: string,
  ) {
    setBusyId(template.id)
    try {
      const response = await apiFetch<Product>(
        `/admin/products/${template.id}${path}`,
        { method },
      )
      if (!response.success) {
        toast.error(response.message || 'That did not work')
        return
      }
      toast.success(done)
      setRemoving(null)
      await load()
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setBusyId(null)
    }
  }

  async function makeDemo(template: Product) {
    setBusyId(template.id)
    try {
      const response = await apiFetch<Product>(
        `/admin/products/${template.id}/template-demo`,
        { method: 'POST' },
      )
      const problem = response.success
        ? response.data?.templateDemo?.error
        : response.message || 'That did not work'
      if (problem) toast.error(problem)
      else toast.success('Demo made')
      await load()
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setBusyId(null)
    }
  }

  async function handleDownload(template: Product) {
    if (!template.templateFile) return
    setBusyId(template.id)
    try {
      await apiDownload(
        `/admin/products/${template.id}/template-file`,
        template.templateFile.name,
        'The ZIP could not be downloaded',
      )
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'The ZIP could not be downloaded',
      )
    } finally {
      setBusyId(null)
    }
  }

  if (loading) {
    return (
      <p className={`flex items-center gap-2 py-4 text-sm ${hintClassName}`}>
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        Loading templates…
      </p>
    )
  }

  if (failed) {
    return (
      <div className={`${cardClassName} px-4 py-8 text-center`}>
        <p className={`mb-3 ${hintClassName}`}>
          Templates could not be loaded.
        </p>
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

  const live = templates.filter((template) => !template.deletedAt)
  const deleted = templates.filter((template) => template.deletedAt)
  const forGood = Boolean(removing?.deletedAt)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className={`max-w-xl flex-1 basis-60 text-sm ${hintClassName}`}>
          Ready-made sites. Customers choose from the ready ones when they set
          up a website, or later on their website&apos;s page.
        </p>
        <Button asChild>
          <Link to="/admin/websites/templates/new">
            <Plus aria-hidden />
            New template
          </Link>
        </Button>
      </div>

      {live.length === 0 ? (
        <div className={`${cardClassName} px-4 py-8 text-center`}>
          <p className={hintClassName}>
            No templates yet. Export a finished site from Instatic (Data, then
            Export site), then add it here.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {live.map((template) => {
            const {
              template: details,
              templateFile: file,
              templateDemo: demo,
            } = template
            const demoMissing = file !== null && (!demo || demo.error !== null)
            return (
              <li
                key={template.id}
                className={`${cardClassName} flex gap-3 p-3 sm:gap-4`}
              >
                <Cover template={template} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex min-w-0 items-center gap-2">
                    <Link
                      to="/admin/websites/templates/$templateId"
                      params={{ templateId: template.id }}
                      className="truncate font-medium text-[var(--ink)] no-underline hover:underline"
                    >
                      {template.name}
                    </Link>
                    <StatePill template={template} />
                  </div>
                  <p className="text-sm">{priceText(template)}</p>
                  <p className={`text-xs ${hintClassName}`}>
                    {[
                      ...categories
                        .filter(({ id }) => details?.categoryIds.includes(id))
                        .map(({ name }) => name),
                      details?.version && `Version ${details.version}`,
                      file && countText(file.pageCount, 'page'),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {file && file.warnings.length > 0 ? (
                    <p className="flex items-start gap-1.5 text-xs text-amber-800">
                      <TriangleAlert
                        className="mt-0.5 size-3.5 shrink-0"
                        aria-hidden
                      />
                      {file.warnings[0]}
                    </p>
                  ) : null}
                  {demoMissing ? (
                    <p className="flex items-start gap-1.5 text-xs text-amber-800">
                      <TriangleAlert
                        className="mt-0.5 size-3.5 shrink-0"
                        aria-hidden
                      />
                      {demo?.slug ? 'The demo is out of date.' : 'No demo yet.'}{' '}
                      {demo?.error}
                    </p>
                  ) : null}
                  <div className="mt-auto flex items-center gap-0.5 pt-1">
                    {demo?.slug ? (
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="mr-1"
                      >
                        <a
                          href={`/demo/${demo.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="no-underline"
                        >
                          <ExternalLink aria-hidden />
                          Demo
                        </a>
                      </Button>
                    ) : null}
                    {demoMissing ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mr-1"
                        disabled={busyId === template.id}
                        onClick={() => void makeDemo(template)}
                      >
                        <RefreshCw
                          className={cn(
                            busyId === template.id && 'animate-spin',
                          )}
                          aria-hidden
                        />
                        Make demo
                      </Button>
                    ) : null}
                    <Button asChild variant="ghost" size="icon">
                      <Link
                        to="/admin/websites/templates/$templateId"
                        params={{ templateId: template.id }}
                        aria-label={`Edit ${template.name}`}
                      >
                        <Pencil aria-hidden />
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={busyId === template.id}
                      aria-label={`${file ? 'Replace' : 'Upload'} the ZIP of ${template.name}`}
                      onClick={() => setUploading(template)}
                    >
                      <Upload aria-hidden />
                    </Button>
                    {file ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={busyId === template.id}
                        aria-label={`Download the ZIP of ${template.name}`}
                        onClick={() => void handleDownload(template)}
                      >
                        <Download aria-hidden />
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${template.name}`}
                      onClick={() => setRemoving(template)}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {deleted.length > 0 ? (
        <section className="space-y-2 pt-4">
          <h2 className="text-sm font-medium">Deleted</h2>
          <ul className="space-y-2">
            {deleted.map((template) => (
              <li
                key={template.id}
                className={`${cardClassName} flex items-center gap-3 p-3 sm:gap-4`}
              >
                <Cover
                  template={template}
                  className="w-16 opacity-60 grayscale sm:w-20"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{template.name}</p>
                  <p className={`truncate text-xs ${hintClassName}`}>
                    Deleted{' '}
                    {template.deletedAt
                      ? formatDateTime(template.deletedAt)
                      : ''}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busyId === template.id}
                  onClick={() =>
                    void change(
                      template,
                      '/restore',
                      'POST',
                      `${template.name} restored`,
                    )
                  }
                >
                  <RotateCcw aria-hidden />
                  Restore
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${template.name} for good`}
                  onClick={() => setRemoving(template)}
                >
                  <Trash2 aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {uploading ? (
        <TemplateZipDialog
          template={uploading}
          onSaved={() => void load()}
          onClose={() => setUploading(null)}
        />
      ) : null}

      <Dialog
        open={removing !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setRemoving(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {forGood
                ? `Remove ${removing?.name} for good?`
                : `Delete ${removing?.name}?`}
            </DialogTitle>
            <DialogDescription>
              {forGood
                ? 'Its ZIP and pictures are erased. This cannot be undone. Templates someone bought stay deleted instead.'
                : 'It can no longer be bought or given. People who own it keep it, and you can restore it later.'}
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
              disabled={busyId !== null}
              onClick={() => {
                if (!removing) return
                void change(
                  removing,
                  forGood ? '/permanent' : '',
                  'DELETE',
                  forGood ? 'Template removed for good' : 'Template deleted',
                )
              }}
            >
              {forGood ? 'Remove for good' : 'Delete template'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
