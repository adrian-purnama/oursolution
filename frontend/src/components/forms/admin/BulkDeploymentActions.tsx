import { Fragment, useState } from 'react'
import toast from 'react-hot-toast'
import {
  ChevronDown,
  CircleArrowUp,
  Eraser,
  LoaderCircle,
  Power,
  RefreshCw,
  RotateCcw,
  Rocket,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import ConfirmTextField from '#/components/forms/shared/ConfirmTextField'
import { Button } from '#/components/ui/button'
import { Checkbox } from '#/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { apiFetch } from '#/lib/api'
import {
  BULK_ACTION_LABELS,
  MAX_BULK_TARGETS,
  RUN_ACTION_LABELS,
} from '#/lib/deployment'
import type { BulkAction, DeploymentBulk } from '#/lib/deployment'
import { cardClassName, hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'

const BULK_ICONS: Record<BulkAction, LucideIcon> = {
  turnOn: Rocket,
  restart: RotateCcw,
  redeploy: RefreshCw,
  turnOff: Power,
  erase: Eraser,
  update: CircleArrowUp,
}

/** The everyday actions, as buttons. */
const MAIN_ACTIONS: BulkAction[] = ['turnOn', 'update', 'turnOff']

/**
 * The rarer ones, behind "More". Redeploy does the same as update, but
 * also to deployments that are already up to date.
 */
const MORE_ACTIONS: { action: BulkAction; hint: string }[] = [
  { action: 'restart', hint: 'Stop and start, same version and settings' },
  { action: 'redeploy', hint: 'Like Update, even if already up to date' },
  { action: 'erase', hint: 'For good, only ones that are off' },
]

/** What each bulk action does and leaves alone, for the confirmation. */
const BULK_RULES: Record<BulkAction, string> = {
  turnOn:
    'Each one is deployed with its own checks. Ones already on, busy, or without an active subscription are left alone.',
  restart:
    'Each running one has its containers stopped and started again. Settings and data are kept. Ones off, busy or without an active subscription are left alone.',
  redeploy:
    'Each running one is redeployed with the current compose file and environment, even if nothing changed. Data is kept, but a new image may migrate it for good: try one first. Ones off, busy or without an active subscription are left alone.',
  turnOff:
    'Each one is stopped and its address taken offline. Data is kept. Ones already off or busy are left alone.',
  erase:
    'Each one that is off has its data erased for good, and its service removed from Dokploy, Cloudflare and Uptime Kuma. Ones still on are left alone: turn them off first. Every one is checked on its own; this cannot be undone.',
  update:
    'Each running one whose product, variables or overrides changed since it was last deployed is redeployed with the current compose file and environment. Data is kept, but a new image may migrate it for good: try one first. Ones up to date, off, busy or without an active subscription are left alone.',
}

/** The word typed to confirm erasing many at once. */
const ERASE_WORD = 'erase'

/** One deployment that can be selected. */
export type BulkTarget = {
  key: string
  userId: string
  productId: string
  /** Which of the user's websites; 0 for other products. */
  slot: number
}

/** A deployment's selection key, the same on every admin page. */
export function bulkKey(userId: string, productId: string, slot = 0): string {
  return `${userId}:${productId}:${slot}`
}

/**
 * Selecting deployments and turning them on, off or erasing them at once.
 * `shown` are the deployments on screen, which "select all" takes; the
 * selection is the caller's, so each card can show its own checkbox.
 */
export default function BulkDeploymentActions({
  shown,
  selected,
  onSelectedChange,
  onDone,
}: {
  shown: BulkTarget[]
  selected: ReadonlySet<string>
  onSelectedChange: (next: Set<string>) => void
  /** Called after an action ran, to reload. */
  onDone: () => Promise<void> | void
}) {
  const [confirm, setConfirm] = useState<BulkAction | null>(null)
  const [eraseWord, setEraseWord] = useState('')
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<DeploymentBulk | null>(null)

  const chosen = shown.filter((target) => selected.has(target.key))
  const allShown = shown.length > 0 && chosen.length === shown.length
  const tooMany = chosen.length > MAX_BULK_TARGETS

  function ask(action: BulkAction) {
    setEraseWord('')
    setConfirm(action)
  }

  async function run(action: BulkAction) {
    setConfirm(null)
    setRunning(true)
    try {
      const response = await apiFetch<DeploymentBulk>(
        '/admin/deployments/bulk',
        {
          method: 'POST',
          body: JSON.stringify({
            action,
            targets: chosen.map(({ userId, productId, slot }) => ({
              userId,
              productId,
              slot,
            })),
          }),
        },
      )
      if (!response.success || !response.data) {
        toast.error(response.message || 'Failed to run the bulk action')
        return
      }
      const bulk = response.data
      setResult(bulk)
      onSelectedChange(new Set())
      const summary = `${bulk.started} started, ${bulk.skipped} left alone`
      if (bulk.refused > 0) toast.error(`${summary}, ${bulk.refused} refused`)
      else toast.success(summary)
      await onDone()
    } catch {
      toast.error('Unable to reach the server')
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="space-y-3">
      {result ? (
        <BulkResult bulk={result} onClose={() => setResult(null)} />
      ) : null}

      {shown.length > 0 ? (
        <div
          className={cn(
            cardClassName,
            'flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 sm:px-5',
          )}
        >
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              className="bg-white"
              checked={
                allShown ? true : chosen.length > 0 ? 'indeterminate' : false
              }
              aria-label="Select every deployment shown"
              onCheckedChange={(checked) => {
                const next = new Set(selected)
                for (const { key } of shown) {
                  if (checked === true) next.add(key)
                  else next.delete(key)
                }
                onSelectedChange(next)
              }}
            />
            {chosen.length > 0 ? (
              <span className="tabular-nums">{chosen.length} selected</span>
            ) : (
              <span className={hintClassName}>Select all shown</span>
            )}
          </label>
          {chosen.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              {tooMany ? (
                <span className="text-xs text-[var(--destructive)]">
                  At most {MAX_BULK_TARGETS} at once
                </span>
              ) : null}
              {MAIN_ACTIONS.map((action) => {
                const Icon = BULK_ICONS[action]
                return (
                  <Button
                    key={action}
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={running || tooMany}
                    onClick={() => ask(action)}
                  >
                    {running ? (
                      <LoaderCircle className="animate-spin" aria-hidden />
                    ) : (
                      <Icon aria-hidden />
                    )}
                    {BULK_ACTION_LABELS[action]}
                  </Button>
                )
              })}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={running || tooMany}
                  >
                    More
                    <ChevronDown aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  {MORE_ACTIONS.map(({ action, hint }) => {
                    const Icon = BULK_ICONS[action]
                    return (
                      <Fragment key={action}>
                        {action === 'erase' ? <DropdownMenuSeparator /> : null}
                        <DropdownMenuItem
                          variant={
                            action === 'erase' ? 'destructive' : 'default'
                          }
                          className="items-start"
                          onSelect={() => ask(action)}
                        >
                          <Icon className="mt-0.5" aria-hidden />
                          <span>
                            {BULK_ACTION_LABELS[action]}
                            <span className={`block text-xs ${hintClassName}`}>
                              {hint}
                            </span>
                          </span>
                        </DropdownMenuItem>
                      </Fragment>
                    )
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={running}
                onClick={() => onSelectedChange(new Set())}
              >
                Clear
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      <Dialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null)
        }}
      >
        <DialogContent>
          <form
            className="contents"
            onSubmit={(event) => {
              event.preventDefault()
              if (
                confirm &&
                (confirm !== 'erase' || eraseWord.trim() === ERASE_WORD)
              ) {
                void run(confirm)
              }
            }}
          >
            <DialogHeader>
              <DialogTitle>
                {confirm ? BULK_ACTION_LABELS[confirm] : ''}
                {confirm === 'erase' ? ' of' : ''} {chosen.length} deployment
                {chosen.length === 1 ? '' : 's'}?
              </DialogTitle>
              <DialogDescription>
                {confirm ? BULK_RULES[confirm] : ''}
              </DialogDescription>
            </DialogHeader>
            {confirm === 'erase' ? (
              <ConfirmTextField
                id="bulk-erase"
                text={ERASE_WORD}
                value={eraseWord}
                onChange={setEraseWord}
              />
            ) : null}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirm(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant={confirm === 'erase' ? 'destructive' : 'default'}
                disabled={
                  confirm === 'erase' && eraseWord.trim() !== ERASE_WORD
                }
              >
                {confirm ? BULK_ACTION_LABELS[confirm] : ''}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** What the last bulk action did, one line per deployment. */
function BulkResult({
  bulk,
  onClose,
}: {
  bulk: DeploymentBulk
  onClose: () => void
}) {
  const totals = [
    `${bulk.started} started`,
    `${bulk.skipped} left alone`,
    ...(bulk.refused > 0 ? [`${bulk.refused} refused`] : []),
  ]
  return (
    <section
      className={`${cardClassName} px-4 py-3 sm:px-5`}
      aria-label="Bulk action result"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[var(--ink)]">
            Bulk action done
          </p>
          <p className={`text-xs tabular-nums ${hintClassName}`}>
            {totals.join(' · ')}. Started runs go on in the background.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Dismiss bulk action result"
          onClick={onClose}
        >
          <X aria-hidden />
        </Button>
      </div>
      <ul className="mt-3 space-y-2 border-t border-[var(--line)] pt-3 text-sm">
        {bulk.items.map((item) => (
          <li key={`${item.user.id}-${item.product.id}`} className="min-w-0">
            <p className="truncate text-[var(--ink)]">
              {item.product.name ?? item.product.id}
              <span className="text-[var(--muted)]">
                {' '}
                · {item.user.email ?? item.user.id}
              </span>
            </p>
            <p
              className={cn(
                'text-xs break-words',
                item.outcome === 'refused'
                  ? 'text-[var(--destructive)]'
                  : item.outcome === 'started'
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--muted)]',
              )}
            >
              {item.outcome === 'started'
                ? `Started: ${item.run ? RUN_ACTION_LABELS[item.run] : ''}`
                : `${item.outcome === 'refused' ? 'Refused' : 'Left alone'}: ${item.message ?? ''}`}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
