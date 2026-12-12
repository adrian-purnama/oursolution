import { Types } from "mongoose";
import type {
  CreateCustomAppInDto,
  CustomAppResourceInDto,
  SetResourceInDto,
  UpdateCustomAppInDto,
} from "../dto/customApp.dto";
import {
  DOKPLOY_RESOURCE_TYPES,
  type DokployResourceType,
} from "../models/customApp/customApp.interface";
import { parseUpdateProductDto } from "./product";

const MAX_RESOURCES = 50;
const MAX_GRACE_DAYS = 90;
const MAX_URL_LENGTH = 500;
const DOKPLOY_ID = /^[A-Za-z0-9_-]{1,64}$/;

function asRecord(body: unknown): Record<string, unknown> {
  return body && typeof body === "object" && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : {};
}

/** A Dokploy id, as it goes into Dokploy's API. */
export function parseDokployId(value: unknown, label = "id"): string {
  if (typeof value !== "string" || !DOKPLOY_ID.test(value)) {
    throw new Error(`Invalid ${label}`);
  }
  return value;
}

/** An http(s) link to check, or null (missing or empty) for none. */
function parseHealthUrl(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string" || value.length > MAX_URL_LENGTH) {
    throw new Error("The health check must be a link");
  }
  const text = value.trim();
  if (!text) return null;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    throw new Error(
      "The health check must be a full link, such as https://example.com/health",
    );
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("The health check must start with http:// or https://");
  }
  if (url.username || url.password) {
    throw new Error("The health check link cannot hold a sign-in");
  }
  return url.toString();
}

function parseResources(value: unknown): CustomAppResourceInDto[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error("Choose at least one resource");
  }
  if (value.length > MAX_RESOURCES) {
    throw new Error(`At most ${MAX_RESOURCES} resources`);
  }
  const resources = value.map((item: unknown) => {
    const raw = asRecord(item);
    if (!DOKPLOY_RESOURCE_TYPES.includes(raw.type as DokployResourceType)) {
      throw new Error("Unknown resource type");
    }
    return {
      type: raw.type as DokployResourceType,
      id: parseDokployId(raw.id, "resource"),
      healthUrl: parseHealthUrl(raw.healthUrl),
    };
  });
  if (new Set(resources.map((item) => item.id)).size < resources.length) {
    throw new Error("A resource is listed twice");
  }
  return resources;
}

/** The name, price and period follow the product's own rules. */
export function parseUpdateCustomAppInDto(body: unknown): UpdateCustomAppInDto {
  const raw = asRecord(body);
  const { name, priceIdr, durationDays } = parseUpdateProductDto(
    {
      name: raw.name,
      priceIdr: raw.priceIdr,
      durationDays: raw.durationDays,
    },
    "subscription",
  );
  return {
    resources: parseResources(raw.resources),
    name: name!,
    priceIdr: priceIdr!,
    durationDays: durationDays!,
  };
}

export function parseCreateCustomAppInDto(body: unknown): CreateCustomAppInDto {
  const raw = asRecord(body);
  if (typeof raw.userId !== "string" || !Types.ObjectId.isValid(raw.userId)) {
    throw new Error("Choose a user");
  }
  const graceDays = raw.graceDays;
  if (
    typeof graceDays !== "number" ||
    !Number.isInteger(graceDays) ||
    graceDays < 0 ||
    graceDays > MAX_GRACE_DAYS
  ) {
    throw new Error(`Days to first payment must be 0 to ${MAX_GRACE_DAYS}`);
  }
  return {
    userId: raw.userId,
    projectId: parseDokployId(raw.projectId, "project"),
    ...parseUpdateCustomAppInDto(raw),
    graceDays,
  };
}

/** Body: `{ on: boolean }`. */
export function parseSetResourceInDto(body: unknown): SetResourceInDto {
  const { on } = asRecord(body);
  if (typeof on !== "boolean") throw new Error("on must be true or false");
  return { on };
}
