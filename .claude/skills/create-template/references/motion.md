# Motion

The site should feel alive: an opening that performs, sections that arrive as
you scroll, pictures with depth. GSAP does the scrolling part. The timing and
the restraint come from Emil Kowalski's design engineering skills (MIT,
github.com/emilkowalski/skills), adapted to Fedier templates.

[kedai-blirik](../examples/kedai-blirik) has all of this working: copy the
structure of its `app.js`, not its effects. Another trade moves differently.

## What every template has

1. **An opening, 1 to 1.5s.** Heading, text, buttons and the subject arrive in
   that order, overlapping. The subject arrives the way the real thing would:
   a mug is set down and filled, a door opens, scissors cut.
2. **One signature scene** on the home page, tied to scrolling, that explains
   something: a line that runs as long as each step takes, a before and after,
   a plan that draws itself.
3. **Arrivals.** Headings come up from behind an edge; rows follow one after
   another; photos open like a curtain. At least three different ones per
   page, chosen by content. The same fade on every section is what makes a
   site look generated.
4. **Depth.** Photos drift inside their frame; the subject tips or moves as
   the opening scrolls away.
5. **Small answers.** Button press, hover for a mouse, the phone menu.

Leave some things still: long text, the footer, anything being filled in.

## How

- **The opening is CSS keyframes** with `backwards`, so it cannot flash or wait
  for a script. **Everything further down is GSAP** with ScrollTrigger.
- `import { gsap } from 'gsap'` and
  `import { ScrollTrigger } from 'gsap/ScrollTrigger.js'`, versions in
  `packages.json`. Instatic bundles them into the site's own script, so no CDN
  address on the site. GSAP is free on commercial websites
  (gsap.com/standard-license); name it in `CREDITS.md`.
- **One element, one owner at a time.** GSAP copies the position an element has
  when it takes over. When the opening moves the subject with keyframes and
  GSAP then tips it, wait for the keyframes (`landed` in the example's
  `app.js`), or it stays stuck halfway: a cut-off mug, buttons on top of it.
- **Never split text** into letters, words or lines (no SplitText). The customer
  edits whole texts, and the Translation plugin replaces whole texts: a split
  heading is neither. Move or clip the whole heading.
- **Hide only from the script**, only what is below the screen, and clear the
  styles after (`clearProps`). Without the script everything is visible.
- `once: true` for arrivals. `scrub` only for depth and the signature scene.
- Call `ScrollTrigger.refresh()` when the page changes height (a
  ResizeObserver on `body`): translations, fonts and pictures all do that.
- Everything inside `gsap.matchMedia()` with
  `(prefers-reduced-motion: no-preference)`.
- No `transform` on the header or anything around it: the phone menu is
  `position: fixed` inside it and would be trapped.
- Never take over scrolling: no smooth-scroll library, no snapping. Pin at most
  one section with GSAP, on wide screens only. `position: sticky` in CSS also
  works on phones, when the scene leaves room for its text.
- Size a pinned scene from the window's height as well, or it does not fit a
  1366x768 laptop. Give every `vh` size a limit in px (`min(74vh, 660px)`):
  the checker's full page is taken in a very tall window.
- A scroll effect on the first section starts at the header's height
  (`start: 'top <header>px'`), or it has already moved at the top of the page.
- People scroll faster than a scene plays. A step that is interrupted jumps to
  its end before the next one starts.
- `scroll-behavior: smooth` only under `prefers-reduced-motion: no-preference`.

## Values

```css
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);
```

| What | Time |
| --- | --- |
| Button press, `scale(0.97)` | 100-160ms |
| Hover colour | 150ms, `ease` |
| Phone menu | 400-550ms open, 250-300ms shut |
| Row arriving | 600-700ms, `power3.out`, 50-90ms apart |
| Heading arriving | 800-900ms, `expo.out` |
| Photo opening | 1-1.2s, `expo.out`, from at most half covered, so no empty hole shows |
| Tied to scrolling | `ease: 'none'`, `scrub` true to 0.6 |

- Move `transform`, `opacity`, `clip-path`. Never `width`, `height`, `top`,
  `left`, `margin`, and never `transition: all`.
- Never from `scale(0)`: start at 0.9 or more, with opacity.
- Leaving is faster than arriving. Repeatable things (menu, picker) are
  transitions, so a second click carries on from where it is.
- Everything stays clickable while it moves.

## Review

- [ ] Look at the `-gerak-` pictures and scroll the page by hand, slowly and
      fast. Nothing pops, flashes or stays empty.
- [ ] Cover the words: does the motion still suit this trade?
- [ ] On a phone: smooth, and no text waits for more than half a screen.
- [ ] Reduced motion shows the finished state at once.
- [ ] Triggering the menu five times quickly looks right.
- [ ] Two sections next to each other do not arrive the same way.
