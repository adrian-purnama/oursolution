# python convert.py <folder with PNGs> <media folder>: webp files, icon and share picture
import sys, os
import numpy as np
from PIL import Image, ImageDraw
src, out = sys.argv[1:3]; total = 0
def save(im, name, q, aq=80):
    global total
    f = f'{out}/modern-{name}.webp'; im.save(f, quality=q, method=6, alpha_quality=aq); total += os.path.getsize(f)
def go(png, name, w, q, aq=80):
    f = f'{src}/{png}.png'
    if not os.path.exists(f): print('missing', png); return
    im = Image.open(f).convert('RGBA')
    if png.endswith('-cut') and 'section' not in png:  # the soft shadow must not end at the picture's edge
        a = np.asarray(im).copy(); H, W = a.shape[:2]; r = lambda n: np.clip(np.minimum(np.arange(n), n - 1 - np.arange(n)) / (n * .06), 0, 1)
        soft = a[..., 3] < 150; f = r(H)[:, None] * r(W)[None]; a[..., 3] = np.where(soft, np.clip(a[..., 3] - 12.0, 0, 255) * f, a[..., 3]); im = Image.fromarray(a)
    if im.width != w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    save(im, name, q, aq)
go('hero-cut', 'hero', 1900, 80); go('hero-lines', 'hero-lines', 1900, 60, 60)
for i in range(5): go(f'stage{i}-cut', f'stage-{i}', 1300, 76)
for i in range(1, 5): go(f'layer{i}-cut', f'layer-{i}', 1300, 76)
# the section ends at the ground; a strip of that ground runs on to both sides of the page
if os.path.exists(f'{src}/section-cut.png'):
    im = Image.open(f'{src}/section-cut.png').convert('RGBA').crop((0, 0, 1900, 898)); save(im, 'section', 78)
    b = im.crop((40, 738, 240, 898)); s = Image.new('RGBA', (400, 160)); s.paste(b, (0, 0)); s.paste(b.transpose(Image.FLIP_LEFT_RIGHT), (200, 0)); save(s, 'ground', 80)
for n in 'slope yard roofs back barn flat saw slim'.split():
    go(f'{n}-cut', n, 1200, 74); go(f'plan-{n}', f'plan-{n}', 1000, 70)
    if n not in ('flat', 'slim'): go(f'{n}-open-cut', f'{n}-open', 1200, 74)
for n, w in {'people': 1500, 'ideas': 1700, 'map': 1500, 'desk': 1700}.items(): go(f'{n}-cut', n, w, 74)
for h in range(6, 21): go(f'sun{h}-cut', f'sun-{h}', 900, 66, 60)
if os.path.exists(f'{src}/hero-cut.png'):
    h = Image.open(f'{src}/hero-cut.png').convert('RGBA'); c = Image.new('RGBA', (1200, 630), '#dde1e2'); w = 1130; h = h.resize((w, round(h.height * w / h.width)), Image.LANCZOS); c.alpha_composite(h.crop((0, 60, w, 690)), (40, 0)); c.convert('RGB').save(f'{out}/modern-share.jpg', quality=86)
k = 4; i = Image.new('RGB', (180 * k, 180 * k), '#dde1e2'); d = ImageDraw.Draw(i); P = lambda pts: [((x * 3.1 + 15.6) * k, (y * 3.1 + 15) * k) for x, y in pts]
d.polygon(P([(5, 43), (5, 19), (24, 5), (43, 19), (43, 43)]), fill='#cf9f68'); d.polygon(P([(12, 43), (36, 43), (36, 22), (28, 22), (28, 29), (20, 29), (20, 36), (12, 36)]), fill='#ff3d63'); d.line(P([(5, 43), (5, 19), (24, 5), (43, 19), (43, 43), (5, 43), (5, 30)]), fill='#1b1d1f', width=9 * k, joint='curve')
i.resize((180, 180), Image.LANCZOS).save(f'{out}/modern-icon-180.png')
print(f'{total / 1e6:.2f} MB')
