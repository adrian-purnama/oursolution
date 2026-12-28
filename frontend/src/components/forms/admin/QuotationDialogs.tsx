import { useState } from 'react'
import toast from 'react-hot-toast'
import { Copy, Download, Mail } from 'lucide-react'
import CreateUserDialog from '#/components/forms/admin/CreateUserDialog'
import UserMultiSelect from '#/components/forms/admin/UserMultiSelect'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { apiDownload, apiFetch } from '#/lib/api'
import { formatMoney } from '#/lib/billing'
import type { BroadcastRecipient } from '#/lib/broadcast'
import { customerLabel } from '#/lib/quotation'
import type { Quotation } from '#/lib/quotation'

type DialogProps = {
  quotation: Quotation
  open: boolean
  onOpenChange: (open: boolean) => void
  onChange: (quotation: Quotation) => void
}

/** Email it, or hand over its PDF or link. Each opens it for the customer. */
export function SendQuotationDialog({
  quotation,
  open,
  onOpenChange,
  onChange,
}: DialogProps) {
  const [sending, setSending] = useState(false)
  const { email } = quotation.customer

  async function send(byEmail: boolean): Promise<boolean> {
    setSending(true)
    try {
      const res = await apiFetch<{ quotation: Quotation; emailed: boolean }>(
        `/admin/quotations/${quotation.id}/send`,
        { method: 'POST', body: JSON.stringify({ email: byEmail }) },
      )
      if (!res.success || !res.data) {
        toast.error(res.message || 'Could not send the quotation')
        return false
      }
      onChange(res.data.quotation)
      if (byEmail && !res.data.emailed) {
        toast.error('The email could not be sent. The link works: share that.')
        return false
      }
      return true
    } catch {
      toast.error('Unable to reach the server')
      return false
    } finally {
      setSending(false)
    }
  }

  async function sendEmail() {
    if (!(await send(true))) return
    toast.success(`Sent to ${email}`)
    onOpenChange(false)
  }

  /** Sent first: the PDF of a draft says so, and its button does not work. */
  async function downloadPdf() {
    if (!(await send(false))) return
    try {
      await apiDownload(
        `/admin/quotations/${quotation.id}/quotation.pdf`,
        `${quotation.number}.pdf`,
        'Could not download the PDF',
      )
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Could not download the PDF',
      )
    }
  }

  async function copyLink() {
    // First, while the click still allows it.
    const copied = await navigator.clipboard.writeText(quotation.url).then(
      () => true,
      () => false,
    )
    if (!(await send(false))) return
    if (copied) toast.success('Link copied')
    else toast.error('Could not copy. Select the link and copy it.')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Send {quotation.number}</DialogTitle>
          <DialogDescription>
            {customerLabel(quotation)} ·{' '}
            {formatMoney(quotation.amount, quotation.currency)}, valid for{' '}
            {quotation.validDays} {quotation.validDays === 1 ? 'day' : 'days'}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <Button
            type="button"
            disabled={!email || sending}
            onClick={() => void sendEmail()}
          >
            <Mail className="size-4" aria-hidden />
            <span className="truncate">
              {email ? `Email to ${email}` : 'No email address given'}
            </span>
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={sending}
            onClick={() => void downloadPdf()}
          >
            <Download className="size-4" aria-hidden />
            Download PDF
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={sending}
            onClick={() => void copyLink()}
          >
            <Copy className="size-4" aria-hidden />
            Copy link
          </Button>
        </div>
        <p className="text-xs break-all text-[var(--muted)] select-all">
          {quotation.url}
        </p>
      </DialogContent>
    </Dialog>
  )
}

/** The customer agreed some other way: make the invoice for them. */
export function AcceptQuotationDialog({
  quotation,
  open,
  onOpenChange,
  onChange,
}: DialogProps) {
  const [picked, setPicked] = useState<BroadcastRecipient[]>([])
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)
  const target = quotation.userEmail ?? picked.at(0)?.email ?? null

  async function accept() {
    setSaving(true)
    try {
      const res = await apiFetch<Quotation>(
        `/admin/quotations/${quotation.id}/accept`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: picked.at(0)?.id ?? null }),
        },
      )
      if (!res.success || !res.data) {
        toast.error(res.message || 'Could not make the invoice')
        return
      }
      toast.success(res.message)
      onChange(res.data)
      onOpenChange(false)
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Make the invoice now?</DialogTitle>
            <DialogDescription>
              {target
                ? `${target} gets an invoice for ${formatMoney(quotation.amount, quotation.currency)} by email. The quotation then no longer changes.`
                : 'An invoice needs an account. Choose whose it is.'}
            </DialogDescription>
          </DialogHeader>
          {quotation.userEmail ? null : (
            <div className="space-y-3">
              <UserMultiSelect single value={picked} onChange={setPicked} />
              <button
                type="button"
                className="cursor-pointer text-xs text-[var(--muted)] underline underline-offset-4 hover:text-[var(--ink)]"
                onClick={() => setAdding(true)}
              >
                No account yet? Add one
              </button>
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!target || saving}
              onClick={() => void accept()}
            >
              {saving ? 'Making…' : 'Make invoice'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <CreateUserDialog
        open={adding}
        onOpenChange={setAdding}
        onCreated={(user) => setPicked([{ id: user.id, email: user.email }])}
      />
    </>
  )
}

export function DeleteQuotationDialog({
  quotation,
  open,
  onOpenChange,
  onDeleted,
}: Omit<DialogProps, 'onChange'> & { onDeleted: () => void }) {
  const [saving, setSaving] = useState(false)

  async function remove() {
    setSaving(true)
    try {
      const res = await apiFetch(`/admin/quotations/${quotation.id}`, {
        method: 'DELETE',
      })
      if (!res.success) {
        toast.error(res.message || 'Could not delete the quotation')
        return
      }
      toast.success('Quotation deleted')
      onDeleted()
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete {quotation.number}?</DialogTitle>
          <DialogDescription>
            {quotation.status === 'draft'
              ? 'This cannot be undone.'
              : 'Its link stops working. This cannot be undone.'}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={saving}
            onClick={() => void remove()}
          >
            {saving ? 'Deleting…' : 'Delete'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
