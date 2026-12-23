# Website plugins: how we would build them

Status: **started** (2026-12-22). An admin can upload a plugin (Admin, Websites,
Plugins), customers add it from their website's Plugins tab, and a simple Umami plugin works on a local
site. Image `1.0.0-fedier.8` has what a website needs for it, and shows a
plugin's own icon in the admin menu (from `.7` plugins work, with a box icon); websites on an
older image refuse plugins until they are updated. The rest is a plan from
reading the code; what still needs a test is marked **Test**.

## Is it possible?

Yes. None of them needs a change to how Instatic plugins work.

| Plugin | Possible as a plugin? | Outside the plugin |
|---|---|---|
| Website Analytics (Umami) | Yes | An Umami server, and Fedier code that adds sites to it |
| Google Analytics | Yes | Nothing |
| Translation | Yes | Nothing |
| Web store | Yes | Each site must be able to send email |
| Spam protection | Partly: it can flag, not block | Proxy setting, and a CAPTCHA in the fork |

What is missing today is shared by all of them: **Fedier has no way to install
a plugin on a customer's site.** That is part 1.

Order: shared base → Website Analytics → translation → store. Google Analytics is
small and can follow at any point. Spam protection is
mostly a setting, so it can be done at any time.

---

## 1. Shared base: catalog and install

### In the fork: built, in image `1.0.0-fedier.7`

`server/manager/plugins.ts`; the contract is in the fork's
`docs/features/manager-api.md`, "Plugins".

| Call | Does |
|---|---|
| `GET /plugins` | Lists installed plugins: id, version, status |
| `POST /plugins` | Installs or updates from a ZIP |
| `PATCH /plugins/:id` | Turns a plugin on or off, keeping its data |
| `GET /plugins/:id/settings` | The settings now; a secret reads `***` |
| `PUT /plugins/:id/settings` | Fills in settings, such as the tracking code |
| `DELETE /plugins/:id` | Removes the plugin and its data |

- **Permissions:** we approve them once, when we add a version to our catalog.
  Fedier sends that approved list, and the site refuses a ZIP that asks for
  anything else.
- Changes made this way are live at once, and never publish the customer's
  unfinished drafts.

### In Fedier: built

`backend/src/modules/websitePlugin`. Admin, Websites, Plugins:

- **Plugin manager:** upload a plugin's ZIP. It shows what the plugin asks for
  before it is kept. One version of each; a newer ZIP replaces it, an older one
  is refused. ZIPs are in a private bucket. Name, description and image can be
  changed; newer ZIPs keep them. Instatic's own admin still shows the ZIP's name.
- **On websites:** open a running website to install, update, set up, turn off
  or remove its plugins. What is installed is always asked of the website, since
  its customer can turn plugins on and off there too.

Customers: their website's Plugins tab shows the catalog and what they have.
They can add, set up, turn off and remove plugins there.

What an admin does to a plugin reaches every running website by itself
(`websitePlugin.sync.ts`). A website that is off or does not answer gets it
later: it is tried again every 5 minutes.

| Admin does | On websites that have it |
|---|---|
| Make inactive | Turned off, settings and data kept. Nobody can add it |
| Make active again | Back on, only where we turned it off |
| Delete | Removed for good, with its settings and data |
| Upload a newer ZIP | Nothing yet. New installs get the new version |
| Update all websites | Updated, settings kept. If it fails, the old one keeps running |

Known gap: a customer can turn an inactive plugin back on in Instatic's own
admin, until the next change to the catalog.

Still to build:

- Prices, and choosing plugins in the setup wizard. All plugins are free now.
- Installing by itself with a new website, and again after a website is erased.
- Each plugin is installed on one website, with its own settings and data there.
  A customer with two websites adds it to each.

### Rules

- Our own plugins only. A plugin with its own admin screen needs the
  `editor.code` permission, and that screen runs outside the sandbox with the
  signed-in person's rights. Use it only where a screen is really needed
  (translation), and never for a plugin we did not write.
- Inside Instatic's admin, customers can change settings and turn plugins on or
  off, but not install or remove them. They do that in Fedier, from our catalog.

---

## 2. Analytics

Separate plugins built from the same shared code, not one universal plugin. The
outside addresses a plugin may load scripts from are fixed in its ZIP, so a
universal one would open Google, Matomo and Umami on every site.

### Website Analytics (Umami): first

**Customer sees:** visitors, top pages and sources on their website page in
Fedier. Nothing to set up.

