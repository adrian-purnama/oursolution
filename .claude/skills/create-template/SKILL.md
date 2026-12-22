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
| **Emil Kowalski** | Motion: whether it moves, how fast, what never moves | [motion.md](references/motion.md), before any transition or script |

When two rules collide, the higher one wins:

1. The user's brief.
2. What the customer can edit in Instatic ([instatic.md](references/instatic.md)).
3. The floor: accessibility and the outright bans.
4. Direction.
5. Motion. Emil's rules can remove or shorten any motion, never add some.

Known collisions, already settled:

| Taste or Impeccable says | Emil says | Do |
| --- | --- | --- |
| Blur, masks and shadows may move | Only `transform` and `opacity` | `transform`, `opacity` and `clip-path`; blur under 4px, only to bridge a crossfade |
| One authored moment per page | Stagger groups | One moment per page. Stagger only inside it, 30-150ms, uneven gaps |
| Carry the subject between sections | Motion needs a purpose | Do it with layout. No scroll-triggered fades on sections |
| At least eight home sections | - | Six to eight. Each answers a new question a visitor has |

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
- **The moment:** the one piece of motion, and what it explains.
- **Sections:** each with the visitor's question it answers.
- **Not doing:** the first look everyone would expect for this trade.

If the direction would suit another trade by swapping the photos, it is not
done.

### 3. Build locally

One folder outside the temp directory if the template will be kept
([kedai-blirik](examples/kedai-blirik) is a finished one): `styles.css`, `app.js`, `layout.html` (header,
`<!--outlet-->`, footer) and one HTML fragment per page. Local first,
because it renders in a second and the live editor does not. Follow the
markup rules in `instatic.md` from the start, or the import loses things.

`node scripts/build.mjs <folder>` joins them into `<folder>/out/*.html`.

### 4. Look, then fix

```
node <skill>/scripts/shots.mjs <url-or-file> <out-folder> [paths...]
```

It captures each page at 390, 768 and 1440 and lists sideways scrolling,
small tap targets, low contrast, broken images and script errors. Open
**every** picture. Fix in this order: what is broken, what is unclear, what is dull.
Then find the weakest section and redo it. At least two rounds.

### 5. Put it on the site

Follow `instatic.md`: clear the site, tokens, media, layout, pages, script,
SEO, publish. Clearing deletes everything on it, so first check
`get_context` names the site the user meant, and that they said it may be
wiped.

### 6. Review the published site

Run `shots.mjs` on the public address, all pages. Also try by hand: the main
action, the menu on a phone, keyboard focus, the moment with reduced motion.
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
