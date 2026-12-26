import { useRouterState } from '@tanstack/react-router'
import { WhatsAppMark } from '#/components/BrandMarks'
import { useWhatsAppUrl } from '#/lib/contact'
import { m } from '#/paraglide/messages'

/** Sign-in pages, the signed-in area and the admin area. */
const HIDDEN_ROUTES = ['/_auth', '/auth/', '/_authenticated', '/admin']

/** The round WhatsApp button at the bottom right of the public pages. */
export default function WhatsAppFloat() {
  const hidden = useRouterState({
    select: (state) =>
      state.matches.some(({ routeId }) =>
        HIDDEN_ROUTES.some((prefix) => routeId.startsWith(prefix)),
      ),
  })
  return hidden ? null : <FloatingLink />
}

function FloatingLink() {
  const url = useWhatsAppUrl()
  if (!url) return null
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={m.whatsapp_cta()}
      title={m.whatsapp_cta()}
      className="fixed right-[max(1.25rem,env(safe-area-inset-right))] bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 inline-flex size-14 items-center justify-center rounded-full bg-[#25D366] shadow-[0_12px_28px_-8px_rgba(0,32,96,0.45)] transition outline-none hover:scale-105 focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 motion-reduce:transition-none"
    >
      <WhatsAppMark className="size-7 fill-white" />
    </a>
  )
}
