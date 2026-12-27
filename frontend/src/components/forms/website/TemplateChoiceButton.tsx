import { Check, LoaderCircle } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { m } from '#/paraglide/messages'

/** Picks a template, or the blank site, for a new website. */
export default function TemplateChoiceButton({
  name,
  selected,
  saving = false,
  disabled = false,
  onChoose,
}: {
  name: string
  selected: boolean
  saving?: boolean
  disabled?: boolean
  onChoose: () => void
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className={
        selected
          ? 'border-primary bg-primary/5 text-primary hover:bg-primary/5 hover:text-primary'
          : 'border-input'
      }
      aria-pressed={selected}
      aria-label={
        selected
          ? m.website_template_chosen_name({ name })
          : m.website_template_choose_name({ name })
      }
      disabled={disabled}
      onClick={() => {
        if (!selected) onChoose()
      }}
    >
      {saving ? (
        <LoaderCircle className="animate-spin" aria-hidden />
      ) : selected ? (
        <Check aria-hidden />
      ) : null}
      {selected ? m.website_template_chosen() : m.website_template_choose()}
    </Button>
  )
}
