import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import toast from 'react-hot-toast'
import { LoaderCircle, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { Switch } from '#/components/ui/switch'
import { apiFetch } from '#/lib/api'
import { countText } from '#/lib/product'
import {
  TEMPLATE_CATEGORY_KINDS,
  TEMPLATE_CATEGORY_KIND_LABELS,
} from '#/lib/template'
import type { TemplateCategory, TemplateCategoryKind } from '#/lib/template'
import { cardClassName, hintClassName } from '#/lib/ui-classes'

const PATH = '/admin/template-categories'

/** Whether a category is a style or a line of business; one of the two. */
function KindChoice({
  name,
  value,
  onChange,
}: {
  /** Of the radio group; unique on the page. */
  name: string
  value: TemplateCategoryKind
  onChange: (kind: TemplateCategoryKind) => void
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">Type</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {TEMPLATE_CATEGORY_KINDS.map((kind) => (
          <label key={kind} className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name={name}
              checked={value === kind}
              onChange={() => onChange(kind)}
            />
            {TEMPLATE_CATEGORY_KIND_LABELS[kind]}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Admin: the categories customers filter templates by. */
export default function TemplateCategoriesForm() {
  const [categories, setCategories] = useState<TemplateCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  const [kind, setKind] = useState<TemplateCategoryKind>('style')
  const [editing, setEditing] = useState<TemplateCategory | null>(null)
  const [newName, setNewName] = useState('')
  const [newKind, setNewKind] = useState<TemplateCategoryKind>('style')
  const [removing, setRemoving] = useState<TemplateCategory | null>(null)

  async function load() {
    try {
      const response = await apiFetch<TemplateCategory[]>(PATH)
      setFailed(!response.success || !response.data)
      if (response.success && response.data) setCategories(response.data)
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  /** Resolves true once it is saved and the list shows it. */
  async function send(
    path: string,
    method: 'POST' | 'PATCH' | 'DELETE',
    body?: Partial<TemplateCategory>,
  ): Promise<boolean> {
    setBusy(true)
    try {
      const response = await apiFetch(path, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {}),
      })
      if (!response.success) {
        toast.error(response.message || 'That did not work')
        return false
      }
      await load()
      return true
    } catch {
      toast.error('Unable to reach the server')
      return false
    } finally {
      setBusy(false)
    }
  }

  async function handleAdd(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return
    if (await send(PATH, 'POST', { name, kind })) setName('')
  }

  async function handleEdit(event: FormEvent) {
    event.preventDefault()
    if (!editing || !newName.trim()) return
    const saved = await send(`${PATH}/${editing.id}`, 'PATCH', {
      name: newName,
      kind: newKind,
    })
    if (saved) setEditing(null)
  }

  if (loading) {
    return (
      <p className={`flex items-center gap-2 py-4 text-sm ${hintClassName}`}>
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        Loading categories…
      </p>
    )
  }

  if (failed) {
    return (
      <div className={`${cardClassName} px-4 py-8 text-center`}>
        <p className={`mb-3 ${hintClassName}`}>
          Categories could not be loaded.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setLoading(true)
            void load()
          }}
        >
          Retry
        </Button>
      </div>
    )
  }

  const groups = TEMPLATE_CATEGORY_KINDS.map((group) => ({
    kind: group,
    items: categories.filter((category) => category.kind === group),
  }))

  return (
    <div className="space-y-4">
      <p className={`max-w-xl text-sm ${hintClassName}`}>
        Customers filter templates by style and line of business together. One
        that is off is hidden from them, but its templates keep it.
      </p>

      <form
        className="max-w-md space-y-3"
        onSubmit={(event) => void handleAdd(event)}
      >
        <KindChoice name="new-category-kind" value={kind} onChange={setKind} />
        <div className="flex gap-2">
          <Input
            value={name}
            maxLength={40}
            aria-label="New category"
            placeholder={kind === 'style' ? 'Modern' : 'Coffee Shop'}
            onChange={(event) => setName(event.target.value)}
          />
          <Button type="submit" disabled={busy || !name.trim()}>
            <Plus aria-hidden />
            Add
          </Button>
        </div>
      </form>

      {categories.length === 0 ? (
        <p className={`py-4 text-sm ${hintClassName}`}>No categories yet.</p>
      ) : (
        groups.map(({ kind: group, items }) => (
          <section key={group} className="space-y-2">
            <h2 className="text-sm font-semibold">
              {TEMPLATE_CATEGORY_KIND_LABELS[group]}{' '}
              <span className={`font-normal tabular-nums ${hintClassName}`}>
                {items.length}
              </span>
            </h2>
            {items.length === 0 ? (
              <p className={`text-sm ${hintClassName}`}>None yet.</p>
            ) : (
              <ul
                className={`${cardClassName} divide-y divide-[var(--line)] overflow-hidden`}
              >
                {items.map((category) => (
                  <li
                    key={category.id}
                    className="flex items-center gap-3 px-4 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {category.name}
                      </p>
                      <p className={`text-xs ${hintClassName}`}>
                        {countText(category.templateCount, 'template')}
                        {category.isActive ? '' : ' · hidden from customers'}
                      </p>
                    </div>
                    <Switch
                      checked={category.isActive}
                      disabled={busy}
                      aria-label={`${category.name} is active`}
                      onCheckedChange={(isActive) =>
                        void send(`${PATH}/${category.id}`, 'PATCH', {
                          isActive,
                        })
                      }
                    />
                    <div className="flex">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${category.name}`}
                        onClick={() => {
                          setNewName(category.name)
                          setNewKind(category.kind)
                          setEditing(category)
                        }}
                      >
                        <Pencil aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${category.name}`}
                        onClick={() => setRemoving(category)}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))
      )}

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
      >
        <DialogContent>
          <form
            className="space-y-4"
            onSubmit={(event) => void handleEdit(event)}
          >
            <DialogHeader>
              <DialogTitle>Edit category</DialogTitle>
              <DialogDescription>
                Every template in it follows the change.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="category-name">Name</Label>
              <Input
                id="category-name"
                value={newName}
                maxLength={40}
                onChange={(event) => setNewName(event.target.value)}
              />
            </div>
            <KindChoice
              name="category-kind"
              value={newKind}
              onChange={setNewKind}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={busy || !newName.trim()}>
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {removing?.name}?</DialogTitle>
            <DialogDescription>
              {removing && removing.templateCount > 0
                ? `It is taken off ${countText(removing.templateCount, 'template')}. The templates themselves stay.`
                : 'No template is in it.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRemoving(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busy}
              onClick={() => {
                if (!removing) return
                void send(`${PATH}/${removing.id}`, 'DELETE').then((done) => {
                  if (done) setRemoving(null)
                })
              }}
            >
              Delete category
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
