import {
  BarChart3,
  Bot,
  Check,
  Database,
  Globe,
  LayoutDashboard,
  Leaf,
  Package,
  RefreshCw,
  Send,
  Settings,
  Star,
  Truck,
  Users,
  Workflow,
} from 'lucide-react'
import { BRAND_NAME } from '#/lib/config'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/*
 * The four pages shown in the hero's example browser. Each one looks like a
 * different product on purpose, down to its own colors. They only opt in to
 * motion through the data attributes that `playScene` in HeroVisual reads.
 */

const mono = 'font-mono text-[11px]'

/* ------------------------------------------------------------------ */
/* Scene 1: a custom order system                                      */
/* ------------------------------------------------------------------ */

const NAV = [
  { icon: LayoutDashboard, label: () => m.hv_nav_overview() },
  { icon: Package, label: () => m.hv_nav_orders() },
  { icon: Users, label: () => m.hv_nav_customers() },
  { icon: BarChart3, label: () => m.hv_nav_reports() },
  { icon: Settings, label: () => m.hv_nav_settings() },
]

/** Orders per day. Friday is today, so the weekend is still empty. */
const WEEK = [
  { label: () => m.hv_day_mon(), orders: 82 },
  { label: () => m.hv_day_tue(), orders: 97 },
  { label: () => m.hv_day_wed(), orders: 91 },
  { label: () => m.hv_day_thu(), orders: 116 },
  { label: () => m.hv_day_fri(), orders: 128, today: true },
  { label: () => m.hv_day_sat(), orders: 0 },
  { label: () => m.hv_day_sun(), orders: 0 },
]
const BUSIEST = 128

const ORDERS = [
  { name: 'Kedai Senja', detail: '#1048 · 24 kg', total: 'Rp 4.320.000' },
  { name: 'Toko Melati', detail: '#1047 · 10 kg', total: 'Rp 1.800.000' },
  { name: 'Warung Nusa', detail: '#1046 · 6 kg', total: 'Rp 1.080.000' },
  { name: 'Roti Pagi', detail: '#1045 · 15 kg', total: 'Rp 2.700.000' },
]

const statLabel = 'text-xs text-[var(--muted)]'
const statValue = 'font-display mt-1 text-[1.75rem] leading-tight tabular-nums'
const statNote = 'mt-0.5 text-xs text-[var(--muted)]'
const pill =
  'inline-flex h-7 items-center justify-center gap-1 rounded-full px-3 text-xs font-semibold whitespace-nowrap'

