# Fernlatch

A sample homestay. The name, address, phone number, prices, times, rooms and
walks are made up. The photos do not show one real house or place.

Every photo is CC0 1.0. The licence was read on each photo's own page on
25 December 2026.

| File | Source page | Licence |
| --- | --- | --- |
| `natural-view-*` | wordpress.org/photos/photo/1256b15af0, relit for six hours by us with `render/view.py`; two greenhouses painted out | CC0 1.0 |
| `natural-wide-*`, `natural-tall-*`, `natural-leaf-*`, `natural-light` | Modelled and rendered by us with `render/scene.js` (three.js, three-gpu-pathtracer, three-mesh-bvh, all MIT, not part of the site) | Ours |
| `natural-valley` | wordpress.org/photos/photo/226ae161ca, room brightened and warmed | CC0 1.0 |
| `natural-valley-2` | commons.wikimedia.org, File:Breather Montreal interior (Unsplash).jpg | CC0 1.0 |
| `natural-garden` | commons.wikimedia.org, File:Horse sketch on the wall (Unsplash).jpg | CC0 1.0 |
| `natural-garden-2` | commons.wikimedia.org, File:Buenos Aires, Argentina (Unsplash YMOHw3F1Hdk).jpg | CC0 1.0 |
| `natural-corner` | commons.wikimedia.org, File:Ali Inay 2015-02-25 (Unsplash).jpg | CC0 1.0 |
| `natural-corner-2` | commons.wikimedia.org, File:Laptop and lamp on table (Unsplash).jpg, maker's mark painted out | CC0 1.0 |
| `natural-loft` | commons.wikimedia.org, File:Nomao saeki 2016 (Unsplash).jpg, cropped | CC0 1.0 |
| `natural-loft-2` | commons.wikimedia.org, File:15A Hanover St interior (Unsplash).jpg | CC0 1.0 |
| `natural-breakfast` | commons.wikimedia.org, File:Barcelona, Spain (Unsplash cVAEJL4rq8Y).jpg | CC0 1.0 |
| `natural-reading` | commons.wikimedia.org, File:Taipei (Unsplash Lkon9oS2lJo).jpg | CC0 1.0 |
| `natural-terrace` | commons.wikimedia.org, File:Furnitures in the sunlight (Unsplash).jpg | CC0 1.0 |
| `natural-bridge` | wordpress.org/photos/photo/4076a6b64d | CC0 1.0 |
| `natural-bird` | wordpress.org/photos/photo/5836b07ef4 | CC0 1.0 |
| `natural-steps` | wordpress.org/photos/photo/746b0ef21e | CC0 1.0 |
| `natural-stream` | wordpress.org/photos/photo/25669d5d30 | CC0 1.0 |
| `natural-tea` | wordpress.org/photos/photo/5156535f21 | CC0 1.0 |
| `natural-market` | wordpress.org/photos/photo/9856901e36 | CC0 1.0 |
| `natural-falls` | wordpress.org/photos/photo/3966b0db18 | CC0 1.0 |
| `natural-favicon.svg`, `natural-icon-180.png`, `natural-share.jpg`, the four road drawings | Made by us | Ours |
| Proza Libre (Regular, SemiBold, Bold) | Google Fonts, github.com/google/fonts/tree/main/ofl/prozalibre, licence in `fonts/OFL.txt` | OFL 1.1 |
| GSAP and ScrollTrigger 3.15.1 | https://gsap.com/standard-license | Free on commercial websites |

To make the window again: `python render/view.py <photo> <folder>`,
`node render/build.mjs <folder with node_modules>`, `bash render/all.sh <folder>`,
then `python render/cut.py <folder> media`. `render/photos.py` crops the photos.
