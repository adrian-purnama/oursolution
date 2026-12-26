import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import {
  Check,
  ExternalLink,
  GitBranch,
  LoaderCircle,
  TriangleAlert,
} from 'lucide-react'
import TemplateGallery from '#/components/forms/website/TemplateGallery'
import WebsiteTemplateStep from '#/components/forms/website/WebsiteTemplateStep'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { BUSY_STATES } from '#/lib/deployment'
import type { Deployment } from '#/lib/deployment'
import { addTemplateToWebsite, setWebsiteTemplate } from '#/lib/template'
import type { GalleryTemplate } from '#/lib/template'
import { hintClassName } from '#/lib/ui-classes'
import { m } from '#/paraglide/messages'

type Props = {
  deployment: Deployment
  /** Something was started or changed: load the website again. */
  onChanged: () => void
}

/** Sends a template to the website, telling the page when it started. */
function useTemplateActions({ deployment, onChanged }: Props) {
  const [busy, setBusy] = useState(false)
  const productId = deployment.product.id
  const { slot } = deployment

  async function run(
    send: () => ReturnType<typeof addTemplateToWebsite>,
  ): Promise<boolean> {
    setBusy(true)
    try {
      const response = await send()
      if (!response.success) {
        toast.error(response.message || m.website_template_use_failed())
        return false
      }
      onChanged()
      return true
    } catch {
      toast.error(m.common_error_network_short())
      return false
    } finally {
      setBusy(false)
    }
  }

  return {
    busy,
    addTemplate: (templateId: string | null, target: 'branch' | 'main') =>
      run(() => addTemplateToWebsite(productId, slot, templateId, target)),
    startBlank: () => run(() => setWebsiteTemplate(productId, slot, null)),
  }
}

/**
 * The template chosen in the wizard is not on the website: say why, and
 * offer to try again or to go on without it.
 */
export function FailedTemplateNotice({ deployment, onChanged }: Props) {
  const { busy, addTemplate, startBlank } = useTemplateActions({
    deployment,
    onChanged,
  })
  const { template } = deployment
  // Being tried again: the page shows how that goes.
  if (deployment.state === 'applyingTemplate') return null
  if (template?.status !== 'failed') return null
  const running = deployment.state === 'running'
  return (
    <section
      role="alert"
      className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
    >
      <p className="flex items-start gap-2">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          <span className="block font-medium">
            {m.website_template_not_added({ name: template.name })}
          </span>
          {template.problem}
        </span>
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={busy || !running}
          onClick={() => void addTemplate(template.id, 'main')}
        >
          {busy ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          {m.website_template_try_again()}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy || BUSY_STATES.includes(deployment.state)}
          onClick={() => void startBlank()}
        >
          {m.website_template_go_without()}
        </Button>
      </div>
    </section>
  )
}

/** How the last template put on the website went. */
function LatestUse({ deployment }: { deployment: Deployment }) {
  const run = deployment.runs.find((item) => item.template)
  if (!run?.template) return null
  const { id, branchName, target, problem } = run.template
  const name = id === null ? m.website_template_blank() : run.template.name
  const host = deployment.hosts[0]

  if (run.status === 'running') {
    return (
      <p
        role="status"
        className="flex items-center gap-2 rounded-lg border border-[var(--line)] p-4 text-sm"
      >
        <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden />
        {m.website_template_adding({ name })}
      </p>
    )
  }
  if (run.status === 'failed') {
    // The wizard's own choice has its own notice.
    if (target === 'main') return null
    return (
      <p
        role="alert"
        className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
      >
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          <span className="block font-medium">
            {m.website_template_not_added({ name })}
          </span>
          {problem ?? m.website_template_use_failed()}
        </span>
      </p>
    )
  }
  if (!branchName) return null
  return (
    <section
      role="status"
      className="space-y-3 rounded-lg border border-[var(--line)] p-4 text-sm"
    >
      <div className="flex items-start gap-2">
        <Check
          className="mt-0.5 size-4 shrink-0 text-emerald-600"
          aria-hidden
        />
        <div className="min-w-0 space-y-1">
          <p className="font-medium break-words">
            {m.website_template_in_branch({ branch: branchName })}
          </p>
          <p className={hintClassName}>{m.website_template_next()}</p>
        </div>
      </div>
      {host ? (
        <Button asChild size="sm" variant="outline">
          <a
            href={`https://${host}/admin`}
            target="_blank"
            rel="noreferrer"
            className="no-underline"
          >
            {m.website_open_editor()}
            <ExternalLink aria-hidden />
          </a>
        </Button>
      ) : null}
    </section>
  )
}

