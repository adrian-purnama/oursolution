import type { MouseEvent, ReactNode } from 'react'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import type { HistoryState } from '@tanstack/react-router'
import { Eye } from 'lucide-react'
import TemplateDemo from '#/components/TemplateDemo'
import { Button } from '#/components/ui/button'
import { Dialog, DialogContent } from '#/components/ui/dialog'
import { m } from '#/paraglide/messages'

/** The demo shown over the page, if any. Cast: see SHOW_HOME_STATE. */
function openDemoOf(state: unknown): string | null {
  const slug = (state as { demo?: unknown } | null)?.demo
  return typeof slug === 'string' ? slug : null
}

/**
 * Opens a template's demo over the page, so closing it leaves everything as
 * it was: the wizard, the search and the place in the list. It is kept in
 * the browser's history, so the phone's Back button closes it too.
 */
export default function TemplateDemoLink({
  slug,
  name,
  action,
}: {
  slug: string
  name: string
  /** Shown in the demo's bar. */
  action?: ReactNode
}) {
  const navigate = useNavigate()
  const open = useRouterState({
    select: ({ location }) => openDemoOf(location.state) === slug,
  })

  const show = (demo: string | null) =>
    void navigate({
      to: '.',
      search: true,
      state: (demo ? { demo } : {}) as unknown as HistoryState,
      // Not a step back: links followed inside the demo are steps too.
      replace: demo === null,
      resetScroll: false,
    })

  function openHere(event: MouseEvent) {
    // A new tab was asked for: the demo has its own page.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    show(slug)
  }

  return (
    <>
      <Button asChild variant="ghost" size="sm">
        <a
          href={`/demo/${slug}`}
          className="no-underline"
          aria-label={m.template_demo_of({ name })}
          onClick={openHere}
        >
          <Eye aria-hidden />
          {m.template_demo()}
        </a>
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) show(null)
        }}
      >
        <DialogContent
          showCloseButton={false}
          aria-describedby={undefined}
          className="inset-0 block max-w-none translate-x-0 translate-y-0 rounded-none border-0 p-0 sm:max-w-none"
        >
          <TemplateDemo
            slug={slug}
            name={name}
            action={action}
            onBack={() => show(null)}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}
