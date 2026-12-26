import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { FileArchive, LoaderCircle } from 'lucide-react'
import { hintClassName } from '#/lib/ui-classes'
import { cn } from '#/lib/utils'

/** Why these files can't be used as the one ZIP, or null. */
export function zipProblem(files: FileList, maxBytes: number): string | null {
  if (files.length > 1) return 'Add one ZIP at a time'
  const file = files[0]
  if (!file.name.toLowerCase().endsWith('.zip')) return 'That is not a ZIP file'
  if (file.size > maxBytes) {
    return `The ZIP can be at most ${maxBytes / 1024 / 1024} MB`
  }
  return null
}

/**
 * Where a ZIP is dropped or chosen. While it is shown, a file dropped anywhere
 * on the page counts, so a near miss doesn't make the browser open it.
 */
export default function ZipDropzone({
  label,
  text = 'Drag the ZIP here, or click to choose it',
  hint,
  maxBytes,
  busy,
  onPick,
  onProblem,
}: {
  /** What the ZIP is, for screen readers. */
  label: string
  text?: string
  hint?: string
  maxBytes: number
  busy: boolean
  onPick: (file: File) => void
  onProblem: (problem: string) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  function pick(files: FileList | null) {
    if (busy || !files || files.length === 0) return
    const problem = zipProblem(files, maxBytes)
    if (problem) onProblem(problem)
    else onPick(files[0])
  }

  const handleDragOver = useEffectEvent((event: DragEvent) => {
    if (!event.dataTransfer?.types.includes('Files')) return
    event.preventDefault()
    if (!busy) setDragging(true)
  })
  const handleDrop = useEffectEvent((event: DragEvent) => {
    if (!event.dataTransfer?.types.includes('Files')) return
    event.preventDefault()
    setDragging(false)
    pick(event.dataTransfer.files)
  })

  useEffect(() => {
    const onDragOver = (event: DragEvent) => handleDragOver(event)
    const onDrop = (event: DragEvent) => handleDrop(event)
    // Without a related target the file left the window.
    const onDragLeave = (event: DragEvent) => {
      if (!event.relatedTarget) setDragging(false)
    }
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('drop', onDrop)
    window.addEventListener('dragleave', onDragLeave)
    return () => {
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('drop', onDrop)
      window.removeEventListener('dragleave', onDragLeave)
    }
  }, [])

  const Icon = busy ? LoaderCircle : FileArchive
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className={cn(
          'flex w-full min-w-0 flex-col items-center gap-1 rounded-xl border border-dashed px-6 py-10 text-center transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
          dragging
            ? 'border-[var(--ink)] bg-accent'
            : 'border-[var(--line)] enabled:cursor-pointer enabled:hover:bg-accent/50',
        )}
      >
        <Icon
          className={cn(
            'mb-2 size-6 text-[var(--muted)]',
            busy && 'animate-spin',
          )}
          aria-hidden
        />
        <span
          className="max-w-full text-sm font-medium break-all"
          aria-live="polite"
        >
          {dragging ? 'Drop the ZIP' : text}
        </span>
        <span className={`text-xs ${hintClassName}`}>
          {hint ?? `One ZIP, up to ${maxBytes / 1024 / 1024} MB`}
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".zip,application/zip"
        aria-label={label}
        hidden
        onChange={(event) => {
          pick(event.target.files)
          event.target.value = ''
        }}
      />
    </>
  )
}
