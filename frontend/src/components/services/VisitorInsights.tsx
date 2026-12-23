import {
  ArrowUp,
  Globe,
  MousePointerClick,
  ShoppingBag,
  Users,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { InstagramMark, WhatsAppMark } from '#/components/BrandMarks'
import { GoogleMark } from '#/components/forms/auth/GoogleButton'
import { m } from '#/paraglide/messages'
import { getLocale } from '#/paraglide/runtime'

/** "Know who visits": what an owner can see about their visitors. */
export default function VisitorInsights() {
  const points = [
    {
      icon: MousePointerClick,
      title: m.insights_p1_title(),
      body: m.insights_p1_body(),
    },
    { icon: Globe, title: m.insights_p2_title(), body: m.insights_p2_body() },
    { icon: Users, title: m.insights_p3_title(), body: m.insights_p3_body() },
    {
      icon: ShoppingBag,
      title: m.insights_p4_title(),
      body: m.insights_p4_body(),
    },
  ]
  return (
    <section className="border-b border-[var(--line)]">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 sm:py-24 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="font-display mb-4 text-3xl sm:text-4xl">
            {m.insights_title()}
          </h2>
          <p className="mb-8 leading-relaxed text-[var(--muted)]">
            {m.insights_copy()}
          </p>
          <ul className="space-y-5">
            {points.map(({ icon: PointIcon, title, body }) => (
              <li key={title} className="flex items-start gap-4">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--tint)] text-white">
                  <PointIcon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="text-base font-semibold">{title}</h3>
                  <p className="text-sm leading-relaxed text-[var(--muted)]">
                    {body}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <InsightsVisual />
      </div>
    </section>
  )
}

/** A sample visitor dashboard. Decorative: the numbers are made up. */
function InsightsVisual() {
  const locale = getLocale()
  const number = new Intl.NumberFormat(locale)
  const country = new Intl.DisplayNames([locale], { type: 'region' })
  const stats = [
    { label: m.insights_visitors(), value: number.format(1248), change: 16 },
    { label: m.insights_visits(), value: number.format(1870), change: 24 },
    { label: m.insights_views(), value: number.format(5320), change: 32 },
  ]
  const days = [42, 55, 48, 70, 62, 88, 76, 58, 66, 81, 73, 94, 85, 100]
  return (
    <div
      aria-hidden
      className="min-w-0 rounded-2xl border border-[var(--line)] bg-white p-4 shadow-[0_24px_60px_-28px_rgba(0,32,96,0.35)] select-none sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="text-sm font-semibold">{m.insights_period()}</span>
        <span className="rounded-full bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--muted)]">
          {m.insights_sample()}
        </span>
      </div>

      <div className="mb-5 grid grid-cols-3 divide-x divide-[var(--line)] rounded-xl border border-[var(--line)]">
        {stats.map(({ label, value, change }) => (
          <div key={label} className="min-w-0 p-3 sm:p-4">
            <span className="block truncate text-xs text-[var(--muted)]">
              {label}
            </span>
            <span className="font-display block text-xl sm:text-2xl">
              {value}
            </span>
            <span className="mt-1 inline-flex items-center gap-0.5 rounded bg-[#dcfce7] px-1.5 py-0.5 text-[11px] font-semibold text-[#15803d]">
              <ArrowUp className="size-3" />
              {change}%
            </span>
          </div>
        ))}
      </div>

      <div className="mb-5 flex h-24 items-end gap-1.5 border-b border-[var(--line)]">
        {days.map((height, index) => (
          <div
            key={index}
            className="flex-1 rounded-t bg-[var(--accent)]/35"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>

      <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        <Breakdown
          title={m.insights_countries()}
          rows={[
            { mark: <Flag code="ID" />, name: country.of('ID'), share: 64 },
            { mark: <Flag code="JP" />, name: country.of('JP'), share: 21 },
            { mark: <Flag code="NL" />, name: country.of('NL'), share: 15 },
          ]}
        />
        <Breakdown
          title={m.insights_sources()}
          rows={[
            { mark: <GoogleMark />, name: 'Google', share: 58 },
            { mark: <InstagramMark />, name: 'Instagram', share: 27 },
            { mark: <WhatsAppMark />, name: 'WhatsApp', share: 15 },
          ]}
        />
        <Breakdown
          title={m.insights_segments()}
          rows={[
            { name: m.insights_segment_new(), share: 55 },
            { name: m.insights_segment_returning(), share: 45 },
            { name: m.insights_segment_abroad(), share: 36 },
          ]}
        />
        <Breakdown
          title={m.insights_products()}
          rows={[
            { name: m.insights_product_1(), share: 46 },
            { name: m.insights_product_2(), share: 33 },
            { name: m.insights_product_3(), share: 21 },
          ]}
        />
      </div>
    </div>
  )
}

function Breakdown({
  title,
  rows,
}: {
  title: string
  rows: { mark?: ReactNode; name?: string; share: number }[]
}) {
  return (
    <div className="min-w-0">
      <span className="mb-2 block text-xs font-semibold">{title}</span>
      <div className="space-y-1">
        {rows.map(({ mark, name, share }) => (
          <div
            key={name}
            className="relative flex items-center gap-2 overflow-hidden rounded-md px-2 py-1.5 text-xs"
          >
            <span
              className="absolute inset-y-0 left-0 rounded-md bg-[var(--accent)]/10"
              style={{ width: `${share}%` }}
            />
            {mark ? (
              <span className="relative inline-flex shrink-0">{mark}</span>
            ) : null}
            <span className="relative min-w-0 flex-1 truncate">{name}</span>
            <span className="relative font-semibold tabular-nums">
              {share}%
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Drawn here: Windows has no flag emoji. */
function Flag({ code }: { code: 'ID' | 'JP' | 'NL' }) {
  return (
    <svg
      viewBox="0 0 18 12"
      className="h-3 w-[18px] rounded-[2px] ring-1 ring-black/10"
    >
      <rect width="18" height="12" fill="#fff" />
      {code === 'ID' ? <rect width="18" height="6" fill="#e70011" /> : null}
      {code === 'JP' ? <circle cx="9" cy="6" r="3.6" fill="#bc002d" /> : null}
      {code === 'NL' ? (
        <>
          <rect width="18" height="4" fill="#ae1c28" />
          <rect y="8" width="18" height="4" fill="#21468b" />
        </>
      ) : null}
    </svg>
  )
}
