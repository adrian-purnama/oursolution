# Crops the CC0 photos to size. python photos.py <folder with originals> <media folder>
import sys
import cv2, numpy as np
from PIL import Image
S, M = sys.argv[1:3]
def cut(src, out, box, w, q=78):                                     # box in shares of the picture: left, top, right, bottom
    a = Image.open(f'{S}/{src}.jpg').convert('RGB'); W, H = a.size
    if src == 'bv':                                                  # the room is against the light: lift and warm it, leave the window as it is
        x = np.asarray(a, np.float32) / 255; yy, xx = np.mgrid[0:H, 0:W]; xx = xx / W; yy = yy / H
        win = cv2.GaussianBlur(((xx < .222) & (yy < .727 - .1 * xx)).astype(np.float32), (0, 0), 4)[..., None]
        up = np.clip(x / .9, 0, 1) ** .74; up = up + .35 * (up - .5) * up * (1 - up) * 4; up = np.clip(up * np.float32([1.035, 1.0, .955]), 0, 1)
        a = Image.fromarray(((up * (1 - win) + np.clip(x * 1.03, 0, 1) * win) * 255).astype(np.uint8))
    if src == 'desk':                                                # paint out the maker's mark on the laptop
        m = np.zeros((H, W), np.uint8); m[1002:1056, 978:1098] = 255; a = Image.fromarray(cv2.inpaint(np.array(a), m, 9, cv2.INPAINT_TELEA))
    a = a.crop((int(box[0] * W), int(box[1] * H), int(box[2] * W), int(box[3] * H))); a = a.resize((w, round(w * a.height / a.width)), Image.LANCZOS)
    a.save(f'{M}/natural-{out}.webp', quality=q, method=6); print(out, a.size)
cut('bv', 'valley', (0, .345, 1, .945), 1300); cut('chair', 'valley-2', (.28, .3, .72, 1), 560)
cut('rd', 'garden', (0, .37, 1, .97), 1200); cut('re', 'garden-2', (.1, .15, .76, 1), 560)
cut('rc', 'corner', (.02, 0, 1, 1), 1200); cut('desk', 'corner-2', (.3, 0, .97, 1), 560)
cut('ra', 'loft', (.02, 0, .66, .97), 1300); cut('wood', 'loft-2', (.08, 0, .75, 1), 560)
cut('bf', 'breakfast', (.05, .12, 1, 1), 1300, 74)
cut('bird', 'bird', (0, .22, 1, .86), 1000); cut('wood2', 'steps', (0, .28, 1, .98), 1000, 68); cut('stream', 'stream', (0, .25, 1, .92), 1000, 70)
cut('tea', 'tea', (.05, .18, 1, 1), 1100, 74); cut('market', 'market', (0, .1, 1, .8), 1000, 74); cut('falls', 'falls', (.02, 0, .82, 1), 1000, 74)
cut('bridge', 'bridge', (0, .12, 1, 1), 1100, 70); cut('read', 'reading', (0, 0, .84, 1), 1500, 74); cut('table', 'terrace', (.03, .05, 1, 1), 1100, 74)
