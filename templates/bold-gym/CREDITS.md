# Tare Strength

A sample strength gym. The name, address, phone number, prices, classes,
hours and equipment counts are made up.

| File | Source | Licence |
| --- | --- | --- |
| `bold-plate-*`, `bold-load-*`, `bold-bar`, `bold-sleeve`, `bold-rack`, `bold-pile` | Modelled and rendered by us with `render/plates.html` (three.js, three-gpu-pathtracer, both MIT) | Ours |
| `bold-favicon.svg`, `bold-icon-180.png`, `bold-share.jpg` | Made by us | Ours |
| Archivo (Regular, Bold, and Black at its widest, saved as "Archivo Expanded") | Google Fonts, github.com/google/fonts/tree/main/ofl/archivo, licence in `fonts/OFL.txt` | OFL 1.1 |
| GSAP and ScrollTrigger 3.15.1 | https://gsap.com/standard-license | Free on commercial websites |

To make the pictures again: `bash render/all.sh <folder>`, then
`python render/cut.py <folder> media`. The second one also prints the
positions used in `styles.css` for the loading scene.
