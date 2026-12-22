# Motion

Condensed from Emil Kowalski's design engineering skills (MIT,
github.com/emilkowalski/skills: emil-design-eng, choreograph,
review-animations), adapted to Fedier templates.

## Should it move?

Ask in order. Stop at the first "no".

1. Does it explain, confirm, or soften a jarring change? "Looks nice" is
   not a reason.
2. Is it rare enough? Seen once per visit may be rich. Menus and links used
   all the time get almost nothing. Anything from the keyboard gets nothing.
3. Would the page be worse without it?

## Budget for one template

- **One moment** on the home page, tied to the subject. Up to about 1.2s.
- Press feedback on every button.
- A quick hover, for mouse users only.
- Nothing else. No sections fading in on scroll, no parallax, no counters.

## Values

```css
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);      /* appears, leaves */
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);  /* moves across */
```

| What | Time |
| --- | --- |
| Button press, `scale(0.97)` | 100-160ms |
| Hover colour | 150ms, `ease` |
| Dropdown, small panel | 150-250ms |
| Drawer, dialog | 200-500ms |
| The moment | up to 1.2s |

## Rules

- `ease-out` for appearing and leaving. Never `ease-in`.
- Never from `scale(0)`: start at 0.9 or more, with opacity.
- Name the property: `transition: transform 160ms var(--ease-out)`. Never
  `all`.
- Transitions, not keyframes, for anything people can trigger twice fast.
  Clicking during the motion must carry on from where it is.
- Panels grow from the button that opened them.
- Leaving is faster than arriving.
- Give the parts of a group a role: one lead moves most, support moves less,
  decoration only fades, the rest stays still. One entrance per container.
- Content is visible before the script runs. Never hide it and hope.
- Everything stays clickable while it moves.

```css
@media (hover: hover) and (pointer: fine) { /* all :hover motion here */ }
@media (prefers-reduced-motion: reduce) { /* keep fades, drop movement */ }
```

## Review

- [ ] Each motion has a reason you can say in one sentence.
- [ ] No `transition: all`, `ease-in`, `scale(0)`, or moved `width`,
      `height`, `top`, `left`, `margin`.
- [ ] Triggering it five times quickly looks right.
- [ ] Reduced motion shows the finished state at once.
- [ ] Slowed five times, nothing jumps or shows two states at once.
- [ ] Can one be deleted? Delete it.
