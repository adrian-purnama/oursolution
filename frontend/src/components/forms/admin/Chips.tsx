import { cn } from '#/lib/utils'

/** A row of quick choices; the one in use is dark. */
export default function Chips({
  label,
  options,
  value,
  onPick,
}: {
  label: string
  options: { key: string; label: string }[]
  value: string
  onPick: (key: string) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <button
          key={option.key}
          type="button"
          aria-pressed={value === option.key}
          onClick={() => onPick(option.key)}
          className={cn(
            'cursor-pointer rounded-full border px-2.5 py-1 text-xs transition',
            value === option.key
              ? 'border-[var(--ink)] bg-[var(--ink)] text-white'
              : 'border-[var(--line)] bg-white hover:border-[var(--ink)]/40',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
