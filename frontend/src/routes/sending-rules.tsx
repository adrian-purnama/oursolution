import { createFileRoute } from '@tanstack/react-router'
import SendingRules from '#/components/legal/SendingRules'
import { seo } from '#/lib/seo'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute('/sending-rules')({
  head: () =>
    seo({
      title: m.nav_sending(),
      description: m.seo_sending_description(),
      path: '/sending-rules',
    }),
  component: SendingRules,
})
