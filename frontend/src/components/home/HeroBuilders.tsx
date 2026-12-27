import { useRef } from 'react'
import {
  BUILDERS,
  BuildFrame,
  BuilderCursor,
  MOVE,
  offscreen,
} from '#/components/home/builders'
import { EASE_OUT, MOTION_OK, gsap, useGSAP } from '#/lib/gsap'

/**
 * One block of the hero per builder. `target` matches a `data-build`
 * element; `at` is when the builder sets off; `pad` is the room between the
 * block and its frame.
 */
const JOBS = [
  { target: 'title', at: 0, pad: 12 },
  { target: 'intro', at: 0.3, pad: 12 },
  { target: 'visual', at: 0.6, pad: 0 },
] as const

/** Seconds until the last block is in, for whatever plays after. */
export const BUILD_SECONDS = 1.9

/** Screens that get the lighter version. */
export const PHONE = '(max-width: 639px)'

/** Longest the hero stays hidden waiting for the page to load. */
const MAX_WAIT_MS = 1500

/** Fully shown, with room around the block for its shadow. */
const SHOWN = 'inset(-100px -100px -100px -100px)'

/**
 * The hero's entrance in three parts: the headline, the text with its
 * buttons, and the example browser. For each, a labelled cursor flies in,
 * drags out a selection frame, and the block is drawn in place under it.
 * On phones only the first two get a cursor; the browser, which is costly
 * to redraw, just rises in.
 *
 * Place it as a child of the hero's positioned container, with the
 * `data-build` blocks as its siblings; they start hidden through
 * `data-hero-fade`. With reduced motion nothing here shows and the hero is
 * simply there.
 */
export default function HeroBuilders() {
  const overlay = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        // The container, found from here: a parent's own ref is not attached
        // yet when this first runs.
        const root = overlay.current?.parentElement
        if (!root) return
        const q = gsap.utils.selector(root)
        // Read once: turning the phone must not play the entrance again.
        const phone = window.matchMedia(PHONE).matches
        // Held until styles and fonts are in, so the frames fit the text.
        const master = gsap.timeline({ paused: true })
        let cancelled = false
        void pageReady().then(() => {
          if (!cancelled) master.delay(0.1).play()
        })

        for (const [index, { target, at, pad }] of JOBS.entries()) {
          const block = q(`[data-build="${target}"]`).at(0)
          const cursor = q(`[data-builder="${index}"]`).at(0)
          const frame = q(`[data-build-frame="${target}"]`).at(0)
          if (!block || !cursor || !frame) continue

          if (phone && target === 'visual') {
            master.fromTo(
              block,
              { opacity: 0, y: 32 },
              {
                opacity: 1,
                y: 0,
                duration: 0.8,
                ease: EASE_OUT,
                clearProps: 'transform',
              },
              at + 0.4,
            )
            continue
          }

          const builder = BUILDERS[index]
          const start = offscreen(root, builder.from)
          gsap.set(cursor, { x: start.x, y: start.y, autoAlpha: 1 })

          // Measured once, as each step starts. Nothing is measured while
          // it moves: that is what made phones stutter.
          const left = () => block.offsetLeft - pad
          const top = () => block.offsetTop - pad
          const width = () => block.offsetWidth + pad * 2
          // A tall block (the visual) is framed only down to the fold.
          const height = () =>
            Math.min(block.offsetHeight + pad * 2, window.innerHeight * 0.45)

          const tl = gsap
            .timeline()
            .to(cursor, { x: left, y: top, duration: 0.6, ease: 'power2.out' })
            .addLabel('drag')
            .set(block, { opacity: 1 }, 'drag')
            .set(
              frame,
              { x: left, y: top, width: 0, height: 0, autoAlpha: 1 },
              'drag',
            )
            .to(frame, { width, height, ...MOVE }, 'drag')
            .to(
              cursor,
              {
                x: () => left() + width(),
                y: () => top() + height(),
                ...MOVE,
              },
              'drag',
            )
            // Same distance and easing as the frame, so the two stay together.
            .fromTo(
              block,
              { clipPath: () => clip(block, pad, 0, 0) },
              {
                clipPath: () => clip(block, pad, width(), height()),
                ...MOVE,
                immediateRender: false,
              },
              'drag',
            )
            .addLabel('done')
            // Whatever the frame did not cover is drawn in after it.
            .to(
              block,
              {
                clipPath: SHOWN,
                duration: 0.5,
                ease: 'power2.out',
                clearProps: 'clipPath',
              },
              'done',
            )
            .to(frame, { autoAlpha: 0, duration: 0.45 }, 'done+=0.2')
            // Off it goes, out its own side of the screen.
            .to(
              cursor,
              {
                x: () => offscreen(root, builder.to).x,
                y: () => offscreen(root, builder.to).y,
                duration: 0.7,
                ease: 'power2.in',
              },
              'done',
            )
            // Gone for good, also when the screen is turned or resized.
            .set(cursor, { autoAlpha: 0 })
          master.add(tl, at)
        }
        return () => {
          cancelled = true
        }
      })
    },
    { scope: overlay },
  )

  return (
    <div
      ref={overlay}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-20 motion-reduce:hidden"
    >
      {JOBS.map(({ target }, index) => (
        <BuildFrame
          key={target}
          builder={BUILDERS[index]}
          data-build-frame={target}
        />
      ))}

      {BUILDERS.map((builder, index) => (
        <BuilderCursor
          key={builder.name}
          builder={builder}
          data-builder={index}
        />
      ))}
    </div>
  )
}

/**
 * The clip that shows `block` only under a frame of this size, dragged from
 * `pad` outside the block's top left corner.
 */
function clip(block: HTMLElement, pad: number, width: number, height: number) {
  const right = block.offsetWidth + pad - width
  const bottom = block.offsetHeight + pad - height
  return `inset(${-pad}px ${right}px ${bottom}px ${-pad}px)`
}

/**
 * Resolves once styles and fonts are in, so layout is final, or after
 * `MAX_WAIT_MS`: on a slow connection the headline should not wait longer.
 */
async function pageReady(): Promise<void> {
  const loaded = async () => {
    if (document.readyState !== 'complete') {
      await new Promise((resolve) =>
        window.addEventListener('load', resolve, { once: true }),
      )
    }
    await document.fonts.ready
  }
  await Promise.race([
    loaded(),
    new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS)),
  ])
}
