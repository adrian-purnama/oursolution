import type {
  PluginSettingFieldDto,
  PluginSettingsDto,
  PluginSettingValue,
  SitePluginDto,
} from "../../dto/websitePlugin.dto";

/** Reads what a website's Manager API answers about plugins. */

const FIELD_TYPES: readonly string[] = [
  "text",
  "textarea",
  "number",
  "toggle",
  "select",
  "color",
  "url",
  "password",
] satisfies PluginSettingFieldDto["type"][];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function unexpected(): never {
  throw new Error("The site gave an unexpected answer about its plugins");
}

export function toSitePlugin(value: unknown): SitePluginDto {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    typeof value.version !== "string" ||
    typeof value.enabled !== "boolean"
  ) {
    return unexpected();
  }
  return {
    key: value.id,
    name: value.name,
    version: value.version,
    enabled: value.enabled,
    problem:
      value.status === "error"
        ? typeof value.error === "string" && value.error
          ? value.error
          : "It did not start"
        : null,
  };
}

export function toSitePlugins(body: unknown): SitePluginDto[] {
  if (!isRecord(body) || !Array.isArray(body.plugins)) return unexpected();
  return body.plugins.map(toSitePlugin);
}

export function toChangedPlugin(body: unknown): SitePluginDto {
  return isRecord(body) ? toSitePlugin(body.plugin) : unexpected();
}

function toField(value: unknown): PluginSettingFieldDto {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.label !== "string" ||
    typeof value.type !== "string" ||
    !FIELD_TYPES.includes(value.type)
  ) {
    return unexpected();
  }
  const options = Array.isArray(value.options) ? value.options : [];
  return {
    id: value.id,
    label: value.label,
    type: value.type as PluginSettingFieldDto["type"],
    description:
      typeof value.description === "string" ? value.description : null,
    placeholder:
      typeof value.placeholder === "string" ? value.placeholder : null,
    required: value.required === true,
    secret: value.secret === true,
    options: options.flatMap((option: unknown) =>
      isRecord(option) &&
      typeof option.label === "string" &&
      typeof option.value === "string"
        ? [{ label: option.label, value: option.value }]
        : [],
    ),
  };
}

export function toPluginSettings(body: unknown): PluginSettingsDto {
  if (
    !isRecord(body) ||
    !Array.isArray(body.schema) ||
    !isRecord(body.settings)
  ) {
    return unexpected();
  }
  const values: Record<string, PluginSettingValue> = {};
  for (const [id, value] of Object.entries(body.settings)) {
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      values[id] = value;
    }
  }
  return { fields: body.schema.map(toField), values };
}
