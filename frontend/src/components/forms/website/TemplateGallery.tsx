import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Check,
  ImageOff,
  LoaderCircle,
  PencilRuler,
  Search,
} from 'lucide-react'
import CategoryPicker from '#/components/forms/shared/CategoryPicker'
import ListPagination from '#/components/forms/shared/ListPagination'
import TemplateDemoLink from '#/components/forms/website/TemplateDemoLink'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { useAuth } from '#/context/authContext'
import { toAbsoluteMediaUrl } from '#/lib/api'
import { formatMoney } from '#/lib/billing'
import { paginate } from '#/lib/pagination'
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

/** Cards on a page: fills whole rows of two and of three. */
const PAGE_SIZE = 6

const OWNERSHIPS = ['all', 'owned', 'notOwned'] as const
type Ownership = (typeof OWNERSHIPS)[number]

const OWNERSHIP_LABELS: Record<Ownership, () => string> = {
  all: m.template_filter_all,
  owned: m.template_owned,
  notOwned: m.template_filter_not_owned,
}

/** What a template costs this customer, on its cover so it is seen first. */
function PriceBadge({ template }: { template: GalleryTemplate }) {
  if (!template.owned && template.price === null) return null
  const free = template.price === 0
  return (
    <p
      className={cn(
        'absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-sm font-semibold tabular-nums shadow-sm',
        template.owned
          ? 'border-primary bg-primary text-primary-foreground'
          : free
            ? 'border-emerald-700 bg-emerald-700 text-white'
            : 'border-[var(--line)] bg-white text-[var(--ink)]',
      )}
    >
      {template.owned ? (
        <>
          <Check className="size-3.5" aria-hidden />
          {m.template_owned()}
        </>
      ) : free ? (
        m.template_free()
      ) : (
        formatMoney(template.price ?? 0, template.currency)
      )}
    </p>
  )
}

/**
 * Website templates to search by name or description and filter by category
 * and by whether the customer owns them.
 * What can be done with one is the page's: choose it for a new website, or
 * use it on one that runs.
 */
export default function TemplateGallery({
  blankAction,
  selectedId,
  ownedFirst = false,
  onlyId,
  action,
  demoAction,
}: {
  /**
   * What can be done with a blank site. Its card comes before the templates,
   * even when there are none or they do not load; hidden while filtering.
   */
  blankAction?: ReactNode
  /** The chosen one; null is the blank site. */
  selectedId?: string | null
  /** Lists what the customer already owns before the rest. */
  ownedFirst?: boolean
  /** Shows just this template, with nothing to search or filter. */
  onlyId?: string
  action: (template: GalleryTemplate) => ReactNode
  /** What can be done with one while looking at its demo. */
  demoAction?: (template: GalleryTemplate) => ReactNode
}) {
  const { isAuthenticated } = useAuth()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [query, setQuery] = useState('')
  const [categoryIds, setCategoryIds] = useState<string[]>([])
  const [ownership, setOwnership] = useState<Ownership>('all')
  /** Null until they turn a page or filter: the one with their choice. */
  const [page, setPage] = useState<number | null>(null)
  const top = useRef<HTMLDivElement>(null)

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
    const kept = (all ?? []).filter(
      ({ owned }) => ownership === 'all' || owned === (ownership === 'owned'),
    )
    const matches = findTemplates(kept, query, ticked)
    return ownedFirst && !query.trim()
      ? [...matches].sort((a, b) => Number(b.owned) - Number(a.owned))
      : matches
  }, [all, categories, query, categoryIds, ownership, ownedFirst, onlyId])

  if (state.status === 'error') {
    return (
      <div className="space-y-4">
        {blankAction ? (
          <CardGrid>
            <BlankCard selected={selectedId === null} action={blankAction} />
          </CardGrid>
        ) : null}
        <div className="flex flex-col items-start gap-3 py-4">
          <p className={`text-sm ${hintClassName}`}>
            {m.template_load_failed()}
          </p>
          <Button type="button" variant="outline" onClick={() => void load()}>
            {m.common_retry()}
          </Button>
        </div>
      </div>
    )
  }

  const loading = state.status === 'loading'
  const templates = all ?? []
  const searching = query.trim() !== '' || categoryIds.length > 0
  const filtering = searching || ownership !== 'all'
  // The blank site is a card like the others: null.
  const cards = !filtering && blankAction ? [null, ...found] : found
  const chosenAt = cards.findIndex((card) => (card?.id ?? null) === selectedId)
  const shown = paginate(
    cards,
    page ?? Math.floor(Math.max(0, chosenAt) / PAGE_SIZE) + 1,
    PAGE_SIZE,
  )
  const names = new Map(categories.map(({ id, name }) => [id, name]))

  return (
    <div ref={top} className="scroll-mt-24 space-y-4">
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
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
              className="bg-white pl-9"
            />
          </div>
          {loading || categories.length > 0 ? (
            <CategoryPicker
              iconOnly
              loading={loading}
              categories={categories}
              value={categoryIds}
              onChange={(ids) => {
                setCategoryIds(ids)
                setPage(1)
              }}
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
          {/* Visitors own none. */}
          {isAuthenticated ? (
            <div
              role="group"
              aria-label={m.template_filter_aria()}
              className="flex basis-full flex-wrap gap-2"
            >
              {OWNERSHIPS.map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={ownership === key}
                  onClick={() => {
                    setOwnership(key)
                    setPage(1)
                  }}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 text-sm transition',
                    ownership === key
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--ink)]',
                  )}
                >
                  {OWNERSHIP_LABELS[key]()}
                </button>
              ))}
            </div>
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
          <p className={`text-sm ${hintClassName}`}>
            {searching || ownership === 'all'
              ? m.template_no_match()
              : ownership === 'owned'
                ? m.template_none_owned()
                : m.template_all_owned()}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setQuery('')
              setCategoryIds([])
              setOwnership('all')
            }}
          >
            {m.template_show_all()}
          </Button>
        </div>
      ) : (
        <CardGrid>
          {shown.pageItems.map((template) =>
            template ? (
              <TemplateCard
                key={template.id}
                template={template}
                categories={template.categoryIds.flatMap(
                  (id) => names.get(id) ?? [],
                )}
                selected={selectedId === template.id}
                action={action(template)}
                demoAction={demoAction?.(template)}
              />
            ) : (
              <BlankCard
                key="blank"
                selected={selectedId === null}
                action={blankAction}
              />
            ),
          )}
        </CardGrid>
      )}
      {!loading && shown.totalPages > 1 ? (
        <ListPagination
          page={shown.page}
          totalPages={shown.totalPages}
          totalItems={cards.length}
          pageSize={PAGE_SIZE}
          onPageChange={(next) => {
            setPage(next)
            top.current?.scrollIntoView({ block: 'start' })
          }}
        />
      ) : null}
      {!loading && templates.length === 0 && !blankAction ? (
        <p className={`text-sm ${hintClassName}`}>{m.template_none()}</p>
      ) : null}
    </div>
  )
}

