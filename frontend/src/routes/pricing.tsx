import { createFileRoute, useNavigate } from '@tanstack/react-router'
import ShopTemplates from '#/components/forms/website/ShopTemplates'
import PricingGrid from '#/components/home/PricingGrid'
import PricingHero from '#/components/home/PricingHero'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#/components/ui/tabs'
import { seo } from '#/lib/seo'
import { m } from '#/paraglide/messages'

type ShopSearch = { section?: 'templates' }

export const Route = createFileRoute('/pricing')({
  validateSearch: (search: Record<string, unknown>): ShopSearch =>
    search.section === 'templates' ? { section: 'templates' } : {},
  head: () =>
    seo({
      title: m.seo_pricing_title(),
      description: m.seo_pricing_description(),
      path: '/pricing',
      keywords: [
        'managed hosting pricing',
        'hosting plans',
        'business workflows',
        'website templates',
        'Our Solution Hosting',
        'Our Solution pricing',
      ],
    }),
  component: PricingPage,
})

/** The shop: software we host or sell, and templates for websites. */
function PricingPage() {
  const { section = 'software' } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })

  return (
    <main className="text-[var(--ink)]">
      <PricingHero />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
        <Tabs
          value={section}
          onValueChange={(value) =>
            void navigate({
              search: value === 'templates' ? { section: value } : {},
              replace: true,
              resetScroll: false,
            })
          }
        >
          <TabsList className="mb-6">
            <TabsTrigger value="software" className="px-4">
              {m.shop_software()}
            </TabsTrigger>
            <TabsTrigger value="templates" className="px-4">
              {m.shop_templates()}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="software">
            <PricingGrid />
          </TabsContent>
          <TabsContent value="templates">
            <ShopTemplates />
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}
