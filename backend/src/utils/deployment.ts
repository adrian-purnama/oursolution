import { createHash, createHmac } from "node:crypto";
import {
  isCustomerSet,
  isSetOnce,
  type DeploymentDomain,
  type DeploymentVariable,
} from "../models/product/product.interface";
import {
  checkDockerCompose,
  type ComposeCheckResult,
  type ComposeIssue,
  type ComposeIssueSeverity,
} from "./dockerCompose";
import { mountVariables } from "./deploymentFolders";
import { defaultAddressOf, MAX_SLOTS } from "./slot";

/**
 * Set for every deployment, and usable in the compose file, the name,
 * subdomains and variable values. DOMAIN is the same for everyone (from
 * DEPLOY_DOMAIN); SECRET is this customer's deployment's own secret (see
 * `deploymentSecret`); SITE is USERNAME for a customer's first website and
 * "USERNAME-2", "-3"… for the next (see utils/slot), and USERNAME for any
 * other product; ADDRESS is a website's subdomain, "web-SITE" until the
 * customer chooses one, and only websites have it; the rest come from the
 * customer's account.
 */
export const BUILT_IN_VARIABLES = [
  "USERNAME",
  "SITE",
  "ADDRESS",
  "ORIGINS",
  "EMAIL",
  "USER_ID",
  "DOMAIN",
  "SECRET",
] as const;
export type BuiltInVariable = (typeof BUILT_IN_VARIABLES)[number];

/** Longest USERNAME, including a suffix added to tell two customers apart. */
export const MAX_USERNAME_LENGTH = 32;
/** Room left for that suffix ("2" to "9999"). */
const MAX_USERNAME_BASE_LENGTH = MAX_USERNAME_LENGTH - 4;
const MAX_NAME_LENGTH = 63;
const MAX_HOST_LENGTH = 253;
const MAX_PORT = 65_535;
const VARIABLE_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;
/** Docker Compose project names, which Dokploy builds from the app name. */
const PROJECT_NAME = /^[a-z0-9][a-z0-9_-]*$/;
const HOST_LABEL = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

/**
 * The part of the email before "@", lowercased, letters and digits only:
 * "Jane.Doe42@example.com" gives "janedoe42". Safe in names and hosts. Two
 * emails can give the same one; `usernameService` adds a suffix then.
 */
export function usernameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  const safe = local
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, MAX_USERNAME_BASE_LENGTH);
  return safe || "user";
}

/**
 * ${SECRET}: 64 hex characters, the same at every deploy of one customer's
 * product (one website, for a website product) and different for every
 * other, made from DEPLOY_SECRET so nothing is stored. Empty without a
 * key. Keep it in hidden variables: it can be a credential, such as an
 * Instatic site's Manager API token. A first website keeps the secret it
 * had before websites were numbered.
 */
export function deploymentSecret(
  key: string | null,
  userId: string,
  productId: string,
  slot = 0,
): string {
  if (!key) return "";
  const subject =
    slot === 0
      ? `deployment-secret:${userId}:${productId}`
      : `deployment-secret:${userId}:${productId}:${slot}`;
  return createHmac("sha256", key).update(subject).digest("hex");
}

export function isBuiltIn(name: string): name is BuiltInVariable {
  return (BUILT_IN_VARIABLES as readonly string[]).includes(name);
}

const TEMPLATE_TOKEN = /\$\$|\$\{([A-Za-z_][A-Za-z0-9_]*)\}/g;

/**
 * The `${NAME}` references in a template, or why it is malformed. `$$` is a
 * literal dollar sign; any other `$` is a mistake.
 */
export function scanTemplate(text: string): {
  references: string[];
  error: string | null;
} {
  const references: string[] = [];
  const leftover = text.replace(TEMPLATE_TOKEN, (_match, name?: string) => {
    if (name) references.push(name);
    return "";
  });
  const stray = leftover.indexOf("$");
  return {
    references,
    error:
      stray === -1
        ? null
        : "Write variables as ${NAME}, and a literal dollar sign as $$",
  };
}

/** Fills `${NAME}` from `values` (unknown ones become empty); `$$` gives `$`. */
export function renderTemplate(
  text: string,
  values: Readonly<Record<string, string>>,
): string {
  return text.replace(TEMPLATE_TOKEN, (_match, name?: string) =>
    name ? (values[name] ?? "") : "$",
  );
}

