# Aldrane

A sample goldsmith's workshop. The name, address, phone number, prices,
weights and opening hours are made up.

| File | Source | Licence |
| --- | --- | --- |
| All `luxury-*.webp`, `luxury-share.jpg` | Rendered by us, `render/` (three.js, path-traced) | Ours |
| `luxury-mark.svg`, `luxury-favicon.svg`, `luxury-icon-180.png` | Drawn by us | Ours |
| Noto Serif Display (extra condensed, light and regular) | Google Fonts | SIL OFL 1.1 |
| Commissioner (regular and semibold) | Google Fonts | SIL OFL 1.1 |
| GSAP and ScrollTrigger 3.15.1 | https://gsap.com/standard-license | Free on commercial websites |

Used only to make the pictures, not on the site: three.js, three-gpu-pathtracer
and three-mesh-bvh (MIT).

To render again: `npm i three@0.170 three-gpu-pathtracer@0.0.23
three-mesh-bvh@0.7.8 esbuild` in any folder, `node render/build.mjs <that
folder>`, then `bash render/all.sh <folder for the PNGs>`.
