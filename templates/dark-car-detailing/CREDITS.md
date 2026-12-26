# Lampblack Detailing

A sample car detailing workshop. The name, address, phone number, prices, times
and opening hours are made up.

| File | Source | Licence |
| --- | --- | --- |
| Every picture in `media/` | Made by us: path traced or drawn by the shaders in `render/` | Ours |
| The live paint in `app.js` | Written by us (`render/body.glsl`, `render/live.glsl`) | Ours |
| `ScienceGothicWide-Regular.woff2` | Google Fonts, Science Gothic, fixed at width 155 and cut to Latin | SIL OFL 1.1 (`fonts/ScienceGothic-OFL.txt`) |
| `AnekLatin-*.woff2` | Google Fonts, Anek Latin, fixed weights, cut to Latin | SIL OFL 1.1 (`fonts/AnekLatin-OFL.txt`) |
| GSAP and ScrollTrigger 3.15.1 | gsap.com | Free standard licence, also for commercial sites |

## Making the pictures again

In `render/`: `bash plates.sh`, `python pack.py plates`, `bash stills.sh`,
`bash plates.sh late`, `python pack.py stills`, `node inject.mjs`. Needs Chrome,
a graphics card and Python with OpenCV. `VIEWS` in `app.js` must match the
cameras in `plates.sh`.
