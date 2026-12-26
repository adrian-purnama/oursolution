# Quality floor

Condensed from Impeccable 4.13 by Paul Bakaus (Apache 2.0,
github.com/pbakaus/impeccable), adapted to Fedier templates.

## Must hold

- **Contrast:** text 4.5:1, large text 3:1, also on hover and on pictures.
  On a coloured ground, tint secondary text from that colour, never grey.
- **Spacing:** tight inside a group, wide between groups, more space above a
  heading than below it.
- **Type:** lines of 45-75 characters, display text at most 6rem on
  ordinary pages, tracking no tighter than -0.04em, headings balanced.
- **Tap targets:** 44px high or more.
- **Phone menu:** a real `<button>` with `aria-expanded` and `aria-controls`,
  48px, that turns into a cross. One set of links, restyled, not a second copy
  for phones. Escape, a link and turning the phone all close it; while it is
  open the page behind neither scrolls nor takes focus. The current page is
  marked. With `@media (scripting: none)` the links simply show.
- **Footer:** logo picture and name, linked to the home page.
- **States:** hover, focus, pressed, empty, error and success, all styled.
- **Browser parts:** text selection, focus ring, underline offset and
  tabular numbers come from the palette too.
- **Works without its script:** content visible, links and forms usable.
- **Sections do not overlap.** One whose last item has a negative margin needs
  `display: flow-root`, or it slides under the next on phones.
- **Text on a picture** stays clear of its light parts at every width. The
  checker cannot see this.
- **Pictures:** width and height set, alt text says what is visible.

## Banned

- A small label (eyebrow, kicker) above a heading.
- A coloured bar down one side of a rounded box.
- Cards inside cards. Same-size icon, heading and text cards as structure.
- Section numbers 01 / 02 / 03, unless the order matters (real steps).
- Gradient text. Decorative glass blur. Glow.
- Big number with a small label under it as a hero.
- Emoji or text symbols as icons. Draw them as SVG, one stroke weight.
- Monospace to look technical.
- Loaded symbols, such as rising-sun rays, as decoration.

## Must survive a customer

- Colours and fonts are tokens. Changing one token restyles the site, and
  text on it stays readable.
- A heading twice as long, a list half or double as long, and a missing
  picture do not break the layout.
- No text inside pictures.

## Review

Look at the pictures from `shots.mjs`, not at the code.

1. Shrink the home page to a quarter. Is there one clear lead, and does each
   section look different from the next?
2. Cover the logo. Can you still tell the trade?
3. Read only headings and buttons. Do they tell the whole story?
4. On the phone: is the offer and the main action on the first screen?
5. Which section is the weakest? Fix it, then look again.
