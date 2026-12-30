import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowLeft, Monitor, Smartphone } from 'lucide-react'
import { DialogTitle } from '#/components/ui/dialog'
import { useBranding } from '#/context/brandingContext'
import { API_BASE_URL } from '#/lib/config'
import { SHOW_HOME_STATE } from '#/lib/home'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/**
 * A website template to click around in, below a thin bar. The demo comes
 * from the API's address, so its scripts cannot reach this app.
 */
export default function TemplateDemo({
  slug,
  name,
  action,
  onBack,
}: {
  slug: string
  name: string
  /** At the end of the bar, e.g. a button to use the template. */
  action?: ReactNode
  /** Shown in a dialog over a page: goes back to it. */
  onBack?: () => void
}) {
  const Frame = onBack ? 'div' : 'main'
  const Title = onBack ? DialogTitle : 'h1'
  const { appName, appLogo } = useBranding()
  const [phone, setPhone] = useState(false)

  return (
    <Frame className="flex h-dvh flex-col bg-[var(--surface)]">
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-[var(--line)] bg-white px-3 sm:px-4">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-full cursor-pointer items-center gap-1.5 text-sm text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {m.website_back()}
          </button>
        ) : (
          <Link
            to="/"
            state={SHOW_HOME_STATE}
            className="inline-flex items-center gap-1.5 text-sm text-[var(--muted)] no-underline hover:text-[var(--ink)]"
          >
            <ArrowLeft className="size-4" aria-hidden />
            <span className="max-sm:sr-only">{appName}</span>
          </Link>
        )}
        <Title className="flex min-w-0 flex-1 items-center justify-center gap-2 text-sm font-medium">
          {appLogo ? (
            <img
              src={appLogo}
              alt=""
              className="size-6 shrink-0 object-contain"
            />
          ) : null}
          <span className="truncate">{m.demo_title({ name })}</span>
        </Title>
        <div
          role="group"
          aria-label={m.demo_size()}
          className={cn(
            'flex gap-1',
            // Unseen, it keeps the title in the middle.
            action ? 'max-sm:hidden' : 'max-sm:invisible',
          )}
        >
          {[
            { value: false, label: m.demo_desktop(), Icon: Monitor },
            { value: true, label: m.demo_phone(), Icon: Smartphone },
          ].map(({ value, label, Icon }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              aria-pressed={phone === value}
              onClick={() => setPhone(value)}
              className={cn(
                'flex size-8 items-center justify-center rounded-md text-[var(--muted)] transition-colors hover:text-[var(--ink)]',
                phone === value && 'bg-[var(--surface)] text-[var(--ink)]',
              )}
            >
              <Icon className="size-4" aria-hidden />
            </button>
          ))}
        </div>
        {action}
      </div>
      <iframe
        src={`${API_BASE_URL}/demo/${encodeURIComponent(slug)}/`}
        title={m.demo_title({ name })}
        // Links that open a new tab (WhatsApp, maps) work as on a real site.
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
        className={cn(
          'mx-auto min-h-0 w-full flex-1 border-0 bg-white',
          phone && 'sm:w-[390px] sm:border-x sm:border-[var(--line)]',
        )}
      />
    </Frame>
  )
}
