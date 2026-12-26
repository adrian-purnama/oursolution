# Peggy Loaf

A sample bakery. The name, address, phone number, prices, times, days,
allergens, sizes and hours are made up. The bakery must check them, the
allergens most of all.

| File in `media/` | Source | Licence |
| --- | --- | --- |
| `vintage-tin-loaf` | https://www.rawpixel.com/image/5902160 | CC0 (1) |
| `vintage-seeded-knots` | https://www.rawpixel.com/image/5920644 | CC0 (1) |
| `vintage-raisin-loaf` | https://www.rawpixel.com/image/5915175 | CC0 (1) |
| `vintage-baguette` | https://www.rawpixel.com/image/5917689 | CC0 (1) |
| `vintage-baguette-top` | https://www.rawpixel.com/image/5916166 | CC0 (1) |
| `vintage-raspberry-pastry` | https://www.rawpixel.com/image/5927642 | CC0 (1) |
| `vintage-chocolate-cake` | https://www.rawpixel.com/image/5916247 | CC0 (1) |
| `vintage-strawberry-cake` | https://www.rawpixel.com/image/5905356 | CC0 (1) |
| `vintage-sourdough` | https://www.rawpixel.com/image/5926861 | CC0 (1) |
| `vintage-tier-cake` | https://stocksnap.io/photo/white-cake-UDBNOU3RSU | CC0 |
| `vintage-muffin` | https://stocksnap.io/photo/muffin-baking-XJAH1AQV5I | CC0 |
| `vintage-country-round`, `vintage-print-round` | https://wordpress.org/photos/photo/96468a2130/ | CC0 |
| `vintage-croissant`, `vintage-print-croissant` | https://wordpress.org/photos/photo/6546482017/ | CC0 |
| `vintage-cheese-turnover` | https://wordpress.org/photos/photo/8386b0149c/ | CC0 |
| `vintage-raisin-swirl` | https://wordpress.org/photos/photo/7736a28fbe/ | CC0 |
| `vintage-carrot-cake` | https://wordpress.org/photos/photo/226b0989c2/ | CC0 |
| `vintage-toastie` | https://wordpress.org/photos/photo/2256b1fa2d/ | CC0 |
| `vintage-iced-bun` | https://wordpress.org/photos/photo/9456a28f4c/ | CC0 |
| `vintage-sugar-doughnut` | https://wordpress.org/photos/photo/9368d221c3/ | CC0 |
| `vintage-custard-tart` | https://wordpress.org/photos/photo/1426786675/ | CC0 |
| Bag, doily, clock, oven, tickets, logo, `vintage-favicon.svg` | Drawn by us in CSS and SVG | Ours |
| `vintage-icon-180.png`, `vintage-share.jpg`, `cover.png` | Made by us from the above | Ours |

(1) Marked CC0 in the Openverse record. The rawpixel page itself refused our
check, so open it once by hand before the template goes on sale.

| Other | Source | Licence |
| --- | --- | --- |
| Ranchers (cut to Latin) | https://github.com/google/fonts/tree/main/ofl/ranchers | OFL 1.1, `fonts/OFL-Ranchers.txt` |
| Libre Franklin 400, 600, 800 (cut to Latin) | https://github.com/google/fonts/tree/main/ofl/librefranklin | OFL 1.1, `fonts/OFL-LibreFranklin.txt` |
| GSAP and ScrollTrigger 3.15.1 | https://gsap.com/standard-license | Free on commercial websites |

## Making the pictures again

`render/cut.py` cuts a bake out of its photo and gives all of them the same
light; `render/print.py` makes the two-ink dot prints. `render/jobs.json` holds
the outlines. After changing `pages-src/`, run `node render/pages.mjs`: it puts
the drawings into `pages/`.
