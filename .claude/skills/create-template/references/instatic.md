# Putting a template on Instatic

Everything here was learned by pushing real templates through the Instatic
MCP. The tool names below are its tools.

## Before anything is changed

1. `get_context`: is this the site the user meant, and is `siteConnected`
   true? The editing tools work through the Site editor open in the owner's
   browser. If it is false, ask them to open it.
2. `site_list_documents`, `site_read_styles` (summary), `site_list_code_assets`,
   `content_list_media`: see what is there. If any of it looks like real
   customer content, stop and ask.
3. Save a copy of the published pages, CSS and scripts with `curl`.

**Check which tools this site has.** The tools marked (new) below came to our
Instatic after the first templates. A site on an older image does not have
them, and a connection made before them may miss the permission: then a person
does that step in the editor, or reconnects the MCP with "manage custom tables".

Edits are a draft. Visitors keep seeing the old site until `site_publish`.

## On a branch, by import

The quickest way, used for four templates. A person needs to be signed in to
the admin in the browser pane; work in a tab of your own.

**Branches.** `main` is the live site. Start each template from an empty branch
(`clean`: no pages but an empty home and 404, no CSS, tokens, scripts or SEO),
never from `main`, or the old template comes along.

- Open one with `<site>/admin/site?branch=<name>`.
- The `site_*` editing tools act on the branch open in the Site editor, one
  editor at a time. **`get_context`, `site_list_documents`,
  `site_read_styles`, `site_list_loop_sources`, `content_*`, `data_*` and
  `media_*` always act on `main`.** Never use `data_*` for branch work.
- Before every write, check the branch name in the strip at the top, and open
  a page that exists only there (`site_open_document`).
- The media library is shared by all branches. Check the export for pictures
  of other templates.
- Deleting a branch or table asks for the user's password: theirs to do.

**Import.**

1. `node scripts/pack.mjs <folder> <out.zip>`. Fix what it warns about. When a
   form or list names a local table, add `daftar-menu=<real id>`.
2. `<site>/admin/data?branch=<name>`, button "Import site", `find`
   `type="file"`, `file_upload` the ZIP (10 MB at most).
3. Review: "Can't import" is 0 and the counts look right. Conflicts:
   "Overwrite all" for the home page and for the font tokens; the default,
   Rename, leaves a second home page. Import; wait for "Import complete".
4. Open the Site editor on the branch. Page ids:
   `fetch('/admin/api/cms/data/tables/pages/rows', {headers: {'X-Instatic-Branch': '<name>'}})`
   in the page.
5. Delete the empty layout and 404 (`site_delete_page`), then
   `site_set_page_template` on `tata-letak` (`everywhere`) and
   `tidak-ditemukan` (`notFound`).
6. "Share preview" in the strip gives a link. Check every page:
   `PREVIEW=<link> node scripts/shots.mjs <site> <out> / /menu`.
   A branch has one link: making a new one stops the old. If the strip already
   says "Preview link active", ask for that link first.

The import keeps alt text, `loading`, SEO, `data-*`, fonts, colour tokens and
all CSS rules, so the warnings about those below are for the MCP route only.
What it does change:

- An `<input>` type Instatic does not know (`range`, `color`, `month`, `week`)
  becomes a text box. Set `type` again in `app.js`, and find the input by its
  class, not by `[type="range"]`.
- The script runs only on the imported pages. A page added later needs it
  turned on.

In a preview: a wrong address shows the 404 of `main`, forms cannot send
(`/_instatic/form/challenge` gives 404), and the Translation plugin shows its
button and the translations of `main`. None of these is a fault in the
template.

## Markup rules

Write the local pages this way from the start.

- An inline `<svg>` is kept whole, with its `data-*`, as one piece the customer
  cannot edit inside. Draw it out in full: `<use>` is replaced by a copy.
- `<script>`, `on*` attributes, `<link>`, `<meta>` and `<title>` are dropped.
  Behaviour goes in one code asset, fonts in font tokens, titles in SEO.
- **`alt` in the HTML is dropped.** Alt text lives on the picture: give it in
  `media_upload` as `altText`, or later with `media_update` (new).
- `width` and `height` on `<img>` are dropped, so size pictures in CSS
  (`aspect-ratio`, or a fixed height with `object-fit`).
