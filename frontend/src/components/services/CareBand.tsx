import { Check } from 'lucide-react'
import type { Service } from '#/lib/services'

/** Navy band: "We build it. We run it." and what we look after. */
export default function CareBand({
  care,
}: {
  care: NonNullable<Service['care']>
}) {
  return (
    <section className="bg-[var(--navy)] text-white">
      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-16 sm:py-24 lg:grid-cols-[1fr_1fr] lg:gap-20">
        <div>
          <p className="eyebrow mb-3 !text-white/50">{care.eyebrow}</p>
          <h2 className="font-display mb-4 text-3xl sm:text-5xl">
            {care.title}
          </h2>
          <p className="max-w-md text-lg leading-relaxed text-white/60">
            {care.copy}
          </p>
        </div>
        <ul className="grid content-center gap-3 sm:grid-cols-2">
          {care.points.map((point) => (
            <li
              key={point}
              className="flex items-center gap-3 rounded-2xl border border-white/15 p-5"
            >
              <Check
                className="size-5 shrink-0 text-[var(--accent)]"
                aria-hidden
              />
              <span className="font-medium">{point}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
