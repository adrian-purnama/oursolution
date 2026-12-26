import type { ReactNode } from 'react'
import { hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'

/** One of a few options side by side: a radio button drawn as a card. */
export default function ChoiceCard({
  group,
  checked,
  title,
  example,
  note,
  onPick,
}: {
  /** Shared by the choices, so the arrow keys move between them. */
  group: string
  checked: boolean
  title: ReactNode
  example?: string
  note?: string
  onPick: () => void
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50',
        checked
          ? 'border-primary bg-primary/5'
          : 'border-[var(--line)] bg-white hover:border-[var(--ink)]',
      )}
    >
      <input
        type="radio"
        name={group}
        checked={checked}
        onChange={onPick}
        className="sr-only"
      />
      <span
        className={cn(
          'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border bg-white',
          checked ? 'border-primary' : 'border-input',
        )}
        aria-hidden
      >
        {checked ? <span className="size-2.5 rounded-full bg-primary" /> : null}
      </span>
      <span className="min-w-0 space-y-1">
        <span className="block font-medium">{title}</span>
        {example ? (
          <span className="block text-sm break-all">{example}</span>
        ) : null}
        {note ? (
          <span className={`block text-sm tabular-nums ${hintClassName}`}>
            {note}
          </span>
        ) : null}
      </span>
    </label>
  )
}
