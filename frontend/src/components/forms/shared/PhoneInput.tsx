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
import { Input } from '#/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#/components/ui/popover'
import { callingCodes, splitPhone } from '#/lib/phone'
import type { PhoneParts } from '#/lib/phone'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/**
 * A phone number in two parts: the country code, picked from a list, and
 * the number. One pasted or filled in with its code is split by itself.
 */
export default function PhoneInput({
  id,
  value,
  onChange,
}: {
  /** Of the number field, for its label. */
  id: string
  value: PhoneParts
  onChange: (value: PhoneParts) => void
}) {
  const [open, setOpen] = useState(false)
  const countries = useMemo(callingCodes, [])

  return (
    <div className="flex">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            aria-label={`${m.phone_country_code()}: +${value.code}`}
            className="gap-1 rounded-r-none border-r-0 border-input px-3 font-normal focus-visible:z-10"
          >
            +{value.code}
            <ChevronDown className="opacity-50" aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="border-input p-0">
          <Command>
            <CommandInput placeholder={m.phone_search_country()} />
            <CommandList>
              <CommandEmpty>{m.phone_no_country()}</CommandEmpty>
              <CommandGroup>
                {countries.map(({ country, code, name }) => (
                  <CommandItem
                    key={country}
                    value={country}
                    keywords={[name, `+${code}`]}
                    onSelect={() => {
                      onChange({ ...value, code })
                      setOpen(false)
                    }}
                  >
                    <span className="min-w-0 flex-1 truncate">{name}</span>
                    <span className="text-[var(--muted)]">+{code}</span>
                    <Check
                      className={cn(code !== value.code && 'opacity-0')}
                      aria-hidden
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      <Input
        id={id}
        type="tel"
        autoComplete="tel"
        required
        placeholder="812 3456 7890"
        value={value.number}
        className="rounded-l-none"
        onChange={(event) => {
          const number = event.target.value
          onChange(splitPhone(number) ?? { ...value, number })
        }}
      />
    </div>
  )
}
