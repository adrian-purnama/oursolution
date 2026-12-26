import { Puzzle } from 'lucide-react'
import { toAbsoluteMediaUrl } from '#/lib/api'
import { cn } from '#/lib/utils'

/** A plugin's picture, or a puzzle piece when it has none. */
export default function PluginImage({
  imageUrl,
  className,
}: {
  imageUrl: string | null
  className?: string
}) {
  const image = toAbsoluteMediaUrl(imageUrl)
  return (
    <div
      className={cn(
        'flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--surface)]',
        className,
      )}
    >
      {image ? (
        // The name is always written beside it.
        <img src={image} alt="" className="size-full object-cover" />
      ) : (
        <Puzzle className="size-5 text-[var(--muted)]" aria-hidden />
      )}
    </div>
  )
}
