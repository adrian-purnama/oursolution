import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ChevronDown } from 'lucide-react'
import { cn } from '#/lib/utils'
import { m } from '#/paraglide/messages'
import { getLocale } from '#/paraglide/runtime'

export type LegalSection = { id: string; title: string; body: ReactNode }

/** What one language of a legal page says. */
export type LegalText = { intro: ReactNode; sections: LegalSection[] }

const linkClass =
  'text-[var(--accent)] underline underline-offset-2 hover:text-[var(--accent-hover)]'

/** A link from one legal page to another. */
export function LegalLink({
  to,
  hash,
  children,
}: {
  to: '/terms' | '/privacy' | '/sending-rules' | '/contact'
  hash?: string
  children: ReactNode
}) {
  return (
    <Link to={to} hash={hash} className={linkClass}>
      {children}
    </Link>
  )
}

/** A link to another company's page, in a new tab. */
export function OutsideLink({
  href,
  children,
}: {
  href: string
  children: ReactNode
}) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={linkClass}>
      {children}
    </a>
  )
}

/** Where a heading counts as reached: just under the sticky header. */
const READING_LINE = 140

/** The section being read, for the list on the left. */
function useCurrentSection(sections: LegalSection[]): string | undefined {
  const [current, setCurrent] = useState(sections[0]?.id)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const { innerHeight, scrollY } = window
      // The last sections may be too short to ever reach the line.
      const atEnd =
        scrollY > 0 &&
        scrollY + innerHeight >= document.documentElement.scrollHeight - 2
      const reached = sections.filter((section) => {
        const top = document
          .getElementById(section.id)
          ?.getBoundingClientRect().top
        return top !== undefined && top <= READING_LINE
      })
      setCurrent((atEnd ? sections : reached).at(-1)?.id ?? sections[0]?.id)
    }
    const onScroll = () => {
      frame ||= requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [sections])
  return current
}

function SectionList({
  sections,
  current,
}: {
  sections: LegalSection[]
  current: string | undefined
}) {
  return (
    <ol className="border-l border-[var(--line)] text-sm leading-snug">
      {sections.map((section, index) => {
        const active = section.id === current
        return (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              aria-current={active ? 'location' : undefined}
              className={cn(
                '-ml-px block border-l-2 py-1.5 pl-3 no-underline transition-colors',
                active
                  ? 'border-[var(--ink)] text-[var(--ink)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]',
              )}
            >
              {index + 1}. {section.title}
            </a>
          </li>
        )
      })}
    </ol>
  )
}

/** Shared layout for the terms, the privacy policy and the sending rules. */
export default function LegalPage({
  title,
  updated,
  text,
}: {
  title: string
  /** The day it last changed, e.g. "2026-12-26". */
  updated: string
  text: LegalText
}) {
  const { intro, sections } = text
  const current = useCurrentSection(sections)
  const date = new Date(updated).toLocaleDateString(
    getLocale() === 'id' ? 'id-ID' : 'en-GB',
    { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' },
  )
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-14 text-[var(--ink)] sm:py-20">
      <p className="mb-2 text-sm text-[var(--muted)]">{m.legal_eyebrow()}</p>
      <h1 className="font-display mb-4 text-4xl sm:text-5xl">{title}</h1>
      <p className="text-sm text-[var(--muted)]">
        {m.legal_last_updated({ date })}
      </p>

      <div className="mt-10 grid gap-8 lg:mt-16 lg:grid-cols-[14.5rem_minmax(0,1fr)] lg:gap-16">
        <details className="group rounded-xl border border-[var(--line)] lg:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
            {m.legal_on_this_page()}
            <ChevronDown
              className="size-4 transition-transform group-open:rotate-180"
              aria-hidden
            />
          </summary>
          <nav aria-label={m.legal_on_this_page()} className="px-4 pb-4">
            <SectionList sections={sections} current={current} />
          </nav>
        </details>

        <aside className="hidden lg:block">
          <nav
            aria-label={m.legal_on_this_page()}
            className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-4"
          >
            <p className="mb-3 pl-3 text-xs font-semibold text-[var(--muted)]">
              {m.legal_on_this_page()}
            </p>
            <SectionList sections={sections} current={current} />
          </nav>
        </aside>

        <article className="max-w-3xl space-y-12 text-[15px] leading-relaxed text-[var(--muted)] [&_strong]:font-semibold [&_strong]:text-[var(--ink)]">
          <div className="space-y-4">{intro}</div>
          {sections.map((section, index) => (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-24 space-y-4 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2"
            >
              <h2 className="text-lg font-semibold tracking-tight text-[var(--ink)]">
                {index + 1}. {section.title}
              </h2>
              {section.body}
            </section>
          ))}
          <p className="border-t border-[var(--line)] pt-6 text-sm">
            {m.legal_questions()}{' '}
            <LegalLink to="/contact">{m.legal_contact_page()}</LegalLink>.
          </p>
        </article>
      </div>
    </main>
  )
}
