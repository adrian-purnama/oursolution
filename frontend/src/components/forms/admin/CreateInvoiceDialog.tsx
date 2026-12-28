import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import toast from 'react-hot-toast'
import BillLines, { TotalDiscount } from '#/components/forms/admin/BillLines'
import { TotalsList } from '#/components/forms/billing/PricedTable'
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
import {
  MAX_DAYS,
  NO_DISCOUNT,
  billProblem,
  lineBodies,
  toDiscountBody,
  toWhole,
  totalsOf,
} from '#/lib/billDraft'
import type { BillDraft } from '#/lib/billDraft'
import type { Payment } from '#/lib/billing'
import type { Product } from '#/lib/product'
import { useWebsitesOf } from '#/lib/useWebsitesOf'

const EMPTY: BillDraft = { currency: 'IDR', lines: [], discount: NO_DISCOUNT }

/**
 * Admin: bill a user for custom work (software projects, setup fees) or for
 * store products at the store price or a price just for them. The user pays
 * it from their billing page; store products are granted once paid.
 */
export default function CreateInvoiceDialog({
  userId,
  open,
  onOpenChange,
  onCreated,
}: {
  userId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (payment: Payment) => void
}) {
  const [products, setProducts] = useState<Product[]>([])
  const [draft, setDraft] = useState<BillDraft>(EMPTY)
  const [dueDays, setDueDays] = useState('7')
  const [notify, setNotify] = useState(true)
  const [saving, setSaving] = useState(false)
  const websites = useWebsitesOf(open ? userId : null)

  useEffect(() => {
    if (!open) return
    setDraft(EMPTY)
    setDueDays('7')
    setNotify(true)
    const run = { cancelled: false }
    void (async () => {
      try {
        const res = await apiFetch<Product[]>('/admin/products')
        if (run.cancelled) return
        if (res.success && res.data) {
          setProducts(res.data.filter((product) => !product.deletedAt))
        } else {
          toast.error(res.message || 'Could not load products')
        }
      } catch {
        if (!run.cancelled) toast.error('Unable to reach the server')
      }
    })()
    return () => {
      run.cancelled = true
    }
  }, [open])

  const totals = totalsOf(draft)
  const patch = (next: Partial<BillDraft>) =>
    setDraft((current) => ({ ...current, ...next }))

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const days = toWhole(dueDays)
    const problem =
      billProblem(draft, products, websites) ??
      (!days || days > MAX_DAYS ? `Days to pay must be 1 to ${MAX_DAYS}` : null)
    if (problem) {
      toast.error(problem)
      return
    }

    setSaving(true)
    try {
      const res = await apiFetch<Payment>(`/admin/users/${userId}/payments`, {
        method: 'POST',
        body: JSON.stringify({
          lines: lineBodies(draft, products, websites, 'unitPriceIdr'),
          discount: toDiscountBody(draft.discount, draft.currency),
          dueDays: days,
          notify,
        }),
      })
      if (!res.success || !res.data) {
        toast.error(res.message || 'Could not make the invoice')
        return
      }
      toast.success(res.message || 'Invoice made')
      onCreated(res.data)
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <form
          className="min-w-0 space-y-5"
          onSubmit={(event) => void handleSubmit(event)}
        >
          <DialogHeader>
            <DialogTitle>New invoice</DialogTitle>
            <DialogDescription>
              Bill custom work or store products. Products are given once paid.
            </DialogDescription>
          </DialogHeader>

          <BillLines
            draft={draft}
            products={products}
            websites={websites}
            onChange={(lines) => patch({ lines })}
          />

          <div className="grid gap-5 border-t border-[var(--line)] pt-5 sm:grid-cols-2">
            <div className="order-last space-y-4 sm:order-none">
              <div className="space-y-1.5">
                <Label htmlFor="invoice-due">Days to pay</Label>
                <Input
                  id="invoice-due"
                  inputMode="numeric"
                  value={dueDays}
                  onChange={(event) => setDueDays(event.target.value)}
                />
                <p className="text-xs text-[var(--muted)]">
                  1 to {MAX_DAYS}. Unpaid after that, the invoice expires.
                </p>
              </div>
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={notify}
                  onChange={(event) => setNotify(event.target.checked)}
                />
                <span>
                  Email the invoice to the user
                  <span className="block text-xs text-[var(--muted)]">
                    With the PDF and a link to pay.
                  </span>
                </span>
              </label>
            </div>
            <div className="space-y-4">
              <TotalDiscount
                draft={draft}
                onChange={(discount) => patch({ discount })}
              />
              <TotalsList totals={totals} currency={draft.currency} />
              {draft.lines.length > 0 && totals.grandTotal === 0 ? (
                <p className="text-xs text-[var(--muted)]">
                  A free invoice is marked paid right away.
                </p>
              ) : null}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving || draft.lines.length === 0}>
              {saving ? 'Making…' : 'Make invoice'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