1. We host one Umami for all websites.
2. On install, Fedier creates a website in Umami and gets its ID.
3. Fedier saves that ID in the plugin's settings.
4. The plugin adds Umami's script, with the ID, to each published page.
5. Fedier reads the numbers from Umami and shows them. The Umami login stays in
   Fedier and never reaches a customer's site.

**Built so far:** `examples/plugins/umami/` in the fork, version 1.1.0. Its
settings take the tracking code and, for replays and heatmaps, the recorder code
Umami shows, so steps 2 and 3 are done by hand for now. It works with Umami
Cloud and our Umami servers at `umami-<name>.oursolution.id`; any other address
must be added to `hosts.ts` before building. A code pasted in the site's admin
shows on the pages after the next publish.

Technical: the `publish.html` filter adds the script tag, and the Umami host is
declared in `frontend.origins` and `networkAllowedHosts`. Permissions:
`cms.hooks`, `frontend.assets`.

### Google Analytics: second

For customers who already use it or run Google Ads. They paste their
Measurement ID in the plugin's settings and read the numbers in Google
Analytics. It needs a cookie consent option.

### Matomo: only if customers ask

It does much the same job as Umami. It fits Matomo's own cloud or a server we
host. A customer's own Matomo address would have to be in the ZIP, which means
a separate version for that customer.

### Limits

- Members-only pages are not counted, unless the plugin also gets
  `members.read`. Leave that out at first.
- Some ad blockers block analytics scripts, so numbers will be a little low.

---

## 3. Translation

The customer writes the site once, adds languages, and fills in each
translation by hand. Visitors get their language at the same address: no
`/en/...` pages and no duplicate pages.

**Built:** `examples/plugins/translation/` in the fork, version 1.3.1, tested on a
local website with Indonesian and English. On one live test website since 2026-12-23. Text the
site's own scripts put together, such as "Open now, until 22.00", stays in the
base language. The Translations page also opens every page of the site once, so
the first list needs no publish.

Version 1.1.0 adds **language links**: any link or button with the address
`#lang-en`, `#lang-id` or `#lang` (the next language) changes the language, so a
template or AI can place its own. A page that has one does not show the corner
button.

Version 1.2.0 adds **AI**, without a change to Instatic: "Translate missing with
AI" uses the model connected under AI (through the admin's chat routes, `plugin`
scope), and a private link makes the plugin a small MCP server of its own, since
Instatic's MCP server takes no tools from plugins. Tested with a stand-in AI and
the official MCP client; DeepSeek filled all 188 texts of the live test website.

### The Translations screen

A plugin can add its own page to the Instatic admin menu, with its own layout.
It cannot redesign Instatic's existing screens, and does not need to here.

1. The customer chooses the **base language**, the one the site is written in.
2. All text on the published site is listed automatically.
3. They add a language, which adds a column to fill in.

```text
Translations                     Base: English    [+ Add language]

Language: [Indonesian v]   Page: [All v]   Show: [Missing v]   42 of 60 done

English                    Indonesian                     Used on
-------------------------  -----------------------------  ----------------
Hello                      [ Halo                      ]  Home
Our menu                   [ Menu kami                 ]  Home, Menu
Open every day             [                           ]  Contact   Missing
```

- Text used in several places is listed once and translated once.
- Filters for page and missing text, a search box, and a progress count.
- Changes are saved with a Save button and go live at once, without publishing
  the site again.
- A language has an on/off switch, so visitors do not see it half finished.
- Text left empty is shown in the base language.

### When the customer changes the site

The list follows the **published** site. After a publish:

- New text appears as Missing.
- Changed text counts as new text, because the old translation may be wrong. The
  old one moves to an "Unused" list, where it can be copied from or deleted.
- Removed text also moves to "Unused". Nothing typed is deleted by itself.

### What a visitor gets

A small script picks the language, in this order:

1. the language the visitor chose before with the switcher;
2. the browser's language, if the site offers it (see the decisions below);
3. the main language of the visitor's country.

If none is offered, the base language stays. Otherwise the script loads that
page's translations and replaces the text.

### Technical

- **Screen:** an `app` admin page, which needs `admin.navigation` and
  `editor.code`. Instatic also has a ready-made list-and-form page that needs no
  `editor.code`, but it edits one record at a time, which is too slow for
  filling in a whole site.
- **Collecting text:** the `publish.html` filter receives each finished page and
  saves its list of texts. The first list appears after the publish that follows
  the install.
- **Storage:** plugin storage on the customer's own site. No AI and no calls to
  Fedier, so it has no running cost.
