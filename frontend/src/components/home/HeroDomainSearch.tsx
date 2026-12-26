import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Search } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { apiFetch } from '#/lib/api'
import { MAX_DOMAIN_QUERY } from '#/lib/domain'
import { m } from '#/paraglide/messages'

/**
 * A name for a new website: the wizard opens with it searched, after
 * signing in when needed. Nothing shows while no domains are sold.
 */
export default function HeroDomainSearch() {
  const id = useId()
  const navigate = useNavigate()
  const [selling, setSelling] = useState(false)
  const [query, setQuery] = useState('')
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    apiFetch<{ selling: boolean }>('/app-config/domains').then(
      ({ data }) => {
        if (!cancelled) setSelling(data?.selling ?? false)
      },
      () => {
        // Not known: the hero does without it.
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  if (!selling) return null

  function search(event: FormEvent) {
    event.preventDefault()
    const domain = query.trim()
    if (!domain) {
      input.current?.focus()
      return
    }
    void navigate({ to: '/websites/new', search: { domain } })
  }

  return (
    <form onSubmit={search} className="w-full max-w-md">
      <Label
        htmlFor={id}
        className="mb-2 justify-center font-normal text-[var(--muted)]"
      >
        {m.home_hero_domain_label()}
      </Label>
      <div className="flex gap-1.5 rounded-lg border border-[var(--ink)]/25 bg-white p-1.5 transition focus-within:border-[var(--accent)] focus-within:ring-3 focus-within:ring-[var(--accent)]/20">
        <Input
          ref={input}
          id={id}
          type="search"
          className="h-10 border-0 bg-transparent shadow-none focus-visible:ring-0"
          value={query}
          maxLength={MAX_DOMAIN_QUERY}
          placeholder="kopisenja.com"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Button
          type="submit"
          size="lg"
          className="bg-[var(--navy)] hover:bg-[var(--navy)]/90"
        >
          <Search aria-hidden />
          {m.domain_search_button()}
        </Button>
      </div>
    </form>
  )
}
