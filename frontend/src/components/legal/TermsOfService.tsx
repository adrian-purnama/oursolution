import LegalPage from '#/components/legal/LegalPage'
import { TERMS_EN } from '#/components/legal/terms.en'
import { TERMS_ID } from '#/components/legal/terms.id'
import { m } from '#/paraglide/messages'
import { getLocale } from '#/paraglide/runtime'

const UPDATED = '2026-12-26'

export default function TermsOfService() {
  return (
    <LegalPage
      title={m.nav_terms()}
      updated={UPDATED}
      text={getLocale() === 'id' ? TERMS_ID : TERMS_EN}
    />
  )
}
