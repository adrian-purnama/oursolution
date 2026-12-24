import { Types } from "mongoose";
import type {
  PluginManifestDto,
  PluginSettingValue,
  UpdatePluginInDto,
  UploadPluginInDto,
} from "../dto/websitePlugin.dto";
import { readZipEntry } from "../utils/zip";

const MAX_MANIFEST_BYTES = 1024 * 1024;
/** Instatic's own rules for a plugin's id and version. */
const PLUGIN_KEY = /^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)+$/;
const VERSION = /^\d+\.\d+\.\d+(?:[-+][0-9a-zA-Z.-]+)?$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** What a plugin ZIP is, from its plugin.json. The website checks the rest. */
export function parsePluginZip(zip: Buffer): PluginManifestDto {
  const entry = readZipEntry(zip, "plugin.json", MAX_MANIFEST_BYTES);
  if (!entry) {
    throw new Error(
      "This ZIP is not an Instatic plugin: it has no plugin.json",
    );
  }
  let raw: unknown;
  try {
    raw = JSON.parse(entry.toString("utf8"));
  } catch {
    raw = null;
  }
  if (!isRecord(raw)) throw new Error("The plugin.json could not be read");
  const key = text(raw.id);
  const version = text(raw.version);
  const name = text(raw.name);
  if (!PLUGIN_KEY.test(key)) throw new Error("The plugin has no valid id");
  if (!VERSION.test(version)) {
    throw new Error("The plugin has no valid version, such as 1.0.0");
  }
  if (!name) throw new Error("The plugin has no name");

  const frontend = isRecord(raw.frontend) ? raw.frontend : {};
  const origins = isRecord(frontend.origins) ? frontend.origins : {};
  return {
    key,
    name,
    description: text(raw.description),
    version,
    permissions: strings(raw.permissions),
    hosts: [
      ...new Set([
        ...strings(raw.networkAllowedHosts),
        ...Object.values(origins).flatMap(strings),
      ]),
    ].sort(),
    hasSettings: Array.isArray(raw.settings) && raw.settings.length > 0,
  };
}

/** Form field beside the ZIP: `permissions`, a JSON array. */
export function parseUploadPluginInDto(body: unknown): UploadPluginInDto {
  const raw = isRecord(body) ? body.permissions : undefined;
  let permissions: unknown;
  try {
    permissions = typeof raw === "string" ? JSON.parse(raw) : null;
  } catch {
    permissions = null;
  }
  if (
    !Array.isArray(permissions) ||
    !permissions.every((item) => typeof item === "string")
  ) {
    throw new Error("Approve the plugin's permissions first");
  }
  return { permissions };
}

const MAX_NAME_LENGTH = 60;
const MAX_DESCRIPTION_LENGTH = 300;

/** Body: any of `{ name, description, isActive, isPrivate }`. */
export function parseUpdatePluginInDto(body: unknown): UpdatePluginInDto {
  if (!isRecord(body)) throw new Error("Invalid request body");
  const patch: UpdatePluginInDto = {};
  if ("name" in body) {
    patch.name = text(body.name).replace(/\s+/g, " ");
    if (!patch.name) throw new Error("Give the plugin a name");
    if (patch.name.length > MAX_NAME_LENGTH) {
      throw new Error(`The name can be at most ${MAX_NAME_LENGTH} characters`);
    }
  }
  if ("description" in body) {
    patch.description = text(body.description);
    if (patch.description.length > MAX_DESCRIPTION_LENGTH) {
      throw new Error(
        `The description can be at most ${MAX_DESCRIPTION_LENGTH} characters`,
      );
    }
  }
  if ("isActive" in body) {
    if (typeof body.isActive !== "boolean") {
      throw new Error("isActive must be true or false");
    }
    patch.isActive = body.isActive;
  }
  if ("isPrivate" in body) {
    if (typeof body.isPrivate !== "boolean") {
      throw new Error("isPrivate must be true or false");
    }
    patch.isPrivate = body.isPrivate;
  }
  if (Object.keys(patch).length === 0) throw new Error("Nothing to change");
  return patch;
}

export function parsePluginKey(value: unknown): string {
  if (typeof value !== "string" || !PLUGIN_KEY.test(value)) {
    throw new Error("Unknown plugin");
  }
  return value;
}

/** Body: `{ pluginId }`, one from our catalog. */
export function parseInstallPluginInDto(body: unknown): { pluginId: string } {
  const pluginId = isRecord(body) ? body.pluginId : undefined;
  if (typeof pluginId !== "string" || !Types.ObjectId.isValid(pluginId)) {
    throw new Error("Choose a plugin");
  }
  return { pluginId };
}

/** Body: `{ enabled }`. */
export function parseSetPluginEnabledInDto(body: unknown): {
  enabled: boolean;
} {
  const enabled = isRecord(body) ? body.enabled : undefined;
  if (typeof enabled !== "boolean") {
    throw new Error("enabled must be true or false");
  }
  return { enabled };
}

/** Body: `{ assigned }`. */
export function parseAssignPluginInDto(body: unknown): { assigned: boolean } {
  const assigned = isRecord(body) ? body.assigned : undefined;
  if (typeof assigned !== "boolean") {
    throw new Error("assigned must be true or false");
  }
  return { assigned };
}

/** Body: `{ values }`; the website checks them against the plugin. */
export function parsePluginSettingsInDto(body: unknown): {
  values: Record<string, PluginSettingValue>;
} {
  const raw = isRecord(body) ? body.values : undefined;
  if (!isRecord(raw)) throw new Error("Invalid settings");
  const values: Record<string, PluginSettingValue> = {};
  for (const [id, value] of Object.entries(raw)) {
    if (
      typeof value !== "string" &&
      typeof value !== "number" &&
      typeof value !== "boolean"
    ) {
      throw new Error("Invalid settings");
    }
    values[id] = value;
  }
  return { values };
}
