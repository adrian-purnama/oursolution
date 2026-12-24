import { apiFetch } from '#/lib/api'
import { withSlot } from '#/lib/deployment'

export const PLUGINS_PATH = '/admin/plugins'

export const MAX_PLUGIN_BYTES = 20 * 1024 * 1024

/** What a plugin ZIP says about itself. */
export type PluginManifest = {
  /** The plugin's own id, such as "fedier.umami". */
  key: string
  name: string
  description: string
  version: string
  permissions: string[]
  hosts: string[]
  hasSettings: boolean
}

export type PluginCheck = PluginManifest & {
  /** The version we have now; null when the plugin is new. */
  currentVersion: string | null
}

/** A plugin in our catalog, for admins. */
export type WebsitePlugin = PluginManifest & {
  id: string
  imageUrl: string | null
  isActive: boolean
  /** Customers only see it where an admin assigned it. */
  isPrivate: boolean
  /** False while a newer version waits to be put on all websites. */
  rolledOut: boolean
  sizeBytes: number
  /** How many websites have it, as far as we know. */
  websites: number
  /** Running websites that have not followed the last change yet. */
  waiting: number
  /** Websites that refused the last change. */
  failed: number
}

/** A plugin a website has or can have. */
export type SitePlugin = {
  key: string
  /** In our catalog; null when it is not from there. */
  id: string | null
  name: string
  description: string
  imageUrl: string | null
  latestVersion: string | null
  hasSettings: boolean
  /** False: we made it inactive, so it stays off. */
  available: boolean
  /** Admins, private plugins only: whether this website's customer may add it. */
  assigned?: boolean
  /** Null when the website does not have it. */
  installed: {
    version: string
    enabled: boolean
    problem: string | null
  } | null
}

export type SitePluginsData = {
  plugins: SitePlugin[]
  /** Why the website could not be asked what it has, or null. */
  problem: string | null
}

export type PluginSettingValue = string | number | boolean

export type PluginSettingField = {
  id: string
  label: string
  type:
    | 'text'
    | 'textarea'
    | 'number'
    | 'toggle'
    | 'select'
    | 'color'
    | 'url'
    | 'password'
  description: string | null
  placeholder: string | null
  required: boolean
  secret: boolean
  options: { label: string; value: string }[]
}

export type PluginSettings = {
  fields: PluginSettingField[]
  values: Record<string, PluginSettingValue>
}

/** What a stored secret reads as; sent back, it stays as it is. */
export const SECRET_MASK = '***'

export function loadPlugins() {
  return apiFetch<WebsitePlugin[]>(PLUGINS_PATH)
}

/**
 * Where a website's plugins are: a customer's own, or `userId`'s for an
 * admin. `rest` is e.g. "/fedier.umami/settings".
 */
export function sitePluginsPath(
  site: { productId: string; slot: number; userId?: string },
  rest = '',
): string {
  const base = site.userId
    ? `/admin/users/${site.userId}/deployments`
    : '/me/deployments'
  return withSlot(`${base}/${site.productId}/plugins${rest}`, site.slot)
}