function CardGrid({ children }: { children: ReactNode }) {
  return (
    <div className="@container">
      <ul className="grid gap-4 sm:grid-cols-2 @3xl:grid-cols-3">{children}</ul>
    </div>
  )
}

/** The frame of one choice in the gallery. */
function GalleryCard({
  selected,
  cover,
  badge,
  children,
}: {
  selected: boolean
  cover: ReactNode
  badge?: ReactNode
  children: ReactNode
}) {
  return (
    <li
      className={cn(
        'flex w-full min-w-0 flex-col overflow-hidden rounded-lg border bg-white',
        selected
          ? 'border-primary ring-1 ring-primary'
          : 'border-[var(--line)]',
      )}
    >
      <div className="relative flex aspect-16/10 items-center justify-center overflow-hidden border-b border-[var(--line)] bg-[var(--surface)]">
        {cover}
        {badge}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3.5">{children}</div>
    </li>
  )
}

/** The blank site, always there to choose. */
function BlankCard({
  selected,
  action,
}: {
  selected: boolean
  action: ReactNode
}) {
  return (
    <GalleryCard
      selected={selected}
      cover={<PencilRuler className="size-6 text-[var(--muted)]" aria-hidden />}
    >
      <h3 className="text-sm font-medium">{m.website_template_blank()}</h3>
      <p className={`text-sm ${hintClassName}`}>
        {m.website_template_blank_body()}
      </p>
      <div className="mt-auto pt-2">{action}</div>
    </GalleryCard>
  )
}

function TemplateCard({
  template,
  categories,
  selected,
  action,
  demoAction,
}: {
  template: GalleryTemplate
  categories: string[]
  selected: boolean
  action: ReactNode
  demoAction?: ReactNode
}) {
  const cover = toAbsoluteMediaUrl(template.images[0]?.url ?? null)
  const text = plainText(template.description)
  return (
    <GalleryCard
      selected={selected}
      badge={<PriceBadge template={template} />}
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
      <h3 className="truncate text-sm font-medium">{template.name}</h3>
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
          <TemplateDemoLink
            slug={template.demoSlug}
            name={template.name}
            action={demoAction}
          />
        ) : null}
      </div>
    </GalleryCard>
  )
}