- Every picture arrives as `loading="lazy"`. Set the header logo and the first
  picture on each page to load at once with `site_update_node_props`.
  Do the same for every picture hidden behind `clip-path` or a picker: a
  lazy one only downloads when it is revealed, so the first click shows
  nothing.
- Kept: ids, `data-*`, ARIA, `hidden`, tables with captions, `details`, forms
  with their own `action` and `method`.
- One bare class per rule (`.card {}`) makes a class the customer can edit.
  Anything longer still works, but sits apart from it.
- The Translation plugin's language button goes in the header next to the
  menu button, outside the link list. Links starting with `#` are not pages:
  leave them out when marking the current one.
- Use tokens for every colour and font. Customers rebrand by changing tokens.
- Inside `@media`, repeat selectors exactly as they are outside it, one rule
  each. Do not make a new long grouped selector there.
- Text the customer changes belongs in the HTML, never in the script. Scripts
  read it from the page (opening hours are read from the table).

## Lists, inquiries and the logo

- **What the customer keeps changing is a list of posts, not HTML.** Menu,
  services, projects, team: one post type with name, price and picture
  (`data/daftar-menu.json` in the example), shown with `<instatic-loop>`.
  The same posts feed the home page, through a "show on home" switch, so a
  price is written once.
- **Every inquiry is saved.** Each form is a CMS form
  (`data-instatic-form-mode="cms"`) that fills one data table, "Pesan masuk"
  (`data/pesan-masuk.json`). WhatsApp is a second button next to Send, never
  the only way.
- A control's `name` must be the table's field id. An unknown one refuses the
  whole message.
- **The footer always has the logo**, picture and name, linked to the home
  page. Same mark as in the header.
- `data_create_table` (new) makes a table or post type, and `data_add_fields`
  (new) adds fields to one. Neither can change or delete what is there. Give a
  post type a slug no page uses: `daftar-menu`, not `menu`. Without these tools
  a person makes the table in Data > New table, where the first field's id is
  always `name`.
- `data-table-id` and `data-instatic-target-table` need the table's real id
  (`site_list_loop_sources`). Filter a list in the HTML (new) with
  `data-cell-field`, `data-cell-operator="is"` and `data-cell-value`. A
  select's value is the option's id. (A form's `<option value>` is the plain
  value; the server turns it into the id.) On an older site the import ignores
  these: set `filters: {tableId, cellField, cellOperator, cellValue}` with
  `site_update_node_props`.
- `data-order-by="cell:<field id>"` sorts by a field. An older site warns that
  it does not work; it does.
- `data-instatic-form-message="success"` or `"error"` on an element makes it a
  form message (new). After a good send the success one shows the form's own
  `data-instatic-success-message`, so put the words there too. An older site drops it: there, give the two messages
  their own classes and let the script add it, as in the example's `app.js`.
- Only published posts are listed.
- Before exporting, delete test inquiries: the ZIP carries every row. Use
  `data_delete_rows` (new), or Data in the admin. There is no undo. Row ids:
  `content_list_documents` with the table's id from `site_list_loop_sources`;
  `content_get_document` shows what a row says.

## Order

1. **Clear.** `site_delete_page` for each page but the home page.
   `site_apply_css` with `delete`: exact selectors, 100 at most per call,
   `@keyframes name` included. Old rules win over new ones with the same
   selector, so clear first.
2. **Tokens.** `site_set_color_tokens`, then `site_set_font_tokens` on
   `font-heading` and `font-body`. **A template must not use `googleFamily`:**
   the export leaves those files out, and the customer gets a plain system
   font. Put the `.woff2` files in the media library instead (see Pictures:
   `media_upload` takes images only), find their ids with `content_list_media`,
   and pass `customFamily` with `files: [{mediaAssetId, variant}]` (new).
   `familyId: null` (new) takes the font off a token. `site_delete_tokens`
   (new) deletes leftover colours, font tokens and fonts, and names the ones
   the pages still use. Use the slugs `accent`, `brand`, `ink`, `paper`,
   `mist` and `deep`.
3. **Pictures.** `media_upload` returns a `publicPath` with a random name; the
   pages need that path, so upload first.
   - From the web: `sourceUrl`, https only.
   - Files on this computer cannot go through `data`, since that means
     writing the whole file out by hand. Open `<site>/admin` in the browser
     pane and ask the user to sign in. **Ask for this at the start**, not at
     the end. Then work in a tab of your own (`tabs_create`), since they may
     be using theirs: `<site>/admin/media`, `find` `type="file"`, one
     `file_upload` per picture. Then give the alt text with `media_update`.
   - Always include `favicon.svg`, a 180x180 PNG for phones, and a 1200x630
     JPG for shared links.
