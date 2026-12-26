import { useRef } from 'react'
import { ArrowRight } from 'lucide-react'
import HeroBuilders, { BUILD_SECONDS } from '#/components/home/HeroBuilders'
import HeroDomainSearch from '#/components/home/HeroDomainSearch'
import HeroVisual from '#/components/home/HeroVisual'
import WhatsAppButton from '#/components/WhatsAppButton'
import { Button } from '#/components/ui/button'
import { CONTACT_URL } from '#/lib/config'
import { MOTION_OK, gsap, useGSAP } from '#/lib/gsap'
import { m } from '#/paraglide/messages'
import { localizeHref } from '#/paraglide/runtime'

const lineMask = 'block overflow-hidden pb-[0.12em] -mb-[0.12em]'

/**
 * Centered hero: the promise, two ways in, a domain search, and a moving
 * example of what we deliver. On load three teammates' cursors lay
 * the blocks out (see HeroBuilders) and the backdrop keeps breathing; with
 * reduced motion everything is simply there.
 */
export default function HeroSection() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      mm.add(MOTION_OK, () => {
        // The backdrop breathes: the accent grid glows and dims, and the
        // light behind it swells and drifts a little.
        gsap.to('[data-hero-grid-glow]', {
          opacity: 1,
          duration: 3.6,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
        })
        gsap.to('[data-hero-light]', {
          x: 70,
          scale: 1.12,
          opacity: 0.6,
          duration: 7,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
        })
      })
    },
    { scope: root },
  )

  return (
    <section
      ref={root}
      className="relative overflow-hidden border-b border-[var(--line)] bg-white text-[var(--ink)]"
    >
      {/* Backdrop: a faint grid that fades out, under a soft accent light.
          A second grid in the accent color sits on top and slowly glows and
          dims, while the light behind it drifts. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,black,transparent)] bg-[linear-gradient(to_right,rgba(0,32,96,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,32,96,0.06)_1px,transparent_1px)] bg-[size:56px_56px]"
      />
      <div
        aria-hidden
        data-hero-grid-glow
        className="pointer-events-none absolute inset-0 opacity-30 [mask-image:radial-gradient(ellipse_55%_50%_at_50%_0%,black,transparent)] bg-[linear-gradient(to_right,color-mix(in_srgb,var(--accent)_32%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_srgb,var(--accent)_32%,transparent)_1px,transparent_1px)] bg-[size:56px_56px]"
      />
      <div
        aria-hidden
        data-hero-light
        className="pointer-events-none absolute -top-56 left-1/2 h-[30rem] w-[56rem] max-w-none -translate-x-1/2 rounded-full bg-[var(--accent)]/15 blur-3xl"
      />

      <div className="relative mx-auto flex max-w-6xl flex-col items-center px-6 pt-16 text-center sm:pt-24">
        <HeroBuilders />
        <h1 className="font-display mb-5 max-w-4xl text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.05]">
          <span data-build="title1" className={lineMask}>
            <span data-hero-line className="block">
              {m.home_hero_title_1()}
            </span>
          </span>
          <span data-build="title2" className={lineMask}>
            <span data-hero-line className="block text-[var(--accent)]">
              {m.home_hero_title_2()}
            </span>
          </span>
        </h1>

        <p
          data-build="copy"
          data-hero-fade
          className="mb-8 max-w-xl text-base leading-relaxed text-[var(--muted)]"
        >
          {m.home_hero_copy()}
        </p>

        <div
          data-build="actions"
          data-hero-fade
          className="flex w-full flex-col items-center gap-8"
        >
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="rounded-full px-6">
              <a href={localizeHref(CONTACT_URL)} className="no-underline">
                {m.home_hero_cta_primary()}
                <ArrowRight aria-hidden />
              </a>
            </Button>
            <WhatsAppButton />
          </div>
          <HeroDomainSearch />
        </div>

        <div
          data-build="visual"
          data-hero-fade
          className="mt-14 w-full sm:mt-20"
        >
          <HeroVisual introDelay={BUILD_SECONDS} />
        </div>
      </div>
    </section>
  )
}
