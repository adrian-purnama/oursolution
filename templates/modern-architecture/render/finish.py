# python finish.py <folder with PNGs> <name> ... : <name>.png (light) + -albedo -guide -mask
# becomes <name>-cut.png: the noise is cleaned out of the light only, never out of
# the card, the model is cut out, and its shadow stays as see-through black.
import sys, numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
lin = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.clip(v, 0, 1) ** (1 / 2.4) - .055)
def small(f, size, linear=False, alpha=False):
    a = np.asarray(Image.open(f).convert('RGBA')).astype(np.float32) / 255; w, h = size; k = a.shape[1] // w
    a = a[:h * k, :w * k]
    if linear: a[..., :3] = lin(a[..., :3])
    a[..., :3] *= a[..., 3:]; a = a.reshape(h, k, w, k, 4).mean((1, 3)); return a
def shift(a, dy, dx): return np.roll(np.roll(a, dy, 0), dx, 1)
def clean(I, G, rounds=5, strength=3.2):
    lum = I.mean(2)
    def blur(v, r=1):
        o = 0
        for y in range(-r, r + 1):
            for x in range(-r, r + 1): o = o + shift(v, y, x)
        return o / (2 * r + 1) ** 2
    # noise level from neighbours on the same face
    m = m2 = w0 = 0
    for y in range(-2, 3):
        for x in range(-2, 3):
            w = np.exp(-np.abs(shift(G, y, x) - G).sum(2) * 40); s = shift(lum, y, x); m = m + w * s; m2 = m2 + w * s * s; w0 = w0 + w
    var = np.maximum(m2 / w0 - (m / w0) ** 2, 1e-7); ker = [1 / 16, 1 / 4, 3 / 8, 1 / 4, 1 / 16]
    for r in range(rounds):
        d = 2 ** r; lum = I.mean(2); sd = np.sqrt(blur(var)) * strength + 1e-4; out = 0; ov = 0; W = 0
        for i, y in enumerate(range(-2, 3)):
            for j, x in enumerate(range(-2, 3)):
                w = ker[i] * ker[j] * np.exp(-np.abs(shift(G, y * d, x * d) - G).sum(2) * 40 - np.abs(shift(lum, y * d, x * d) - lum) / sd)
                out = out + w[..., None] * shift(I, y * d, x * d); ov = ov + w * w * shift(var, y * d, x * d); W = W + w
        I = out / W[..., None]; var = ov / W ** 2
    # pixels on an edge have no neighbours of their own kind: take those along the edge
    near = [(y, x) for y in range(-2, 3) for x in range(-2, 3)]
    alike = sum(np.exp(-np.abs(shift(G, y, x) - G).sum(2) * 40) for y, x in near); alone = np.clip((8 - alike) / 4, 0, 1)[..., None]
    out = W = 0
    for y, x in near:
        w = np.exp(-np.abs(shift(G, y, x) - G).sum(2) * 7 - (y * y + x * x) / 5); out = out + w[..., None] * shift(I, y, x); W = W + w
    return I * (1 - alone) + alone * out / W[..., None]
TABLE = np.array([.74, .755, .76]); BACK = .42
def finish(d, n):
    im = Image.open(f'{d}/{n}.png').convert('RGB'); size = im.size; B = lin(np.asarray(im).astype(np.float32) / 255)
    A = small(f'{d}/{n}-albedo.png', size, True); G = small(f'{d}/{n}-guide.png', size); a = small(f'{d}/{n}-mask.png', size)[..., 3:]
    table = np.abs(B[-9:-2, 2:9].reshape(-1, 3).mean(0) - BACK).max() > .03
    alb = A[..., :3] + (1 - a) * (TABLE if table else BACK); I = clean(B / np.maximum(alb, .02), G[..., :3])
    C = I * alb; floor = TABLE if table else np.array([BACK] * 3)
    if table:
        lit = np.median(np.concatenate([I[:12].reshape(-1, 3), I[:, :12].reshape(-1, 3), I[:, -12:].reshape(-1, 3)]), 0) * TABLE
        under = np.where(a > .02, 0, C)  # light on the table next to the model, carried under its edge
        w = (a <= .02).astype(np.float32)
        near = under.copy(); nw = w.copy()
        for _ in range(3): near = sum(shift(near, y, x) for y in (-1, 0, 1) for x in (-1, 0, 1)); nw = sum(shift(nw, y, x) for y in (-1, 0, 1) for x in (-1, 0, 1))
        T = np.where(a <= .02, C, near / np.maximum(nw, 1e-6)); shade = np.clip(1 - (T / lit).max(2, keepdims=True), 0, 1); shade[nw[..., 0] == 0] = 0
        shade = np.clip((shade - .05) / .95, 0, 1); F = (C - (1 - a) * T) / np.maximum(a, .02)
        # fade the shadow out before the picture ends
        h, w_, _ = C.shape; e = np.minimum.reduce([np.arange(w_)[None].repeat(h, 0), np.arange(w_)[None, ::-1].repeat(h, 0), np.arange(h)[:, None].repeat(w_, 1), np.arange(h)[::-1, None].repeat(w_, 1)]) / (w_ * .05)
        shade = shade * np.clip(e, 0, 1)[..., None]
    else: shade = np.zeros_like(a); F = (C - (1 - a) * BACK) / np.maximum(a, .02)
    tint = np.array([.035, .04, .06]); al = a + (1 - a) * shade; col = (np.clip(F, 0, 1) * a + tint * (1 - a) * shade) / np.maximum(al, 1e-4)
    # shadows are blended by the browser in sRGB: match how dark they look there
    page = lin(np.array([.875, .886, .89])); want = srgb(page * (1 - shade)); sa = np.clip(1 - (want.mean(2, keepdims=True) - srgb(tint).mean()) / (srgb(page).mean() - srgb(tint).mean()), 0, 1)
    al = a + (1 - a) * sa; col = (srgb(np.clip(F, 0, 1)) * a + srgb(tint) * (1 - a) * sa) / np.maximum(al, 1e-4)
    o = np.concatenate([np.clip(col, 0, 1), al], 2); Image.fromarray((o * 255 + .5).astype(np.uint8), 'RGBA').save(f'{d}/{n}-cut.png')
for n in sys.argv[2:]: finish(sys.argv[1], n); print(n, flush=True)
