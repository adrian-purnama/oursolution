# Klinik Gigi Lengkung

A sample dental clinic. The name, address, phone number, prices, durations and
hours are made up. BPJS, insurance, dentists and licence numbers are marked as
blanks: the clinic must fill them in.

| File | Source | Licence |
| --- | --- | --- |
| Dental chart, milk teeth chart, 404 teeth (inline SVG in `pages/`) | Drawn by us with `render/bagan.mjs` | Ours |
| Tooth section (`pages/perawatan.html`), numbing curve (`pages/index.html`) | Drawn by us | Ours |
| `favicon.svg`, `ikon-180.png`, `bagikan.jpg`, `cover.png` | Made by us | Ours |
| Hanken Grotesk (Light, Regular, SemiBold, cut to Latin) | https://github.com/google/fonts/tree/main/ofl/hankengrotesk | OFL 1.1, `fonts/OFL.txt` |
| GSAP and ScrollTrigger 3.15.1 | https://gsap.com/standard-license | Free on commercial websites |

There are no photos.

## The chart

`node render/bagan.mjs .` draws the charts again into the pages. In the home
page each treatment names its teeth: `data-gigi="36"` or `"18 28 38 48"` or
`"semua"`. The view moves there by itself. `data-lihat` looks at other teeth
than the ones that light up, `data-tambah` shows `tambal`, `akar` or `kawat`.
