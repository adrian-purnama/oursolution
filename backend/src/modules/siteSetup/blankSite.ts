import { randomUUID } from "node:crypto";
import { writeSiteBundle } from "../../utils/siteBundle";

/** What customers read as the template's name, and in the branch's. */
export const BLANK_SITE_NAME = "Blank site";

const FONTS = [
  [
    "Heading",
    "font-heading",
    "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
  ],
  [
    "Body",
    "font-body",
    "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
  ],
  [
    "Mono",
    "font-mono",
    "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  ],
] as const;

const SCREENS = [
  ["mobile", "Mobile", 375, "smartphone"],
  ["tablet", "Tablet", 768, "tablet"],
  ["desktop", "Desktop", 1440, "monitor"],
] as const;

/**
 * A site export as Instatic writes it for a site nobody has worked on: one
 * empty home page and its own starting settings. It goes on a website the way
 * a template does, and is always there: no admin has to upload it.
 *
 * It leaves out media, media folders and redirects on purpose: an import with
 * them, even empty, can replace what all branches and the live site share.
 */
export function blankSiteBundle(now: Date = new Date()): Buffer {
  const at = now.toISOString();
  const time = now.getTime();
  const rootId = randomUUID();
  const closedList = { expandedFolders: [], emptyFolders: [], rowOrder: [] };
  return writeSiteBundle({
    schemaVersion: 1,
    exportedAt: at,
    sourceSiteName: BLANK_SITE_NAME,
    site: {
      id: "default",
      // The website keeps its own name.
      name: BLANK_SITE_NAME,
      breakpoints: SCREENS.map(([id, label, width, icon]) => ({
        id,
        label,
        width,
        mediaQuery: `(max-width: ${width}px)`,
        icon,
      })),
      settings: {
        fonts: {
          items: [],
          tokens: FONTS.map(([name, variable, fallback], order) => ({
            id: randomUUID(),
            name,
            variable,
            fallback,
            order,
            createdAt: time,
            updatedAt: time,
          })),
        },
        shortcuts: {},
      },
      styleRules: {},
      files: [],
      explorer: {
        pages: closedList,
        styles: closedList,
        scripts: closedList,
        templates: { folders: [], items: [] },
        components: { folders: [], items: [] },
      },
      packageJson: { dependencies: {}, devDependencies: {} },
      runtime: {
        dependencyLock: { version: 1, packages: {}, updatedAt: 0 },
        scripts: {},
        styles: {},
      },
      createdAt: time,
      updatedAt: time,
    },
    // Instatic's own tables (pages, posts…) are on every site.
    tables: [],
    rows: [
      {
        id: randomUUID(),
        tableId: "pages",
        slug: "index",
        cells: {
          title: "Home",
          slug: "index",
          body: {
            rootNodeId: rootId,
            nodes: {
              [rootId]: {
                id: rootId,
                moduleId: "base.body",
                props: {},
                breakpointOverrides: {},
                children: [],
                classIds: [],
                parentId: null,
              },
            },
          },
        },
        status: "draft",
        authorUserId: null,
        createdByUserId: null,
        updatedByUserId: null,
        publishedByUserId: null,
        author: null,
        createdBy: null,
        updatedBy: null,
        publishedBy: null,
        createdAt: at,
        updatedAt: at,
        publishedAt: null,
        scheduledPublishAt: null,
        deletedAt: null,
      },
    ],
  });
}
