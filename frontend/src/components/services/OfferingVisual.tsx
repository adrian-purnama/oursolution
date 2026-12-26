import {
  BadgeCheck,
  Bell,
  MessageCircle,
  Search,
  ShoppingBag,
  Star,
  TrendingUp,
} from 'lucide-react'
import WorkflowVisual from '#/components/services/WorkflowVisual'
import type { OfferingSlug } from '#/lib/offerings'
import { m } from '#/paraglide/messages'

/** Google's four colours, for the search mock-up. */
const G = {
  blue: '#4285F4',
  red: '#EA4335',
  yellow: '#FBBC05',
  green: '#34A853',
}

const card =
  'rounded-2xl border border-[var(--line)] bg-white shadow-[0_24px_60px_-28px_rgba(0,32,96,0.35)]'

/** The picture beside an offering page's headline. Decorative only. */
export default function OfferingVisual({ slug }: { slug: OfferingSlug }) {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md select-none">
      {slug === 'website' ? (
        <SearchVisual />
      ) : slug === 'umkm-catalog' ? (
        <CatalogVisual />
      ) : slug === 'web-store' ? (
        <StoreVisual />
      ) : slug === 'business-automation' ? (
        <WorkflowVisual />
      ) : (
        <DashboardVisual />
      )}
    </div>
  )
}

/** A search for the company, with its site as the first result. */
function SearchVisual() {
  const letters: [string, string][] = [
    ['G', G.blue],
    ['o', G.red],
    ['o', G.yellow],
    ['g', G.blue],
    ['l', G.green],
    ['e', G.red],
  ]
  return (
    <>
      <div className={`${card} p-5 sm:p-6`}>
        <div className="mb-4 flex items-center gap-3">
          <span className="font-sans text-2xl font-semibold tracking-tight">
            {letters.map(([letter, color], index) => (
              <span key={index} style={{ color }}>
                {letter}
              </span>
            ))}
          </span>
          <span className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-[var(--line)] px-3 py-1.5 text-sm text-[var(--ink)]">
            <Search className="size-4 shrink-0" style={{ color: G.blue }} />
            <span className="truncate">{m.mock_search_query()}</span>
          </span>
        </div>

        <div className="rounded-xl bg-[var(--surface)] p-4">
          <div className="mb-1 flex items-center gap-2 text-xs text-[var(--muted)]">
            <span className="inline-flex size-6 items-center justify-center rounded-full bg-[var(--tint)] text-[10px] font-bold text-white">
              Y
            </span>
            yourcompany.com
          </div>
          <p
            className="mb-1 text-[15px] font-medium"
            style={{ color: '#1a0dab' }}
          >
            {m.mock_result_title()}
          </p>
          <div className="mb-2 flex items-center gap-1 text-xs text-[var(--muted)]">
            <span className="font-medium text-[var(--ink)]">4.9</span>
            {[0, 1, 2, 3, 4].map((star) => (
              <Star
                key={star}
                className="size-3.5"
                style={{ color: G.yellow, fill: G.yellow }}
              />
            ))}
            <span>(128)</span>
          </div>
          <p className="mb-3 text-xs leading-relaxed text-[var(--muted)]">
            {m.mock_result_snippet()}
          </p>
          <div className="flex flex-wrap gap-2">
            {[
              m.mock_link_services(),
              m.mock_link_work(),
              m.mock_link_contact(),
            ].map((link) => (
              <span
                key={link}
                className="rounded-full border border-[var(--line)] bg-white px-3 py-1 text-xs font-medium"
                style={{ color: '#1a0dab' }}
              >
                {link}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-2 opacity-60">
          <div className="h-2.5 w-2/3 rounded-full bg-[var(--line)]" />
          <div className="h-2.5 w-1/2 rounded-full bg-[var(--line)]" />
        </div>
      </div>

      <div
        className={`${card} absolute -right-3 -bottom-8 flex max-w-[15rem] items-start gap-3 p-3.5 sm:-right-8`}
      >
        <span
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-white"
          style={{ backgroundColor: '#25D366' }}
        >
          <MessageCircle className="size-5" />
        </span>
        <span className="min-w-0">
          <span className="block text-[11px] text-[var(--muted)]">
            {m.mock_chat_from()}
          </span>
          <span className="block text-sm font-medium text-[var(--ink)]">
            {m.mock_chat()}
          </span>
        </span>
      </div>
    </>
  )
}

const PRODUCTS = [
  { from: '#ffb020', to: '#f97316', price: 'Rp 125.000' },
  { from: '#7fa8ff', to: '#035bfe', price: 'Rp 89.000' },
  { from: '#5eead4', to: '#16a34a', price: 'Rp 160.000' },
  { from: '#fda4af', to: '#ef4444', price: 'Rp 75.000' },
]

/** The product tiles shared by the catalogue and the store. */
function ProductGrid() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {PRODUCTS.map(({ from, to, price }) => (
        <div
          key={price}
          className="rounded-xl border border-[var(--line)] p-2.5"
        >
          <div
            className="mb-2.5 flex aspect-[4/3] items-center justify-center rounded-lg"
            style={{
              backgroundImage: `linear-gradient(135deg, ${from}, ${to})`,
            }}
          >
            <ShoppingBag className="size-7 text-white/90" />
          </div>
          <div className="mb-1.5 h-2 w-3/4 rounded-full bg-[var(--line)]" />
          <span className="text-xs font-semibold text-[var(--ink)]">
            {price}
          </span>
        </div>
      ))}
    </div>
  )
}

/** Product tiles with an order-on-WhatsApp button instead of a checkout. */
function CatalogVisual() {
  return (
    <div className={`${card} p-5 sm:p-6`}>
      <ProductGrid />
      <div
        className="mt-4 flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-[var(--navy)]"
        style={{ backgroundColor: '#25D366' }}
      >
        <MessageCircle className="size-4.5" />
        {m.mock_order_whatsapp()}
      </div>
    </div>
  )
}

/** Product tiles, a checkout and a new-order toast. */
function StoreVisual() {
  return (
    <>
      <div className={`${card} p-5 sm:p-6`}>
        <ProductGrid />

        <div className="mt-4 rounded-xl bg-[var(--surface)] p-4">
          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="text-[var(--muted)]">{m.mock_total()}</span>
            <span className="font-display text-lg text-[var(--ink)]">
              Rp 374.000
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {['QRIS', 'E-wallet', m.mock_bank_transfer()].map(
              (method, index) => (
                <span
                  key={method}
                  className="rounded-full px-3 py-1 text-xs font-semibold"
                  style={
                    index === 0
                      ? { backgroundColor: 'var(--tint)', color: 'white' }
                      : { backgroundColor: 'white', color: 'var(--ink)' }
                  }
                >
                  {method}
                </span>
              ),
            )}
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-[#dcfce7] px-2.5 py-1 text-xs font-semibold text-[#15803d]">
              <BadgeCheck className="size-3.5" />
              {m.mock_paid()}
            </span>
          </div>
        </div>
      </div>

      <div
        className={`${card} absolute -top-6 -right-3 flex items-center gap-3 p-3.5 sm:-right-8`}
      >
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--amber)] text-[var(--navy)]">
          <Bell className="size-4.5" />
        </span>
        <span>
          <span className="block text-sm font-semibold text-[var(--ink)]">
            {m.mock_new_order()}
          </span>
          <span className="block text-[11px] text-[var(--muted)]">
            {m.mock_new_order_note()}
          </span>
        </span>
      </div>
    </>
  )
}

