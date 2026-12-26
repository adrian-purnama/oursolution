import { Link } from '@tanstack/react-router'
import { CalendarPlus } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/** A quiet button to checkout, to buy more time on a subscription. */
export default function ExtendLink({
  productId,
  name,
  variantId,
  slot,
  className,
}: {
  productId: string
  /** What is extended, for screen readers. */
  name: string
  /** None: the variant running now, else the product's own. */
  variantId?: string
  /** Which of the user's websites; 0 for other products. */
  slot: number
  className?: string
}) {
  return (
    <Button
      asChild
      variant="outline"
      size="xs"
      className={cn(
        'border-[var(--line)] text-[var(--accent)] no-underline shadow-none hover:border-[var(--accent)]/30 hover:text-[var(--accent)]',
        className,
      )}
    >
      <Link
        to="/checkout"
        search={{
          productId,
          ...(variantId ? { variantId } : {}),
          ...(slot ? { slot } : {}),
        }}
        aria-label={`${m.profile_extend()} ${name}`}
      >
        <CalendarPlus aria-hidden />
        {m.profile_extend()}
      </Link>
    </Button>
  )
}
