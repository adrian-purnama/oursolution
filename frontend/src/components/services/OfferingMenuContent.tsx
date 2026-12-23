import { ArrowRight } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/**
 * An offering in the header menus: icon tile, name and one line. The link
 * around it needs the class "group/offering"; hovered or picked with the
 * keyboard, the tile fills and an arrow shows.
 */
export default function OfferingMenuContent({
  icon: Icon,
  title,
  hint,
}: {
  icon: LucideIcon
  title: string
  hint?: string
}) {
  return (
    <>
      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--surface)] transition-colors group-hover/offering:border-[var(--accent)] group-hover/offering:bg-[var(--accent)] group-data-[highlighted]/offering:border-[var(--accent)] group-data-[highlighted]/offering:bg-[var(--accent)]">
        <Icon
          className="size-4.5 text-[var(--accent)] transition-colors group-hover/offering:text-white group-data-[highlighted]/offering:text-white"
          aria-hidden
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-[var(--ink)]">
          {title}
        </span>
        {hint ? (
          <span className="block text-xs text-[var(--muted)]">{hint}</span>
        ) : null}
      </span>
      <ArrowRight
        className="size-4 shrink-0 text-[var(--accent)] opacity-0 transition-opacity group-hover/offering:opacity-100 group-data-[highlighted]/offering:opacity-100"
        aria-hidden
      />
    </>
  )
}
