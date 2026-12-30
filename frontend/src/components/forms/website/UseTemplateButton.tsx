import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { fetchTemplateGallery } from '#/lib/template'
import type { GalleryTemplate } from '#/lib/template'
import { m } from '#/paraglide/messages'

/** Starts a new website with this template already chosen. */
export default function UseTemplateButton({
  id,
  name,
}: {
  id: string
  name: string
}) {
  return (
    <Button
      asChild
      size="sm"
      className="bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
    >
      <Link
        to="/websites/new"
        search={{ template: id }}
        className="no-underline"
        aria-label={m.shop_template_use_name({ name })}
      >
        {m.shop_template_use()}
      </Link>
    </Button>
  )
}

/**
 * The same for a demo opened by its link. Nothing until the template is
 * known to be sold where the visitor is, or theirs already.
 */
export function UseDemoTemplate({ slug }: { slug: string }) {
  const [template, setTemplate] = useState<GalleryTemplate | null>(null)

  useEffect(() => {
    let left = false
    void fetchTemplateGallery()
      .then((response) => {
        if (left) return
        setTemplate(
          response.data?.templates.find(({ demoSlug }) => demoSlug === slug) ??
            null,
        )
      })
      // The demo itself still works.
      .catch(() => undefined)
    return () => {
      left = true
    }
  }, [slug])

  return template ? (
    <UseTemplateButton id={template.id} name={template.name} />
  ) : null
}
