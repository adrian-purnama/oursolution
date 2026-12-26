/** What a plugin ZIP says about itself. */
export interface PluginManifestDto {
  /** The plugin's own id, such as "fedier.umami". */
  key: string;
  name: string;
  description: string;
  version: string;
  permissions: string[];
  /** Outside addresses it may contact or load scripts from. */
  hosts: string[];
  hasSettings: boolean;
}

/** A picked ZIP, for the admin to approve before it is kept. */
export interface PluginCheckOutDto extends PluginManifestDto {
  /** The version we have now, which this one replaces; null when new. */
  currentVersion: string | null;
}

/** A plugin in our catalog. */
export interface WebsitePluginOutDto extends PluginManifestDto {
  id: string;
  imageUrl: string | null;
  isActive: boolean;
  /** Customers only see it where an admin assigned it. */
  isPrivate: boolean;
  /** False while a newer version waits to be put on all websites. */
  rolledOut: boolean;
  sizeBytes: number;
  /** How many websites have it, as far as we know. */
  websites: number;
  /** Running websites that have not followed the last change yet. */
  waiting: number;
  /** Websites that refused the last change. */
  failed: number;
}

export interface UpdatePluginInDto {
  name?: string;
  description?: string;
  isActive?: boolean;
  isPrivate?: boolean;
}

/** A plugin a website has or can have. */
export interface SitePluginItemOutDto {
  key: string;
  /** In our catalog; null when it is not from there. */
  id: string | null;
  name: string;
  description: string;
  imageUrl: string | null;
  /** The version we offer; null when it is not in our catalog. */
  latestVersion: string | null;
  hasSettings: boolean;
  /** False: an admin made it inactive, so it stays off. */
  available: boolean;
  /** Admin view, private plugins only: whether this website's customer may add it. */
  assigned?: boolean;
  /** Null when the website does not have it. */
  installed: Omit<SitePluginDto, "key" | "name"> | null;
}

export interface SitePluginsOutDto {
  plugins: SitePluginItemOutDto[];
  /** Why the website could not be asked what it has, or null. */
  problem: string | null;
}

/** A plugin on one website, as the website itself says. */
export interface SitePluginDto {
  key: string;
  name: string;
  version: string;
  enabled: boolean;
  /** Why it is not running, though it is on; null when it is fine. */
  problem: string | null;
}

export type PluginSettingValue = string | number | boolean;

export interface PluginSettingFieldDto {
  id: string;
  label: string;
  type:
    | "text"
    | "textarea"
    | "number"
    | "toggle"
    | "select"
    | "color"
    | "url"
    | "password";
  description: string | null;
  placeholder: string | null;
  required: boolean;
  /** Its value reads "***" when one is stored, and is never sent. */
  secret: boolean;
  /** Only for "select". */
  options: { label: string; value: string }[];
}

export interface PluginSettingsDto {
  fields: PluginSettingFieldDto[];
  values: Record<string, PluginSettingValue>;
}

export interface UploadPluginInDto {
  /** What the admin saw and approved. */
  permissions: string[];
}
