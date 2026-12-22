/**
 * Reads the site export a website template is made of: the ZIP Instatic
 * writes under Data, Export site. Its first entry is the manifest, stored
 * uncompressed; pictures follow under media/.
 */

const MANIFEST_PATH = ".instatic/site-bundle.json";
const LOCAL_HEADER = 0x04034b50;
const END_OF_ZIP = 0x06054b50;
const END_OF_ZIP_LENGTH = 22;

const NOT_AN_EXPORT =
  "This is not a site export. In Instatic open Data, then Export site, and upload that ZIP as it is";
const CUT_SHORT = "This ZIP is incomplete. Export the site again";

/** The warning that also keeps a template from being sold. */
export const HIDDEN_FROM_SEARCH =
  "Hidden from Google: remove noindex from the site, publish, and export again";

export interface SiteBundleSummary {
  siteName: string | null;
  pageCount: number;
  pictureCount: number;
  /** Things to fix before customers get it; it still imports. */
  warnings: string[];
}

type Json = Record<string, unknown>;

function record(value: unknown): Json {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Json)
    : {};
}

function records(value: unknown): Json[] {
  return Array.isArray(value) ? value.map(record) : [];
}

function readManifest(zip: Buffer): Json {
  if (zip.length < 30 || zip.readUInt32LE(0) !== LOCAL_HEADER) {
    throw new Error(NOT_AN_EXPORT);
  }
  const compression = zip.readUInt16LE(8);
  const size = zip.readUInt32LE(18);
  const nameEnd = 30 + zip.readUInt16LE(26);
  const start = nameEnd + zip.readUInt16LE(28);
  if (
    zip.toString("utf8", 30, nameEnd) !== MANIFEST_PATH ||
    compression !== 0
  ) {
    throw new Error(NOT_AN_EXPORT);
  }
  if (start + size > zip.length) throw new Error(CUT_SHORT);
  try {
    return record(JSON.parse(zip.toString("utf8", start, start + size)));
  } catch {
    throw new Error(NOT_AN_EXPORT);
  }
}

/** The ZIP's list of entries, which a cut-off download does not have. */
function readDirectory(zip: Buffer): Buffer {
  const end = zip.length - END_OF_ZIP_LENGTH;
  if (end < 0 || zip.readUInt32LE(end) !== END_OF_ZIP) {
    throw new Error(CUT_SHORT);
  }
  return zip.subarray(zip.readUInt32LE(end + 16), end);
}

function hiddenFromSearch(cells: Json): boolean {
  const { robots } = record(cells.seo);
  return typeof robots === "string" && /noindex/i.test(robots);
}

export function readSiteBundle(zip: Buffer): SiteBundleSummary {
  const manifest = readManifest(zip);
  if (
    manifest.schemaVersion !== 1 ||
    !Array.isArray(manifest.tables) ||
    !Array.isArray(manifest.rows)
  ) {
    throw new Error(NOT_AN_EXPORT);
  }
  if (typeof record(manifest.site).name !== "string") {
    throw new Error(
      "The export leaves out the site's design. Export again with everything ticked",
    );
  }
  const directory = readDirectory(zip);

  const pagesTable = records(manifest.tables).find(
    (table) => table.slug === "pages",
  );
  const rows = records(manifest.rows).filter(
    (row) => pagesTable !== undefined && row.tableId === pagesTable.id,
  );
  const pages = rows.filter(
    (row) => record(row.cells).templateEnabled !== true,
  );
  if (pages.length === 0) {
    throw new Error("The export has no pages. Export again with every page");
  }

  const media = records(manifest.media);
  const missing = media.filter(
    (item) =>
      typeof item.storagePath !== "string" ||
      !directory.includes(`media/${item.storagePath}`),
  );
  if (missing.length > 0) {
    throw new Error(
      `${missing.length} picture(s) are missing from the ZIP. Export again with media files included`,
    );
  }

  // What visitors of a new site get at once is each page's live version;
  // the rows themselves are the draft the customer edits.
  const live = new Map<unknown, Json>();
  for (const row of records(record(manifest.publication).rows)) {
    const version = records(row.versions).find(
      (item) => item.id === row.activeVersionId,
    );
    if (version) live.set(row.rowId, record(version.cells));
  }

  const warnings: string[] = [];
  const hidden = rows.some((row) => {
    const cells = record(row.cells);
    // The "page not found" page should stay hidden.
    if (record(cells.templateTarget).kind === "notFound") return false;
    return hiddenFromSearch(cells) || hiddenFromSearch(live.get(row.id) ?? {});
  });
  if (hidden) {
    warnings.push(HIDDEN_FROM_SEARCH);
  }
  const unpublished = pages.filter((row) => !live.has(row.id)).length;
  if (unpublished > 0) {
    warnings.push(
      `${unpublished} page(s) were never published, so a new site would not show them. Publish and export again`,
    );
  }

  return {
    siteName: String(record(manifest.site).name).trim() || null,
    pageCount: pages.length,
    pictureCount: media.length,
    warnings,
  };
}
