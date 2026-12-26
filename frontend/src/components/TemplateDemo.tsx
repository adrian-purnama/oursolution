import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowLeft, Monitor, Smartphone } from 'lucide-react'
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
}: {
  slug: string
  name: string
}) {
  const { appName } = useBranding()
  const [phone, setPhone] = useState(false)

  return (
    <main className="flex h-dvh flex-col bg-[var(--surface)]">
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-[var(--line)] bg-white px-3 sm:px-4">
        <Link
          to="/"
          state={SHOW_HOME_STATE}
          className="inline-flex items-center gap-1.5 text-sm text-[var(--muted)] no-underline hover:text-[var(--ink)]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          <span className="max-sm:sr-only">{appName}</span>
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-center text-sm font-medium">
          {m.demo_title({ name })}
        </h1>
        <div
          role="group"
          aria-label={m.demo_size()}
          className="flex gap-1 max-sm:invisible"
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
    </main>
  )
}
