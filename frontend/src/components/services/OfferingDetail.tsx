import { Link } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import type { CSSProperties } from 'react'
import CareBand from '#/components/services/CareBand'
import OfferingLink from '#/components/services/OfferingLink'
import OfferingVisual from '#/components/services/OfferingVisual'
import ServiceAction from '#/components/services/ServiceAction'
import VisitorInsights from '#/components/services/VisitorInsights'
import WhatsAppButton from '#/components/WhatsAppButton'
import { OFFERINGS } from '#/lib/offerings'
import type { Offering } from '#/lib/offerings'
import { getService } from '#/lib/services'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'

/** /services/software/<slug>: what one offering does and why it matters. */
export default function OfferingDetail({ offering }: { offering: Offering }) {
  const software = getService('software')!
  const others = OFFERINGS.filter((other) => other.slug !== offering.slug)

  return (
    <main
      className="bg-white text-[var(--ink)]"
      style={{ '--tint': offering.tint } as CSSProperties}
    >
      <section className="relative overflow-hidden border-b border-[var(--line)]">
        <div
          aria-hidden
          className="bg-dot-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_left,black_20%,transparent_65%)]"
        />
        {/* Soft glows in the page's colour and the brand blue. */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 right-[-10%] size-[34rem] rounded-full bg-[var(--tint)] opacity-20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-[-12rem] right-[25%] size-[26rem] rounded-full bg-[var(--accent)] opacity-10 blur-3xl"
        />
        <div className="relative mx-auto max-w-6xl px-6 pt-8 pb-16 sm:pb-24">
          <nav
            aria-label="Breadcrumb"
            className="mb-12 flex flex-wrap items-center gap-1.5 text-sm text-[var(--muted)]"
          >
            <Link
              to="/services/$slug"
              params={{ slug: 'software' }}
              className="inline-flex items-center gap-1.5 no-underline transition hover:text-[var(--ink)]"
            >
              <ArrowLeft className="size-4" aria-hidden />
              {software.name}
            </Link>
            <span aria-hidden>/</span>
            <span aria-current="page" className="text-[var(--ink)]">
              {offering.name}
            </span>
          </nav>

          <div className="grid items-center gap-16 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
            <div>
              <h1 className="font-display mb-5 text-4xl leading-[1.05] sm:text-6xl">
                {offering.title}
              </h1>
              <p className="mb-9 max-w-xl text-lg leading-relaxed text-[var(--muted)]">
                {offering.intro}
              </p>
              <div className="flex flex-wrap gap-3">
                <OfferingActions offering={offering} />
              </div>
            </div>
            <div className="pb-10 lg:pb-0">
              <OfferingVisual slug={offering.slug} />
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-[var(--line)] bg-[var(--surface)]">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <h2 className="font-display mb-10 text-3xl sm:text-4xl">
            {m.offering_what_title()}
          </h2>
          <ul
            className={cn(
              'grid gap-4 sm:grid-cols-2',
              offering.what.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3',
            )}
          >
            {offering.what.map(
              ({ icon: ItemIcon, logo: Logo, title, body }) => (
                <li
                  key={title}
                  className="rounded-2xl border border-[var(--line)] border-t-4 border-t-[var(--tint)] bg-white p-6"
                >
                  {Logo ? (
                    <span className="mb-6 inline-flex size-11 items-center justify-center rounded-xl border border-[var(--line)] bg-white shadow-[0_8px_20px_-12px_rgba(0,32,96,0.35)]">
                      <Logo className="size-6" />
                    </span>
                  ) : (
                    <span className="mb-6 inline-flex size-11 items-center justify-center rounded-xl bg-[var(--tint)] text-white shadow-[0_8px_20px_-8px_var(--tint)]">
                      <ItemIcon className="size-5" aria-hidden />
                    </span>
                  )}
                  <h3 className="mb-1.5 text-base font-semibold">{title}</h3>
                  <p className="text-sm leading-relaxed text-[var(--muted)]">
                    {body}
                  </p>
                </li>
              ),
            )}
          </ul>
        </div>
      </section>

      {offering.ideas ? (
        <section className="border-b border-[var(--line)]">
          <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
            <h2 className="font-display mb-3 max-w-2xl text-3xl sm:text-4xl">
              {offering.ideas.title}
            </h2>
            <p className="mb-12 max-w-xl leading-relaxed text-[var(--muted)]">
              {offering.ideas.copy}
            </p>
            <ul className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {offering.ideas.groups.map(
                ({ icon: GroupIcon, title, tasks }) => (
                  <li key={title}>
                    <h3 className="mb-3 flex items-center gap-2.5 border-b border-[var(--line)] pb-3 text-base font-semibold">
                      <GroupIcon
                        className="size-5 text-[var(--tint)]"
                        aria-hidden
                      />
                      {title}
                    </h3>
                    <ul className="space-y-2">
                      {tasks.map((task) => (
                        <li
                          key={task}
                          className="flex items-start gap-2.5 text-sm text-[var(--muted)]"
                        >
                          <Check
                            className="mt-0.5 size-4 shrink-0 text-[var(--tint)]"
                            aria-hidden
                          />
                          {task}
                        </li>
                      ))}
                    </ul>
                  </li>
                ),
              )}
            </ul>
          </div>
        </section>
      ) : null}

      {offering.insights ? <VisitorInsights /> : null}

      <section className="border-b border-[var(--line)]">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <h2 className="font-display mb-10 text-3xl sm:text-4xl">
            {m.offering_why_title()}
          </h2>
          <ul
            className={cn(
              'grid gap-4',
              offering.why.length === 4 ? 'sm:grid-cols-2' : 'lg:grid-cols-3',
            )}
          >
            {offering.why.map(({ icon: WhyIcon, title, body }, index) => (
              <li
                key={title}
                className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8"
              >
                <div className="mb-5 flex items-center justify-between border-b border-[var(--line)] pb-5">
                  <WhyIcon className="size-6 text-[var(--tint)]" aria-hidden />
                  <span
                    className="font-display text-3xl leading-none text-[var(--ink)]/10"
                    aria-hidden
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="font-display mb-2 text-xl">{title}</h3>
                <p className="leading-relaxed text-[var(--muted)]">{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {software.care ? <CareBand care={software.care} /> : null}

      <section className="border-b border-[var(--line)]">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
          <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display mb-3 max-w-xl text-3xl sm:text-4xl">
                {m.offering_cta_title()}
              </h2>
              <p className="max-w-xl text-[var(--muted)]">
                {m.offering_cta_copy()}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <OfferingActions offering={offering} />
            </div>
          </div>

          <p className="eyebrow mb-4">{software.featuresEyebrow}</p>
          <ul className="grid gap-4 sm:grid-cols-2">
            {others.map(({ slug, icon: OtherIcon, name }) => (
              <li key={slug}>
                <OfferingLink
                  id={slug}
                  className="group flex items-center gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 no-underline transition hover:border-[var(--ink)]/25"
                >
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)]/10 text-[var(--accent)]">
                    <OtherIcon className="size-5" aria-hidden />
                  </span>
                  <span className="text-sm font-semibold text-[var(--ink)]">
                    {name}
                  </span>
                  <ArrowRight
                    className="ml-auto size-4 shrink-0 text-[var(--ink)] transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden
                  />
                </OfferingLink>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  )
}

/** Two ways in: start on your own when the offering allows it, or talk to us. */
function OfferingActions({ offering }: { offering: Offering }) {
  const contact = getService('software')!.primary
  return (
    <>
      <ServiceAction action={offering.start ?? contact} />
      <WhatsAppButton />
    </>
  )
}
