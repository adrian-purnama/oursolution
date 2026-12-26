import { formatStorage } from '#/lib/email'
import type { EmailStorage } from '#/lib/email'
import { m } from '#/paraglide/messages'
import { getLocale } from '#/paraglide/runtime'

/** "1.2 GB of 10 GB used", with a bar that turns red when almost full. */
export default function StorageBar({
  storage,
  textClassName = 'text-sm',
}: {
  storage: EmailStorage
  textClassName?: string
}) {
  const { usedBytes, limitBytes } = storage
  const percent =
    limitBytes > 0 ? Math.min(100, (usedBytes / limitBytes) * 100) : 0
  const text = m.email_storage({
    used: formatStorage(usedBytes, getLocale()),
    total: formatStorage(limitBytes, getLocale()),
  })
  return (
    <div className="w-full max-w-64 space-y-1.5">
      <p className={textClassName}>{text}</p>
      <div
        role="progressbar"
        aria-label={m.email_storage_label()}
        aria-valuenow={Math.round(percent)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={text}
        className="h-1.5 overflow-hidden rounded-full bg-[var(--line)]"
      >
        <div
          className={`h-full rounded-full ${percent >= 90 ? 'bg-[var(--destructive)]' : 'bg-primary'}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
