---
name: create-template
description: Design and build a sellable Instatic website template for Fedier (a whole multi-page site such as a coffee shop, clinic or workshop) and put it on a site through the Instatic MCP. Combines three design skills, one job each - Taste (direction), Impeccable (quality floor) and Emil Kowalski (motion). Use whenever the user wants to make, design, generate, redesign or improve a website template, or a site on Instatic, even if they don't say "skill".
---

# Create a website template

A template is a whole designed website for one kind of business. A customer
picks it, swaps in their own words and pictures, and must still have a good
site. Judge it by that, not only by how the demo looks.

## Who decides what

Three design skills shaped this one. They overlap and sometimes disagree, so
each owns one job:

| Source | Owns | Read |
| --- | --- | --- |
| **Taste** (Leonxlnx) | Direction: subject, layout, type, colour, pictures, words | [direction.md](references/direction.md), before designing |
| **Impeccable** (Paul Bakaus) | The floor: contrast, spacing, states, clichés to refuse | [floor.md](references/floor.md), before writing CSS and again at review |
| **Emil Kowalski**, with GSAP | Motion: the opening, what happens on scroll, how fast | [motion.md](references/motion.md), before any transition or script |

When two rules collide, the higher one wins:

1. The user's brief.
2. What the customer can edit in Instatic ([instatic.md](references/instatic.md)).
3. The floor: accessibility and the outright bans.
4. Direction.
5. Motion.

Known collisions, already settled:

| Taste or Impeccable says | Emil says | Do |
| --- | --- | --- |
| Blur, masks and shadows may move | Only `transform` and `opacity` | `transform`, `opacity` and `clip-path`; blur under 4px, only to bridge a crossfade |
| One authored moment per page | Motion needs a purpose | One signature scene, plus an opening and arrivals on scroll, as in `motion.md`. Never the same fade on every section |
| At least eight home sections | - | Six to eight. Each answers a new question a visitor has |

## Always

- **The logo is in the footer**, picture and name, linked to the home page.
  Same mark as in the header. On every template, no exceptions.
- **Phones get a menu button.** One row in the header: logo left, burger right,
  sticky. It opens the links over the whole screen, large, with the main
  action (WhatsApp, booking) at the bottom. Never links wrapped onto a second
  row. Rules in `floor.md`.
- **It moves.** An opening, arrivals on scroll and one signature scene, with
  GSAP (`motion.md`).

## Steps

### 1. Brief

Needed: kind of business, language, pages. Take a style if given. Ask only
for what is missing and cannot be guessed; otherwise choose and say so.
Defaults: Indonesian, four pages (home, offer, about, visit/contact), a
shared layout and a 404 page.

### 2. Direction

Read `direction.md`. Write these down before any HTML, in a few lines:

- **Subject:** one real thing from this trade that leads the site.
- **Colour, type:** taken from that thing, with the reason.
- **Motion:** how the subject arrives, the signature scene and what it
  explains, and which arrival each section gets.
- **Sections:** each with the visitor's question it answers.
- **Not doing:** the first look everyone would expect for this trade.

If the direction would suit another trade by swapping the photos, it is not
done.

### 3. Build locally

One folder outside the temp directory if the template will be kept
([kedai-blirik](examples/kedai-blirik) is a finished one): `styles.css`, `app.js`,
`packages.json` (GSAP), `layout.html` (header,
`<!--outlet-->`, footer), `seo.json`, `fonts/` (`.woff2`, with `@font-face` in
`styles.css`), `media/` and one HTML fragment per page. Local first,
because it renders in a second and the live editor does not. Follow the
markup rules in `instatic.md` from the start, or the import loses things.

`node scripts/build.mjs <folder> [out folder]` joins them into
`<folder>/out/*.html`.

### 4. Look, then fix

```
node <skill>/scripts/shots.mjs <url-or-file> <out-folder> [paths...]
```

It captures each page at 390, 768, 1366 and 1440 and lists sideways scrolling,
small tap targets, low contrast, broken images, script errors, a missing phone
menu or footer logo, and anything that stays hidden after scrolling. It also
pictures the open phone menu (`-menu`) and the first page while scrolling
(`-gerak-`). Open **every** picture. Fix in this order: what is broken, what is unclear, what is dull.
Then find the weakest section and redo it. At least two rounds.

The script cannot see: text lying on a picture, sections that overlap, and
anything between those widths (look once near 1000). It reads a see-through
header over a dark section as bad contrast. Judge these by eye.

### 5. Put it on the site

Follow `instatic.md`. Work on a branch when the site has them ("On a branch,
by import"): the live site stays as it is, several templates fit on one site,
and one ZIP brings everything over. Otherwise go piece by piece ("Order"),
which first clears the site: check that `get_context` names the site the user
meant, and that they said it may be wiped.

Publish only when the user asks.

### 6. Review it on Instatic

Run `shots.mjs` on every page: on the public address, or for a branch with its
preview link in `PREVIEW`. Compare with the local pictures: the import can
change a page without a warning. Also try by hand: the main
action, the menu on a phone, keyboard focus, scrolling slowly and fast, and
the same with reduced motion.
Run both checklists at the end of `floor.md` and `motion.md`. Report what
was not checked.

### 7. Hand over

Tell the user the address, the direction in two lines, and what a customer
must replace. For selling, also prepare:

- favicon, phone icon, share picture, SEO and site language all set;
- cover image: the home page opening at 1440x900;
- name, one-line description, category, suggested price;
- licence of every font and picture (`CREDITS.md` in the template folder).

The site ZIP is exported by a person ("What a person has to do" in
`instatic.md`), then added in Fedier under Admin, Websites, Templates.

## Never

- Invent reviews, awards, customer counts, or real people. Sample facts are
  plain (address, hours, prices) and the footer says they are samples.
- Use a picture or font without a licence that allows resale. CC0, public
  domain, OFL, or made by us.
- Use a real business's name. Search the name first.
- Leave another template's text, pages or styles behind.
