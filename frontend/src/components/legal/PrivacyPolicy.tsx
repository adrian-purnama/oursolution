import LegalPage from '#/components/legal/LegalPage'
import { PRIVACY_EN } from '#/components/legal/privacy.en'
import { PRIVACY_ID } from '#/components/legal/privacy.id'
import { m } from '#/paraglide/messages'
import { getLocale } from '#/paraglide/runtime'

const UPDATED = '2026-12-26'

export default function PrivacyPolicy() {
  return (
    <LegalPage
      title={m.nav_privacy()}
      updated={UPDATED}
      text={getLocale() === 'id' ? PRIVACY_ID : PRIVACY_EN}
    />
  )
}
