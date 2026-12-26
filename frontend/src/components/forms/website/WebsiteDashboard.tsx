import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import toast from 'react-hot-toast'
import {
  Check,
  Circle,
  Globe,
  KeyRound,
  LayoutDashboard,
  LayoutTemplate,
  LoaderCircle,
  Mail,
  Puzzle,
  RefreshCw,
  Settings,
} from 'lucide-react'
import WebsiteOverviewInfo from '#/components/forms/website/WebsiteOverviewInfo'
import WebsiteEmailForm from '#/components/forms/website/WebsiteEmailForm'
import WebsiteDomainForm from '#/components/forms/website/WebsiteDomainForm'
import SitePlugins from '#/components/forms/website/SitePlugins'
import WebsiteAddressForm from '#/components/forms/website/WebsiteAddressForm'
import WebsiteTemplates, {
  FailedTemplateNotice,
} from '#/components/forms/website/WebsiteTemplates'
import DeploymentPanel from '#/components/forms/deployment/DeploymentPanel'
import { StateBadge } from '#/components/forms/deployment/ServiceStatus'
import { Button } from '#/components/ui/button'
import { useAuth } from '#/context/authContext'
import { deploymentName } from '#/lib/deployment'
import type { Deployment } from '#/lib/deployment'
import { useWebsiteDomains } from '#/lib/domain'
import { useWebsiteEmail } from '#/lib/email'
import { hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'
import {
  fetchWebsitePasswordLink,
  fetchWebsitePasswordReset,
  fetchWebsiteStatus,
  sendWebsiteInvitation,
} from '#/lib/website'
import type { WebsiteStatus, WebsiteTab } from '#/lib/website'
import { m } from '#/paraglide/messages'

const TABS: { tab: WebsiteTab; icon: ReactNode; label: () => string }[] = [
  {
    tab: 'overview',
    icon: <LayoutDashboard className="size-4" aria-hidden />,
    label: () => m.website_tab_overview(),
  },
  {
    tab: 'domains',
    icon: <Globe className="size-4" aria-hidden />,
    label: () => m.website_domains_title(),
  },
  {
    tab: 'email',
    icon: <Mail className="size-4" aria-hidden />,
    label: () => m.website_email_title(),
  },
  {
    tab: 'templates',
    icon: <LayoutTemplate className="size-4" aria-hidden />,
    label: () => m.website_templates_title(),
  },
  {
    tab: 'plugins',
    icon: <Puzzle className="size-4" aria-hidden />,
    label: () => m.website_plugins_title(),
  },
  {
    tab: 'settings',
    icon: <Settings className="size-4" aria-hidden />,
    label: () => m.website_tab_settings(),
  },
]

/**
 * One website, with a menu of its sections. Overview: a to-do list until
 * the website is paid, on and has its password, then the service card
 * with its editor and live site. Settings: everything to manage it, its
 * password and its activity, in one column. Templates: use one in a branch.
 * Plugins: add ours and set them up. Domains: choose its address. Email:
 * mailboxes on its domain, in the menu only where it can be had.
 */
export default function WebsiteDashboard({
  productId,
  slot,
  tab,
}: {
  productId: string
  /** Which of the user's websites. */
  slot: number
  tab: WebsiteTab
}) {
  const [deployment, setDeployment] = useState<Deployment | null>(null)
  /** Raised when something here changed the website. */
  const [changes, setChanges] = useState(0)
  const reload = () => setChanges((count) => count + 1)
  const host = deployment?.hosts[0] ?? null
  const live = deployment?.state === 'running' && host !== null
  const site = useWebsiteStatus(productId, slot, live)
  const email = useWebsiteEmail(productId, slot)
  const hasEmail = Boolean(email.state?.offers.length || email.state?.email)
  const tabs = TABS.filter(
    (item) => item.tab !== 'email' || hasEmail || tab === 'email',
  )

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-medium tracking-tight break-all">
            {deployment
              ? deploymentName(deployment)
              : m.website_dashboard_title()}
          </h1>
          {deployment ? <StateBadge state={deployment.state} /> : null}
        </div>
        <p className={`text-sm break-all ${hintClassName}`}>
          {host
            ? host
            : deployment?.site
              ? deployment.site.address
              : m.website_no_address()}
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-[10.5rem_minmax(0,1fr)] md:gap-10">
        <nav className="min-w-0" aria-label={m.website_nav_aria()}>
          <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 md:flex-col md:overflow-visible">
            {tabs.map((item) => (
              <li key={item.tab} className="shrink-0">
                <Link
                  to="/dashboard/websites/$productId"
                  params={{ productId }}
                  search={{
                    ...(slot > 0 ? { slot } : {}),
                    ...(item.tab === 'overview' ? {} : { tab: item.tab }),
                  }}
                  aria-current={item.tab === tab ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2 rounded-md px-3 py-2 text-sm no-underline transition-colors',
                    item.tab === tab
                      ? 'bg-[var(--surface)] font-medium text-[var(--ink)] ring-1 ring-[var(--line)]'
                      : `${hintClassName} hover:bg-[var(--surface)] hover:text-[var(--ink)]`,
                  )}
                >
                  {item.icon}
                  {item.label()}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 space-y-8">
          {tab === 'overview' && deployment ? (
            <FailedTemplateNotice deployment={deployment} onChanged={reload} />
          ) : null}
          {tab === 'overview' && deployment ? (
            <SetupChecklist
              deployment={deployment}
              productId={productId}
              slot={slot}
              site={site}
            />
          ) : null}

          {tab === 'domains' ? (
            <section className="space-y-5">
              <h2 className="text-base font-medium">
                {m.website_domains_title()}
              </h2>
              <DomainSection
                productId={productId}
                slot={slot}
                deployment={deployment}
                onChanged={reload}
              />
            </section>
          ) : null}

          {tab === 'email' ? (
            <section className="space-y-5">
              <h2 className="text-base font-medium">
                {m.website_email_title()}
              </h2>
              <WebsiteEmailForm
                productId={productId}
                slot={slot}
                email={email}
              />
            </section>
          ) : null}

          {tab === 'templates' && deployment ? (
            <WebsiteTemplates deployment={deployment} onChanged={reload} />
          ) : null}

          {tab === 'plugins' ? (
            <section className="space-y-3">
              <h2 className="text-base font-medium">
                {m.website_plugins_title()}
              </h2>
              {live ? (
                <SitePlugins productId={productId} slot={slot} />
              ) : deployment ? (
                <p className={`text-sm ${hintClassName}`}>
                  {m.website_plugins_not_on()}
                </p>
              ) : null}
            </section>
          ) : null}

          {/* One panel for every section, so it loads and polls once. */}
          <DeploymentPanel
            apiBase="/me/deployments"
            productId={productId}
            slot={slot}
            onChange={setDeployment}
            refresh={changes}
            view={
              tab === 'overview'
                ? 'overview'
                : tab === 'settings'
                  ? 'manage'
                  : 'none'
            }
            manageExtra={<PasswordSection live={live} site={site} />}
            overviewExtra={
              <WebsiteOverviewInfo
                productId={productId}
                slot={slot}
                email={email.state?.email ?? null}
              />
            }
          />
        </div>
      </div>
    </div>
  )
}

/**
 * Where the website opens, one row each: its own domain, or buying one, and
 * its free address, which keeps working next to it.
 */
function DomainSection({
  productId,
  slot,
  deployment,
  onChanged,
}: {
  productId: string
  slot: number
  deployment: Deployment | null
  onChanged: () => void
}) {
  const domains = useWebsiteDomains(productId, slot)
  // Both rows at once, so nothing jumps.
  if (!deployment || (!domains.state && !domains.failed)) {
    return (
      <LoaderCircle
        className={`size-4 animate-spin ${hintClassName}`}
        aria-hidden
      />
    )
  }
  const status = domains.state?.domain?.status
  const settingUp =
    status === 'buy' || status === 'connect' || status === 'activating'
  return (
    <div className="max-w-xl divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] empty:hidden">
      <WebsiteDomainForm productId={productId} slot={slot} domains={domains} />
      {deployment.site ? (
        <div className="p-4 sm:p-5">
          <WebsiteAddressForm
            apiBase="/me/deployments"
            website={deployment}
            submitLabel={m.website_address_change()}
            rowNote={
              deployment.site.customDomain
                ? m.website_address_free_also()
                : settingUp
                  ? m.website_address_free_until()
                  : m.website_address_free()
            }
            onSaved={onChanged}
          />
        </div>
      ) : null}
    </div>
  )
}

type SiteStatus = ReturnType<typeof useWebsiteStatus>

/**
 * Whether the customer has chosen their website's password, asked of the
 * site itself while it runs, and the links to choose or reset it.
 */
function useWebsiteStatus(productId: string, slot: number, live: boolean) {
  const [status, setStatus] = useState<WebsiteStatus | 'loading' | null>(
    'loading',
  )
  const [sending, setSending] = useState(false)
  const [opening, setOpening] = useState(false)
  /** Set once a password page was opened, so coming back re-checks. */
  const awaitingPassword = useRef(false)

  const check = useCallback(async () => {
    setStatus('loading')
    try {
      const response = await fetchWebsiteStatus(productId, slot)
      setStatus(response.success && response.data ? response.data : null)
    } catch {
      setStatus(null)
    }
  }, [productId, slot])

  useEffect(() => {
    if (live) void check()
  }, [check, live])

  useEffect(() => {
    function onFocus() {
      if (!awaitingPassword.current) return
      awaitingPassword.current = false
      void check()
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [check])

  /**
   * Opens a fresh password link in a new tab: the first password, or a new
   * one when forgotten. The tab is opened before the request, inside the
   * click, so the browser does not block it.
   */
  async function choosePassword(forgotten = false) {
    const tab = window.open('', '_blank')
    setOpening(true)
    try {
      const response = forgotten
        ? await fetchWebsitePasswordReset(productId, slot)
        : await fetchWebsitePasswordLink(productId, slot)
      if (!response.success || !response.data) {
        tab?.close()
        toast.error(
          response.message ||
            (forgotten
              ? m.website_reset_password_failed()
              : m.website_check_password_failed()),
        )
        return
      }
      awaitingPassword.current = true
      if (tab) {
        tab.opener = null
        tab.location.href = response.data.url
      } else {
        window.location.href = response.data.url
      }
    } catch {
      tab?.close()
      toast.error(m.common_error_network_short())
    } finally {
      setOpening(false)
    }
  }

  async function sendLink() {
    setSending(true)
    try {
      const response = await sendWebsiteInvitation(productId, slot)
      if (!response.success) {
        toast.error(response.message || m.website_invite_failed())
        return
      }
      toast.success(m.website_invite_sent())
      void check()
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setSending(false)
    }
  }

  return { status, check, choosePassword, sendLink, sending, opening }
}

/**
 * What is left before the website is ready: paid, turned on, password
 * chosen. Gone once the password is chosen, the last step.
 */
function SetupChecklist({
  deployment,
  productId,
  slot,
  site,
}: {
  deployment: Deployment
  productId: string
  slot: number
  site: SiteStatus
}) {
  const { user } = useAuth()
  const email = user?.email ?? ''
  const { status } = site
  const live = deployment.state === 'running'
  /** What the site answered; null when it did not. */
  const checked = status === 'loading' ? null : status
  if (live && status === 'loading') return null
  // On, and busy for a minute: nothing left to do here.
  if (deployment.state === 'applyingTemplate') return null
  if (live && checked?.customer === 'active') return null
  if (live && checked?.customer === 'suspended') {
    return <p className="text-sm">{m.website_check_suspended()}</p>
  }

  const paid = deployment.entitled
  const neverOn = deployment.state === 'notDeployed'
  const turningOn = deployment.state === 'deploying'
  const siteCreated = live && checked !== null && checked.siteCreated
  const continueSetup = (
    <Button asChild size="sm" className="mt-2">
      <Link
        to="/websites/new"
        search={{
          productId,
          ...(slot > 0 ? { slot } : {}),
          step: paid ? 'identity' : 'payment',
        }}
        className="no-underline"
      >
        {m.dep_list_unfinished_continue()}
      </Link>
    </Button>
  )

  return (
    <section className="space-y-4 rounded-lg border border-[var(--line)] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-medium">{m.website_checklist_title()}</h2>
        {live ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void site.check()}
          >
            <RefreshCw className="size-4" aria-hidden />
            {m.website_status_check_again()}
          </Button>
        ) : null}
      </div>
      <ol className="space-y-4 text-sm">
        <ChecklistItem done={paid}>
          <span className="block font-medium">{m.website_check_pay()}</span>
          {!paid && neverOn ? continueSetup : null}
          {!paid && !neverOn ? (
            <span className={`block text-xs ${hintClassName}`}>
              {m.website_check_pay_expired()}
            </span>
          ) : null}
        </ChecklistItem>

        <ChecklistItem done={live}>
          <span className="block font-medium">{m.website_check_turn_on()}</span>
          {paid && neverOn ? (
            <>
              <span className={`block text-xs ${hintClassName}`}>
                {m.website_finish_setup_body()}
              </span>
              {continueSetup}
            </>
          ) : null}
          {turningOn ? (
            <span
              className={`flex items-center gap-1.5 text-xs ${hintClassName}`}
            >
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
              {m.website_check_turning_on()}
            </span>
          ) : null}
          {!live && !neverOn && !turningOn && paid ? (
            <span className={`block text-xs ${hintClassName}`}>
              {m.website_check_turn_on_below()}
            </span>
          ) : null}
        </ChecklistItem>

        <ChecklistItem done={false}>
          <span className="block font-medium">
            {m.website_check_password()}
          </span>
          {live && status === null ? (
            <span className={`block text-xs ${hintClassName}`}>
              {m.website_status_unknown()}
            </span>
          ) : null}
          {live && checked !== null && !checked.siteCreated ? (
            <span className={`block text-xs ${hintClassName}`}>
              {m.website_check_site_waiting()}
            </span>
          ) : null}
          {siteCreated ? (
            <>
              <span className={`block text-xs ${hintClassName}`}>
                {m.website_check_password_body({ email })}
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={site.opening}
                  onClick={() => void site.choosePassword()}
                >
                  {site.opening ? (
                    <LoaderCircle className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <KeyRound className="size-4" aria-hidden />
                  )}
                  {m.website_check_password()}
                </Button>
                <SendLinkButton site={site} />
              </div>
            </>
          ) : null}
          {!live ? (
            <span className={`block text-xs ${hintClassName}`}>
              {m.website_password_not_live()}
            </span>
          ) : null}
        </ChecklistItem>
      </ol>
    </section>
  )
}

function SendLinkButton({ site }: { site: SiteStatus }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={site.sending}
      onClick={() => void site.sendLink()}
    >
      {site.sending ? (
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
      ) : (
        <Mail className="size-4" aria-hidden />
      )}
      {m.website_invite_send()}
    </Button>
  )
}

/**
 * Settings: the editor password in one row, what it is and the one thing
 * to do about it: reset it, choose it, or check again.
 */
function PasswordSection({ live, site }: { live: boolean; site: SiteStatus }) {
  const { user } = useAuth()
  const email = user?.email ?? ''
  const { status } = site

  let text: string
  let action: ReactNode = null
  if (!live) {
    text = m.website_password_not_live()
  } else if (status === 'loading') {
    text = m.website_status_loading()
  } else if (status === null) {
    text = m.website_status_unknown()
    action = (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => void site.check()}
      >
        <RefreshCw className="size-4" aria-hidden />
        {m.website_status_check_again()}
      </Button>
    )
  } else if (status.customer === 'active') {
    text = m.website_password_set({ email })
    action = (
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={site.opening}
        title={m.website_reset_password_hint()}
        onClick={() => void site.choosePassword(true)}
      >
        {site.opening ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
        ) : (
          <KeyRound className="size-4" aria-hidden />
        )}
        {m.website_password_reset()}
      </Button>
    )
  } else if (status.customer === 'suspended') {
    text = m.website_check_suspended()
  } else {
    text = m.website_password_unset()
    action = status.siteCreated ? (
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={site.opening}
        onClick={() => void site.choosePassword()}
      >
        <KeyRound className="size-4" aria-hidden />
        {m.website_check_password()}
      </Button>
    ) : null
  }

  return (
    <section className="space-y-2">
      <h3 className="text-sm font-medium">{m.website_password_title()}</h3>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className={`min-w-0 text-sm ${hintClassName}`}>{text}</p>
        {action}
      </div>
    </section>
  )
}

function ChecklistItem({
  done,
  children,
}: {
  done: boolean
  children: ReactNode
}) {
  return (
    <li className="flex gap-3">
      {done ? (
        <Check
          className="mt-0.5 size-4 shrink-0 text-emerald-600"
          aria-hidden
        />
      ) : (
        <Circle
          className="mt-0.5 size-4 shrink-0 text-[var(--muted)]"
          aria-hidden
        />
      )}
      <div className="min-w-0 space-y-1">{children}</div>
    </li>
  )
}
