# Turns the rendered PNGs into the site's pictures. python finish.py <folder with the PNGs>
# Takes the faint noise out of the empty ground, crops, and writes webp.
import os, sys
import numpy as np
from PIL import Image
D = sys.argv[1]; M = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'media')
def load(name, floor):
    a = np.asarray(Image.open(os.path.join(D, name)).convert('RGBA')).astype(float)
    al = a[..., 3] / 255
    ground = (abs(a[..., :3] - [4, 17, 22]).max(axis=2) * al < 4) | (al < floor + .03)
    a[..., 3] = np.where(ground, np.clip((al - floor) / (1 - floor), 0, 1), al) * 255
    return Image.fromarray(a.round().astype('uint8'), 'RGBA')
def save(i, name, w=None, q=84):
    if w and w < i.width: i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS)
    p = os.path.join(M, name); i.save(p, 'WEBP', quality=q, method=6, alpha_quality=85); print(name, i.size, os.path.getsize(p) // 1024, 'KB')
def have(n): return os.path.exists(os.path.join(D, n))
if have('F-hero.png'):
    h = load('F-hero.png', .05); save(h, 'classic-bundle.webp')
    k = h.crop((480, 60, 1380, 1050)); g = Image.new('RGBA', k.size, (15, 58, 69, 255)); g.alpha_composite(k); save(g.convert('RGB'), 'classic-knot.webp', q=82)
if have('F-shelf.png'): save(load('F-shelf.png', .15), 'classic-stack.webp')
if have('F-desk.png'): save(load('F-desk.png', .05), 'classic-desk.webp')
if have('F-loose.png'): save(load('F-loose.png', .08).crop((0, 230, 1800, 800)), 'classic-tape.webp')
