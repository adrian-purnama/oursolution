import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import toast from 'react-hot-toast'
import { LoaderCircle } from 'lucide-react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { Switch } from '#/components/ui/switch'
import { Textarea } from '#/components/ui/textarea'
import { apiFetch } from '#/lib/api'
import { hintClassName } from '#/lib/ui-classes'
import { m } from '#/paraglide/messages'
import { SECRET_MASK } from '#/lib/websitePlugin'
import type {
  PluginSettingField,
  PluginSettingValue,
  PluginSettings,
} from '#/lib/websitePlugin'

function FieldInput({
  id,
  field,
  value,
  onChange,
}: {
  id: string
  field: PluginSettingField
  value: PluginSettingValue
  onChange: (value: PluginSettingValue) => void
}) {
  if (field.type === 'toggle') {
    return (
      <Switch id={id} checked={value === true} onCheckedChange={onChange} />
    )
  }
  // A stored secret is never shown: typing replaces it.
  const stored = field.secret && value === SECRET_MASK
  if (field.type === 'select' && !stored) {
    return (
      <Select value={String(value)} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder={m.website_plugin_choose()} />
        </SelectTrigger>
        <SelectContent>
          {field.options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }
  const shared = {
    id,
    value: stored ? '' : String(value),
    required: field.required && !stored,
    placeholder: stored
      ? m.website_plugin_secret_saved()
      : (field.placeholder ?? undefined),
  }
  if (field.type === 'textarea' && !field.secret) {
    return (
      <Textarea
        {...shared}
        rows={5}
        className="font-mono text-xs break-all"
        onChange={(event) => onChange(event.target.value)}
      />
    )
  }
  const hidden = field.secret || field.type === 'password'
  return (
    <Input
      {...shared}
      type={hidden ? 'password' : field.type === 'number' ? 'number' : 'text'}
      step={field.type === 'number' ? 'any' : undefined}
      autoComplete={hidden ? 'new-password' : 'off'}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}

/** The settings of one plugin on one website, read from the website. */
export default function PluginSettingsDialog({
  name,
  path,
  onClose,
}: {
  name: string
  path: string
  onClose: () => void
}) {
  const [settings, setSettings] = useState<PluginSettings | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let current = true
    apiFetch<PluginSettings>(path)
      .then((response) => {
        if (!current) return
        if (response.success && response.data) setSettings(response.data)
        else setProblem(response.message || m.website_plugin_settings_failed())
      })
      .catch(() => {
        if (current) setProblem(m.common_error_network_short())
      })
    return () => {
      current = false
    }
  }, [path])

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    if (!settings) return
    const values = Object.fromEntries(
      settings.fields.map(({ id, type }) => {
        const value = settings.values[id] ?? ''
        return [id, type === 'number' && value !== '' ? Number(value) : value]
      }),
    )
    setSaving(true)
    try {
      const response = await apiFetch(path, {
        method: 'PUT',
        body: JSON.stringify({ values }),
      })
      if (!response.success) {
        toast.error(response.message || m.website_plugin_failed())
        return
      }
      toast.success(m.website_plugin_settings_saved())
      onClose()
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose()
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form
          className="space-y-4"
          onSubmit={(event) => void handleSave(event)}
        >
          <DialogHeader>
            <DialogTitle>{name}</DialogTitle>
            <DialogDescription>
              {m.website_plugin_settings_body()}
            </DialogDescription>
          </DialogHeader>
          {problem ? (
            <p className="text-sm text-[var(--destructive)]">{problem}</p>
          ) : null}
          {!settings && !problem ? (
            <p className={`flex items-center gap-2 text-sm ${hintClassName}`}>
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
              {m.website_plugins_loading()}
            </p>
          ) : null}
          {settings?.fields.map((field) => {
            const id = `plugin-setting-${field.id}`
            return (
              <div key={field.id} className="space-y-1.5">
                <Label htmlFor={id}>{field.label}</Label>
                <FieldInput
                  id={id}
                  field={field}
                  value={settings.values[field.id] ?? ''}
                  onChange={(value) =>
                    setSettings({
                      ...settings,
                      values: { ...settings.values, [field.id]: value },
                    })
                  }
                />
                {field.description ? (
                  <p className={`text-xs ${hintClassName}`}>
                    {field.description}
                  </p>
                ) : null}
              </div>
            )
          })}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={onClose}
            >
              {m.website_plugin_cancel()}
            </Button>
            <Button type="submit" disabled={saving || !settings}>
              {saving ? (
                <LoaderCircle className="animate-spin" aria-hidden />
              ) : null}
              {m.website_plugin_save()}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
