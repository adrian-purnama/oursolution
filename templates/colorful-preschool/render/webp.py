# python webp.py <folder of png> <media folder> : small webp files from the renders
import sys, glob, os
from PIL import Image
src, out = sys.argv[1:3]
for f in sorted(glob.glob(src + '/colorful-*.png')):
    name = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGBA'); day = '-day-' in name
    im.save(f'{out}/{name}.webp', quality=74 if day else 82, alpha_quality=80 if day else 100, method=6)
