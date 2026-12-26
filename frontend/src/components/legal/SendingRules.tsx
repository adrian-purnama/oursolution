import LegalPage from '#/components/legal/LegalPage'
import { SENDING_EN } from '#/components/legal/sending.en'
import { SENDING_ID } from '#/components/legal/sending.id'
import { m } from '#/paraglide/messages'
import { getLocale } from '#/paraglide/runtime'

const UPDATED = '2026-12-26'

export default function SendingRules() {
  return (
    <LegalPage
      title={m.nav_sending()}
      updated={UPDATED}
      text={getLocale() === 'id' ? SENDING_ID : SENDING_EN}
    />
  )
}
