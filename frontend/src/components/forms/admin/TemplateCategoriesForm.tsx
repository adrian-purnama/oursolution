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
import type { TemplateCategory } from '#/lib/template'
import { cardClassName, hintClassName } from '#/lib/ui-classes'

const PATH = '/admin/template-categories'

/** Admin: the categories customers filter templates by. */
export default function TemplateCategoriesForm() {
  const [categories, setCategories] = useState<TemplateCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  const [renaming, setRenaming] = useState<TemplateCategory | null>(null)
  const [newName, setNewName] = useState('')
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
    if (await send(PATH, 'POST', { name })) setName('')
  }

  async function handleRename(event: FormEvent) {
    event.preventDefault()
    if (!renaming || !newName.trim()) return
    if (await send(`${PATH}/${renaming.id}`, 'PATCH', { name: newName })) {
      setRenaming(null)
    }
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

  return (
    <div className="space-y-4">
      <p className={`max-w-xl text-sm ${hintClassName}`}>
        Customers filter templates by these. One that is off is hidden from
        them, but its templates keep it.
      </p>

      <form
        className="flex max-w-md gap-2"
        onSubmit={(event) => void handleAdd(event)}
      >
        <Input
          value={name}
          maxLength={40}
          aria-label="New category"
          placeholder="Restaurant"
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit" disabled={busy || !name.trim()}>
          <Plus aria-hidden />
          Add
        </Button>
      </form>

      {categories.length === 0 ? (
        <p className={`py-4 text-sm ${hintClassName}`}>No categories yet.</p>
      ) : (
        <ul
          className={`${cardClassName} divide-y divide-[var(--line)] overflow-hidden`}
        >
          {categories.map((category) => (
            <li key={category.id} className="flex items-center gap-3 px-4 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{category.name}</p>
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
                  void send(`${PATH}/${category.id}`, 'PATCH', { isActive })
                }
              />
              <div className="flex">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Rename ${category.name}`}
                  onClick={() => {
                    setNewName(category.name)
                    setRenaming(category)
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

      <Dialog
        open={renaming !== null}
        onOpenChange={(open) => {
          if (!open) setRenaming(null)
        }}
      >
        <DialogContent>
          <form
            className="space-y-4"
            onSubmit={(event) => void handleRename(event)}
          >
            <DialogHeader>
              <DialogTitle>Rename category</DialogTitle>
              <DialogDescription>
                Every template in it shows the new name.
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
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRenaming(null)}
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
