# python convert.py <PNG folder> <media folder>: webp files, icon and share picture
import sys, os
from PIL import Image, ImageChops, ImageFilter
src, out = sys.argv[1:3]
def load(f):  # a render can hold a few dead (pure black) pixels: take their neighbours
    im = Image.open(f).convert('RGB'); near = im.filter(ImageFilter.MedianFilter(7))
    dead = im.convert('L').point(lambda v: 255 if v < 6 else 0); lit = near.convert('L').point(lambda v: 255 if v > 60 else 0)
    im.paste(near, mask=ImageChops.multiply(dead, lit).filter(ImageFilter.MaxFilter(3))); return im
SET = {  # png: (name, width, quality)
 'hero-lit': ('hero-lit', 2000, 72), 'hero-turn': ('hero-turn', 2000, 60), 'hero-dim': ('hero-dim', 1400, 55),
 'heroTall-lit': ('tall-lit', 900, 70), 'heroTall-dim': ('tall-dim', 700, 50),
 'wax': ('stage-wax', 1200, 70), 'cast': ('stage-cast', 1200, 70), 'polished': ('stage-polished', 1200, 70), 'set': ('stage-set', 1200, 70),
 'stick': ('stick', 1400, 68), 'stones': ('stones', 1600, 74), 'grain': ('grain', 1500, 68), 'stamp': ('stamp', 1600, 68), 'stones-wide': ('stones-wide', 2000, 68), 'empty': ('empty', 1500, 58),
}
for k in 'collet court signet row studs hoops drops pendant links bracelet cuff'.split(): SET[k] = (k, 880, 68)
total = 0
for png, (name, w, q) in SET.items():
    f = f'{src}/{png}.png'
    if not os.path.exists(f): print('missing', png); continue
    im = load(f); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    o = f'{out}/luxury-{name}.webp'; im.save(o, quality=q, method=6); total += os.path.getsize(o)
    if png == 'hero-lit':
        im = Image.open(f).convert('RGB'); s = im.width / 1200; h = round(630 * s); im.crop((0, 60, im.width, 60 + h)).resize((1200, 630), Image.LANCZOS).save(f'{out}/luxury-share.jpg', quality=84)
print(f'{total / 1e6:.2f} MB')