export function DashboardScene() {
  return (
    <div className="grid h-full bg-white md:grid-cols-[12rem_1fr]">
      <div className="hidden bg-[var(--surface)] px-3 py-5 md:block">
        <p className="mb-6 flex items-center gap-2.5 px-2 text-sm font-bold">
          <span className="inline-flex size-7 items-center justify-center rounded-lg bg-[var(--navy)] text-xs text-white">
            Y
          </span>
          {m.hv_company()}
        </p>
        <ul className="space-y-1">
          {NAV.map(({ icon: Icon, label }, i) => (
            <li
              key={i}
              className={cn(
                'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px]',
                i === 0
                  ? 'bg-[var(--sky)] font-semibold text-[var(--navy)]'
                  : 'text-[var(--muted)]',
              )}
            >
              <Icon className="size-4" />
              {label()}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col p-5 sm:p-7">
        <div className="flex items-baseline justify-between gap-4">
          <p className="font-display text-xl">{m.hv_orders_overview()}</p>
          <p className="text-xs text-[var(--muted)]">{m.hv_updated()}</p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 border-b border-[var(--line)] pb-6 sm:grid-cols-3">
          <div data-pop>
            <p className={statLabel}>{m.hv_stat_orders()}</p>
            <p data-count={128} className={statValue}>
              128
            </p>
            <p className={cn(statNote, 'font-medium text-emerald-700')}>
              {m.hv_stat_orders_note()}
            </p>
          </div>
          <div data-pop>
            <p className={statLabel}>{m.hv_stat_waiting()}</p>
            <p data-count={9} className={statValue}>
              9
            </p>
            <p className={statNote}>{m.hv_stat_waiting_note()}</p>
          </div>
          <div data-pop className="hidden sm:block">
            <p className={statLabel}>{m.hv_stat_handling()}</p>
            <p className={statValue}>4m 10s</p>
            <p className={statNote}>{m.hv_stat_handling_note()}</p>
          </div>
        </div>

        <div className="mt-6 grid flex-1 gap-8 lg:grid-cols-[1fr_1.2fr]">
          <div data-pop className="flex flex-col">
            <p className="text-sm font-semibold">{m.hv_orders_week()}</p>
            <div className="mt-4 flex min-h-28 flex-1 lg:min-h-44 gap-2">
              {WEEK.map(({ label, orders, today }, i) => (
                <div key={i} className="flex flex-1 flex-col gap-2">
                  <div className="flex flex-1 flex-col justify-end">
                    {orders > 0 && (
                      <span
                        className={cn(
                          'mb-1.5 text-center text-[11px] tabular-nums',
                          today
                            ? 'font-bold text-[var(--accent)]'
                            : 'text-[var(--muted)]',
                        )}
                      >
                        {orders}
                      </span>
                    )}
                    <div
                      data-bar
                      className={cn(
                        'rounded-md',
                        today
                          ? 'bg-[var(--accent)]'
                          : orders
                            ? 'bg-[#b9d0ff]'
                            : 'bg-[var(--line)]',
                      )}
                      style={{
                        height: orders ? `${(orders / BUSIEST) * 82}%` : 4,
                      }}
                    />
                  </div>
                  <span
                    className={cn(
                      'text-center text-[11px]',
                      today ? 'font-bold' : 'text-[var(--muted)]',
                    )}
                  >
                    {label()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold">{m.hv_latest_orders()}</p>
            <ul className="mt-2 divide-y divide-[var(--line)]">
              {ORDERS.map(({ name, detail, total }, i) => (
                <li
                  key={name}
                  data-pop
                  className="flex items-center gap-3 py-3 text-[13px]"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{name}</span>
                    <span className="block truncate text-xs text-[var(--muted)]">
                      {detail}
                    </span>
                  </span>
                  <span className="text-xs whitespace-nowrap tabular-nums">
                    {total}
                  </span>
                  <span className="flex w-24 justify-end">
                    {i === 0 && (
                      <span className="relative">
                        <span
                          data-click
                          className={cn(
                            pill,
                            'min-w-24 bg-[var(--accent)] text-white',
                          )}
                        >
                          {m.hv_approve()}
                        </span>
                        <span
                          data-after
                          className={cn(
                            pill,
                            'absolute inset-0 bg-emerald-100 text-emerald-800',
                          )}
                        >
                          <Check className="size-3.5" />
                          {m.hv_approved()}
                        </span>
                      </span>
                    )}
                    {i === 1 && (
                      <span
                        className={cn(
                          pill,
                          'min-w-24 bg-[var(--sky)] text-[var(--accent-hover)]',
                        )}
                      >
                        {m.hv_approve()}
                      </span>
                    )}
                    {i > 1 && (
                      <span
                        className={cn(
                          pill,
                          'min-w-24',
                          i === 2
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-[var(--surface)] text-[var(--muted)]',
                        )}
                      >
                        {i === 2 ? m.hv_packing() : m.hv_shipped()}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Scene 2: a coffee shop's website                                    */
/* ------------------------------------------------------------------ */

/** The example shop's own brand, nothing to do with ours. */
const SHOP = {
  marigold: '#ffc33d',
  sun: '#ff9b2e',
  espresso: '#2c1610',
  tomato: '#d9401f',
  leaf: '#1f5b45',
  cream: '#fff4dc',
}

const PERKS = [
  {
    icon: Truck,
    title: () => m.hv_perk_1_title(),
    text: () => m.hv_perk_1_text(),
  },
  {
    icon: Leaf,
    title: () => m.hv_perk_2_title(),
    text: () => m.hv_perk_2_text(),
  },
  {
    icon: RefreshCw,
    title: () => m.hv_perk_3_title(),
    text: () => m.hv_perk_3_text(),
  },
]

/** A pouch of coffee with a printed label. */
function CoffeeBag({
  color,
  name,
  className,
}: {
  color: string
  name: [string, string]
  className?: string
}) {
  return (
    <svg viewBox="0 0 200 290" className={className} fill="none">
      {/* Pouch, then its folded sides and the sealed top */}
      <path
        d="M20 14 C13 90 10 200 17 276 Q100 288 183 276 C190 200 187 90 180 14 Z"
        fill={color}
      />
      <path
        d="M20 14 C13 90 10 200 17 276 L30 278 C24 200 27 90 36 14 Z"
        fill="#000"
        opacity="0.16"
      />
      <path
        d="M180 14 C187 90 190 200 183 276 L172 278 C177 200 174 90 166 14 Z"
        fill="#fff"
        opacity="0.16"
      />
      <rect x="18" y="6" width="164" height="26" rx="3" fill={color} />
      <rect
        x="18"
        y="6"
        width="164"
        height="26"
        rx="3"
        fill="#000"
        opacity="0.22"
      />
      <path
        d="M24 13H176M24 19H176M24 25H176"
        stroke="#fff"
        strokeOpacity="0.22"
      />
      {/* Valve */}
      <circle cx="100" cy="52" r="6" fill="#000" opacity="0.25" />
      <circle cx="100" cy="52" r="2" fill="#fff" opacity="0.5" />
      {/* Label: a sun coming up over the hills */}
      <rect x="40" y="76" width="120" height="168" rx="8" fill={SHOP.cream} />
      <circle cx="100" cy="126" r="25" fill={SHOP.sun} />
      <path
        d="M48 138 Q74 112 100 134 T152 128 V156 H48 Z"
        fill={SHOP.espresso}
      />
      <path d="M48 150 Q82 130 152 146 V156 H48 Z" fill={color} />
      <g fill={SHOP.espresso} fontFamily="inherit">
        <text x="50" y="184" fontSize="21" fontWeight="800">
          {name[0]}
        </text>
        <text x="50" y="205" fontSize="21" fontWeight="800">
          {name[1]}
        </text>
        <text x="50" y="229" fontSize="11" fontWeight="600">
          250 g
        </text>
      </g>
    </svg>
  )
}

export function WebsiteScene() {
  return (
    <div
      className="flex h-full flex-col"
      style={{ background: SHOP.marigold, color: SHOP.espresso }}
    >
      <div
        data-pop
        className="flex items-center gap-7 px-5 pt-5 text-[13px] font-medium sm:px-9 sm:pt-6"
      >
        <p className="font-display text-lg">{m.hv_brand()}</p>
        <p className="ml-auto hidden gap-7 sm:flex">
          <span>{m.hv_menu()}</span>
          <span>{m.hv_how()}</span>
          <span>{m.hv_reviews()}</span>
        </p>
        <span className="ml-auto font-bold underline decoration-2 underline-offset-4 sm:ml-0">
          {m.hv_signin()}
        </span>
      </div>

      <div className="relative grid flex-1 overflow-hidden sm:grid-cols-[1.15fr_1fr]">
        <div className="self-center px-5 py-9 sm:py-10 sm:pl-9">
          <p
            data-pop
            className="font-display max-w-[11em] text-[2.25rem] leading-[1.02] md:text-[3.25rem]"
          >
            {m.hv_headline()}
          </p>
          <p data-pop className="mt-4 max-w-sm text-sm leading-relaxed">
            {m.hv_sub()}
          </p>
          <div data-pop className="mt-6 flex flex-wrap items-center gap-5">
            <span
              data-click
              className="rounded-full px-5 py-3 text-sm font-bold"
              style={{ background: SHOP.espresso, color: SHOP.cream }}
            >
              {m.hv_start_order()}
            </span>
            <span className="text-sm font-bold underline decoration-2 underline-offset-4">
              {m.hv_see_menu()}
            </span>
          </div>
          <p
            data-pop
            className="mt-6 flex items-center gap-2 text-xs font-semibold"
          >
            <span className="flex gap-0.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <Star key={i} className="size-3.5 fill-current" />
              ))}
            </span>
            {m.hv_rating()}
          </p>
        </div>

        {/* The bags stand on the strip below. */}
        <div className="relative hidden sm:block">
          <span
            className="absolute -bottom-24 left-1/2 aspect-square w-[27rem] -translate-x-1/2 rounded-full"
            style={{ background: SHOP.sun }}
          />
          <div className="absolute bottom-0 left-1/2 h-72 w-96 -translate-x-1/2">
            <div data-pop className="absolute bottom-0 left-2 w-36">
              <CoffeeBag color={SHOP.leaf} name={['Gayo', 'Wine']} />
            </div>
            <div data-pop className="absolute right-2 bottom-0 w-36">
              <CoffeeBag color={SHOP.espresso} name={['Night', 'Shift']} />
            </div>
            <div
              data-pop
              className="absolute bottom-0 left-1/2 -ml-[5.75rem] w-46"
            >
              <CoffeeBag color={SHOP.tomato} name={['House', 'Blend']} />
            </div>
          </div>
          <div
            data-after
            className="absolute top-5 right-6 flex items-center gap-3 rounded-2xl bg-white py-3 pr-5 pl-3 shadow-[0_16px_32px_-12px_rgba(44,22,16,0.45)]"
          >
            <span
              className="inline-flex size-8 items-center justify-center rounded-full text-white"
              style={{ background: SHOP.leaf }}
            >
              <Check className="size-4" />
            </span>
            <span className="leading-tight">
              <span className="block text-[13px] font-bold">
                {m.hv_new_order()}
              </span>
              <span className="text-xs opacity-75">{m.hv_just_now()}</span>
            </span>
          </div>
        </div>
      </div>

      <div
        className="relative grid gap-4 px-5 py-5 sm:grid-cols-3 sm:gap-6 sm:px-9"
        style={{ background: SHOP.espresso, color: SHOP.cream }}
      >
        {PERKS.map(({ icon: Icon, title, text }, i) => (
          <div key={i} data-pop className="flex items-center gap-3">
            <Icon
              className="size-5 shrink-0"
              style={{ color: SHOP.marigold }}
            />
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-bold">
                {title()}
              </span>
              <span className="block truncate text-xs opacity-80">
                {text()}
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Scene 3: the hosting behind it                                      */
/* ------------------------------------------------------------------ */

/** `slow` is the one day of the last 30 that had a hiccup, if any. */
const SERVICES = [
  {
    icon: Workflow,
    name: () => m.hv_svc_workflow(),
    host: 'flows.yourcompany.com',
    slow: 11,
  },
  {
    icon: Globe,
    name: () => m.hv_svc_site(),
    host: 'www.yourcompany.com',
    slow: -1,
  },
  {
    icon: Database,
    name: () => m.hv_svc_db(),
    host: 'db.yourcompany.com',
    slow: -1,
  },
]

const BACKUPS = [
  { when: () => m.hv_backup_today(), size: '1.2 GB' },
  { when: () => m.hv_backup_yesterday(), size: '1.2 GB' },
]

const DAYS = Array.from({ length: 30 }, (_, i) => i)
const panel = 'rounded-xl bg-white/[0.07]'

export function HostingScene() {
  return (
    <div className="flex h-full flex-col bg-[#041335] p-5 text-white sm:p-7">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-display text-xl">{m.hv_your_services()}</p>
          <p className="mt-1 text-xs text-white/70">
            {m.hv_running({ brand: BRAND_NAME })}
          </p>
        </div>
        <span
          data-click
          className="shrink-0 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-[var(--navy)]"
        >
          {m.hv_deploy_update()}
        </span>
      </div>

      <div className="mt-6 grid flex-1 grid-cols-1 gap-4 md:grid-cols-[1.35fr_1fr]">
        <div className={cn(panel, 'flex flex-col px-5')}>
          <ul className="flex flex-1 flex-col divide-y divide-white/10">
            {SERVICES.map(({ icon: Icon, name, host, slow }, i) => (
              <li
                key={i}
                data-pop
                className="flex flex-1 flex-col justify-center gap-3 py-4"
              >
                <div className="flex items-center gap-3">
                  <Icon className="size-5 shrink-0 text-[var(--soft-blue)]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {name()}
                    </span>
                    <span className={cn(mono, 'block truncate text-white/65')}>
                      {host}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-2 text-xs font-medium text-emerald-300">
                    <span className="size-2 rounded-full bg-emerald-400" />
                    {m.hv_svc_running()}
                  </span>
                </div>
                <div data-wipe className="flex h-5 gap-[3px]">
                  {DAYS.map((day) => (
                    <span
                      key={day}
                      className={cn(
                        'flex-1 rounded-[2px]',
                        day === slow
                          ? 'bg-[var(--amber)]'
                          : 'bg-emerald-400/80',
                      )}
                    />
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <p className="flex items-baseline justify-between border-t border-white/10 py-4 text-xs text-white/70">
            {m.hv_uptime30()}
            <span
              data-count={99.98}
              data-decimals={2}
              data-suffix="%"
              className="font-display text-xl text-white tabular-nums"
            >
              99.98%
            </span>
          </p>
        </div>

        <div className="flex flex-col gap-4">
          {/* The release log fills in once the update is deployed. */}
          <div
            data-pop
            className={cn(
              mono,
              'flex-1 rounded-xl bg-black/35 p-5 leading-relaxed text-white/75',
            )}
          >
            <p>
              <span className="text-[var(--soft-blue)]">$</span> deploy v2.5
            </p>
            <ul className="mt-3 space-y-2">
              {['build', 'test', 'backup', 'release'].map((step, i) => (
                <li
                  key={step}
                  data-after
                  className="hidden items-center gap-2.5 md:flex"
                >
                  <Check className="size-3.5 text-emerald-400" />
                  {step}
                  <span className="ml-auto text-white/60">
                    {['14s', '11s', '6s', '7s'][i]}
                  </span>
                </li>
              ))}
              <li data-after className="font-sans md:pt-2">
                <span className="block text-base font-bold text-white">
                  {m.hv_live()}
                </span>
                <span className="text-xs text-emerald-300">
                  {m.hv_no_downtime()}
                </span>
              </li>
            </ul>
          </div>

          <div data-pop className={cn(panel, 'hidden p-5 md:block')}>
            <p className="text-sm font-semibold">{m.hv_backups()}</p>
            <ul className="mt-3 space-y-2.5">
              {BACKUPS.map(({ when, size }, i) => (
                <li
                  key={i}
                  data-step
                  className="flex items-center gap-2.5 text-[13px] text-white/85"
                >
                  <Check className="size-4 shrink-0 text-emerald-400" />
                  <span className="truncate">{when()}</span>
                  <span className={cn(mono, 'ml-auto shrink-0 text-white/65')}>
                    {size}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Scene 4: the answr chatbot on a client's site                       */
/* ------------------------------------------------------------------ */

const bubble = 'max-w-[85%] rounded-2xl px-3.5 py-2.5'
const visitorBubble = 'self-end rounded-br-sm bg-[var(--accent)] text-white'
const botBubble = 'rounded-bl-sm bg-[var(--sky)]/70'

/** Questions answered per day, as bar heights (percent). */
const QUESTIONS = [38, 52, 47, 66, 58, 81, 74, 92, 70, 85, 78, 100]

export function ChatbotScene() {
  return (
    <div className="grid h-full grid-rows-[auto_1fr] bg-white md:grid-cols-[1fr_24rem] md:grid-rows-1">
      <div className="flex flex-col bg-[var(--accent)] p-5 text-white md:p-9">
        <p className="text-sm font-semibold">{m.hv_answr_title()}</p>
        <div className="mt-4 flex items-end justify-between gap-6 md:mt-6">
          <div data-pop>
            <p
              data-count={86}
              data-suffix="%"
              className="font-display text-6xl leading-[0.9] md:text-[6.5rem] tabular-nums"
            >
              86%
            </p>
            <p className="mt-3 text-sm font-semibold md:text-base">
              {m.hv_answered()}
            </p>
          </div>
          <div data-pop className="text-right">
            <p className="font-display text-3xl">{m.hv_two_sec()}</p>
            <p className="mt-1 text-sm">{m.hv_avg_reply()}</p>
          </div>
        </div>
        <div
          data-pop
          className="mt-10 hidden min-h-32 flex-1 items-end gap-2 md:flex"
        >
          {QUESTIONS.map((value, i) => (
            <div
              key={i}
              data-bar
              className={cn(
                'flex-1 rounded-md',
                i === QUESTIONS.length - 1 ? 'bg-white' : 'bg-white/30',
              )}
              style={{ height: `${value}%` }}
            />
          ))}
        </div>
        <p className="mt-4 hidden text-sm md:block">{m.hv_per_day()}</p>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center gap-3 border-b border-[var(--line)] px-5 py-4">
          <span className="inline-flex size-9 items-center justify-center rounded-full bg-[var(--navy)] text-white">
            <Bot className="size-5" />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-bold">answr</span>
            <span className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--muted)]">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              {m.hv_online()}
            </span>
          </span>
        </div>

        <ul className="flex flex-1 flex-col justify-end gap-3 p-5 text-sm leading-snug">
          <li data-step className={cn(bubble, visitorBubble)}>
            {m.hv_chat_q1()}
          </li>
          <li data-step className={cn(bubble, botBubble, 'self-start')}>
            {m.hv_chat_a1()}
          </li>
          <li data-sent className={cn(bubble, visitorBubble)}>
            {m.hv_chat_q2()}
          </li>
          {/* The dots sit where the reply will be, so nothing shifts. */}
          <li className="relative">
            <span
              data-typing
              className={cn(
                botBubble,
                'absolute top-0 left-0 hidden gap-1 rounded-2xl px-4 py-3.5',
              )}
            >
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  className="size-1.5 rounded-full bg-[var(--muted)] motion-safe:animate-bounce"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </span>
            <div data-reply className={cn(bubble, botBubble, 'w-fit')}>
              {m.hv_chat_a2()}
            </div>
          </li>
        </ul>

        <div className="m-5 mt-0 flex items-center gap-2 rounded-full border border-[var(--line)] py-1.5 pr-1.5 pl-4">
          <span
            data-type={m.hv_chat_q2()}
            className="flex-1 truncate text-sm text-[var(--muted)]"
          >
            {m.hv_ask()}
          </span>
          <span
            data-send
            className="inline-flex size-8 items-center justify-center rounded-full bg-[var(--accent)] text-white"
          >
            <Send className="size-4" />
          </span>
        </div>
      </div>
    </div>
  )
}
