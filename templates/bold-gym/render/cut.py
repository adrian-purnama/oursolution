# python cut.py <folder with the renders> ../media
# Crops the renders, saves them as webp and prints where the loading scene's
# plates and sleeves go, in % of the stage (520 x 470 mm).
import sys, os
from PIL import Image
src, out = sys.argv[1:3]
op = lambda n: Image.open(f'{src}/{n}.png').convert('RGBA')
def save(im, name, w, q=84):
    if im.width != w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(f'{out}/bold-{name}.webp', quality=q, method=6, alpha_quality=90); print(name, im.size, os.path.getsize(f'{out}/bold-{name}.webp') // 1000, 'kB')
z, S50 = 0.012, 0.76604
for kg, t in ((25, .62), (20, .54), (15, .44), (10, .34), (5, .26)):
    if not os.path.exists(f'{src}/l{kg}.png'): continue
    im = op(f'l{kg}'); W, H = im.size; b = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    c = im.crop(b); save(c, f'load-{kg}', round(c.width * .8))
    z += t; face = z * S50; z += 0.012
    print(f'.disc-{kg} {{ left: {b[0]/W*100:.2f}%; top: {b[1]/H*100:.2f}%; width: {(b[2]-b[0])/W*100:.2f}%; }}')
    print(f'.sleeve-{kg} {{ clip-path: inset(21.8% 0% 21.8% calc({(face-.1607)/3.5*100:.2f}% + var(--slide, 0px)) round 4.59% 0% 0% 4.59% / 28.2% 0% 0% 28.2%); }}')
if os.path.exists(f'{src}/bar.png'):
    im = op('bar'); save(im, 'bar', 2800); save(im.crop((im.width - round(im.width / 4), 0, im.width, im.height)), 'sleeve', 840)
for kg, w in ((25, 1500), (20, 1300), (15, 1300), (10, 1300)):
    if os.path.exists(f'{src}/f{kg}.png'): save(op(f'f{kg}'), f'plate-{kg}', w)
if os.path.exists(f'{src}/row.png'): save(op('row').crop((0, 0, 1720, 560)), 'rack', 1720, 84)
if os.path.exists(f'{src}/pile.png'): save(op('pile').convert('RGB'), 'pile', 2000, 80)
