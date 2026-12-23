import { useDeferredValue, useState } from 'react'
import { ChevronDown, ListFilter, LoaderCircle, X } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Checkbox } from '#/components/ui/checkbox'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '#/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#/components/ui/popover'
import { TEMPLATE_CATEGORY_KINDS } from '#/lib/template'
import type { GalleryCategory, TemplateCategoryKind } from '#/lib/template'
import { m } from '#/paraglide/messages'

/** Few styles, so all are in sight; the many lines of business scroll. */
const GROUP_CLASSES: Record<TemplateCategoryKind, string> = {
  style:
    'border-b border-input p-2 [&_[cmdk-group-items]]:flex [&_[cmdk-group-items]]:flex-wrap [&_[cmdk-group-items]]:gap-1.5 [&_[cmdk-group-items]]:px-1 [&_[cmdk-group-items]]:pb-1',
  business:
    'p-2 [&_[cmdk-group-items]]:grid [&_[cmdk-group-items]]:max-h-56 [&_[cmdk-group-items]]:overflow-y-auto sm:[&_[cmdk-group-items]]:grid-cols-2',
}

/**
 * Search template categories, styles above lines of business, and tick
 * several; ticked ones show as chips.
 */
export default function CategoryPicker({
  id,
  categories,
  value,
  onChange,
  iconOnly = false,
  loading = false,
  texts,
}: {
  id?: string
  /** `note` is a quiet remark beside the name. */
  categories: (GalleryCategory & { note?: string })[]
  value: string[]
  onChange: (ids: string[]) => void
  /** Shows a filter icon; the button text is then only read aloud. */
  iconOnly?: boolean
  /** The categories are still on their way: a spinner takes their place. */
  loading?: boolean
  texts: {
    button: string
    search: string
    empty: string
    clear: string
    remove: (name: string) => string
    kinds: Record<TemplateCategoryKind, string>
  }
}) {
  const [open, setOpen] = useState(false)
  // A long list takes a moment to draw: open first, then fill it in.
  const drawn = useDeferredValue(open) || !open
  const groups = TEMPLATE_CATEGORY_KINDS.map((kind) => ({
    kind,
    items: categories.filter((category) => category.kind === kind),
  })).filter(({ items }) => items.length > 0)
  const ticked = categories.filter((category) => value.includes(category.id))

  function toggle(categoryId: string) {
    onChange(
      value.includes(categoryId)
        ? value.filter((item) => item !== categoryId)
        : [...value, categoryId],
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            aria-expanded={open}
            title={iconOnly ? texts.button : undefined}
            className="border-input bg-white font-normal"
          >
            {iconOnly ? (
              <>
                <ListFilter aria-hidden />
                <span className="sr-only">{texts.button}</span>
              </>
            ) : (
              texts.button
            )}
            {ticked.length > 0 ? (
              <span className="tabular-nums text-[var(--muted)]">
                {ticked.length}
              </span>
            ) : null}
            {iconOnly ? null : (
              <ChevronDown className="text-[var(--muted)]" aria-hidden />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[min(30rem,calc(100vw-2rem))] animate-none! border-input p-0 [&_[data-slot=command-input-wrapper]]:border-input"
        >
          <Command>
            <CommandInput placeholder={texts.search} />
            <CommandList className="max-h-none">
              {loading || !drawn ? (
                <div role="status" className="flex justify-center py-6">
                  <LoaderCircle
                    className="size-4 animate-spin text-[var(--muted)]"
                    aria-hidden
                  />
                  <span className="sr-only">{m.common_loading()}</span>
                </div>
              ) : (
                <>
                  <CommandEmpty>{texts.empty}</CommandEmpty>
                  <div>
                    {groups.map(({ kind, items }) => (
                      <CommandGroup
                        key={kind}
                        heading={texts.kinds[kind]}
                        className={GROUP_CLASSES[kind]}
                      >
                        {items.map((category) => (
                          <CommandItem
                            key={category.id}
                            value={category.id}
                            keywords={[category.name]}
                            aria-checked={value.includes(category.id)}
                            onSelect={() => toggle(category.id)}
                            className={
                              kind === 'style'
                                ? 'rounded-full border border-input px-3 py-1 aria-checked:border-primary aria-checked:bg-primary aria-checked:text-primary-foreground data-[selected=true]:aria-checked:bg-primary/90 data-[selected=true]:aria-checked:text-primary-foreground'
                                : undefined
                            }
                          >
                            {kind === 'business' ? (
                              <Checkbox
                                checked={value.includes(category.id)}
                                tabIndex={-1}
                                aria-hidden
                                className="pointer-events-none [&_svg]:text-primary-foreground!"
                              />
                            ) : null}
                            <span className="truncate">{category.name}</span>
                            {category.note ? (
                              <span className="ml-auto text-xs opacity-70">
                                {category.note}
                              </span>
                            ) : null}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    ))}
                  </div>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {ticked.map((category) => (
        <span
          key={category.id}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] py-0.5 pr-1 pl-2.5 text-xs"
        >
          {category.name}
          <button
            type="button"
            aria-label={texts.remove(category.name)}
            onClick={() => toggle(category.id)}
            className="rounded-full p-0.5 text-[var(--muted)] hover:bg-white hover:text-[var(--ink)]"
          >
            <X className="size-3" aria-hidden />
          </button>
        </span>
      ))}
      {ticked.length > 1 ? (
        <button
          type="button"
          onClick={() => onChange([])}
          className="text-xs text-[var(--muted)] underline-offset-4 hover:underline"
        >
          {texts.clear}
        </button>
      ) : null}
    </div>
  )
}
