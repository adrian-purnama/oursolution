import {
  Activity,
  DatabaseBackup,
  HardDrive,
  Network,
  Server,
  ShieldCheck,
  Wifi,
  Wrench,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { m } from '#/paraglide/messages'

const items = (): Array<{ icon: LucideIcon; title: string; body: string }> => [
  { icon: Zap, title: m.home_lift_power(), body: m.home_lift_power_note() },
  {
    icon: Server,
    title: m.home_lift_hosting(),
    body: m.home_lift_hosting_note(),
  },
  {
    icon: Wifi,
    title: m.home_lift_internet(),
    body: m.home_lift_internet_note(),
  },
  {
    icon: Network,
    title: m.home_lift_network(),
    body: m.home_lift_network_note(),
  },
  {
    icon: HardDrive,
    title: m.home_lift_storage(),
    body: m.home_lift_storage_note(),
  },
  {
    icon: DatabaseBackup,
    title: m.home_lift_backup(),
    body: m.home_lift_backup_note(),
  },
  {
    icon: ShieldCheck,
    title: m.home_lift_security(),
    body: m.home_lift_security_note(),
  },
  {
    icon: Wrench,
    title: m.home_lift_maintenance(),
    body: m.home_lift_maintenance_note(),
  },
  {
    icon: Activity,
    title: m.home_lift_monitoring(),
    body: m.home_lift_monitoring_note(),
  },
]

/**
 * Right after the hero: what we take care of so the customer only has to
 * use what we built.
 */
export default function HeavyLifting() {
  return (
    <section className="border-b border-[var(--line)] bg-white">
      <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
        <div className="mb-8 max-w-2xl sm:mb-12">
          <h2 className="font-display mb-3 text-3xl text-[var(--ink)] sm:text-5xl">
            {m.home_lift_title()}
          </h2>
          <p className="leading-relaxed text-[var(--muted)]">
            {m.home_lift_copy()}
          </p>
        </div>

        <ul className="grid border-t border-[var(--line)] md:grid-cols-2 md:gap-x-12 lg:grid-cols-3">
          {items().map(({ icon: Icon, title, body }) => (
            <li
              key={title}
              className="flex gap-3.5 border-b border-[var(--line)] py-4 sm:py-5"
            >
              <Icon
                className="mt-0.5 size-5 shrink-0 text-[var(--accent)]"
                aria-hidden
              />
              <div>
                <h3 className="font-medium text-[var(--ink)]">{title}</h3>
                <p className="mt-0.5 text-sm leading-relaxed text-[var(--muted)]">
                  {body}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