/** The website page's Templates section: use one or a blank site in a
 * branch, or buy one. */
export default function WebsiteTemplates({ deployment, onChanged }: Props) {
  const { busy, addTemplate } = useTemplateActions({ deployment, onChanged })
  const [asking, setAsking] = useState<GalleryTemplate | 'blank' | null>(null)
  const running = deployment.state === 'running'
  const { template } = deployment

  // Not made yet, or erased: this is what it starts with.
  if (deployment.state === 'notDeployed') {
    return (
      <section className="space-y-5">
        <h2 className="text-base font-medium">{m.website_templates_title()}</h2>
        {template ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--line)] p-4 text-sm">
            <p className="min-w-0">
              {template.owned
                ? m.website_template_waiting({ name: template.name })
                : m.website_template_waiting_unpaid({ name: template.name })}
            </p>
            {template.owned || deployment.site?.draft ? null : (
              <Button asChild size="sm">
                <Link
                  to="/checkout"
                  search={{ productId: template.id }}
                  className="no-underline"
                >
                  {m.website_template_get()}
                </Link>
              </Button>
            )}
          </div>
        ) : null}
        <WebsiteTemplateStep website={deployment} onChange={onChanged} />
      </section>
    )
  }

  const useButton = (item: GalleryTemplate | 'blank') => (
    <Button
      type="button"
      size="sm"
      disabled={busy || !running}
      onClick={() => setAsking(item)}
    >
      <GitBranch aria-hidden />
      {m.website_template_use()}
    </Button>
  )

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-base font-medium">{m.website_templates_title()}</h2>
        <p className={`max-w-prose text-sm ${hintClassName}`}>
          {m.website_templates_body()}
        </p>
      </div>
      <FailedTemplateNotice deployment={deployment} onChanged={onChanged} />
      <LatestUse deployment={deployment} />
      {!running && deployment.state !== 'applyingTemplate' ? (
        <p className={`text-sm ${hintClassName}`}>
          {m.website_templates_not_on()}
        </p>
      ) : null}

      <TemplateGallery
        ownedFirst
        blankAction={useButton('blank')}
        action={(item) =>
          item.owned ? (
            useButton(item)
          ) : (
            <Button
              asChild
              size="sm"
              variant="outline"
              className="border-input"
            >
              <Link
                to="/checkout"
                search={{ productId: item.id }}
                className="no-underline"
              >
                {m.website_template_get()}
              </Link>
            </Button>
          )
        }
      />

      <Dialog
        open={asking !== null}
        onOpenChange={(open) => {
          if (!open) setAsking(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {asking === 'blank'
                ? m.website_template_blank_title()
                : m.website_template_use_title({ name: asking?.name ?? '' })}
            </DialogTitle>
            <DialogDescription>
              {asking === 'blank'
                ? m.website_template_blank_use_body()
                : m.website_template_use_body()}
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm">{m.website_template_use_merge()}</p>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAsking(null)}
            >
              {m.common_cancel()}
            </Button>
            <Button
              type="button"
              disabled={busy}
              onClick={() => {
                if (!asking) return
                void addTemplate(
                  asking === 'blank' ? null : asking.id,
                  'branch',
                ).then((started) => {
                  if (started) setAsking(null)
                })
              }}
            >
              {busy ? (
                <LoaderCircle className="animate-spin" aria-hidden />
              ) : null}
              {m.website_template_use()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
