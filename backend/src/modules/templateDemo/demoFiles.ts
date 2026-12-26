/**
 * Turns a published Instatic site into files that work under /demo/<slug>:
 * finds what a file links to, and moves its root links below that path.
 */

export type DemoFileKind = "html" | "css" | "js" | "other";

/** Where Instatic serves pictures, styles and scripts; the rest are pages. */
const ASSET = "uploads|_instatic";
/** What comes before a root path in markup, a srcset, CSS or a string. */
const BEFORE = `["'(,\\s=]|&quot;|&#0?39;`;

export function kindOf(contentType: string): DemoFileKind {
  if (/^text\/html\b/i.test(contentType)) return "html";
  if (/^text\/css\b/i.test(contentType)) return "css";
  if (/^(text|application)\/javascript\b/i.test(contentType)) return "js";
  return "other";
}

export function isAssetPath(path: string): boolean {
  return new RegExp(`^/(${ASSET})/`).test(path);
}

/** The path as browsers send it: encoded, no query, no slash at the end. */
export function cleanPath(link: string, from = "/"): string | null {
  try {
    const url = new URL(link, `http://site.invalid${from}`);
    if (url.host !== "site.invalid" || url.protocol !== "http:") return null;
    return url.pathname.replace(/\/+$/, "") || "/";
  } catch {
    return null;
  }
}

/** Every path on the same site that `text`, served at `from`, may load. */
export function linksIn(
  text: string,
  kind: DemoFileKind,
  from: string,
): string[] {
  const found: string[] = [];
  const collect = (pattern: RegExp) => {
    for (const match of text.matchAll(pattern)) {
      if (match[1]) found.push(match[1].replaceAll("&amp;", "&"));
    }
  };
  if (kind === "html") {
    collect(/\shref=["'](\/(?!\/)[^"']*)["']/g);
  }
  if (kind !== "other") {
    collect(
      new RegExp(
        `(?:${BEFORE})(/(?:${ASSET})/(?:(?!&quot;|&#0?39;)[^"'()<>\\s,\\\\])+)`,
        "g",
      ),
    );
  }
  if (kind === "css") {
    collect(/url\(\s*["']?(?!data:|https?:|\/|#)([^"')]+)/g);
  }
  if (kind === "js") {
    collect(/(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g);
  }
  const paths = found.map((link) => cleanPath(link, from));
  return [...new Set(paths.filter((path) => path !== null))];
}

/** The text with its root links moved below `base` (such as /demo/kedai). */
export function moveBelow(
  text: string,
  kind: DemoFileKind,
  base: string,
): string {
  let moved = text;
  if (kind === "html") {
    moved = moved.replace(
      new RegExp(`(\\s(?:href|action)=["'])/(?!/|(?:${ASSET})/)`, "g"),
      `$1${base}/`,
    );
  }
  if (kind !== "other") {
    moved = moved.replace(
      new RegExp(`(${BEFORE})/(${ASSET})/`, "g"),
      `$1${base}/$2/`,
    );
  }
  return moved;
}
