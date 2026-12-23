import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import { Check, LoaderCircle, Lock, PencilRuler } from 'lucide-react'
import TemplateGallery, {
  GalleryCard,
} from '#/components/forms/website/TemplateGallery'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import type { Deployment } from '#/lib/deployment'
import { setWebsiteTemplate } from '#/lib/template'
import type { GalleryTemplate } from '#/lib/template'
import { hintClassName } from '#/lib/ui-classes'
import { fetchWebsite } from '#/lib/website'
import { m } from '#/paraglide/messages'

/**
 * The wizard's template step: what the new website starts with. Saved at
 * once, paid with the website, and put on the site when it is turned on.
 * Free to change until website and template are both paid.
 */
export default function WebsiteTemplateStep({
  website,
  onChange,
}: {
  website: Deployment
  onChange: (website: Deployment) => void
}) {
  /** The choice being saved: a template's id, or "blank". */
  const [saving, setSaving] = useState<string | null>(null)
  /** An owned template for a paid website: choosing it is final. */
  const [asking, setAsking] = useState<GalleryTemplate | null>(null)
  const productId = website.product.id
  const chosen = website.template?.id ?? null

  if (website.state !== 'notDeployed') {
    return (
      <p className={`text-sm ${hintClassName}`}>
        {m.website_template_already_on()}{' '}
        <Link
          to="/dashboard/websites/$productId"
          params={{ productId }}
          search={{
            ...(website.slot ? { slot: website.slot } : {}),
            tab: 'templates',
          }}
          className="text-[var(--ink)] underline underline-offset-2"
        >
          {m.website_templates_title()}
        </Link>
      </p>
    )
  }

  if (website.template?.locked) {
    const { id, name } = website.template
    return (
      <div className="space-y-5">
        <p className={`text-sm ${hintClassName}`}>
          {m.website_template_locked_body({ name })}
        </p>
        <TemplateGallery
          onlyId={id}
          selectedId={id}
          action={() => (
            <p className="flex h-8 items-center gap-1.5 text-sm font-medium">
              <Lock className="size-4" aria-hidden />
              {m.website_template_locked()}
            </p>
          )}
        />
      </div>
    )
  }

  async function choose(templateId: string | null) {
    setSaving(templateId ?? 'blank')
    try {
      const response = await setWebsiteTemplate(
        productId,
        website.slot,
        templateId,
      )
      if (!response.success || !response.data) {
        toast.error(response.message || m.website_template_failed())
        // Paid or changed in another tab: show how it is now.
        const now = await fetchWebsite(productId, website.slot)
        if (now.success && now.data) onChange(now.data)
        return
      }
      onChange(response.data)
      const [cancelled] = response.data.cancelledInvoices
      if (cancelled) {
        toast.success(
          m.website_template_invoice_cancelled({ number: cancelled }),
        )
      }
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setSaving(null)
      setAsking(null)
    }
  }

  const button = (template: GalleryTemplate | null) => {
    const templateId = template?.id ?? null
    const name = template?.name ?? m.website_template_blank()
    const selected = chosen === templateId
    return (
      <Button
        type="button"
        size="sm"
        variant={selected ? 'default' : 'outline'}
        className={selected ? undefined : 'border-input'}
        aria-pressed={selected}
        aria-label={
          selected
            ? m.website_template_chosen_name({ name })
            : m.website_template_choose_name({ name })
        }
        disabled={saving !== null}
        onClick={() => {
          if (selected) return
          if (template?.owned && website.entitled) setAsking(template)
          else void choose(templateId)
        }}
      >
        {saving === (templateId ?? 'blank') ? (
          <LoaderCircle className="animate-spin" aria-hidden />
        ) : selected ? (
          <Check aria-hidden />
        ) : null}
        {selected ? m.website_template_chosen() : m.website_template_choose()}
      </Button>
    )
  }

  return (
    <div className="space-y-5">
      <p className={`text-sm ${hintClassName}`}>{m.website_template_body()}</p>
      <TemplateGallery
        selectedId={chosen}
        first={
          <GalleryCard
            selected={chosen === null}
            cover={
              <PencilRuler className="size-6 text-[var(--muted)]" aria-hidden />
            }
          >
            <h3 className="text-sm font-medium">
              {m.website_template_blank()}
            </h3>
            <p className={`text-sm ${hintClassName}`}>
              {m.website_template_blank_body()}
            </p>
            <div className="mt-auto pt-2">{button(null)}</div>
          </GalleryCard>
        }
        action={button}
      />

      <Dialog
        open={asking !== null}
        onOpenChange={(open) => {
          if (!open && saving === null) setAsking(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {m.website_template_lock_title({ name: asking?.name ?? '' })}
            </DialogTitle>
            <DialogDescription>
              {m.website_template_lock_body()}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={saving !== null}
              onClick={() => setAsking(null)}
            >
              {m.common_cancel()}
            </Button>
            <Button
              type="button"
              disabled={saving !== null}
              onClick={() => {
                if (asking) void choose(asking.id)
              }}
            >
              {saving !== null ? (
                <LoaderCircle className="animate-spin" aria-hidden />
              ) : null}
              {m.website_template_choose()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