- **Country:** Cloudflare can send it in the `CF-IPCountry` header, which
  Instatic passes to plugin routes. No IP address or location database needed.
  **Test** that it arrives through the tunnel.
- **Safe replacing:** only text that exactly matches a base text is changed, and
  it is inserted as plain text, never as HTML.
- Permissions: `admin.navigation`, `editor.code`, `cms.hooks`, `cms.storage`,
  `cms.routes`, `cms.routes.public`, `frontend.assets`.

### Limits to accept

- **Google finds only the base language**, because all languages share one
  address. Search engine bots always get the base language, so that Google does
  not index a translation by accident.
- **A short flash** of the base text may show before it is replaced.
- **Location is not language.** A visible language switcher is required.
- **One translation per text.** If the same word needs two translations in
  different places, version 1 cannot do that.
- **Sentences with bold words or links** appear as several rows. The screen shows
  the full sentence next to them as a hint.
- **Not in version 1:** text inside images, content loaded after the page opens
  (such as a cart), members-only pages and emails.

### Later, if wanted

- A "Fill missing with AI" button. The customer checks and corrects the result.
- Export and import as a spreadsheet, for a hired translator.

---

## 4. Web store

The largest one. Build it in steps, each usable on its own.

**Already in Instatic:** register, login, password reset, members-only pages.
The plugin does not build these; our store template ships the pages.

| Part | How |
|---|---|
| Products | A normal content table, so customers edit them like other content and every product gets its own page |
| Stock | Plugin storage, which can refuse two buyers taking the last item |
| Cart | Kept in the visitor's browser; the server always recalculates prices |
| Checkout | Plugin route creates the order, then sends the buyer to the Midtrans payment page |
| Payment result | Midtrans calls a plugin route. Check the signature and amount, and process each notice only once |
| Orders | Plugin storage: a list for the shop owner, and "my orders" for members |
| Emails | Order received, paid and shipped, from templates in the plugin |

**Money:** each shop owner uses their own Midtrans account. Payments go straight
to them and never pass through Fedier. They enter their own keys, which are
stored encrypted on their site.

**Email is required.** Registration and password reset do not work until the
site can send email, and a new site cannot. Either the owner connects an email
provider in the site's admin, or we provide sending for everyone. See the
decisions below.

**Steps**

1. Products, cart, checkout as a guest, Midtrans, order list, flat shipping.
2. Customer accounts and "my orders".
3. Variants, discount codes and courier rates.

**Test early:** the store with many products on the NAS-hosted SQLite database,
and what happens when Midtrans's notice is late, repeated or never arrives.

---

## 5. Spam protection

Forms already have a hidden trap field, a minimum fill time, one-time tokens and
rate limits. Three pieces of work, only the last of them a plugin:

1. **Trust our proxy.** `docker-compose.yml` does not set `TRUSTED_PROXY_CIDRS`,
   so the site probably sees every visitor as the same address, and one spammer
   can use up everyone's limit. This may need more than that one setting:
   requests pass through both Cloudflare's tunnel and Traefik, and Traefik must
   also pass on the real address. **Test** on a local container, then on one
   test site.
2. **CAPTCHA (Cloudflare Turnstile) in the fork.** A plugin only hears about a
   form entry after it is saved, so it cannot block one. Free for every site.
3. **Later, a plugin** that marks suspicious entries as spam for review.

---

## Decisions needed

| # | Question | Suggestion |
|---|---|---|
| 1 | Prices | Both analytics plugins free, translation and store paid per website |
| 2 | Translation: browser language first, or country only? | Browser language first, then country. It is right more often, for example for tourists |
| 3 | Limit the number of languages? | No limit: the customer fills them in, so they cost us nothing |
| 4 | Who provides email for stores? | The owner connects their own at first |
| 5 | Payment providers | Midtrans only at first |
| 6 | What happens when a paid plugin's time runs out? | Turn it off and keep its data |

## First milestone

Website Analytics working on one local site, installed by Fedier with no manual step.
That proves the catalog, install, settings and publishing for all the others.

1. ~~Fork: `server/manager/plugins.ts`, with tests.~~ Done.
2. ~~Website Analytics plugin, tested on a local container.~~ Done, test version.
3. ~~Fedier: catalog and admin screens.~~ Done, and the customers' side.
4. Umami server, and the numbers on the website page.
5. ~~New image~~ (`fedier.7`), tried on one test site before any customer's: to do.

Building images, deploying and changing live sites each need approval first.
