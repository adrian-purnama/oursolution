import { Types } from "mongoose";
import type {
  SetWebsiteTemplateInDto,
  UseTemplateInDto,
} from "../dto/deployment.dto";
import type {
  CreateTemplateCategoryDto,
  UpdateTemplateCategoryDto,
} from "../dto/template.dto";
import {
  TEMPLATE_TARGETS,
  type TemplateTarget,
} from "../models/deploymentRun/deploymentRun.interface";
import {
  TEMPLATE_CATEGORY_KINDS,
  type TemplateCategoryKind,
} from "../models/templateCategory/templateCategory.interface";

const MAX_NAME_LENGTH = 40;

function asRecord(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Invalid request body");
  }
  return body as Record<string, unknown>;
}

function parseName(value: unknown): string {
  const name =
    typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  if (!name) throw new Error("Give the category a name");
  if (name.length > MAX_NAME_LENGTH) {
    throw new Error(`The name can be at most ${MAX_NAME_LENGTH} characters`);
  }
  return name;
}

function parseKind(value: unknown): TemplateCategoryKind {
  if (!TEMPLATE_CATEGORY_KINDS.includes(value as TemplateCategoryKind)) {
    throw new Error("Choose style or line of business");
  }
  return value as TemplateCategoryKind;
}

function parseIsActive(value: unknown): boolean {
  if (typeof value !== "boolean") {
    throw new Error("isActive must be true or false");
  }
  return value;
}

/** Body: `{ name, kind, isActive? }`; active unless said otherwise. */
export function parseCreateTemplateCategoryDto(
  body: unknown,
): CreateTemplateCategoryDto {
  const raw = asRecord(body);
  return {
    name: parseName(raw.name),
    kind: parseKind(raw.kind),
    isActive: raw.isActive === undefined ? true : parseIsActive(raw.isActive),
  };
}

/** Body: any of `{ name, kind, isActive }`. */
export function parseUpdateTemplateCategoryDto(
  body: unknown,
): UpdateTemplateCategoryDto {
  const raw = asRecord(body);
  const patch: UpdateTemplateCategoryDto = {};
  if ("name" in raw) patch.name = parseName(raw.name);
  if ("kind" in raw) patch.kind = parseKind(raw.kind);
  if ("isActive" in raw) patch.isActive = parseIsActive(raw.isActive);
  if (Object.keys(patch).length === 0) throw new Error("Nothing to change");
  return patch;
}

function parseTemplateId(value: unknown): string {
  if (typeof value !== "string" || !Types.ObjectId.isValid(value)) {
    throw new Error("Choose a template");
  }
  return value;
}

/** Body: `{ templateId }`; null starts with a blank site. */
export function parseSetWebsiteTemplateInDto(
  body: unknown,
): SetWebsiteTemplateInDto {
  const { templateId } = asRecord(body);
  return {
    templateId: templateId === null ? null : parseTemplateId(templateId),
  };
}

/**
 * Body: `{ templateId, target: "main" | "branch" }`; a null templateId is the
 * blank site, for a branch only.
 */
export function parseUseTemplateInDto(body: unknown): UseTemplateInDto {
  const { templateId, target } = asRecord(body);
  if (!TEMPLATE_TARGETS.includes(target as TemplateTarget)) {
    throw new Error(`target must be one of ${TEMPLATE_TARGETS.join(", ")}`);
  }
  if (templateId === null && target !== "branch") {
    throw new Error("A blank site can only go into a branch");
  }
  return {
    templateId: templateId === null ? null : parseTemplateId(templateId),
    target: target as TemplateTarget,
  };
}