/** Sales chart, stock levels and today's customer follow-ups. */
function DashboardVisual() {
  const bars = [38, 52, 44, 63, 58, 76, 92]
  const stock = [
    { level: 82, color: '#16a34a' },
    { level: 55, color: '#035bfe' },
    { level: 18, color: '#f97316', low: true },
  ]
  const people = [
    { initials: 'AR', color: '#f97316' },
    { initials: 'DS', color: '#16a34a' },
    { initials: 'MN', color: '#035bfe' },
  ]
  return (
    <>
      <div className={`${card} p-5 sm:p-6`}>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <span className="block text-xs text-[var(--muted)]">
              {m.mock_sales_month()}
            </span>
            <span className="font-display text-2xl text-[var(--ink)]">
              Rp 48,2 jt
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#dcfce7] px-2.5 py-1 text-xs font-semibold text-[#15803d]">
            <TrendingUp className="size-3.5" />
            12%
          </span>
        </div>
        <div className="mb-5 flex h-28 items-end gap-2">
          {bars.map((height, index) => (
            <div
              key={index}
              className="flex-1 rounded-t-md"
              style={{
                height: `${height}%`,
                backgroundColor:
                  index === bars.length - 1 ? 'var(--tint)' : 'var(--sky)',
              }}
            />
          ))}
        </div>

        <span className="mb-2 block text-xs font-semibold text-[var(--ink)]">
          {m.mock_stock()}
        </span>
        <div className="space-y-2.5">
          {stock.map(({ level, color, low }) => (
            <div key={color} className="flex items-center gap-3">
              <div className="h-2 w-16 rounded-full bg-[var(--line)]" />
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface)]">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${level}%`, backgroundColor: color }}
                />
              </div>
              {low ? (
                <span className="rounded-full bg-[#ffedd5] px-2 py-0.5 text-[10px] font-semibold text-[#c2410c]">
                  {m.mock_low_stock()}
                </span>
              ) : (
                <span className="w-[3.25rem]" />
              )}
            </div>
          ))}
        </div>
      </div>

      <div
        className={`${card} absolute -right-3 -bottom-10 w-60 p-4 sm:-right-8`}
      >
        <span className="mb-3 block text-xs font-semibold text-[var(--ink)]">
          {m.mock_follow_up()}
        </span>
        <div className="space-y-2.5">
          {people.map(({ initials, color }) => (
            <div key={initials} className="flex items-center gap-2.5">
              <span
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                style={{ backgroundColor: color }}
              >
                {initials}
              </span>
              <div className="h-2 flex-1 rounded-full bg-[var(--line)]" />
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: color }}
              />
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
