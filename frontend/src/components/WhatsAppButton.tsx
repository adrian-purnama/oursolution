import { WhatsAppMark } from '#/components/BrandMarks'
import { Button } from '#/components/ui/button'
import { useWhatsAppUrl } from '#/lib/contact'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/** Sits beside "Start a project"; nothing when no number is configured. */
export default function WhatsAppButton({ className }: { className?: string }) {
  const url = useWhatsAppUrl()
  if (!url) return null
  return (
    <Button
      asChild
      size="lg"
      variant="outline"
      className={cn('rounded-full bg-white px-6', className)}
    >
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="no-underline"
      >
        <WhatsAppMark />
        {m.whatsapp_cta()}
      </a>
    </Button>
  )
}

/** The same chat as a plain text link, for the footer. */
export function WhatsAppTextLink({ className }: { className?: string }) {
  const url = useWhatsAppUrl()
  if (!url) return null
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'text-sm font-medium text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4 transition hover:decoration-[var(--ink)]',
        className,
      )}
    >
      {m.contact_whatsapp()}
    </a>
  )
}