4. **CSS.** `site_apply_css` with `merge`, in two or three calls. Instatic drops some
   rules without a warning: a rule such as `.top[data-open] .logo` or
   `.hero .acts` whose last class has no plain rule (`.logo { }`) earlier in
   the **same call** is saved as a class no element uses, and publishing
   leaves it out. So send each plain rule together with its longer ones; when
   adding later, repeat one line of the plain rule first. A wrong one has to
   be deleted and sent again. After publishing, check that every selector is
   in the live `/_instatic/css/style-*.css`, and look at the open phone menu.
5. **Layout.** `site_replace_node_html` on the root of the "everywhere"
   template, with `<main id="..."><instatic-outlet data-tag="div"></instatic-outlet></main>`
   between header and footer.
6. **Pages.** Home and 404: `site_replace_node_html` on the root node. Others:
   `site_add_page`, then `site_insert_html` with the `rootNodeId` it returns.
   Rename the old home and 404 with `site_rename_page`.
7. **Script.** `site_write_code_asset`, at `src/scripts/<template>.js`, with
   `dependencies` from `packages.json` (`{"gsap": "3.15.1"}`) when it imports
   packages. Never a CDN address: the site blocks it. Delete
   an old one with `site_delete_code_asset` (new). Then `site_set_settings`
   (new): `language` (`id`) and `faviconUrl`.
8. **SEO.** `site_set_page_seo` replaces everything it held, so send it whole.
   `examples/kedai-blirik/seo.json` is a complete set.
   - On the layout template, once for all pages: favicon, `apple-touch-icon`
     link, theme colour, colour scheme, `openGraph` type, site name, picture
     and its alt text, and `twitter` card. No `robots`: Fedier's own demo is
     always hidden, and a `noindex` here would hide every customer's site.
   - On each page: title, description, and the same two again in `openGraph`.
     Share titles do not fall back to the page's own.
   - On the 404 page: title, description and its own `robots: "noindex"`.
   - Picture addresses stay relative (`/uploads/...`), so they still work on
     the customer's address. Some apps only show a share picture with a full
     address; Instatic does not add it.
   - Business details (JSON-LD) are built by the script from what the page
     says, so they never keep our sample address. Mark the footer's address
     and phone with `data-alamat` and `data-telepon`.
9. **Check, then publish.** `site_read_document` on each page, then
   `site_publish` once.

`site_render_snapshot` times out when the editor's tab is in the background.
Check the published address with `shots.mjs` instead.

## In the editor itself

Only for a site without the new tools. Do these in the browser pane, in your own tab at
`<site>/admin/site`, after the MCP edits and once it says "Draft synced".
Then reload the owner's editor tab, or it can put the old settings back.

- Gear, General: language (`id`) and favicon.
- Typography, Add custom font, then point the tokens at it with `familyId`.
  This also makes a token named after the font: delete that one.
- Framework, Colors: right-click a leftover colour, Remove.
- Explorer, Code: right-click an old script, Delete.

## What a person has to do

- Sign in to the admin.
- Export: Data, Export site. From a branch, as it is: Fedier publishes the
  drafts when the ZIP is uploaded, list entries included, so delete the ones
  that should not show. From `main`, publish first: the ZIP carries the
  published version, which is what goes live on the customer's site. The
  ZIP takes the whole media library, pictures of other templates included;
  Fedier drops the ones nothing in the ZIP mentions. Only the
  404 page may say `noindex`; Fedier warns about any other. Check that the ZIP
  holds the font files.
- The ZIP also carries every older version of each page. Make a template to
  sell on a fresh site, not on top of an earlier one.
- Fedier: Admin, Websites, Templates. Add the template and upload the ZIP.
  Fedier makes the demo from it, at `/demo/<name>`, always hidden from Google;
  no demo address is needed (`deploy/template-renderer/README.md`).
- A demo is a copy of the published pages below `/demo/<name>/`. Links and
  pictures are moved for you, but a script must not build a root path itself
  (`'/menu'`): read it from a link on the page. Forms do not send there.
