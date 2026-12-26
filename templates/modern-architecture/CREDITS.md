# Cardle Row

A sample architecture studio. The name, address, phone number, projects,
prices, dates and opening hours are made up. No real building is shown.

| File | Source | Licence |
| --- | --- | --- |
| All `modern-*.webp`, `modern-share.jpg` | Designed and rendered by us, `render/` (three.js, path-traced) | Ours |
| `modern-favicon.svg`, `modern-icon-180.png` | Drawn by us | Ours |
| Host Grotesk (400, 500, 600) | Google Fonts | SIL OFL 1.1 |
| GSAP and ScrollTrigger 3.15.1 | https://gsap.com/standard-license | Free on commercial websites |

Used only to make the pictures, not on the site: three.js, three-gpu-pathtracer
and three-mesh-bvh (MIT).

To render again: `npm i three@0.170.0 three-gpu-pathtracer@0.0.23
three-mesh-bvh@0.7.8 esbuild` in `<work>/r`, then `bash render/every.sh <work>`
and `python render/convert.py <work>/p media`.
