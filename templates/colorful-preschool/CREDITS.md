# Merrystack Preschool

A sample preschool. The name, address, phone number, fees, dates and rules are made up.

| What | Source | Licence |
| --- | --- | --- |
| All pictures in `media/` | Made by us: modelled and rendered with the scripts in `render/` | Ours |
| `colorful-favicon.svg`, `colorful-icon-180.png`, `colorful-share.jpg` | Made by us | Ours |
| Winky Sans | Google Fonts, github.com/google/fonts/tree/main/ofl/winkysans | OFL 1.1 |
| Andika | SIL International, github.com/google/fonts/tree/main/ofl/andika | OFL 1.1 |
| GSAP and ScrollTrigger 3.15.1 | gsap.com/standard-license | Free on commercial websites |
| three.js 0.170 (only used to make the pictures) | threejs.org | MIT |

Making the pictures again: `npm i three@0.170` in a folder outside the
template, then in `render/`: `node stills.mjs > stills.json`,
`node film.mjs 1360 170 > film.json`, `node run.mjs <that folder> <out> stills.json`
(and `film.json`), `python webp.py <out> ../media`. The layouts of the blocks
are plain lists in `scenes.js`. `icon.html` is the phone icon.
