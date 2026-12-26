import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cleanPath, linksIn, moveBelow } from "./demoFiles";
import { demoSlug } from "./templateDemo.service";

const HTML = `<link href="/_instatic/css/a-1.css"><a href="/">x</a>
<a href='/menu#kopi'>Kopi / teh</a><a href="//cdn.example.com/x">y</a>
<a href="https://example.com/z">z</a><a href="#top">t</a>
<img src="/uploads/a.jpg" srcset="/uploads/a-64.webp 64w, /uploads/a-320.webp 320w">
<div style="background:url(&quot;/uploads/b.webp&quot;)" data-cover="/uploads/c.webp"></div>
<form action="/_instatic/form/1"></form>`;

describe("links in a rendered page", () => {
  it("finds pages and files of the same site only", () => {
    assert.deepEqual(linksIn(HTML, "html", "/").sort(), [
      "/",
      "/_instatic/css/a-1.css",
      "/_instatic/form/1",
      "/menu",
      "/uploads/a-320.webp",
      "/uploads/a-64.webp",
      "/uploads/a.jpg",
      "/uploads/b.webp",
      "/uploads/c.webp",
    ]);
  });

  it("resolves what styles and scripts load next to them", () => {
    assert.deepEqual(
      linksIn(
        `a{background:url("/uploads/a.jpg")}@font-face{src:url(../f/x.woff2)}b{background:url(data:x)}`,
        "css",
        "/_instatic/css/a.css",
      ),
      ["/uploads/a.jpg", "/_instatic/f/x.woff2"],
    );
    assert.deepEqual(
      linksIn(
        `import{a}from"../chunks/b.js";import("./c.js");x="/uploads/d.webp"`,
        "js",
        "/_instatic/assets/1/entries/a.js",
      ),
      [
        "/uploads/d.webp",
        "/_instatic/assets/1/chunks/b.js",
        "/_instatic/assets/1/entries/c.js",
      ],
    );
  });
});

describe("moving a page below its demo", () => {
  it("moves every root link once and leaves the others", () => {
    const moved = moveBelow(HTML, "html", "/demo/kedai");
    assert.match(moved, /href="\/demo\/kedai\/_instatic\/css\/a-1\.css"/);
    assert.match(moved, /href="\/demo\/kedai\/">x/);
    assert.match(moved, /href='\/demo\/kedai\/menu#kopi'>Kopi \/ teh/);
    assert.match(moved, /, \/demo\/kedai\/uploads\/a-320\.webp 320w/);
    assert.match(moved, /&quot;\/demo\/kedai\/uploads\/b\.webp&quot;/);
    assert.match(moved, /href="\/\/cdn\.example\.com\/x"/);
    assert.match(moved, /href="https:\/\/example\.com\/z"/);
    assert.doesNotMatch(moved, /demo\/kedai\/demo/);
  });
});

describe("demo addresses", () => {
  it("compares paths the way browsers send them", () => {
    assert.equal(cleanPath("/menu/?a=1#x"), "/menu");
    assert.equal(cleanPath("/kopi susu"), "/kopi%20susu");
    assert.equal(cleanPath("/a/../../b"), "/b");
    assert.equal(cleanPath("https://example.com/x"), null);
  });

  it("makes a short name from the template's", () => {
    assert.equal(demoSlug("  Kedai Blirik! "), "kedai-blirik");
    assert.equal(demoSlug("Café Édith"), "cafe-edith");
    assert.equal(demoSlug("咖啡"), "template");
  });
});
