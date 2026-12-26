# From the raw renders to media/. python cut.py <render folder> <media folder>
import sys, numpy as np, cv2
from PIL import Image
P, M = sys.argv[1:3]
HOURS = ['dawn', 'morning', 'noon', 'afternoon', 'sunset', 'night']
rd = lambda n: cv2.imread(f'{P}/{n}.png')
save = lambda a, n, q, **k: Image.fromarray(cv2.cvtColor(a, cv2.COLOR_BGRA2RGBA if a.shape[2] == 4 else cv2.COLOR_BGR2RGB)).save(f'{M}/{n}.webp', quality=q, method=6, **k)
LIFT = {'dawn': 1.32, 'morning': 1.04, 'noon': 1.0, 'afternoon': 1.0, 'sunset': 1.16, 'night': 1.28}
def specks(a):                                                       # single bright pixels the path tracer leaves behind
    m = cv2.medianBlur(a, 5); hot = ((a.astype(int) - m).max(2) > 10).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(hot, connectivity=8); small = st[:, cv2.CC_STAT_AREA] <= 9; small[0] = False
    out = a.copy(); hit = cv2.dilate(small[lab].astype(np.uint8), np.ones((3, 3), np.uint8)) > 0; out[hit] = m[hit]; return out
def clean(a, h):                                                     # take the sampling noise out, keep edges, lift dark hours a little
    a = specks(a)
    if h in ('dawn', 'night') and a.shape[1] in (1800, 1000):         # the things on the sill have little light: smooth them harder
        f = WIDE if a.shape[1] == 1800 else TALL; (x0, y0), (x1, y1) = project(f, -46, -44, 0), project(f, 72, -84, 0)
        x0, y0, x1, y1 = (int(max(0, v)) for v in (x0, y0, x1, y1)); a[y0:y1, x0:x1] = cv2.fastNlMeansDenoisingColored(a[y0:y1, x0:x1], None, 11, 8, 5, 21)
    a = cv2.fastNlMeansDenoisingColored(a, None, 4, 7, 3, 13)
    x = a.astype(np.float32) / 255; g = LIFT[h]
    x = np.clip(1 - (1 - x) ** g, 0, 1) if g != 1 else x
    if h == 'night': x[..., 0] = np.clip(x[..., 0] + .30 * x[..., 1], 0, 1); x[..., 2] *= .94   # lamplight turns fern to olive: give some blue back
    return (x * 255 + .5).astype(np.uint8)
def alpha(n, size): m = cv2.imread(f'{P}/{n}-mask.png', 0); m = cv2.resize(m, size, interpolation=cv2.INTER_AREA); return 255 - m
def project(frame, x, y, z):                                         # scene centimetres to picture pixels
    w, h, d, cx, cy, pw = frame; k = d / (d - z) * pw / w; ph = pw * h / w; return [pw / 2 + (x - cx) * k, ph / 2 - (y - cy) * k]
WIDE, TALL = (400, 250, 466, -84, -7, 1800), (206, 218, 560, 0, 9, 1000)
for f in ('wide', 'tall'):
    for h in HOURS + ['dawn-bare', 'night-bare']:
        a = clean(rd(f'{f}-{h}'), h.split('-')[0]); H, W = a.shape[:2]
        save(np.dstack([a, alpha(f'{f}-{h}', (W, H))]), f'natural-{f}-{h}', 86)
LW, LH, LY = 79.4, 159.5, 2.6                                         # one shutter
for h in ('dawn', 'night'):
    shut, opened = clean(rd(f'wide-{h}-closed'), h), clean(rd(f'wide-{h}'), h)
    for side, name in ((-1, 'l'), (1, 'r')):
        size = (420, round(420 * LH / LW)); box = np.float32([[0, 0], [size[0], 0], [size[0], size[1]], [0, size[1]]])
        xs = (-80, -80 + LW) if side < 0 else (80 - LW, 80)
        src = np.float32([project(WIDE, x, y, 1.7) for x, y in ((xs[0], LY + LH / 2), (xs[1], LY + LH / 2), (xs[1], LY - LH / 2), (xs[0], LY - LH / 2))])
        save(cv2.warpPerspective(shut, cv2.getPerspectiveTransform(src, box), size, flags=cv2.INTER_AREA), f'natural-leaf-{h}-{name}', 78)
        # the outer face, straightened from the open left shutter; its hinge is on the far side
        t = np.radians(112); at = lambda r, y: project(WIDE, -(80 - r * np.cos(t)), y, r * np.sin(t))
        src = np.float32([at(LW, LY + LH / 2), at(0, LY + LH / 2), at(0, LY - LH / 2), at(LW, LY - LH / 2)])
        out = cv2.warpPerspective(opened, cv2.getPerspectiveTransform(src, box), size, flags=cv2.INTER_CUBIC)
        save(out if side < 0 else cv2.convertScaleAbs(out[:, ::-1], alpha=1.25), f'natural-leaf-{h}-{name}-out', 82)
for h in HOURS:
    v = cv2.resize(cv2.imread(f'{P}/view-{h}.png'), (1200, 1200), interpolation=cv2.INTER_AREA); save(v, f'natural-view-{h}', 72)
save(clean(rd('light'), 'afternoon'), 'natural-light', 86)
