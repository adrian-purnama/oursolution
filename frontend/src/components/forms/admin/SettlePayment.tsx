import { useState } from 'react'
import type { FormEvent } from 'react'
import { LoaderCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { Label } from '#/components/ui/label'
import { Textarea } from '#/components/ui/textarea'
import { apiFetch } from '#/lib/api'
import { formatDateTime, formatMoney } from '#/lib/billing'
import type { Payment, SettlementKind } from '#/lib/billing'

const TEXTS: Record<
  SettlementKind,
  { action: string; copy: string; placeholder: string }
> = {
  paid: {
    action: 'Mark as paid',
    copy: 'For money you got another way. The customer gets what they ordered now and can no longer pay online.',
    placeholder: 'e.g. Bank transfer to our BCA account, 27 December',
  },
  waived: {
    action: 'Waive',
    copy: 'For free: the customer gets what they ordered now and pays nothing.',
    placeholder: 'e.g. Partner, first month free',
  },
}

/** Admin: close an unpaid invoice by hand, saying why. */
export function SettleButtons({
  payment,
  onSettled,
}: {
  payment: Payment
  onSettled: (payment: Payment) => void
}) {
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<SettlementKind>('paid')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const text = TEXTS[kind]

  function ask(next: SettlementKind) {
    setKind(next)
    setReason('')
    setOpen(true)
  }

  async function settle(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    try {
      const res = await apiFetch<Payment>(
        `/admin/payments/${payment.id}/settle`,
        {
          method: 'POST',
          body: JSON.stringify({ kind, reason: reason.trim() }),
        },
      )
      if (!res.success || !res.data) {
        toast.error(res.message || 'Could not update the invoice')
        return
      }
      toast.success(res.message)
      setOpen(false)
      onSettled(res.data)
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => ask('paid')}>
          {TEXTS.paid.action}
        </Button>
        <Button type="button" variant="ghost" onClick={() => ask('waived')}>
          {TEXTS.waived.action}
        </Button>
      </div>

      <Dialog open={open} onOpenChange={(next) => !saving && setOpen(next)}>
        <DialogContent>
          <form onSubmit={(event) => void settle(event)} className="space-y-4">
            <DialogHeader>
              <DialogTitle>
                {text.action}: {payment.invoiceNumber},{' '}
                {formatMoney(payment.amount, payment.currency)}
              </DialogTitle>
              <DialogDescription>
                {text.copy} This cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="settle-reason">Reason</Label>
              <Textarea
                id="settle-reason"
                value={reason}
                maxLength={500}
                rows={3}
                required
                placeholder={text.placeholder}
                onChange={(event) => setReason(event.target.value)}
              />
              <p className="text-xs text-[var(--muted)]">
                Saved with your email and the time. Only admins see it.
              </p>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving || !reason.trim()}>
                {saving ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : null}
                {text.action}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

/** Admin: who closed an invoice by hand, when and why. */
export function SettlementNote({
  settlement,
}: {
  settlement: NonNullable<Payment['settlement']>
}) {
  return (
    <div className="rounded-lg bg-[var(--surface)] px-4 py-3 text-sm">
      <p className="text-[var(--muted)]">
        {settlement.kind === 'waived' ? 'Waived' : 'Marked as paid'} by{' '}
        {settlement.by ?? 'an admin'}, {formatDateTime(settlement.at)}
      </p>
      {settlement.reason ? (
        <p className="mt-0.5 break-words whitespace-pre-line">
          {settlement.reason}
        </p>
      ) : null}
    </div>
  )
}
