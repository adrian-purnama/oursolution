import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { draftEntries, dropUnusedMedia, readSiteBundle } from "./siteBundle";
import { readZipEntry } from "./zip";
import { siteBundle, siteManifest } from "./siteBundle.fixture";

describe("readSiteBundle", () => {
  it("counts what a complete export holds, without warnings", () => {
    assert.deepEqual(readSiteBundle(siteBundle(siteManifest())), {
      siteName: "Kedai",
      pageCount: 1,
      pictureCount: 1,
      warnings: [],
    });
  });

  it("refuses files that are not an export", () => {
    const refused = /not a site export/;
    assert.throws(() => readSiteBundle(Buffer.from("hello")), refused);
    assert.throws(() => readSiteBundle(Buffer.alloc(0)), refused);
    assert.throws(
      () => readSiteBundle(siteBundle(siteManifest(), { path: "index.html" })),
      refused,
    );
    assert.throws(
      () => readSiteBundle(siteBundle({ schemaVersion: 2 })),
      refused,
    );
  });

  it("refuses a download that was cut off, anywhere", () => {
    const zip = siteBundle(siteManifest());
    for (const length of [60, zip.length - 30, zip.length - 1]) {
      assert.throws(
        () => readSiteBundle(zip.subarray(0, length)),
        /incomplete/,
        `cut at ${length}`,
      );
    }
  });

  it("refuses an export without design, pages or pictures", () => {
    const manifest = siteManifest();
    assert.throws(
      () => readSiteBundle(siteBundle({ ...manifest, site: undefined })),
      /design/,
    );
    assert.throws(
      () => readSiteBundle(siteBundle({ ...manifest, rows: [] })),
      /no pages/,
    );
    assert.throws(
      () => readSiteBundle(siteBundle(manifest, { media: [] })),
      /1 picture/,
    );
  });

  it("warns when the draft or the live version is hidden from Google", () => {
    const noindex = { seo: { robots: "noindex" } };
    for (const options of [{ draft: noindex }, { live: noindex }]) {
      const { warnings } = readSiteBundle(siteBundle(siteManifest(options)));
      assert.equal(warnings.length, 1);
      assert.match(warnings[0] ?? "", /Google/);
    }
  });

  it("warns about pages that were never published", () => {
    const { warnings } = readSiteBundle(
      siteBundle({ ...siteManifest(), publication: undefined }),
    );
    assert.match(warnings.join(), /1 page\(s\) were never published/);
  });
});

describe("dropUnusedMedia", () => {
  const names = ["a-mug", "b-old", "c-film", "d-poster", "e-other"];
  const media = names.map((name) => ({
    id: `id-${name}`,
    storagePath: `${name}.webp`,
    posterPath: name === "c-film" ? "d-poster.webp" : null,
  }));
  const files = names.map((name) => `media/${name}.webp`);
  const manifest = siteManifest({
    live: { film: "id-c-film", small: "/uploads/b-old-w320.webp" },
  });
  const has = (zip: Buffer, name: string) =>
    readZipEntry(zip, name, 1000) !== null;

  it("drops only what nothing mentions, and the ZIP still reads", () => {
    const zip = dropUnusedMedia(
      siteBundle({ ...manifest, media }, { media: [...files, "runtime/0"] }),
    );
    assert.deepEqual(
      files.map((file) => has(zip, file)),
      [true, true, true, true, false],
    );
    assert.equal(String(readZipEntry(zip, "runtime/0", 1000)), "picture");
    const { pictureCount, warnings } = readSiteBundle(zip);
    assert.equal(pictureCount, 4);
    assert.deepEqual(warnings, []);
  });

  it("returns the same ZIP when everything is used", () => {
    const zip = siteBundle(siteManifest());
    assert.equal(dropUnusedMedia(zip), zip);
  });
});

describe("draftEntries", () => {
  const manifest = siteManifest();
  const menu = {
    ...manifest,
    tables: [
      ...manifest.tables,
      { id: "t1", slug: "menu", kind: "postType" },
      { id: "t2", slug: "messages", kind: "data" },
    ],
    rows: [
      ...manifest.rows,
      { id: "tea", tableId: "t1", cells: {} },
      { id: "note", tableId: "t2", cells: {} },
    ],
  };

  it("lists the list entries of an export with nothing published", () => {
    const branch = { ...menu, publication: undefined };
    assert.deepEqual(draftEntries(siteBundle(branch)), ["tea"]);
  });

  it("leaves an export with something published alone", () => {
    assert.equal(draftEntries(siteBundle(menu)), null);
  });
});
