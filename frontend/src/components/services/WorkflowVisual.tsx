import { useRef } from 'react'
import {
  Bot,
  ChartColumn,
  Check,
  CircleCheckBig,
  Package,
  Receipt,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { WhatsAppMark } from '#/components/BrandMarks'
import { MOTION_OK, gsap, useGSAP } from '#/lib/gsap'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/** The lines between the steps, on the canvas's 400 x 400 grid. */
const EDGES = [
  { step: 'ai', d: 'M200 82 V156' },
  { step: 'out', d: 'M200 212 C200 262 68 236 68 284' },
  { step: 'out', d: 'M200 212 V284' },
  { step: 'out', d: 'M200 212 C200 262 332 236 332 284' },
]

/**
 * A workflow running: an order comes in on WhatsApp, AI reads it, and the
 * invoice, stock and report follow. It repeats; with reduced motion it is
 * shown finished.
 */
export default function WorkflowVisual() {
  const root = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(root)
        const pulse = {
          keyframes: { strokeOpacity: [0, 1, 1, 0] },
          strokeDashoffset: -100,
          duration: 0.9,
          ease: 'power1.inOut',
        }
        const done = { scale: 1, duration: 0.35, ease: 'back.out(2.5)' }
        const pop = { scale: 1.05, duration: 0.18, yoyo: true, repeat: 1 }

        gsap.set(q('[data-pulse]'), { strokeDashoffset: 25 })
        gsap.set(q('[data-check]'), { scale: 0 })
        gsap.set(q('[data-toast]'), { autoAlpha: 0, y: 12 })

        gsap
          .timeline({ repeat: -1, repeatDelay: 0.6, delay: 0.4 })
          .to(q('[data-node="order"]'), pop)
          .to(q('[data-node="order"] [data-check]'), done, '<')
          .to(q('[data-pulse="ai"]'), pulse)
          .to(q('[data-node="ai"]'), pop, '-=0.15')
          .to(q('[data-node="ai"] [data-check]'), done, '+=0.5')
          .to(q('[data-pulse="out"]'), { ...pulse, stagger: 0.15 })
          .to(q('[data-node="out"]'), { ...pop, stagger: 0.15 }, '-=0.45')
          .to(
            q('[data-node="out"] [data-check]'),
            { ...done, stagger: 0.15 },
            '<',
          )
          .to(q('[data-toast]'), { autoAlpha: 1, y: 0, duration: 0.4 })
          .to(
            q('[data-check]'),
            { scale: 0, duration: 0.25, ease: 'power1.in' },
            '+=2.6',
          )
          .to(q('[data-toast]'), { autoAlpha: 0, duration: 0.25 }, '<')
      })
    },
    { scope: root },
  )

  return (
    <div ref={root} className="relative">
      <div className="bg-dot-grid relative aspect-square overflow-hidden rounded-2xl border border-[var(--line)] bg-white shadow-[0_24px_60px_-28px_rgba(0,32,96,0.35)]">
        <svg
          viewBox="0 0 400 400"
          fill="none"
          strokeLinecap="round"
          className="absolute inset-0 size-full"
        >
          {EDGES.map(({ d }) => (
            <path key={d} d={d} stroke="var(--line)" strokeWidth={2.5} />
          ))}
          {EDGES.map(({ step, d }) => (
            <path
              key={d}
              d={d}
              data-pulse={step}
              pathLength={100}
              stroke="var(--tint)"
              strokeWidth={4}
              strokeDasharray="25 200"
              strokeOpacity={0}
            />
          ))}
        </svg>

        <Node
          step="order"
          className="top-[7%] left-1/2 w-[80%] -translate-x-1/2 sm:w-[64%]"
          icon={<WhatsAppMark className="size-5" />}
          title={m.mock_flow_order()}
          note={m.mock_flow_order_text()}
        />
        <Node
          step="ai"
          className="top-[39%] left-1/2 w-[70%] -translate-x-1/2 sm:w-[58%]"
          icon={<Bot className="size-5 text-[var(--tint)]" />}
          title={m.mock_flow_ai()}
        />
        <Node
          step="out"
          stacked
          className="top-[70%] left-[3%] w-[28%]"
          icon={<Receipt className="size-5 text-[#f97316]" />}
          title={m.mock_flow_invoice()}
        />
        <Node
          step="out"
          stacked
          className="top-[70%] left-[36%] w-[28%]"
          icon={<Package className="size-5 text-[var(--accent)]" />}
          title={m.mock_flow_stock()}
        />
        <Node
          step="out"
          stacked
          className="top-[70%] left-[69%] w-[28%]"
          icon={<ChartColumn className="size-5 text-[#8b5cf6]" />}
          title={m.mock_flow_report()}
        />
      </div>

      <div
        data-toast
        className="absolute -right-3 -bottom-15 flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-white p-3.5 shadow-[0_24px_60px_-28px_rgba(0,32,96,0.35)] sm:-right-8 sm:-bottom-10"
      >
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#dcfce7] text-[#15803d]">
          <CircleCheckBig className="size-4.5" />
        </span>
        <span>
          <span className="block text-sm font-semibold text-[var(--ink)]">
            {m.mock_flow_done()}
          </span>
          <span className="block text-[11px] text-[var(--muted)]">
            {m.mock_flow_done_note()}
          </span>
        </span>
      </div>
    </div>
  )
}

/** One step of the workflow; its check appears when it has run. */
function Node({
  step,
  stacked = false,
  className,
  icon,
  title,
  note,
}: {
  step: string
  /** Icon above the text, for the narrow ones. */
  stacked?: boolean
  className?: string
  icon: ReactNode
  title: string
  note?: string
}) {
  return (
    <div className={cn('absolute', className)}>
      <div
        data-node={step}
        className={cn(
          'relative flex items-center rounded-xl border border-[var(--line)] bg-white shadow-[0_8px_20px_-12px_rgba(0,32,96,0.35)]',
          stacked
            ? 'flex-col gap-1 px-1.5 py-2 text-center sm:gap-1.5 sm:py-3'
            : 'gap-3 p-3',
        )}
      >
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface)]">
          {icon}
        </span>
        <span className="min-w-0">
          <span
            className={cn(
              'block leading-tight font-semibold text-[var(--ink)]',
              stacked ? 'text-xs' : 'text-sm',
            )}
          >
            {title}
          </span>
          {note ? (
            <span className="mt-0.5 block text-xs text-[var(--muted)]">
              {note}
            </span>
          ) : null}
        </span>
        <span
          data-check
          className="absolute -top-2 -right-2 inline-flex size-5 items-center justify-center rounded-full bg-[#16a34a] text-white"
        >
          <Check className="size-3" strokeWidth={3} />
        </span>
      </div>
    </div>
  )
}
