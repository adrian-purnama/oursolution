/** A small site export like the one Instatic writes, for tests. */

type Cells = Record<string, unknown>;

/** One page, a layout, a "page not found" page and one picture. */
export function siteManifest({
  draft = {},
  live = {},
}: { draft?: Cells; live?: Cells } = {}) {
  const template = (id: string, kind: string, seo?: Cells) => ({
    id,
    tableId: "pages",
    cells: { templateEnabled: true, templateTarget: { kind }, seo },
  });
  return {
    schemaVersion: 1,
    exportedAt: "2026-12-22T00:00:00.000Z",
    site: { name: "Kedai" },
    tables: [{ id: "pages", slug: "pages" }],
    rows: [
      {
        id: "home",
        tableId: "pages",
        cells: { title: "Beranda", cover: "/uploads/a-mug.webp", ...draft },
      },
      template("layout", "everywhere"),
      template("missing", "notFound", { robots: "noindex" }),
    ],
    media: [{ storagePath: "a-mug.webp" }],
    publication: {
      rows: [
        {
          rowId: "home",
          activeVersionId: "v2",
          versions: [
            // An older version may have been hidden; it is not live.
            { id: "v1", cells: { seo: { robots: "noindex" } } },
            { id: "v2", cells: live },
          ],
        },
      ],
    },
  };
}

/** Stored (uncompressed) entries, the manifest first. */
export function siteBundle(
  manifest: object,
  { path = ".instatic/site-bundle.json", media = ["media/a-mug.webp"] } = {},
): Buffer {
  const entries = [
    { name: path, data: Buffer.from(JSON.stringify(manifest)) },
    ...media.map((name) => ({ name, data: Buffer.from("picture") })),
  ];
  const files: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const file = Buffer.alloc(30);
    file.writeUInt32LE(0x04034b50, 0);
    file.writeUInt32LE(data.length, 18);
    file.writeUInt32LE(data.length, 22);
    file.writeUInt16LE(name.length, 26);
    const listed = Buffer.alloc(46);
    listed.writeUInt32LE(0x02014b50, 0);
    listed.writeUInt32LE(data.length, 20);
    listed.writeUInt32LE(data.length, 24);
    listed.writeUInt16LE(name.length, 28);
    listed.writeUInt32LE(offset, 42);
    files.push(file, Buffer.from(name), data);
    directory.push(listed, Buffer.from(name));
    offset += file.length + name.length + data.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(Buffer.concat(directory).length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...files, ...directory, end]);
}
