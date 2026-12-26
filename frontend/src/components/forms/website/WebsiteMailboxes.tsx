import { useCallback, useEffect, useId, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import toast from 'react-hot-toast'
import { LoaderCircle, MoreHorizontal, Plus } from 'lucide-react'
import PasswordInput from '#/components/forms/shared/PasswordInput'
import { CopyRow } from '#/components/forms/website/WebsiteEmailForm'
import StorageBar from '#/components/forms/website/StorageBar'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import type { ApiResponse } from '#/lib/api'
import { formatStorage, mailboxPath } from '#/lib/email'
import type {
  EmailApi,
  EmailServer,
  Mailbox,
  MailboxCredentials,
  MailboxList,
} from '#/lib/email'
import { hintClassName } from '#/lib/ui-classes'
import { m } from '#/paraglide/messages'
import { getLocale } from '#/paraglide/runtime'

type Asking =
  | { kind: 'create' }
  | { kind: 'reset' | 'delete' | 'settings'; mailbox: Mailbox }

/** The mailboxes on a domain, their storage, and what can be done to them. */
export default function WebsiteMailboxes({
  api,
  domain,
  canOpen,
  testMode = false,
}: {
  api: EmailApi
  domain: string
  /** Only the customer opens a mailbox: what is in it is theirs. */
  canOpen: boolean
  testMode?: boolean
}) {
  const [list, setList] = useState<MailboxList | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [asking, setAsking] = useState<Asking | null>(null)
  const [busy, setBusy] = useState(false)
  /** Shown once, then gone. */
  const [secret, setSecret] = useState<MailboxCredentials | null>(null)

  // `api` is made anew on every render; the domain says when it changes.
  const load = useCallback(async () => {
    try {
      const response = await api<MailboxList>('/mailboxes')
      if (response.data) setList(response.data)
      setProblem(
        response.data ? null : response.message || m.email_mailboxes_failed(),
      )
    } catch {
      setProblem(m.common_error_network_short())
    }
  }, [domain])

  useEffect(() => {
    void load()
  }, [load])

  /** Runs a change; true when it was done. */
  async function change<T>(
    request: () => Promise<ApiResponse<T>>,
    onDone?: (data: T | null) => void,
  ): Promise<void> {
    setBusy(true)
    try {
      const response = await request()
      if (!response.success) {
        toast.error(response.message || m.email_change_failed())
        return
      }
      setAsking(null)
      onDone?.(response.data)
      await load()
    } catch {
      toast.error(m.common_error_network_short())
    } finally {
      setBusy(false)
    }
  }

  /** The tab is opened inside the click, so the browser does not block it. */
  async function openWebmail(mailbox: Mailbox) {
    const tab = window.open('', '_blank')
    try {
      const response = await api<{ url: string }>(
        mailboxPath(mailbox, '/webmail'),
        'POST',
      )
      if (!response.data) {
        tab?.close()
        toast.error(response.message || m.email_webmail_failed())
        return
      }
      if (tab) {
        tab.opener = null
        tab.location.href = response.data.url
      } else {
        window.location.href = response.data.url
      }
    } catch {
      tab?.close()
      toast.error(m.common_error_network_short())
    }
  }

  if (!list) {
    return problem ? (
      <div className="flex flex-col items-start gap-3">
        <p className={`text-sm ${hintClassName}`}>{problem}</p>
        <Button type="button" variant="outline" onClick={() => void load()}>
          {m.common_retry()}
        </Button>
      </div>
    ) : (
      <LoaderCircle
        className={`size-4 animate-spin ${hintClassName}`}
        aria-hidden
      />
    )
  }

  return (
    <section className="max-w-2xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        {list.storage ? <StorageBar storage={list.storage} /> : <span />}
        <Button
          type="button"
          size="sm"
          onClick={() => setAsking({ kind: 'create' })}
        >
          <Plus aria-hidden />
          {m.email_new_mailbox()}
        </Button>
      </div>

      {list.mailboxes.length === 0 ? (
        <p
          className={`rounded-lg border border-[var(--line)] p-4 text-sm ${hintClassName}`}
        >
          {m.email_no_mailboxes({ address: `hello@${domain}` })}
        </p>
      ) : (
        <ul className="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)]">
          {list.mailboxes.map((mailbox) => (
            <li
              key={mailbox.address}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4"
            >
              <div className="min-w-0 flex-1 basis-48">
                <p className="font-medium break-all">{mailbox.address}</p>
                <p className={`text-sm ${hintClassName}`}>
                  {[
                    mailbox.displayName,
                    mailbox.active ? null : m.email_mailbox_off(),
                    mailbox.storage
                      ? m.email_used({
                          used: formatStorage(
                            mailbox.storage.usedBytes,
                            getLocale(),
                          ),
                        })
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <div className="flex gap-2">
                {canOpen ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="border-[var(--line)] text-[var(--muted)] shadow-none"
                    disabled={testMode || !mailbox.active}
                    onClick={() => void openWebmail(mailbox)}
                  >
                    {m.email_open()}
                  </Button>
                ) : null}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="border-[var(--line)] text-[var(--muted)] shadow-none"
                      aria-label={m.email_more({ address: mailbox.address })}
                    >
                      <MoreHorizontal aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {list.server ? (
                      <DropdownMenuItem
                        onSelect={() =>
                          setAsking({ kind: 'settings', mailbox })
                        }
                      >
                        {m.email_app_settings()}
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem
                      onSelect={() => setAsking({ kind: 'reset', mailbox })}
                    >
                      {m.email_reset()}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={busy}
                      onSelect={() =>
                        void change(() =>
                          api(mailboxPath(mailbox), 'PATCH', {
                            active: !mailbox.active,
                          }),
                        )
                      }
                    >
                      {mailbox.active ? m.email_turn_off() : m.email_turn_on()}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => setAsking({ kind: 'delete', mailbox })}
                    >
                      {m.email_delete()}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          ))}
        </ul>
      )}

      {asking?.kind === 'create' ? (
        <CreateDialog
          domain={domain}
          busy={busy}
          onClose={() => setAsking(null)}
          onCreate={(input) =>
            void change(
              () => api<MailboxCredentials>('/mailboxes', 'POST', input),
              setSecret,
            )
          }
        />
      ) : null}

      {asking?.kind === 'reset' || asking?.kind === 'delete' ? (
        <ConfirmDialog
          title={
            asking.kind === 'reset'
              ? m.email_reset_title({ address: asking.mailbox.address })
              : m.email_delete_title({ address: asking.mailbox.address })
          }
          body={
            asking.kind === 'reset'
              ? m.email_reset_body()
              : m.email_delete_body()
          }
          action={asking.kind === 'reset' ? m.email_reset() : m.email_delete()}
          destructive={asking.kind === 'delete'}
          asksPassword={asking.kind === 'reset'}
          busy={busy}
          onClose={() => setAsking(null)}
          onConfirm={(password) =>
            asking.kind === 'reset'
              ? void change(
                  () =>
                    api<MailboxCredentials>(
                      mailboxPath(asking.mailbox, '/reset-password'),
                      'POST',
                      { password },
                    ),
                  setSecret,
                )
              : void change(() => api(mailboxPath(asking.mailbox), 'DELETE'))
          }
        />
      ) : null}

      {asking?.kind === 'settings' && list.server ? (
        <DetailsDialog
          title={m.email_app_settings()}
          body={m.email_app_settings_body()}
          address={asking.mailbox.address}
          server={list.server}
          onClose={() => setAsking(null)}
        />
      ) : null}

      {secret ? (
        <DetailsDialog
          title={
            secret.password ? m.email_password_title() : m.email_app_settings()
          }
          body={
            secret.password
              ? m.email_password_once()
              : m.email_password_chosen()
          }
          address={secret.address}
          password={secret.password ?? undefined}
          server={secret}
          onClose={() => setSecret(null)}
        />
      ) : null}
    </section>
  )
}

/** One they choose, or left empty for a strong random one. */
function PasswordField({
  value,
  onChange,
}: {
  value: string
  onChange: (next: string) => void
}) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{m.email_password_label()}</Label>
      <PasswordInput
        id={id}
        value={value}
        autoComplete="new-password"
        className="h-9 w-full rounded-md border border-input bg-transparent text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        onChange={onChange}
      />
      <p className={`text-xs ${hintClassName}`}>{m.email_password_hint()}</p>
    </div>
  )
}

function CreateDialog({
  domain,
  busy,
  onClose,
  onCreate,
}: {
  domain: string
  busy: boolean
  onClose: () => void
  onCreate: (input: {
    localPart: string
    displayName: string
    password: string
  }) => void
}) {
  const id = useId()
  const [localPart, setLocalPart] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!busy) onCreate({ localPart, displayName, password })
  }

  return (
    <Dialog open onOpenChange={(open) => (open || busy ? null : onClose())}>
      <DialogContent>
        <form className="space-y-4" onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{m.email_new_mailbox()}</DialogTitle>
            <DialogDescription>
              {m.email_new_body({ domain })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-address`}>{m.email_address()}</Label>
            <div className="flex items-center gap-2">
              <Input
                id={`${id}-address`}
                value={localPart}
                required
                maxLength={64}
                placeholder="hello"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                onChange={(event) => setLocalPart(event.target.value.trim())}
              />
              <span
                className={`max-w-[60%] shrink-0 text-sm break-all ${hintClassName}`}
              >
                @{domain}
              </span>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-name`}>{m.email_sender_name()}</Label>
            <Input
              id={`${id}-name`}
              value={displayName}
              maxLength={80}
              placeholder="Kopi Senja"
              autoComplete="off"
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </div>
          <PasswordField value={password} onChange={setPassword} />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={onClose}
            >
              {m.common_cancel()}
            </Button>
            <Button type="submit" disabled={busy || !localPart}>
              {busy ? (
                <LoaderCircle className="animate-spin" aria-hidden />
              ) : null}
              {m.email_create()}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ConfirmDialog({
  title,
  body,
  action,
  destructive,
  asksPassword,
  busy,
  onClose,
  onConfirm,
}: {
  title: string
  body: string
  action: string
  destructive: boolean
  asksPassword: boolean
  busy: boolean
  onClose: () => void
  onConfirm: (password: string) => void
}) {
  const [password, setPassword] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!busy) onConfirm(password)
  }

  return (
    <Dialog open onOpenChange={(open) => (open || busy ? null : onClose())}>
      <DialogContent>
        <form className="space-y-4" onSubmit={submit}>
          <DialogHeader>
            <DialogTitle className="break-all">{title}</DialogTitle>
            <DialogDescription>{body}</DialogDescription>
          </DialogHeader>
          {asksPassword ? (
            <PasswordField value={password} onChange={setPassword} />
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={onClose}
            >
              {m.common_cancel()}
            </Button>
            <Button
              type="submit"
              variant={destructive ? 'destructive' : 'default'}
              disabled={busy}
            >
              {busy ? (
                <LoaderCircle className="animate-spin" aria-hidden />
              ) : null}
              {action}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function TextRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-2 text-sm">
      <span className={`w-24 shrink-0 ${hintClassName}`}>{label}</span>
      <span className="min-w-0">{children}</span>
    </div>
  )
}

/** One server, field by field, as mail apps ask for it. */
function ServerGroup({
  title,
  server,
  port,
  security,
}: {
  title: string
  server: string
  port: number
  security: string
}) {
  return (
    <section className="space-y-2 border-t border-[var(--line)] pt-4">
      <h3 className="text-sm font-medium">{title}</h3>
      <CopyRow label={m.email_server()} value={server} />
      <TextRow label={m.email_port()}>{port}</TextRow>
      <TextRow label={m.email_security()}>{security}</TextRow>
    </section>
  )
}

/** What a phone or mail app asks for; with a new password, only once. */
function DetailsDialog({
  title,
  body,
  address,
  password,
  server,
  onClose,
}: {
  title: string
  body: string
  address: string
  password?: string
  server: EmailServer
  onClose: () => void
}) {
  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      {/* A stray click outside must not lose the password. */}
      <DialogContent
        onInteractOutside={(event) => {
          if (password) event.preventDefault()
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{body}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <CopyRow label={m.email_username()} value={address} />
          {password ? (
            <CopyRow label={m.common_password()} value={password} />
          ) : (
            <TextRow label={m.common_password()}>
              {m.email_password_yours()}
            </TextRow>
          )}
        </div>
        <ServerGroup
          title={m.email_incoming()}
          server={server.imapServer}
          port={server.imapPort}
          security="SSL/TLS"
        />
        <ServerGroup
          title={m.email_outgoing()}
          server={server.smtpServer}
          port={server.smtpPort}
          security={server.smtpPort === 587 ? 'STARTTLS' : 'SSL/TLS'}
        />
        <DialogFooter>
          <Button type="button" onClick={onClose}>
            {password ? m.email_password_saved() : m.common_close()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
