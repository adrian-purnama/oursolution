/**
 * Reads the site export a website template is made of: the ZIP Instatic
 * writes under Data, Export site. Its first entry is the manifest, stored
 * uncompressed; pictures follow under media/.
 */

import { crc32 } from "node:zlib";

const MANIFEST_PATH = ".instatic/site-bundle.json";
const LOCAL_HEADER = 0x04034b50;
const END_OF_ZIP = 0x06054b50;
const END_OF_ZIP_LENGTH = 22;
const LISTED = 0x02014b50;
const UTF8_NAMES = 0x0800;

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

/** Each published row's live version, by row id. */
function liveVersions(manifest: Json): Map<unknown, Json> {
  const live = new Map<unknown, Json>();
  for (const row of records(record(manifest.publication).rows)) {
    const version = records(row.versions).find(
      (item) => item.id === row.activeVersionId,
    );
    if (version) live.set(row.rowId, record(version.cells));
  }
  return live;
}

/**
 * An export of a branch has nothing published, since Instatic publishes only
 * its main branch. Gives the ids of its list entries (posts, a menu), which
 * have to be published besides the pages. Null for any other export: what is
 * a draft there was left so on purpose.
 */
export function draftEntries(zip: Buffer): string[] | null {
  const manifest = readManifest(zip);
  if (liveVersions(manifest).size > 0) return null;
  const lists = records(manifest.tables)
    .filter((table) => table.kind === "postType")
    .map((table) => table.id);
  return records(manifest.rows)
    .filter((row) => lists.includes(row.tableId))
    .map((row) => String(row.id));
}

interface ZipEntry {
  name: string;
  /** Its record in the ZIP's list. */
  listed: Buffer;
  /** Its header and content, as they are in the ZIP. */
  whole: Buffer;
}

function zipEntries(zip: Buffer): ZipEntry[] {
  const directory = readDirectory(zip);
  const found: { name: string; listed: Buffer; start: number }[] = [];
  for (let at = 0; at < directory.length;) {
    if (at + 46 > directory.length || directory.readUInt32LE(at) !== LISTED) {
      throw new Error(CUT_SHORT);
    }
    const nameEnd = at + 46 + directory.readUInt16LE(at + 28);
    const end =
      nameEnd +
      directory.readUInt16LE(at + 30) +
      directory.readUInt16LE(at + 32);
    found.push({
      name: directory.toString("utf8", at + 46, nameEnd),
      listed: directory.subarray(at, end),
      start: directory.readUInt32LE(at + 42),
    });
    at = end;
  }
  found.sort((a, b) => a.start - b.start);
  const filesEnd = zip.readUInt32LE(zip.length - END_OF_ZIP_LENGTH + 16);
  return found.map(({ name, listed, start }, index) => ({
    name,
    listed,
    whole: zip.subarray(start, found[index + 1]?.start ?? filesEnd),
  }));
}

/** The manifest's entry, stored uncompressed; keeps the old one's date. */
function manifestEntry(manifest: Json, old?: ZipEntry): ZipEntry {
  const name = Buffer.from(MANIFEST_PATH);
  const content = Buffer.from(JSON.stringify(manifest));
  const header = Buffer.alloc(30);
  header.writeUInt32LE(LOCAL_HEADER, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(name.length, 26);
  const fresh = Buffer.alloc(46);
  fresh.writeUInt32LE(LISTED, 0);
  fresh.writeUInt16LE(20, 4);
  fresh.writeUInt16LE(20, 6);
  fresh.writeUInt16LE(name.length, 28);
  const listed = Buffer.concat([old?.listed.subarray(0, 46) ?? fresh, name]);
  listed.writeUInt32LE(0, 30); // no extra field, no comment
  for (const [record, at] of [
    [header, 6],
    [listed, 8],
  ] as const) {
    record.writeUInt16LE(UTF8_NAMES, at);
    record.writeUInt16LE(0, at + 2);
    record.writeUInt32LE(crc32(content), at + 8);
    record.writeUInt32LE(content.length, at + 12);
    record.writeUInt32LE(content.length, at + 16);
  }
  return {
    name: MANIFEST_PATH,
    listed,
    whole: Buffer.concat([header, name, content]),
  };
}

function writeZip(entries: ZipEntry[]): Buffer {
  let offset = 0;
  const directory = entries.map(({ listed, whole }) => {
    const record = Buffer.from(listed);
    record.writeUInt32LE(offset, 42);
    offset += whole.length;
    return record;
  });
  const end = Buffer.alloc(END_OF_ZIP_LENGTH);
  end.writeUInt32LE(END_OF_ZIP, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(Buffer.concat(directory).length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([
    ...entries.map((entry) => entry.whole),
    ...directory,
    end,
  ]);
}

/** A site export of just this manifest, with no files. */
export function writeSiteBundle(manifest: Json): Buffer {
  return writeZip([manifestEntry(manifest)]);
}

/**
 * The export without the media files nothing in it mentions. Instatic puts
 * its whole media library in every export, other templates' pictures and
 * fonts included. A file stays when any page, style, setting, list, script or
 * older version names it.
 */
export function dropUnusedMedia(zip: Buffer): Buffer {
  const { media, ...rest } = readManifest(zip);
  const entries = zipEntries(zip);
  const manifestAt = entries.findIndex(({ name }) => name === MANIFEST_PATH);
  const old = entries[manifestAt];
  if (!old) throw new Error(NOT_AN_EXPORT);
  const text = [
    JSON.stringify(rest),
    ...entries
      .filter(
        ({ name }) => name !== MANIFEST_PATH && !name.startsWith("media/"),
      )
      .map(({ whole }) => whole.toString("utf8")),
  ].join("\n");

  const all = records(media);
  const named = all.filter(({ id, storagePath }) => {
    if (typeof id !== "string" || typeof storagePath !== "string") return true;
    // Smaller sizes of a picture have "-w320" before the extension.
    const stem = storagePath.replace(/\.[^./]+$/, "");
    return [id, stem, encodeURI(stem)].some((name) => text.includes(name));
  });
  const posters = named.map(({ posterPath }) => posterPath);
  const kept = all.filter(
    (item) => named.includes(item) || posters.includes(item.storagePath),
  );
  if (kept.length === all.length) return zip;

  const dropped = new Set(
    all
      .filter((item) => !kept.includes(item))
      .map(({ storagePath }) => `media/${String(storagePath)}`),
  );
  entries[manifestAt] = manifestEntry({ ...rest, media: kept }, old);
  return writeZip(entries.filter(({ name }) => !dropped.has(name)));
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
  const live = liveVersions(manifest);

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
