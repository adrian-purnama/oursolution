import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { ExternalLink, ImageOff, LoaderCircle, Search } from 'lucide-react'
import CategoryPicker from '#/components/forms/shared/CategoryPicker'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { toAbsoluteMediaUrl } from '#/lib/api'
import { formatMoney } from '#/lib/billing'
import { fetchTemplateGallery, findTemplates, plainText } from '#/lib/template'
import type {
  GalleryCategory,
  GalleryTemplate,
  TemplateGalleryData,
} from '#/lib/template'
import { hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; gallery: TemplateGalleryData }

const NO_CATEGORIES: GalleryCategory[] = []

function priceText(template: GalleryTemplate): string {
  if (template.owned) return m.template_owned()
  if (template.price === 0) return m.template_free()
  return template.price === null
    ? ''
    : formatMoney(template.price, template.currency)
}

/**
 * Website templates to search by name or description and filter by category.
 * What can be done with one is the page's: choose it for a new website, or
 * use it on one that runs.
 */
export default function TemplateGallery({
  first,
  selectedId,
  ownedFirst = false,
  onlyId,
  action,
}: {
  /** A card before the templates, e.g. a blank site. Hidden while filtering. */
  first?: ReactNode
  selectedId?: string | null
  /** Lists what the customer already owns before the rest. */
  ownedFirst?: boolean
  /** Shows just this template, with nothing to search or filter. */
  onlyId?: string
  action: (template: GalleryTemplate) => ReactNode
}) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [query, setQuery] = useState('')
  const [categoryIds, setCategoryIds] = useState<string[]>([])

  const load = useCallback(async () => {
    setState({ status: 'loading' })
    try {
      const response = await fetchTemplateGallery()
      setState(
        response.success && response.data
          ? { status: 'ready', gallery: response.data }
          : { status: 'error' },
      )
    } catch {
      setState({ status: 'error' })
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const gallery = state.status === 'ready' ? state.gallery : null
  const all = gallery?.templates
  const categories = gallery?.categories ?? NO_CATEGORIES
  const found = useMemo(() => {
    if (onlyId) return (all ?? []).filter(({ id }) => id === onlyId)
    const ticked = categories.filter(({ id }) => categoryIds.includes(id))
    const matches = findTemplates(all ?? [], query, ticked)
    return ownedFirst && !query.trim()
      ? [...matches].sort((a, b) => Number(b.owned) - Number(a.owned))
      : matches
  }, [all, categories, query, categoryIds, ownedFirst, onlyId])

  if (state.status === 'error') {
    return (
      <div className="flex flex-col items-start gap-3 py-4">
        <p className={`text-sm ${hintClassName}`}>{m.template_load_failed()}</p>
        <Button type="button" variant="outline" onClick={() => void load()}>
          {m.common_retry()}
        </Button>
      </div>
    )
  }

  const loading = state.status === 'loading'
  const templates = all ?? []
  const filtering = query.trim() !== '' || categoryIds.length > 0
  const names = new Map(categories.map(({ id, name }) => [id, name]))

  return (
    <div className="space-y-4">
      {(loading || templates.length > 0) && !onlyId ? (
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 basis-56">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[var(--muted)]"
              aria-hidden
            />
            <Input
              type="search"
              value={query}
              aria-label={m.template_search()}
              placeholder={m.template_search()}
              onChange={(event) => setQuery(event.target.value)}
              className="bg-white pl-9"
            />
          </div>
          {loading || categories.length > 0 ? (
            <CategoryPicker
              iconOnly
              loading={loading}
              categories={categories}
              value={categoryIds}
              onChange={setCategoryIds}
              texts={{
                button: m.template_categories(),
                search: m.template_categories_search(),
                empty: m.template_categories_none(),
                clear: m.template_categories_clear(),
                remove: (name) => m.template_categories_remove({ name }),
                kinds: {
                  style: m.template_categories_style(),
                  business: m.template_categories_business(),
                },
              }}
            />
          ) : null}
        </div>
      ) : null}

      <p className="sr-only" role="status">
        {filtering && !loading ? m.template_found({ count: found.length }) : ''}
      </p>

      {loading ? (
        <p
          className={`flex items-center gap-2 py-8 text-sm ${hintClassName}`}
          role="status"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          {m.template_loading()}
        </p>
      ) : filtering && found.length === 0 ? (
        <div className="flex flex-col items-start gap-3 py-6">
          <p className={`text-sm ${hintClassName}`}>{m.template_no_match()}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setQuery('')
              setCategoryIds([])
            }}
          >
            {m.template_show_all()}
          </Button>
        </div>
      ) : (
        <div className="@container">
          <ul className="grid gap-4 sm:grid-cols-2 @3xl:grid-cols-3">
            {!filtering && first ? <li className="flex">{first}</li> : null}
            {found.map((template) => (
              <li key={template.id} className="flex">
                <TemplateCard
                  template={template}
                  categories={template.categoryIds.flatMap(
                    (id) => names.get(id) ?? [],
                  )}
                  selected={selectedId === template.id}
                  action={action(template)}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
      {!loading && templates.length === 0 ? (
        <p className={`text-sm ${hintClassName}`}>{m.template_none()}</p>
      ) : null}
    </div>
  )
}

/** The frame of one choice in the gallery. */
export function GalleryCard({
  selected,
  cover,
  children,
}: {
  selected: boolean
  cover: ReactNode
  children: ReactNode
}) {
  return (
    <article
      className={cn(
        'flex w-full min-w-0 flex-col overflow-hidden rounded-lg border bg-white',
        selected
          ? 'border-[var(--ink)] ring-1 ring-[var(--ink)]'
          : 'border-[var(--line)]',
      )}
    >
      <div className="flex aspect-16/10 items-center justify-center overflow-hidden border-b border-[var(--line)] bg-[var(--surface)]">
        {cover}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3.5">{children}</div>
    </article>
  )
}

function TemplateCard({
  template,
  categories,
  selected,
  action,
}: {
  template: GalleryTemplate
  categories: string[]
  selected: boolean
  action: ReactNode
}) {
  const cover = toAbsoluteMediaUrl(template.images[0]?.url ?? null)
  const text = plainText(template.description)
  return (
    <GalleryCard
      selected={selected}
      cover={
        cover ? (
          <img
            src={cover}
            alt=""
            loading="lazy"
            className="size-full object-cover object-top"
          />
        ) : (
          <ImageOff className="size-5 text-[var(--muted)]" aria-hidden />
        )
      }
    >
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="min-w-0 truncate text-sm font-medium">
          {template.name}
        </h3>
        <p className="shrink-0 text-sm tabular-nums">{priceText(template)}</p>
      </div>
      {text ? (
        <p className={`line-clamp-2 text-sm ${hintClassName}`}>{text}</p>
      ) : null}
      <p className={`text-xs ${hintClassName}`}>
        {[
          template.pageCount === 1
            ? m.template_page()
            : m.template_pages({ count: template.pageCount }),
          ...categories,
        ].join(' · ')}
      </p>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
        {action}
        {template.demoSlug ? (
          <Button asChild variant="ghost" size="sm">
            <a
              href={`/demo/${template.demoSlug}`}
              target="_blank"
              rel="noreferrer"
              className="no-underline"
              aria-label={m.template_demo_of({ name: template.name })}
            >
              {m.template_demo()}
              <ExternalLink aria-hidden />
            </a>
          </Button>
        ) : null}
      </div>
    </GalleryCard>
  )
}
