import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Globe,
  LayoutDashboard,
  Lock,
  MessageCircle,
  MousePointer2,
  RotateCw,
  Server,
} from 'lucide-react'
import {
  ChatbotScene,
  DashboardScene,
  HostingScene,
  WebsiteScene,
} from '#/components/home/HeroScenes'
import { BRAND_NAME } from '#/lib/config'
import { EASE_OUT, MOTION_OK, gsap, useGSAP } from '#/lib/gsap'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/** The tabs of the example browser: one per kind of thing we deliver. */
const SCENES = [
  {
    get label() {
      return m.hv_tab_dashboard()
    },
    icon: LayoutDashboard,
    url: 'orders.yourcompany.com',
  },
  {
    get label() {
      return m.hv_tab_website()
    },
    icon: Globe,
    url: 'www.yourbrand.com',
  },
  {
    get label() {
      return m.hv_tab_hosting()
    },
    icon: Server,
    url: 'hosting.yourcompany.com',
  },
  {
    get label() {
      return m.hv_tab_chatbot()
    },
    icon: MessageCircle,
    url: 'yourshop.com',
  },
]

/** Seconds a scene stays on screen after its own animation has finished. */
const HOLD = 1.6

type Point = { x: number; y: number }

/**
 * Plays one scene. The markup opts in with data attributes:
 * `data-pop` rises in, `data-bar` grows up, `data-fill` grows right,
 * `data-wipe` is revealed left to right, `data-draw` (its dash length) strokes
 * a ring, `data-count` counts up to its number, `data-step` arrives one after
 * another.
 *
 * Then the cursor uses the page: it clicks `data-click` and `data-after`
 * shows up (one after another if there are several), or it types the text of `data-type` into that field, presses
 * `data-send`, and `data-sent`, `data-typing` and `data-reply` follow.
 *
 * Returns the timeline, a function that puts changed text back, and the two
 * cursor moves so the caller can send it on to the next tab.
 */