/** What an admin types for a product's deployment, before it is checked. */
export interface DeploymentDraft {
  name: string;
  composeFile: string;
  variables: DeploymentVariable[];
  domains: DeploymentDomain[];
}

export interface DeploymentCheckResult extends ComposeCheckResult {
  /** The name and each domain's full host for a sample customer, when valid. */
  preview: {
    username: string;
    domain: string;
    name: string | null;
    hosts: (string | null)[];
  };
}

/** Where a product's deployment is going for one customer. */
export interface ResolvedDeployment {
  /** The compose's name in Dokploy. */
  name: string;
  /** Every variable the compose file can use, built-ins included. */
  env: Record<string, string>;
  domains: { serviceName: string; host: string; port: number }[];
}

/**
 * Fills a product's templates for one customer. `customerValues` are what
 * the customer typed for the variables they set, taken literally; missing
 * editable ones fall back to the product's default, missing set-once ones
 * are empty (`missingValues` tells).
 */
export function resolveDeployment(
  deployment: Pick<DeploymentDraft, "name" | "variables" | "domains">,
  builtIns: Record<BuiltInVariable, string>,
  customerValues: Readonly<Record<string, string>>,
): ResolvedDeployment {
  const env: Record<string, string> = { ...builtIns };
  // Only websites have one: other products' .env stays as it was.
  if (!builtIns.ADDRESS) {
    delete env.ADDRESS;
    delete env.ORIGINS;
  }
  // What names and hosts may use: nothing the customer can change.
  const fixed: Record<string, string> = { ...builtIns };
  for (const variable of deployment.variables) {
    const byAdmin = renderTemplate(variable.value, builtIns);
    if (variable.visibility === "editable") {
      env[variable.key] = customerValues[variable.key] ?? byAdmin;
    } else if (isSetOnce(variable.visibility)) {
      env[variable.key] = customerValues[variable.key] ?? "";
    } else {
      env[variable.key] = byAdmin;
      fixed[variable.key] = byAdmin;
    }
  }
  const domains = deployment.domains.map((domain) => ({
    serviceName: domain.serviceName,
    host: `${renderTemplate((domain.subdomain ?? "").trim(), fixed)}.${builtIns.DOMAIN}`,
    port: domain.port,
  }));
  // A website on its customer's own domain also opens on its free address.
  const [main] = domains;
  if (main) {
    for (const origin of builtIns.ORIGINS.split(",").slice(1)) {
      domains.push({ ...main, host: new URL(origin).host });
    }
  }
  return {
    name: renderTemplate(deployment.name.trim(), fixed),
    env,
    domains,
  };
}

/** An admin's overrides of one deployment; see `DeploymentOverrides`. */
export interface OverridesInput {
  env: readonly { key: string; value: string }[];
  composeFile: string | null;
}

/**
 * `resolved` with an admin's env overrides on top. Their values may use
 * `${NAME}` of a built-in, like the product's own values. Name and
 * domains stay the product's.
 */
export function applyOverrides(
  resolved: ResolvedDeployment,
  overrides: OverridesInput | null | undefined,
  builtIns: Readonly<Record<BuiltInVariable, string>>,
): ResolvedDeployment {
  const entries = overrides?.env ?? [];
  if (entries.length === 0) return resolved;
  const env = { ...resolved.env };
  for (const { key, value } of entries) {
    env[key] = renderTemplate(value, builtIns);
  }
  return { ...resolved, env };
}

/** The compose file to push: the admin's replacement, else `fallback`. */
export function composeFileOf(
  overrides: OverridesInput | null | undefined,
  fallback: string,
): string {
  return overrides?.composeFile ?? fallback;
}

/** One difference between two sets of overrides, for the change log. */
export interface OverrideChange {
  target: "env" | "compose";
  key: string | null;
  before: string | null;
  after: string | null;
}

/** What changed from `before` to `after`, env keys in order, compose last. */
export function diffOverrides(
  before: OverridesInput,
  after: OverridesInput,
): OverrideChange[] {
  const was = new Map(before.env.map(({ key, value }) => [key, value]));
  const now = new Map(after.env.map(({ key, value }) => [key, value]));
  const changes: OverrideChange[] = [];
  for (const key of [...new Set([...was.keys(), ...now.keys()])].sort()) {
    const from = was.get(key) ?? null;
    const to = now.get(key) ?? null;
    if (from !== to) {
      changes.push({ target: "env", key, before: from, after: to });
    }
  }
  if (before.composeFile !== after.composeFile) {
    changes.push({
      target: "compose",
      key: null,
      before: before.composeFile,
      after: after.composeFile,
    });
  }
  return changes;
}

