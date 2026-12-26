import { useMemo, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { Button } from '#/components/ui/button'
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
import { callingCodes } from '#/lib/phone'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/** A country, found by typing its name. */
export default function CountrySelect({
  id,
  value,
  onChange,
}: {
  /** Of the button, for its label. */
  id: string
  /** Two letters, e.g. "ID". */
  value: string
  onChange: (country: string) => void
}) {
  const [open, setOpen] = useState(false)
  const countries = useMemo(callingCodes, [])
  const name = countries.find(({ country }) => country === value)?.name ?? value

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className="w-full justify-between border-input bg-transparent px-3 font-normal"
        >
          <span className="min-w-0 truncate">{name}</span>
          <ChevronDown className="opacity-50" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) min-w-60 border-input p-0"
      >
        {/* Opens at the country chosen now. */}
        <Command defaultValue={value}>
          <CommandInput placeholder={m.phone_search_country()} />
          <CommandList className="max-h-60">
            <CommandEmpty>{m.phone_no_country()}</CommandEmpty>
            <CommandGroup>
              {countries.map((entry) => (
                <CommandItem
                  key={entry.country}
                  value={entry.country}
                  keywords={[entry.name]}
                  onSelect={() => {
                    onChange(entry.country)
                    setOpen(false)
                  }}
                >
                  <span className="min-w-0 flex-1 truncate">{entry.name}</span>
                  <Check
                    className={cn(entry.country !== value && 'opacity-0')}
                    aria-hidden
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
