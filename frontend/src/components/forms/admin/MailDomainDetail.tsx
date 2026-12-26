import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import { ArrowLeft, ExternalLink, LoaderCircle } from 'lucide-react'
import InvoiceDetail from '#/components/forms/billing/InvoiceDetail'
import { MailStatusBadge } from '#/components/forms/admin/MailDomainsForm'
import { Records } from '#/components/forms/website/WebsiteEmailForm'
import WebsiteMailboxes from '#/components/forms/website/WebsiteMailboxes'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { apiFetch } from '#/lib/api'
import { formatIdr } from '#/lib/billing'
import { formatDay } from '#/lib/domain'
import {
  EMAIL_PLANS,
  MAIL_PATH,
  adminEmailApi,
  storageLabel,
  isWaking,
} from '#/lib/email'
import type { AdminEmail, EmailPlan } from '#/lib/email'
import { cardClassName, hintClassName } from '#/lib/ui-classes'

/** Where our card and its bill are. */
const FAIVELO_CONSOLE = 'https://partner.faivelo.com'

type Asking = 'plan' | 'paid' | 'pause' | 'invoice'

/** Admin: one customer's email domain, its mailboxes, and what we can do. */
export default function MailDomainDetail({
  id,
  onBack,
}: {
  id: string
  onBack: () => void
}) {
  const [email, setEmail] = useState<AdminEmail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState<Asking | null>(null)

  async function load() {
    try {
      const response = await apiFetch<AdminEmail>(`${MAIL_PATH}/${id}`)
      setEmail(response.data)
      setError(
        response.data ? null : response.message || 'Could not load email',
      )
    } catch {
      setError('Unable to reach the server')
    }
  }

  useEffect(() => {
    void load()
  }, [id])

  async function change(path: string, method: 'POST' | 'PUT', body?: unknown) {
    setBusy(true)
    try {
      const response = await apiFetch<AdminEmail>(
        `${MAIL_PATH}/${id}/${path}`,
        { method, body: JSON.stringify(body ?? {}) },
      )
      if (!response.data) {
        toast.error(response.message || 'That did not work')
        return
      }
      setEmail(response.data)
      setAsking(null)
      if (response.data.cardRefused) {
        toast.error('Faivelo still needs our payment')
      } else if (response.data.problem) {
        toast.error('It did not go through. See the reason on this page')
      } else if (path !== 'check') {
        toast.success(response.message || 'Saved')
      } else {
        toast.success(
          response.data.status === 'active'
            ? 'Email is active'
            : 'Accepted. Now waiting for the DNS',
        )
      }
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setBusy(false)
    }
  }

  const back = (
    <Button type="button" variant="outline" size="sm" onClick={onBack}>
      <ArrowLeft aria-hidden />
      All domains
    </Button>
  )

  if (!email) {
    return (
      <div className="space-y-4">
        {back}
        {error ? (
          <p className="text-sm">{error}</p>
        ) : (
          <LoaderCircle
            className={`size-4 animate-spin ${hintClassName}`}
            aria-hidden
          />
        )}
      </div>
    )
  }

  const running = email.status === 'active' || email.status === 'paused'
  const facts: [string, string][] = [
    ['Storage', storageLabel(email.storageGb)],
    [
      'Paid until',
      email.status === 'unpaid'
        ? 'Not paid yet'
        : email.paidUntil
          ? formatDay(email.paidUntil)
          : 'Free, no end',
    ],
    ['Billing', email.months === 1 ? 'Monthly' : 'Yearly'],
    ['Last price', email.priceIdr === null ? '—' : formatIdr(email.priceIdr)],
    ['DNS', email.managed ? 'Written by us' : 'Added by the customer'],
  ]

  return (
    <div className="space-y-6">
      {back}
      <header className="space-y-1">
        <h2 className="flex flex-wrap items-center gap-2 text-lg font-medium">
          <span className="break-all">{email.name}</span>
          <MailStatusBadge email={email} />
        </h2>
        <Link
          to="/admin/users/$userId"
          params={{ userId: email.customer.id }}
          className={`text-sm break-all underline underline-offset-2 ${hintClassName}`}
        >
          {email.customer.email}
        </Link>
      </header>

      {email.problem ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm break-words text-amber-900">
          {email.cardRefused ? (
            <>
              The customer has paid, but Faivelo could not charge our card, or
              an invoice is open. Pay it or add balance, then press Retry
              payment. We also try again every hour.
              <span className="mt-1 block text-xs">{email.problem}</span>
            </>
          ) : (
            email.problem
          )}
        </p>
      ) : null}

      <div className={`${cardClassName} space-y-4 p-4`}>
        <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-5">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className={`text-xs ${hintClassName}`}>{label}</dt>
              <dd className="mt-0.5 tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-2">
          {email.status === 'setup' || isWaking(email) ? (
            <Button
              type="button"
              size="sm"
              disabled={busy}
              onClick={() => void change('check', 'POST')}
            >
              {email.cardRefused ? 'Retry payment' : 'Retry activation'}
            </Button>
          ) : null}
          {email.cardRefused ? (
            <Button asChild size="sm" variant="outline">
              <a href={FAIVELO_CONSOLE} target="_blank" rel="noreferrer">
                Open Faivelo
                <ExternalLink aria-hidden />
              </a>
            </Button>
          ) : null}
          {email.invoiceId ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setAsking('invoice')}
            >
              Open invoice
            </Button>
          ) : null}
          {email.status === 'unpaid' ? null : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => setAsking('plan')}
            >
              Change storage
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => setAsking('paid')}
          >
            Change paid until
          </Button>
          {!running ? null : email.pausedFor === 'team' ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => void change('paused', 'PUT', { paused: false })}
            >
              Resume
            </Button>
          ) : email.status === 'active' ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => setAsking('pause')}
            >
              Pause
            </Button>
          ) : null}
        </div>
      </div>

      {email.status === 'active' ? (
        <section className="space-y-3">
          <h3 className="text-sm font-medium">Mailboxes</h3>
          <WebsiteMailboxes
            api={adminEmailApi(id)}
            domain={email.name}
            canOpen={false}
          />
        </section>
      ) : null}

      {email.records.length > 0 ? (
        <details className="max-w-2xl text-sm">
          <summary className={`cursor-pointer ${hintClassName}`}>
            DNS records
          </summary>
          <div className="mt-3">
            <Records records={email.records} />
          </div>
        </details>
      ) : null}

      {asking === 'invoice' && email.invoiceId ? (
        <Dialog open onOpenChange={(open) => (open ? null : setAsking(null))}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle className="break-all">
                Invoice for {email.name}
              </DialogTitle>
            </DialogHeader>
            <InvoiceDetail paymentId={email.invoiceId} admin />
          </DialogContent>
        </Dialog>
      ) : null}
      {asking === 'plan' ? (
        <PlanDialog
          email={email}
          busy={busy}
          onClose={() => setAsking(null)}
          onSave={(plan) => void change('plan', 'PUT', { plan })}
        />
      ) : null}
      {asking === 'paid' ? (
        <PaidDialog
          email={email}
          busy={busy}
          onClose={() => setAsking(null)}
          onSave={(paidUntil) =>
            void change('paid-until', 'PUT', { paidUntil })
          }
        />
      ) : null}
      {asking === 'pause' ? (
        <Dialog open onOpenChange={(open) => (open ? null : setAsking(null))}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="break-all">
                Pause {email.name}?
              </DialogTitle>
              <DialogDescription>
                No mailbox can send or be opened until you resume it. Messages
                are kept, and the customer is told.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setAsking(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={busy}
                onClick={() => void change('paused', 'PUT', { paused: true })}
              >
                Pause
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  )
}

function PlanDialog({
  email,
  busy,
  onClose,
  onSave,
}: {
  email: AdminEmail
  busy: boolean
  onClose: () => void
  onSave: (plan: EmailPlan) => void
}) {
  const [plan, setPlan] = useState(email.plan)
  return (
    <Dialog open onOpenChange={(open) => (open || busy ? null : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="break-all">
            Storage for {email.name}
          </DialogTitle>
          <DialogDescription>
            Faivelo bills us the new plan from now. The customer pays the new
            price at the next renewal.
          </DialogDescription>
        </DialogHeader>
        <Select
          value={plan}
          onValueChange={(value) => setPlan(value as EmailPlan)}
        >
          <SelectTrigger className="w-full" aria-label="Storage">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {EMAIL_PLANS.map((item) => (
              <SelectItem key={item.plan} value={item.plan}>
                {storageLabel(item.storageGb)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={busy || plan === email.plan}
            onClick={() => onSave(plan)}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PaidDialog({
  email,
  busy,
  onClose,
  onSave,
}: {
  email: AdminEmail
  busy: boolean
  onClose: () => void
  onSave: (paidUntil: string | null) => void
}) {
  const [day, setDay] = useState(email.paidUntil?.slice(0, 10) ?? '')

  function submit(event: FormEvent) {
    event.preventDefault()
    onSave(day)
  }

  return (
    <Dialog open onOpenChange={(open) => (open || busy ? null : onClose())}>
      <DialogContent>
        <form className="space-y-4" onSubmit={submit}>
          <DialogHeader>
            <DialogTitle className="break-all">
              Paid time for {email.name}
            </DialogTitle>
            <DialogDescription>
              {email.status === 'unpaid'
                ? 'Email starts now without payment, and the open invoice is cancelled.'
                : 'After this day it is paused unless the customer renews. Free never ends.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="mail-paid-until">Paid until</Label>
            <Input
              id="mail-paid-until"
              type="date"
              required
              value={day}
              onChange={(event) => setDay(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy || (email.status !== 'unpaid' && !email.paidUntil)}
              onClick={() => onSave(null)}
            >
              Make it free
            </Button>
            <Button type="submit" disabled={busy || !day}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