/**
 * Why these overrides cannot be saved, or null. Keys must be variable
 * names other than the built-ins, values valid templates, and a compose
 * file free of errors.
 */
export function overridesProblem(overrides: OverridesInput): string | null {
  const seen = new Set<string>();
  for (const { key, value } of overrides.env) {
    if (!VARIABLE_NAME.test(key)) {
      return `${key || "A blank name"} is not a variable name`;
    }
    if (isBuiltIn(key))
      return `${key} is set by the app and cannot be overridden`;
    if (seen.has(key)) return `${key} is overridden twice`;
    seen.add(key);
    const { error } = scanTemplate(value);
    if (error) return `${key}: ${error}`;
  }
  if (overrides.composeFile !== null) {
    if (!overrides.composeFile.trim()) return "The compose file is empty";
    const errors = checkDockerCompose(overrides.composeFile).issues.filter(
      (issue) => issue.severity === "error",
    );
    if (errors.length > 0) {
      const more = errors.length > 1 ? ` (and ${errors.length - 1} more)` : "";
      return `Compose file: ${errors[0].message}${more}`;
    }
  }
  return null;
}

/**
 * The set-once variables the customer has not filled yet. The service
 * cannot be deployed until this is empty.
 */
export function missingValues(
  variables: readonly DeploymentVariable[],
  customerValues: Readonly<Record<string, string>>,
): string[] {
  return variables
    .filter(
      (variable) =>
        isSetOnce(variable.visibility) && !customerValues[variable.key]?.trim(),
    )
    .map((variable) => variable.key);
}

/**
 * A `.env` file Docker Compose reads back exactly: plain when safe, else
 * quoted so `$`, `#` and spaces stay as they are.
 */
