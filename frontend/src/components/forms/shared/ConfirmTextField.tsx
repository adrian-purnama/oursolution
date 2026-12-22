import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { Check, Copy } from 'lucide-react'
import { Input } from '#/components/ui/input'
import { m } from '#/paraglide/messages'

/**
 * "Type X to confirm" for actions that can't be undone. X is a box that
 * copies itself when clicked, so a long name can be pasted.
 */
export default function ConfirmTextField({
  id,
  text,
  value,
  onChange,
}: {
  id: string
  /** What has to be typed; the caller compares it. */
  text: string
  value: string
  onChange: (value: string) => void
}) {
  const [copied, setCopied] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  // After the dialog, and a menu that opened it, have moved the focus.
  useEffect(() => {
    const timer = setTimeout(() => input.current?.focus(), 50)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      input.current?.focus()
    } catch {
      toast.error(m.confirm_copy_failed())
    }
  }

  const Icon = copied ? Check : Copy
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm font-medium">
        <span>{m.panel_type_confirm_1()}</span>
        <button
          type="button"
          aria-label={m.confirm_copy({ text })}
          title={m.confirm_copy({ text })}
          onClick={() => void copy()}
          className="inline-flex max-w-full cursor-pointer items-center gap-2 rounded-md border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-left font-semibold text-[var(--ink)] outline-none hover:border-[var(--ink)] focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <span className="min-w-0 break-all">{text}</span>
          <Icon className="size-3.5 shrink-0 text-[var(--muted)]" aria-hidden />
        </button>
        <span>{m.panel_type_confirm_2()}</span>
        <span className="sr-only" role="status">
          {copied ? m.confirm_copied() : ''}
        </span>
      </div>
      <Input
        ref={input}
        id={id}
        value={value}
        aria-label={`${m.panel_type_confirm_1()} ${text} ${m.panel_type_confirm_2()}`}
        autoComplete="off"
        spellCheck={false}
        className="bg-white"
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
