import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readSiteBundle } from "./siteBundle";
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