export function toEnvFile(env: Readonly<Record<string, string>>): string {
  return Object.entries(env)
    .map(([key, value]) => {
      if (/^[A-Za-z0-9_./:@,+-]*$/.test(value)) return `${key}=${value}`;
      if (!value.includes("'")) return `${key}='${value}'`;
      const escaped = value
        .replace(/\\/g, "\\\\")
        .replace(/"/g, '\\"')
        .replace(/\$/g, "$$$$");
      return `${key}="${escaped}"`;
    })
    .join("\n")
    .concat("\n");
}

/**
 * One line on what blocks saving: the first error and how many more there
 * are. Null when there are only warnings.
 */
export function checkErrorMessage(
  issues: readonly ComposeIssue[],
): string | null {
  const errors = issues.filter((issue) => issue.severity === "error");
  if (errors.length === 0) return null;
  const [first] = errors;
  const where =
    first.file === "settings"
      ? ""
      : `Compose file${first.line ? ` line ${first.line}` : ""}: `;
  const more = errors.length > 1 ? ` (and ${errors.length - 1} more)` : "";
  return `${where}${first.message}${more}`;
}

/**
 * Checks everything a product needs to deploy: the compose file, the
 * environment variables it uses, the per-customer name and the domains.
 * `domain` is the base domain hosts end with (DEPLOY_DOMAIN).
 */
export function checkDeployment(
  draft: DeploymentDraft,
  domain = "example.com",
): DeploymentCheckResult {
  // Two made-up customers: a template that renders the same for both is not
  // per customer, and the second has the longest possible username.
  const sampleA: Record<BuiltInVariable, string> = {
    USERNAME: "janedoe42",
    SITE: "janedoe42",
    ADDRESS: defaultAddressOf("janedoe42"),
    ORIGINS: `https://${defaultAddressOf("janedoe42")}.${domain}`,
    EMAIL: "jane.doe42@example.com",
    USER_ID: "000000000000000000000001",
    DOMAIN: domain,
    SECRET: "a".repeat(64),
  };
  const sampleB: Record<BuiltInVariable, string> = {
    USERNAME: "x".repeat(MAX_USERNAME_LENGTH),
    // The longest a website's name gets: its username and its number.
    SITE: `${"x".repeat(MAX_USERNAME_LENGTH)}-${MAX_SLOTS}`,
    ADDRESS: defaultAddressOf(
      `${"x".repeat(MAX_USERNAME_LENGTH)}-${MAX_SLOTS}`,
    ),
    ORIGINS: `https://${defaultAddressOf(`${"x".repeat(MAX_USERNAME_LENGTH)}-${MAX_SLOTS}`)}.${domain}`,
    EMAIL: `${"x".repeat(MAX_USERNAME_LENGTH)}@example.com`,
    USER_ID: "000000000000000000000002",
    DOMAIN: domain,
    SECRET: "b".repeat(64),
  };

  const compose = checkDockerCompose(draft.composeFile);
  const issues: ComposeIssue[] = [...compose.issues];
  // The field being checked; issues reported meanwhile point at it.
  let field: string | undefined;
  const report = (severity: ComposeIssueSeverity) => (message: string) =>
    issues.push({
      severity,
      file: "settings",
      line: null,
      message,
      ...(field ? { field } : {}),
    });
  const error = report("error");
  const warn = report("warning");
  const parsed = compose.services.length > 0;

  // Environment variables
  const mounted = new Set(mountVariables(draft.composeFile));
  const defined = new Map<string, DeploymentVariable>();
  draft.variables.forEach((variable, index) => {
    field = `variables.${index}`;
    const key = variable.key;
    const label = key ? `Variable "${key}"` : `Variable ${index + 1}`;
    if (!key) return error(`${label} has no name`);
    if (!VARIABLE_NAME.test(key)) {
      return error(
        `${label}: names use letters, digits and _, and cannot start with a digit`,
      );
    }
    if (isBuiltIn(key)) {
      return error(
        `${label} is built in and always set. Use \${${key}} instead of defining it`,
      );
    }
    if (defined.has(key)) return error(`${label} is defined twice`);
    defined.set(key, variable);

    if (/[\r\n]/.test(variable.value)) {
      error(`${label}: the value must be on one line`);
    }
    if (isCustomerSet(variable.visibility) && mounted.has(key)) {
      error(
        `${label} decides what a volume mounts, and the customer sets it, so they could mount any folder of the server. Make it read-only or hidden, or take it out of the volume`,
      );
    }
    const scan = scanTemplate(variable.value);
    if (scan.error) error(`${label}: ${scan.error}`);
    const bare = variable.value.trim();
    if (isBuiltIn(bare)) {
      error(
        `${label}: the value is the plain text "${bare}", the same for every customer. Write \${${bare}} to use the customer's value`,
      );
    }
    const foreign = scan.references.filter((name) => !isBuiltIn(name));
    if (foreign.length > 0) {
      error(
        `${label}: a value can only use the built-in variables (${BUILT_IN_VARIABLES.map((name) => `\${${name}}`).join(", ")}), not \${${foreign[0]}}`,
      );
    }
    if (parsed && !compose.referencedVariables.includes(key)) {
      warn(
        `${label} is not used in the compose file, so no container gets it. Pass it on, for example \`environment: - ${key}=\${${key}}\``,
      );
    }
  });

  field = undefined;
  for (const name of compose.variables) {
    if (!isBuiltIn(name) && !defined.has(name)) {
      error(
        `The compose file uses \${${name}}, which is not defined. Add it under Environment, or use a built-in variable`,
      );
    }
  }

  /** Built-ins plus every variable the customer cannot change. */
  const contextFor = (sample: Record<BuiltInVariable, string>) => {
    const context: Record<string, string> = { ...sample };
    for (const [key, variable] of defined) {
      if (!isCustomerSet(variable.visibility)) {
        context[key] = renderTemplate(variable.value, sample);
      }
    }
    return context;
  };
  const contextA = contextFor(sampleA);
  const contextB = contextFor(sampleB);

  /**
   * Renders a per-customer template for both samples, or reports why it
   * cannot be used. Returns the two renderings when it can.
   */
  const renderPerCustomer = (
    template: string,
    label: string,
  ): [string, string] | null => {
    const scan = scanTemplate(template);
    if (scan.error) {
      error(`${label}: ${scan.error}`);
      return null;
    }
    let usable = true;
    for (const name of scan.references) {
      if (isBuiltIn(name)) continue;
      const variable = defined.get(name);
      if (!variable) {
        error(`${label} uses \${${name}}, which is not defined`);
        usable = false;
      } else if (isCustomerSet(variable.visibility)) {
        error(
          `${label} uses \${${name}}, which the customer sets. Use a built-in variable or one only an admin sets`,
        );
        usable = false;
      }
    }
    if (!usable) return null;

    const a = renderTemplate(template, contextA);
    const b = renderTemplate(template, contextB);
    if (a === b) {
      error(
        `${label} is the same for every customer, so the second deployment would clash. Add a per-customer variable such as \${USERNAME}`,
      );
      return null;
    }
    return [a, b];
  };

  // Name in Dokploy
  let namePreview: string | null = null;
  field = "name";
  const name = draft.name.trim();
  if (!name) {
    error("Give the deployment a name, such as n8n-${USERNAME}");
  } else {
    const rendered = renderPerCustomer(name, "The name");
    if (rendered) {
      const [a, b] = rendered;
      if (!PROJECT_NAME.test(a)) {
        error(
          `The name becomes "${a}", but it may only use lowercase letters, digits, - and _, starting with a letter or digit`,
        );
      } else if (b.length > MAX_NAME_LENGTH) {
        error(
          `The name can be ${b.length} characters for a customer with a long username. Keep it to ${MAX_NAME_LENGTH}`,
        );
      } else {
        namePreview = a;
      }
    }
  }

  // Domains
  const subdomains = new Set<string>();
  const hostPreviews = draft.domains.map((entry, index) => {
    field = `domains.${index}`;
    const label = `Domain ${index + 1}`;
    if (!entry.serviceName) {
      error(`${label}: choose the service it points to`);
    } else if (parsed && !compose.services.includes(entry.serviceName)) {
      error(
        `${label} points to service "${entry.serviceName}", which is not in the compose file`,
      );
    }
    if (
      !Number.isInteger(entry.port) ||
      entry.port < 1 ||
      entry.port > MAX_PORT
    ) {
      error(
        `${label}: the container port must be a whole number, 1-${MAX_PORT}`,
      );
    }

    const subdomain = entry.subdomain.trim();
    if (!subdomain) {
      error(`${label} has no subdomain`);
      return null;
    }
    if (subdomains.has(subdomain)) {
      error(`${label} uses the same subdomain as an earlier domain`);
      return null;
    }
    subdomains.add(subdomain);

    const rendered = renderPerCustomer(subdomain, `${label} subdomain`);
    if (!rendered) return null;
    const [a, b] = rendered;
    if (a.length > 63 || !HOST_LABEL.test(a)) {
      error(
        `${label}: the subdomain becomes "${a}", but it must be one part without dots, using lowercase letters, digits and -, such as n8n-\${USERNAME}`,
      );
      return null;
    }
    if (b.length > 63 || `${b}.${domain}`.length > MAX_HOST_LENGTH) {
      error(
        `${label}: the subdomain can be ${b.length} characters for a customer with a long username. Keep it to 63`,
      );
      return null;
    }
    return `${a}.${domain}`;
  });

  return {
    ...compose,
    valid: !issues.some((issue) => issue.severity === "error"),
    issues: issues.sort(
      (a, b) =>
        Number(b.severity === "error") - Number(a.severity === "error") ||
        a.file.localeCompare(b.file) ||
        (a.line ?? 0) - (b.line ?? 0),
    ),
    preview: {
      username: sampleA.USERNAME,
      domain,
      name: namePreview,
      hosts: hostPreviews,
    },
  };
}

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

/** Fingerprints of a compose file and .env as sent to Dokploy. */
export function fingerprintOf(
  composeFile: string,
  envFile: string,
): { composeHash: string; envHash: string } {
  return { composeHash: sha256(composeFile), envHash: sha256(envFile) };
}

/**
 * Whether a deployment runs what it would get now. "unknown": nothing is
 * recorded of what it got. `compose` / `env`: which of the two differ.
 */
export type UpdateStatus =
  | { status: "current" }
  | { status: "available"; compose: boolean; env: boolean }
  | { status: "unknown" };

export function updateStatusOf(
  pushed: { composeHash: string; envHash: string } | null,
  expected: { composeHash: string; envHash: string },
): UpdateStatus {
  if (!pushed) return { status: "unknown" };
  const compose = pushed.composeHash !== expected.composeHash;
  const env = pushed.envHash !== expected.envHash;
  return compose || env
    ? { status: "available", compose, env }
    : { status: "current" };
}
