import { createFileRoute, useNavigate } from '@tanstack/react-router'
import DeploymentsAdminForm from '#/components/forms/admin/DeploymentsAdminForm'
import DomainPricesForm from '#/components/forms/admin/DomainPricesForm'
import DomainsAdminForm from '#/components/forms/admin/DomainsAdminForm'
import MailDomainDetail from '#/components/forms/admin/MailDomainDetail'
import MailDomainsForm from '#/components/forms/admin/MailDomainsForm'
import MailPricingForm from '#/components/forms/admin/MailPricingForm'
import PluginsAdminForm from '#/components/forms/admin/PluginsAdminForm'
import TemplateCategoriesForm from '#/components/forms/admin/TemplateCategoriesForm'
import TemplatesAdminForm from '#/components/forms/admin/TemplatesAdminForm'
import WebsitePluginsForm from '#/components/forms/admin/WebsitePluginsForm'
import WebsiteSetupCard from '#/components/forms/admin/WebsiteSetupCard'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#/components/ui/tabs'
import { privatePage } from '#/lib/seo'

type WebsitesSearch = {
  tab?: 'templates' | 'plugins' | 'domains' | 'mail'
  view?: 'categories' | 'sites' | 'prices'
  /** Mail: the domain that is open. */
  id?: string
}

export const Route = createFileRoute('/admin/websites/')({
  head: () => privatePage('Websites · Admin'),
  validateSearch: (search: Record<string, unknown>): WebsitesSearch => {
    if (search.tab === 'templates') {
      return search.view === 'categories'
        ? { tab: 'templates', view: 'categories' }
        : { tab: 'templates' }
    }
    if (search.tab === 'plugins') {
      return search.view === 'sites'
        ? { tab: 'plugins', view: 'sites' }
        : { tab: 'plugins' }
    }
    if (search.tab === 'domains') {
      return search.view === 'prices'
        ? { tab: 'domains', view: 'prices' }
        : { tab: 'domains' }
    }
    if (search.tab === 'mail') {
      if (search.view === 'prices') return { tab: 'mail', view: 'prices' }
      return typeof search.id === 'string' && /^[a-f\d]{24}$/.test(search.id)
        ? { tab: 'mail', id: search.id }
        : { tab: 'mail' }
    }
    return {}
  },
  component: AdminWebsitesPage,
})

/**
 * Website hosting. Compose: the website product's setup, then every
 * customer's website with the same actions as Deployments (update, restart,
 * erase). Templates: the designs customers start from, and their categories.
 * Plugins: the ones we offer, and which website has which. Domains: what the
 * team has to buy, connect and renew, and what domains sell for. Mail: every
 * domain with email and its mailboxes, and what email sells for.
 */
function AdminWebsitesPage() {
  const { tab = 'compose', view, id } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })

  return (
    <div className="mx-auto w-full max-w-4xl text-[var(--ink)]">
      <h1 className="mb-5 text-2xl font-medium tracking-tight">Websites</h1>
      <Tabs
        value={tab}
        onValueChange={(value) =>
          void navigate({
            search:
              value === 'templates' ||
              value === 'plugins' ||
              value === 'domains' ||
              value === 'mail'
                ? { tab: value }
                : {},
            replace: true,
          })
        }
      >
        <TabsList className="mb-4 max-w-full justify-start overflow-x-auto [scrollbar-width:none]">
          <TabsTrigger value="compose">Compose</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="plugins">Plugins</TabsTrigger>
          <TabsTrigger value="domains">Domains</TabsTrigger>
          <TabsTrigger value="mail">Mail</TabsTrigger>
        </TabsList>
        <TabsContent value="compose" className="space-y-8">
          <WebsiteSetupCard />
          <DeploymentsAdminForm websitesOnly />
        </TabsContent>
        <TabsContent value="templates">
          <Tabs
            value={view ?? 'templates'}
            onValueChange={(value) =>
              void navigate({
                search: {
                  tab: 'templates',
                  ...(value === 'categories' ? { view: value } : {}),
                },
                replace: true,
              })
            }
          >
            <TabsList variant="line" className="mb-4">
              <TabsTrigger value="templates">Template</TabsTrigger>
              <TabsTrigger value="categories">Template category</TabsTrigger>
            </TabsList>
            <TabsContent value="templates">
              <TemplatesAdminForm />
            </TabsContent>
            <TabsContent value="categories">
              <TemplateCategoriesForm />
            </TabsContent>
          </Tabs>
        </TabsContent>
        <TabsContent value="plugins">
          <Tabs
            value={view ?? 'plugins'}
            onValueChange={(value) =>
              void navigate({
                search: {
                  tab: 'plugins',
                  ...(value === 'sites' ? { view: value } : {}),
                },
                replace: true,
              })
            }
          >
            <TabsList variant="line" className="mb-4">
              <TabsTrigger value="plugins">Plugin manager</TabsTrigger>
              <TabsTrigger value="sites">On websites</TabsTrigger>
            </TabsList>
            <TabsContent value="plugins">
              <PluginsAdminForm />
            </TabsContent>
            <TabsContent value="sites">
              <WebsitePluginsForm />
            </TabsContent>
          </Tabs>
        </TabsContent>
        <TabsContent value="domains">
          <Tabs
            value={view ?? 'domains'}
            onValueChange={(value) =>
              void navigate({
                search: {
                  tab: 'domains',
                  ...(value === 'prices' ? { view: value } : {}),
                },
                replace: true,
              })
            }
          >
            <TabsList variant="line" className="mb-4">
              <TabsTrigger value="domains">Domains and tasks</TabsTrigger>
              <TabsTrigger value="prices">Prices</TabsTrigger>
            </TabsList>
            <TabsContent value="domains">
              <DomainsAdminForm />
            </TabsContent>
            <TabsContent value="prices">
              <DomainPricesForm />
            </TabsContent>
          </Tabs>
        </TabsContent>
        <TabsContent value="mail">
          <Tabs
            value={view ?? 'domains'}
            onValueChange={(value) =>
              void navigate({
                search: {
                  tab: 'mail',
                  ...(value === 'prices' ? { view: value } : {}),
                },
                replace: true,
              })
            }
          >
            <TabsList variant="line" className="mb-4">
              <TabsTrigger value="domains">Domains and mailboxes</TabsTrigger>
              <TabsTrigger value="prices">Prices</TabsTrigger>
            </TabsList>
            <TabsContent value="domains">
              {id ? (
                <MailDomainDetail
                  key={id}
                  id={id}
                  onBack={() => void navigate({ search: { tab: 'mail' } })}
                />
              ) : (
                <MailDomainsForm
                  onOpen={(next) =>
                    void navigate({ search: { tab: 'mail', id: next } })
                  }
                />
              )}
            </TabsContent>
            <TabsContent value="prices">
              <MailPricingForm />
            </TabsContent>
          </Tabs>
        </TabsContent>
      </Tabs>
    </div>
  )
}
