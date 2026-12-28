import { useState } from 'react'
import { PackagePlus, PencilLine, Trash2 } from 'lucide-react'
import Chips from '#/components/forms/admin/Chips'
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
import { Label } from '#/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { Textarea } from '#/components/ui/textarea'
import {
  MAX_LINES,
  NO_DISCOUNT,
  cleanAmount,
  customDraft,
  discountProblem,
  grossOf,
  groupedAmount,
  maxQuantity,
  netOf,
  storePriceIn,
  storePriceOf,
  subtotalOf,
  toAmount,
  typedAmount,
  websiteOf,
} from '#/lib/billDraft'
import type {
  BillDraft,
  DiscountInput,
  LineDraft,
  WebsitesOf,
} from '#/lib/billDraft'
import { formatMoney } from '#/lib/billing'
import type { Currency } from '#/lib/billing'
import type { DeploymentSite } from '#/lib/deployment'
import {
  PRODUCT_KIND_LABELS,
  formatDays,
  isWebsiteProduct,
  variantOptionsOf,
} from '#/lib/product'
import type { Product } from '#/lib/product'
import { cn } from '#/lib/utils'

const QUICK_PERCENTS = [5, 10, 15, 20]

/** The items an admin bills: the same on a quotation and an invoice. */
export default function BillLines({
  draft,
  products,
  websites,
  onChange,
}: {
  draft: BillDraft
  products: Product[]
  /** The websites of whoever pays; null while not loaded. */
  websites: WebsitesOf | null
  onChange: (lines: LineDraft[]) => void
}) {
  const { lines, currency } = draft
  const isFull = lines.length >= MAX_LINES
  const websiteIds = new Set(
    products.filter(isWebsiteProduct).map(({ id }) => id),
  )

  return (
    <div className="space-y-3">
      {lines.length > 0 ? (
        <ol className="space-y-3">
          {lines.map((line, index) => {
            const sites = line.productId
              ? (websites?.[line.productId] ?? [])
              : []
            return (
              <LineEditor
                key={line.key}
                line={line}
                index={index}
                currency={currency}
                storePrice={storePriceOf(products, line, currency)}
                website={
                  sites.length > 0
                    ? {
                        chosen: websiteOf(line, products, websites ?? {}),
                        sites,
                      }
                    : null
                }
                onChange={(next) =>
                  onChange(
                    lines.map((other) =>
                      other.key === line.key ? { ...other, ...next } : other,
                    ),
                  )
                }
                onRemove={() =>
                  onChange(lines.filter(({ key }) => key !== line.key))
                }
              />
            )
          })}
        </ol>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <ProductPicker
          products={products}
          currency={currency}
          used={
            new Set(
              lines.flatMap(({ productId }) =>
                productId && !websiteIds.has(productId) ? [productId] : [],
              ),
            )
          }
          disabled={isFull}
          onPick={(line) => onChange([...lines, line])}
        />
        <Button
          type="button"
          variant="outline"
          disabled={isFull}
          onClick={() => onChange([...lines, customDraft()])}
        >
          <PencilLine className="size-4" aria-hidden />
          Add custom work
        </Button>
      </div>
    </div>
  )
}

/** Something off the total, with the usual percentages one click away. */
export function TotalDiscount({
  draft,
  onChange,
}: {
  draft: BillDraft
  onChange: (discount: DiscountInput) => void
}) {
  const { discount, currency } = draft
  const percent = discount.kind === 'percent' ? discount.value : ''
  return (
    <div className="space-y-2">
      <DiscountField
        id="bill-discount"
        label="Discount on the total"
        value={discount}
        currency={currency}
        gross={subtotalOf(draft)}
        onChange={onChange}
      />
      <Chips
        label="Quick discounts"
        options={QUICK_PERCENTS.map((n) => ({
          key: String(n),
          label: `${n}%`,
        }))}
        value={percent}
        // The one in use again takes it off.
        onPick={(value) =>
          onChange(percent === value ? NO_DISCOUNT : { kind: 'percent', value })
        }
      />
    </div>
  )
}

/** Search the store and add a product; each variant is its own choice. */
function ProductPicker({
  products,
  currency,
  used,
  disabled,
  onPick,
}: {
  products: Product[]
  currency: Currency
  /** Products already on it: each can be on it once, but for websites. */
  used: Set<string>
  disabled: boolean
  onPick: (line: LineDraft) => void
}) {
  const [open, setOpen] = useState(false)
  const choices = products
    .filter((product) => !used.has(product.id))
    .flatMap((product) =>
      variantOptionsOf(product).map((variant) => ({
        product,
        variant,
        price: storePriceIn(variant, currency),
        name:
          product.variants.length > 0
            ? `${product.name} (${variant.name})`
            : product.name,
      })),
    )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" disabled={disabled}>
          <PackagePlus className="size-4" aria-hidden />
          Add product
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(24rem,90vw)] p-0">
        <Command>
          <CommandInput placeholder="Search products…" />
          <CommandList>
            <CommandEmpty>No product matches.</CommandEmpty>
            <CommandGroup>
              {choices.map(({ product, variant, price, name }) => (
                <CommandItem
                  key={`${product.id}:${variant.id}`}
                  value={`${product.id}:${variant.id}`}
                  keywords={[name]}
                  onSelect={() => {
                    const isSubscription = product.kind === 'subscription'
                    onPick({
                      ...customDraft(),
                      kind: product.kind,
                      productId: product.id,
                      variantId: isSubscription ? variant.id : null,
                      name,
                      price: price === null ? '' : typedAmount(price, currency),
                      durationDays: isSubscription
                        ? variant.durationDays
                        : null,
                    })
                    setOpen(false)
                  }}
                >
                  <span className="min-w-0 flex-1 truncate">{name}</span>
                  <span className="text-xs text-[var(--muted)] tabular-nums">
                    {price === null
                      ? 'No dollar price'
                      : formatMoney(price, currency)}
                    {variant.durationDays
                      ? ` / ${formatDays(variant.durationDays)}`
                      : ''}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

const DISCOUNT_KINDS = ['percent', 'amount'] as const

/** "%", "Rp" or "$": what a discount is in. */
function unitOf(kind: DiscountInput['kind'], currency: Currency) {
  if (kind === 'percent') return { label: '%', name: 'Percent' }
  return currency === 'USD'
    ? { label: '$', name: 'Dollars' }
    : { label: 'Rp', name: 'Rupiah' }
}

/** One number, as a percentage or an amount. */
function DiscountField({
  id,
  label,
  value,
  currency,
  gross,
  onChange,
}: {
  id: string
  label: string
  currency: Currency
  value: DiscountInput
  /** What it is off. */
  gross: number
  onChange: (value: DiscountInput) => void
}) {
  const problem = discountProblem(gross, value, currency)
  // A percentage is a whole number, like rupiah.
  const typedIn = value.kind === 'percent' ? 'IDR' : currency
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex">
        <Input
          id={id}
          inputMode={typedIn === 'USD' ? 'decimal' : 'numeric'}
          autoComplete="off"
          placeholder="0"
          className="rounded-r-none tabular-nums focus-visible:z-10"
          aria-invalid={problem !== null}
          aria-describedby={problem ? `${id}-problem` : undefined}
          value={groupedAmount(value.value, typedIn)}
          onChange={(event) =>
            onChange({
              ...value,
              value: cleanAmount(event.target.value, typedIn),
            })
          }
        />
        <div
          role="group"
          aria-label="Discount in"
          className="flex shrink-0 overflow-hidden rounded-r-md border border-l-0 border-input"
        >
          {DISCOUNT_KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              aria-pressed={value.kind === kind}
              aria-label={unitOf(kind, currency).name}
              // 10% and Rp 10 have nothing in common: start again.
              onClick={() =>
                value.kind === kind ? undefined : onChange({ kind, value: '' })
              }
              className={cn(
                'w-9 text-xs font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                value.kind === kind
                  ? 'bg-[var(--ink)] text-white'
                  : 'bg-white text-[var(--muted)] hover:text-[var(--ink)]',
              )}
            >
              {unitOf(kind, currency).label}
            </button>
          ))}
        </div>
      </div>
      {problem ? (
        <p id={`${id}-problem`} className="text-xs text-red-600">
          {problem}
        </p>
      ) : null}
    </div>
  )
}

function LineEditor({
  line,
  index,
  currency,
  storePrice,
  website,
  onChange,
  onRemove,
}: {
  line: LineDraft
  index: number
  currency: Currency
  /** Today's price in the store; null for custom work, or without one. */
  storePrice: number | null
  /** For a website of a user who has some: which one. */
  website: { chosen: LineDraft['slot']; sites: DeploymentSite[] } | null
  onChange: (patch: Partial<LineDraft>) => void
  onRemove: () => void
}) {
  const id = `bill-line-${line.key}`
  const gross = grossOf(line, currency)
  const net = netOf(line, currency)
  const isCustom = line.kind === 'custom'
  const [detailed, setDetailed] = useState(line.description !== '')

  return (
    <li className="@container rounded-xl border border-[var(--line)] bg-white p-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          {isCustom ? (
            <Input
              id={`${id}-name`}
              aria-label={`Name of line ${index + 1}`}
              value={line.name}
              maxLength={120}
              placeholder="What it is, e.g. Company website"
              onChange={(event) => onChange({ name: event.target.value })}
            />
          ) : (
            <>
              <p className="truncate font-medium">{line.name}</p>
              <p className="text-xs text-[var(--muted)]">
                {PRODUCT_KIND_LABELS[line.kind as Product['kind']]}
                {line.durationDays
                  ? ` · ${formatDays(line.durationDays)} per period`
                  : ''}
              </p>
            </>
          )}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Remove line ${index + 1}`}
          onClick={onRemove}
        >
          <Trash2 className="size-4" aria-hidden />
        </Button>
      </div>

      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_4.5rem] items-start gap-3 @md:grid-cols-[minmax(0,1fr)_4.5rem_minmax(0,1fr)]">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-price`}>
            Price ({currency === 'USD' ? '$' : 'Rp'})
          </Label>
          <Input
            id={`${id}-price`}
            inputMode={currency === 'USD' ? 'decimal' : 'numeric'}
            autoComplete="off"
            placeholder="0"
            className="tabular-nums"
            value={groupedAmount(line.price, currency)}
            onChange={(event) =>
              onChange({ price: cleanAmount(event.target.value, currency) })
            }
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-quantity`}>Qty</Label>
          <Input
            id={`${id}-quantity`}
            inputMode="numeric"
            autoComplete="off"
            className="tabular-nums"
            disabled={maxQuantity(line) === 1}
            value={line.quantity}
            onChange={(event) =>
              onChange({ quantity: event.target.value.replace(/\D/g, '') })
            }
          />
        </div>
        <div className="col-span-2 @md:col-span-1">
          <DiscountField
            id={`${id}-discount`}
            label="Discount"
            value={line.discount}
            currency={currency}
            gross={gross}
            onChange={(discount) => onChange({ discount })}
          />
        </div>
      </div>

      {website ? (
        <div className="mt-3 space-y-1.5">
          <Label htmlFor={`${id}-website`}>Website</Label>
          <Select
            value={website.chosen === null ? '' : String(website.chosen)}
            onValueChange={(value) =>
              onChange({ slot: value === 'new' ? 'new' : Number(value) })
            }
          >
            <SelectTrigger id={`${id}-website`} className="w-full">
              <SelectValue placeholder="Choose which website" />
            </SelectTrigger>
            <SelectContent>
              {website.sites.map((site) => (
                <SelectItem key={site.slot} value={String(site.slot)}>
                  {site.customDomain ?? site.address}
                  {site.draft ? ' (not turned on yet)' : ''}
                </SelectItem>
              ))}
              <SelectItem value="new">A new website</SelectItem>
            </SelectContent>
          </Select>
        </div>
      ) : null}

      {detailed ? (
        <Textarea
          aria-label={`Details of line ${index + 1}`}
          className="mt-3"
          rows={2}
          maxLength={1000}
          value={line.description}
          placeholder="What it covers"
          onChange={(event) => onChange({ description: event.target.value })}
        />
      ) : null}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className={'flex flex-wrap gap-x-3 text-xs text-[var(--muted)]'}>
          {detailed ? null : (
            <button
              type="button"
              className="cursor-pointer underline-offset-4 hover:underline"
              onClick={() => setDetailed(true)}
            >
              Add details
            </button>
          )}
          {storePrice !== null &&
          toAmount(line.price, currency) !== storePrice ? (
            <button
              type="button"
              className="cursor-pointer underline-offset-4 hover:underline"
              onClick={() =>
                onChange({ price: typedAmount(storePrice, currency) })
              }
            >
              Use store price ({formatMoney(storePrice, currency)})
            </button>
          ) : null}
        </span>
        <span className="ml-auto tabular-nums">
          {net < gross ? (
            <span className="mr-2 text-[var(--muted)] line-through">
              {formatMoney(gross, currency)}
            </span>
          ) : null}
          <span className="font-medium">{formatMoney(net, currency)}</span>
        </span>
      </div>
    </li>
  )
}
