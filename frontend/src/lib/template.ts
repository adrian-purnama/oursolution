import { apiFetch } from '#/lib/api'
import type { ApiResponse } from '#/lib/api'
import type { Currency } from '#/lib/billing'
import { withSlot } from '#/lib/deployment'
import type { Deployment } from '#/lib/deployment'
import type { ProductImage } from '#/lib/product'

/** Matches the server's MAX_TEMPLATE_FILE_BYTES. */
export const MAX_TEMPLATE_ZIP_BYTES = 50 * 1024 * 1024

/** How a template looks, or who it is for; in the order they are shown. */
export const TEMPLATE_CATEGORY_KINDS = ['style', 'business'] as const
export type TemplateCategoryKind = (typeof TEMPLATE_CATEGORY_KINDS)[number]

/** For admins; customers read theirs from the messages. */
export const TEMPLATE_CATEGORY_KIND_LABELS: Record<
  TemplateCategoryKind,
  string
> = {
  style: 'Style',
  business: 'Line of business',
}

/** A template category, for admins. */
export type TemplateCategory = {
  id: string
  name: string
  kind: TemplateCategoryKind
  /** Customers only see active ones. */
  isActive: boolean
  templateCount: number
}

/** A category as customers filter by it. */
export type GalleryCategory = Pick<TemplateCategory, 'id' | 'name' | 'kind'>

/** A website template as customers see it. */
export type GalleryTemplate = {
  id: string
  name: string
  /** Markdown. */
  description: string
  color: string
  /** The first is the cover. */
  images: ProductImage[]
  /** Its demo is /demo/<slug>; null when there is none. */
  demoSlug: string | null
  pageCount: number
  categoryIds: string[]
  currency: Currency
  /** 0 is free; null when it is no longer sold (its owners still see it). */
  price: number | null
  owned: boolean
}

export type TemplateGalleryData = {
  categories: GalleryCategory[]
  templates: GalleryTemplate[]
}

export function fetchTemplateGallery(): Promise<
  ApiResponse<TemplateGalleryData>
> {
  return apiFetch<TemplateGalleryData>('/products/templates')
}

/**
 * The template a new website starts with; null for a blank site. Changing it
 * cancels the unpaid invoices made for the old choice.
 */
export function setWebsiteTemplate(
  productId: string,
  slot: number,
  templateId: string | null,
): Promise<ApiResponse<Deployment & { cancelledInvoices: string[] }>> {
  return apiFetch<Deployment & { cancelledInvoices: string[] }>(
    withSlot(`/me/deployments/${productId}/template`, slot),
    { method: 'PUT', body: JSON.stringify({ templateId }) },
  )
}

/**
 * Puts an owned template on a running website: in a new branch, or on the
 * site itself while it is still empty. Null is a blank site, for a branch.
 */
export function addTemplateToWebsite(
  productId: string,
  slot: number,
  templateId: string | null,
  target: 'branch' | 'main',
): Promise<ApiResponse<Deployment>> {
  return apiFetch<Deployment>(
    withSlot(`/me/deployments/${productId}/template-uses`, slot),
    { method: 'POST', body: JSON.stringify({ templateId, target }) },
  )
}

/** Markdown without its marks, for a short text on a card. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(?:#{1,6}|[-*+>]|\d+\.)\s+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function wordsOf(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
}

/** Whether two texts differ by at most `max` typos (a swap counts as one). */
function isNear(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false
  let beforeLast: number[] = []
  let last = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1]
      let cost = Math.min(
        last[j] + 1,
        row[j - 1] + 1,
        last[j - 1] + (same ? 0 : 1),
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        cost = Math.min(cost, beforeLast[j - 2] + 1)
      }
      row.push(cost)
    }
    beforeLast = last
    last = row
  }
  return last[b.length] <= max
}

/** How well one typed word fits one word of the text; 0 is not at all. */
function wordScore(typed: string, word: string): number {
  if (word === typed) return 4
  if (word.startsWith(typed)) return 3
  if (typed.length >= 3 && word.includes(typed)) return 2
  // Short words are too alike for typos to mean anything.
  const typos = typed.length >= 7 ? 2 : typed.length >= 4 ? 1 : 0
  if (typos === 0) return 0
  return isNear(typed, word, typos) ||
    // Still typing: compare with the start of a longer word.
    (word.length > typed.length &&
      isNear(typed, word.slice(0, typed.length), typos))
    ? 1
    : 0
}

/**
 * The templates that fit a search, best first. Every typed word has to be in
 * the name or the description, give or take a typo; the name counts more.
 * With categories ticked, a template needs at least one of each kind that has
 * any: "Modern" and "Coffee Shop" finds modern coffee shops.
 */
export function findTemplates(
  templates: GalleryTemplate[],
  query: string,
  ticked: GalleryCategory[],
): GalleryTemplate[] {
  const wanted = TEMPLATE_CATEGORY_KINDS.map((kind) =>
    ticked.filter((category) => category.kind === kind).map(({ id }) => id),
  ).filter((ids) => ids.length > 0)
  const typed = wordsOf(query)
  return templates
    .filter((template) =>
      wanted.every((ids) =>
        template.categoryIds.some((id) => ids.includes(id)),
      ),
    )
    .map((template) => {
      const name = wordsOf(template.name)
      const description = wordsOf(plainText(template.description))
      const scores = typed.map((word) =>
        Math.max(
          0,
          ...name.map((item) => wordScore(word, item) * 3),
          ...description.map((item) => wordScore(word, item)),
        ),
      )
      return {
        template,
        fits: scores.every((score) => score > 0),
        score: scores.reduce((sum, score) => sum + score, 0),
      }
    })
    .filter((item) => item.fits)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.template)
}
