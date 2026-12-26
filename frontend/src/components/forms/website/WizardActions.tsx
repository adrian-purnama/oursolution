import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/**
 * The bottom of every wizard step: back on the left, onwards on the right.
 * A long step has them at its top too.
 */
export default function WizardActions({
  onBack,
  note,
  atTop = false,
  children,
}: {
  onBack?: () => void
  /** Without a way back: what is needed to go on. */
  note?: string
  atTop?: boolean
  children?: ReactNode
}) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4',
        atTop ? 'mb-5' : 'mt-8 border-t border-[var(--line)] pt-5',
      )}
    >
      {onBack ? (
        <Button type="button" variant="ghost" onClick={onBack}>
          <ArrowLeft className="size-4" aria-hidden />
          {m.website_back()}
        </Button>
      ) : (
        <p className={`text-sm ${hintClassName}`}>{note}</p>
      )}
      {children}
    </div>
  )
}
