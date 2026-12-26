import CountrySelect from '#/components/forms/shared/CountrySelect'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import type { PostalAddress } from '#/lib/address'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

const FIELDS = [
  {
    key: 'address',
    label: () => m.domain_owner_address(),
    autoComplete: 'street-address',
    max: 200,
  },
  {
    key: 'city',
    label: () => m.domain_owner_city(),
    autoComplete: 'address-level2',
    max: 100,
  },
  {
    key: 'province',
    label: () => m.domain_owner_province(),
    autoComplete: 'address-level1',
    max: 100,
  },
  {
    key: 'postalCode',
    label: () => m.domain_owner_postal(),
    autoComplete: 'postal-code',
    max: 12,
  },
] as const

/** A postal address, two fields to a row when there is room. */
export default function AddressFields({
  idPrefix,
  value,
  required,
  onChange,
}: {
  idPrefix: string
  value: PostalAddress
  required: boolean
  onChange: (value: PostalAddress) => void
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {FIELDS.map(({ key, label, autoComplete, max }) => (
        <div
          key={key}
          className={cn('space-y-1.5', key === 'address' && 'sm:col-span-2')}
        >
          <Label htmlFor={`${idPrefix}-${key}`}>{label()}</Label>
          <Input
            id={`${idPrefix}-${key}`}
            required={required}
            maxLength={max}
            autoComplete={autoComplete}
            value={value[key]}
            onChange={(event) =>
              onChange({ ...value, [key]: event.target.value })
            }
          />
        </div>
      ))}
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-country`}>
          {m.domain_owner_country()}
        </Label>
        <CountrySelect
          id={`${idPrefix}-country`}
          value={value.country}
          onChange={(country) => onChange({ ...value, country })}
        />
      </div>
    </div>
  )
}
