import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import toast from 'react-hot-toast'
import { LoaderCircle, Pencil, RefreshCw, Trash2 } from 'lucide-react'
import ListPagination from '#/components/forms/shared/ListPagination'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { apiFetch } from '#/lib/api'
import { formatIdr } from '#/lib/billing'
import { DOMAINS_PATH, formatDay, withMarkup } from '#/lib/domain'
import type { DomainPrice, DomainPriceList, DomainSettings } from '#/lib/domain'
import { cardClassName, hintClassName } from '#/lib/ui-classes'
import { useDebouncedValue } from '#/lib/useDebouncedValue'

const PAGE_SIZE = 20
const PRICES_PATH = `${DOMAINS_PATH}/prices`

/** The markup and which endings are sold. */
function SettingsCard({
  settings,
  example,
  onSaved,
}: {
  settings: DomainSettings
  /** A saved price to show the markup on. */
  example: DomainPrice | undefined
  onSaved: (next: DomainSettings) => void
}) {
  const [markup, setMarkup] = useState(
    settings.markupPercent === null ? '' : String(settings.markupPercent),
  )
  const [endings, setEndings] = useState(settings.endings.join(', '))
  const [busy, setBusy] = useState(false)

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    try {
      const response = await apiFetch<DomainSettings>(
        `${DOMAINS_PATH}/settings`,
        {
          method: 'PUT',
          body: JSON.stringify({
            markupPercent: markup === '' ? null : Number(markup),
            endings: endings.split(/[\s,]+/).filter(Boolean),
          }),
        },
      )
      if (!response.success || !response.data) {
        toast.error(response.message || 'Could not save')
        return
      }
      setEndings(response.data.endings.join(', '))
      onSaved(response.data)
      toast.success('Saved')
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setBusy(false)
    }
  }

  const cost = example?.costIdr ?? null

  return (
    <form
      onSubmit={(event) => void handleSave(event)}
      className={`${cardClassName} space-y-4 p-4`}
    >
      {settings.selling ? null : (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {settings.markupPercent === null
            ? 'Domains are not for sale yet. Set a markup to start selling.'
            : 'Domains are not for sale: the server has no HOSTINGER_API_KEY.'}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <div className="space-y-1.5">
          <Label htmlFor="domain-markup">Markup (%)</Label>
          <Input
            id="domain-markup"
            inputMode="numeric"
            placeholder="Not set"
            value={markup}
            onChange={(event) =>
              setMarkup(event.target.value.replace(/\D/g, '').slice(0, 3))
            }
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="domain-endings">Endings we sell</Label>
          <Input
            id="domain-endings"
            value={endings}
            onChange={(event) => setEndings(event.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
      </div>
      <p className={`text-xs ${hintClassName}`}>
        Added to Hostinger&apos;s yearly price, never its first-year offer, and
        rounded up to the nearest Rp 1.000.
        {example && cost !== null && markup !== ''
          ? ` ${example.name}: ${formatIdr(cost)} becomes ${formatIdr(withMarkup(cost, Number(markup)))}.`
          : ''}
      </p>
      <Button type="submit" disabled={busy}>
        Save
      </Button>
    </form>
  )
}

/** Why a saved name is not for sale, or null. */
function blockedText(price: DomainPrice): string | null {
  if (price.needsDocuments) return 'Needs documents, not sold'
  if (price.premium) return 'Premium name, not sold'
  return price.available ? null : 'Taken'
}

/** Admin: what domains sell for, and the prices saved for 30 days. */
export default function DomainPricesForm() {
  const [settings, setSettings] = useState<DomainSettings | null>(null)
  const [list, setList] = useState<DomainPriceList | null>(null)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  const search = useDebouncedValue(query.trim(), 300)
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState<DomainPrice | null>(null)
  const [manual, setManual] = useState('')
  const latest = useRef(0)

  async function load() {
    const request = ++latest.current
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(PAGE_SIZE),
    })
    if (search) params.set('search', search)
    try {
      const [saved, prices] = await Promise.all([
        apiFetch<DomainSettings>(`${DOMAINS_PATH}/settings`),
        apiFetch<DomainPriceList>(`${PRICES_PATH}?${params}`),
      ])
      if (request !== latest.current) return
      setFailed(!saved.data || !prices.data)
      if (saved.data) setSettings(saved.data)
      if (prices.data) setList(prices.data)
    } catch {
      if (request === latest.current) setFailed(true)
    }
  }

  useEffect(() => {
    void load()
  }, [search, page])

  async function send(path: string, options: RequestInit): Promise<boolean> {
    setBusy(true)
    try {
      const response = await apiFetch(`${PRICES_PATH}${path}`, options)
      if (!response.success) {
        toast.error(response.message || 'That did not work')
        return false
      }
      await load()
      return true
    } catch {
      toast.error('Unable to reach the server')
      return false
    } finally {
      setBusy(false)
    }
  }

  async function savePrice(manualPriceIdr: number | null) {
    if (!editing) return
    const saved = await send(`/${editing.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ manualPriceIdr }),
    })
    if (saved) setEditing(null)
  }

  if (failed) {
    return (
      <div className={`${cardClassName} px-4 py-8 text-center`}>
        <p className={`mb-3 ${hintClassName}`}>Prices could not be loaded.</p>
        <Button type="button" variant="outline" onClick={() => void load()}>
          Retry
        </Button>
      </div>
    )
  }

  if (!settings || !list) {
    return (
      <p className={`flex items-center gap-2 py-4 text-sm ${hintClassName}`}>
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        Loading prices…
      </p>
    )
  }

  return (
    <div className="space-y-8">
      <SettingsCard
        settings={settings}
        example={list.items.find(({ costIdr }) => costIdr !== null)}
        onSaved={(next) => {
          setSettings(next)
          void load()
        }}
      />

      <section className="space-y-4">
        <div>
          <h2 className="text-sm font-medium">Saved domains</h2>
          <p className={`text-sm ${hintClassName}`}>
            Every name customers search is saved with its price for 30 days. A
            price you set yourself stays until you remove it.
          </p>
        </div>

        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            if (query.trim()) {
              void send('', {
                method: 'POST',
                body: JSON.stringify({ name: query.trim() }),
              })
            }
          }}
        >
          <Input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(1)
            }}
            placeholder="Search saved, or check a new name…"
            aria-label="Search or check a domain"
            autoComplete="off"
            spellCheck={false}
          />
          <Button
            type="submit"
            variant="outline"
            disabled={busy || !query.trim()}
          >
            {busy ? (
              <LoaderCircle className="animate-spin" aria-hidden />
            ) : null}
            Check price
          </Button>
        </form>

        {list.total === 0 ? (
          <p
            className={`rounded-xl border border-dashed border-[var(--line)] px-6 py-10 text-center text-sm ${hintClassName}`}
          >
            {search
              ? 'Not saved yet. Press Check price to look it up.'
              : 'No saved domains yet.'}
          </p>
        ) : (
          <ul
            className={`${cardClassName} divide-y divide-[var(--line)] overflow-hidden`}
          >
            {list.items.map((price) => {
              const blocked = blockedText(price)
              return (
                <li
                  key={price.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
                >
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="text-sm font-medium break-all">
                      {price.name}
                    </p>
                    <p className={`text-xs tabular-nums ${hintClassName}`}>
                      {[
                        blocked,
                        price.costIdr === null
                          ? 'No price from Hostinger'
                          : `Costs ${formatIdr(price.costIdr)} a year`,
                        `Saved until ${formatDay(price.freshUntil)}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <p className="text-sm tabular-nums">
                    {price.priceIdr === null ? '—' : formatIdr(price.priceIdr)}
                    {price.manualPriceIdr === null ? null : (
                      <span className={`ml-1.5 text-xs ${hintClassName}`}>
                        set by hand
                      </span>
                    )}
                  </p>
                  <div className="flex">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Change the price of ${price.name}`}
                      onClick={() => {
                        setEditing(price)
                        setManual(String(price.priceIdr ?? ''))
                      }}
                    >
                      <Pencil aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={busy}
                      aria-label={`Ask Hostinger about ${price.name} again`}
                      onClick={() =>
                        void send(`/${price.id}/refresh`, { method: 'POST' })
                      }
                    >
                      <RefreshCw aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={busy}
                      aria-label={`Forget ${price.name}`}
                      onClick={() =>
                        void send(`/${price.id}`, { method: 'DELETE' })
                      }
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        <ListPagination
          page={list.page}
          pageSize={list.pageSize}
          totalItems={list.total}
          totalPages={Math.max(1, Math.ceil(list.total / list.pageSize))}
          onPageChange={setPage}
        />
      </section>

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="break-all">
              Price of {editing?.name}
            </DialogTitle>
            <DialogDescription>
              What a customer pays for a year, new or renewed.
              {editing?.costIdr
                ? ` It costs us ${formatIdr(editing.costIdr)}.`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              void savePrice(Number(manual))
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="domain-price">Price (Rp)</Label>
              <Input
                id="domain-price"
                inputMode="numeric"
                required
                value={manual}
                onChange={(event) =>
                  setManual(event.target.value.replace(/\D/g, ''))
                }
              />
              {editing?.costIdr && Number(manual) < editing.costIdr ? (
                <p className="text-xs text-amber-800">
                  This is less than it costs us.
                </p>
              ) : null}
            </div>
            <DialogFooter>
              {editing?.manualPriceIdr !== null ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void savePrice(null)}
                >
                  Use the markup again
                </Button>
              ) : null}
              <Button type="submit" disabled={busy}>
                Save price
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