function playScene(
  root: HTMLElement,
  scene: HTMLElement,
  cursor: HTMLElement,
  delay: number,
) {
  const q = gsap.utils.selector(scene)
  const tl = gsap.timeline({ delay, defaults: { ease: EASE_OUT } })
  const each = (selector: string, build: (els: Array<HTMLElement>) => void) => {
    const els = q(selector)
    if (els.length) build(els)
  }

  each('[data-pop]', (els) =>
    tl.from(els, { autoAlpha: 0, y: 12, duration: 0.5, stagger: 0.05 }, 0),
  )
  each('[data-bar]', (els) =>
    tl.from(
      els,
      { scaleY: 0, transformOrigin: '50% 100%', duration: 0.8, stagger: 0.06 },
      0.25,
    ),
  )
  each('[data-fill]', (els) =>
    tl.from(
      els,
      { scaleX: 0, transformOrigin: '0% 50%', duration: 1, stagger: 0.12 },
      0.3,
    ),
  )
  each('[data-wipe]', (els) =>
    tl.fromTo(
      els,
      { clipPath: 'inset(0% 100% 0% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'power2.inOut' },
      0.3,
    ),
  )
  each('[data-draw]', (els) =>
    tl.fromTo(
      els,
      {
        strokeDashoffset: (_: number, el: Element) =>
          Number(el.getAttribute('data-draw')),
      },
      { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' },
      0.3,
    ),
  )

  const counters = q('[data-count]').map((el) => {
    const end = Number(el.dataset.count)
    const decimals = Number(el.dataset.decimals ?? 0)
    const suffix = el.dataset.suffix ?? ''
    const write = (value: number) => {
      el.textContent = value.toFixed(decimals) + suffix
    }
    const state = { value: 0 }
    write(0)
    tl.to(
      state,
      {
        value: end,
        duration: 1.3,
        ease: 'power2.out',
        onUpdate: () => write(state.value),
      },
      0.2,
    )
    return () => write(end)
  })

  each('[data-step]', (els) =>
    tl.from(els, { autoAlpha: 0, y: 10, duration: 0.4, stagger: 0.6 }, 0.6),
  )

  const arrow = cursor.querySelector('[data-cursor-arrow]')
  const ring = cursor.querySelector('[data-cursor-ring]')
  const shown = (el: Element) => el.getClientRects().length > 0
  /** Where the cursor points to press `el`, measured when it sets off. */
  const point = (el: Element): Point => {
    const box = el.getBoundingClientRect()
    const base = root.getBoundingClientRect()
    return {
      x: box.left - base.left + box.width / 2,
      y: box.top - base.top + box.height * 0.6,
    }
  }
  const moveTo = (el: Element, at?: gsap.Position) =>
    tl.to(
      cursor,
      {
        x: () => point(el).x,
        y: () => point(el).y,
        duration: 0.9,
        ease: 'power2.inOut',
      },
      at,
    )
  const click = (el: Element) => {
    tl.to(arrow, { scale: 0.78, duration: 0.1, yoyo: true, repeat: 1 })
      .fromTo(
        ring,
        { scale: 0.3, autoAlpha: 0.7 },
        { scale: 1.9, autoAlpha: 0, duration: 0.45, immediateRender: false },
        '<',
      )
      .to(el, { scale: 0.95, duration: 0.1, yoyo: true, repeat: 1 }, '<')
  }

  // The cursor sets off while the last pieces are still settling.
  tl.addLabel('act', Math.max(1.1, tl.duration() - 0.5))

  const target = q('[data-click]').find(shown)
  if (target) {
    moveTo(target, 'act')
    click(target)
    each('[data-after]', (after) =>
      tl.from(after, {
        autoAlpha: 0,
        y: 8,
        scale: 0.92,
        duration: 0.45,
        ease: 'back.out(1.8)',
        stagger: 0.22,
      }),
    )
  }

  let restoreField = () => {}
  const field = q('[data-type]').find(shown)
  const send = q('[data-send]').find(shown)
  if (field && send) {
    const text = field.dataset.type ?? ''
    const placeholder = field.textContent
    const typed = { length: 0 }
    restoreField = () => {
      field.textContent = placeholder
    }

    moveTo(field, 'act')
    click(field)
    tl.set(field, { color: 'var(--ink)' }).to(typed, {
      length: text.length,
      duration: text.length * 0.055,
      ease: 'none',
      onUpdate: () => {
        field.textContent = text.slice(0, Math.round(typed.length))
      },
    })
    moveTo(send, '+=0.2')
    click(send)
    tl.call(restoreField).set(field, { clearProps: 'color' })
    each('[data-sent]', (els) =>
      tl.from(els, { autoAlpha: 0, y: 10, duration: 0.4 }),
    )
    each('[data-typing]', (els) =>
      tl
        .set(els, { display: 'flex' }, '+=0.3')
        .from(els, { autoAlpha: 0, duration: 0.2 })
        .set(els, { display: 'none' }, '+=1.2'),
    )
    each('[data-reply]', (els) =>
      tl.from(els, { autoAlpha: 0, y: 10, duration: 0.4 }),
    )
  }

  const reset = () => {
    counters.forEach((restore) => restore())
    restoreField()
  }

  return { tl, reset, moveTo, click }
}

/**
 * An example of what a client gets, as a browser someone is using: a cursor
 * labelled "You" clicks through a custom dashboard, a website, the hosting
 * behind them and the chatbot, typing a question into the last one, and
 * switches the tabs itself. It waits on a scene while the mouse is over the
 * frame, and the tabs can be clicked for real. With reduced motion there is
 * no cursor, nothing moves and the tabs still work. Purely illustrative.
 */
export default function HeroVisual({
  introDelay = 1.1,
}: {
  /** Seconds to wait on load before the first scene plays. */
  introDelay?: number
}) {
  const root = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  /** Changes scene, first noting where the cursor is so it carries on from there. */
  const show = (index: number) => {
    const cursor = root.current?.querySelector('[data-cursor]')
    if (cursor && pos.current) {
      pos.current.x = Number(gsap.getProperty(cursor, 'x'))
      pos.current.y = Number(gsap.getProperty(cursor, 'y'))
    }
    setActive(index)
  }
  const firstRun = useRef(true)
  const hovered = useRef(false)
  const waiting = useRef(false)
  const timeline = useRef<gsap.core.Timeline | null>(null)
  /** Where the cursor was last, so it carries on from there in the next scene. */
  const pos = useRef<Point | null>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      mm.add(MOTION_OK, () => {
        const frame = root.current
        const scene = frame?.querySelector<HTMLElement>(
          `[data-scene="${active}"]`,
        )
        const cursor = frame?.querySelector<HTMLElement>('[data-cursor]')
        if (!frame || !scene || !cursor) return

        const first = firstRun.current
        firstRun.current = false
        waiting.current = false
        pos.current ??= { x: frame.offsetWidth * 0.7, y: 320 }
        gsap.set(cursor, { x: pos.current.x, y: pos.current.y })

        // On load, wait for the hero itself to fade in first.
        const { tl, reset, moveTo, click } = playScene(
          frame,
          scene,
          cursor,
          first ? introDelay : 0.15,
        )
        timeline.current = tl
        if (first) {
          tl.fromTo(
            cursor,
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.4 },
            0,
          )
        }

        // Rest on the scene, and stay for as long as someone is looking.
        tl.to({}, { duration: HOLD }).call(() => {
          if (!hovered.current) return
          waiting.current = true
          tl.pause()
        })

        // Then the cursor opens the next tab.
        const tabs = frame.querySelectorAll('[data-tab]')
        const nextTab = tabs[(active + 1) % tabs.length]
        moveTo(nextTab)
        click(nextTab)
        tl.call(() => show((active + 1) % SCENES.length))

        const progress = frame.querySelector('[data-tab-progress]')
        if (progress) {
          tl.fromTo(
            progress,
            { scaleX: 0 },
            { scaleX: 1, duration: tl.duration(), ease: 'none' },
            0,
          )
        }

        return reset
      })
    },
    { scope: root, dependencies: [active], revertOnUpdate: true },
  )

  return (
    <div
      ref={root}
      role="group"
      aria-label={m.hv_aria({ brand: BRAND_NAME })}
      className="relative mx-auto max-w-5xl"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') hovered.current = true
      }}
      onPointerLeave={() => {
        hovered.current = false
        if (waiting.current) {
          waiting.current = false
          timeline.current?.resume()
        }
      }}
    >
      <div className="overflow-hidden rounded-t-2xl bg-white text-left shadow-[0_0_0_1px_rgba(0,32,96,0.12),0_40px_90px_-24px_rgba(0,32,96,0.45)]">
        {/* Browser tabs */}
        <div className="flex items-end gap-3 bg-[var(--navy)] px-4 pt-2.5">
          <span aria-hidden className="mb-3 flex gap-1.5 max-sm:hidden">
            <span className="size-2.5 rounded-full bg-white/25" />
            <span className="size-2.5 rounded-full bg-white/25" />
            <span className="size-2.5 rounded-full bg-white/25" />
          </span>
          <div className="flex min-w-0 flex-1 gap-1">
            {SCENES.map(({ label, icon: Icon }, i) => (
              <button
                key={label}
                type="button"
                data-tab
                aria-pressed={i === active}
                onClick={() => {
                  waiting.current = false
                  show(i)
                }}
                className={cn(
                  'relative flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-t-lg px-3 py-2.5 text-[13px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--soft-blue)] focus-visible:ring-inset sm:max-w-40 sm:justify-start',
                  i === active
                    ? 'bg-white font-semibold text-[var(--ink)]'
                    : 'text-white/75 hover:bg-white/10 hover:text-white',
                )}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden />
                <span className="truncate max-sm:sr-only">{label}</span>
                {i === active && (
                  <span
                    data-tab-progress
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-0.5 origin-left bg-[var(--accent)]"
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Address bar */}
        <div
          aria-hidden
          className="flex items-center gap-4 border-b border-[var(--line)] bg-white px-4 py-2 text-[var(--muted)]"
        >
          <span className="flex gap-3 max-sm:hidden">
            <ArrowLeft className="size-4" />
            <ArrowRight className="size-4 opacity-40" />
            <RotateCw className="size-4" />
          </span>
          <span className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-[var(--surface)] px-3.5 py-1.5 text-xs">
            <Lock className="size-3 shrink-0" />
            <span className="truncate text-[var(--ink)]">
              {SCENES[active].url}
            </span>
          </span>
        </div>

        {/* The scenes share one grid cell, so the frame keeps the height of
            the tallest and nothing jumps when they change. */}
        <div aria-hidden className="grid">
          <Scene index={0} active={active}>
            <DashboardScene />
          </Scene>
          <Scene index={1} active={active}>
            <WebsiteScene />
          </Scene>
          <Scene index={2} active={active}>
            <HostingScene />
          </Scene>
          <Scene index={3} active={active}>
            <ChatbotScene />
          </Scene>
        </div>
      </div>

      {/* The visitor's cursor. It is moved from its top left corner. */}
      <div
        aria-hidden
        data-cursor
        className="pointer-events-none absolute top-0 left-0 z-10 motion-reduce:hidden"
      >
        <span
          data-cursor-ring
          className="absolute -top-3 -left-3 size-6 rounded-full border-2 border-[var(--accent)] opacity-0"
        />
        <MousePointer2
          data-cursor-arrow
          className="size-5 origin-top-left fill-[var(--accent)] text-white drop-shadow-[0_1px_2px_rgba(12,12,11,0.35)]"
        />
        <span className="absolute top-4 left-4 rounded-full rounded-tl-sm bg-[var(--accent)] px-2 py-0.5 text-[11px] font-medium text-white ring-1 ring-white/70 shadow-[0_4px_10px_-4px_rgba(12,12,11,0.4)]">
          {m.hv_you()}
        </span>
      </div>
    </div>
  )
}

function Scene({
  index,
  active,
  children,
}: {
  index: number
  active: number
  children: ReactNode
}) {
  return (
    <div
      data-scene={index}
      className={cn(
        'col-start-1 row-start-1 min-w-0 transition-[opacity,visibility] duration-500',
        index === active ? 'visible opacity-100' : 'invisible opacity-0',
      )}
    >
      {children}
    </div>
  )
}
