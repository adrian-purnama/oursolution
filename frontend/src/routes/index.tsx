import { useEffect } from 'react'
import {
  createFileRoute,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router'
import FinalCta from '#/components/home/FinalCta'
import HeavyLifting from '#/components/home/HeavyLifting'
import HeroSection from '#/components/home/HeroSection'
import RevealScope from '#/components/home/RevealScope'
import ServicesOverview from '#/components/home/ServicesOverview'
import { useAuth } from '#/context/authContext'
import { wantsHome } from '#/lib/home'
import { DEFAULT_KEYWORDS, seo } from '#/lib/seo'

export const Route = createFileRoute('/')({
  head: () => seo({ path: '/', keywords: DEFAULT_KEYWORDS }),
  component: HomePage,
})

/**
 * Who we are, the three services, the work we take off your hands, and how
 * to start. A signed-in user goes on to the dashboard, unless they picked the home page from a
 * menu (`showHome` in the history state).
 */
function HomePage() {
  const { isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()
  // This page stays up while the next one loads: on the way somewhere else,
  // such as the domain search's wizard, it must not send them away.
  const toDashboard = useRouterState({
    select: ({ location }) =>
      location.pathname === '/' && !wantsHome(location.state),
  })

  useEffect(() => {
    if (!isLoading && isAuthenticated && toDashboard) {
      void navigate({ to: '/dashboard', replace: true })
    }
  }, [isLoading, isAuthenticated, toDashboard, navigate])

  return (
    <RevealScope className="overflow-x-clip bg-white text-[var(--ink)]">
      <HeroSection />
      <ServicesOverview />
      <HeavyLifting />
      <FinalCta />
    </RevealScope>
  )
}
