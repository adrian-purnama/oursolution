# One photo of a valley, relit for six hours. python view.py <photo> <out folder>
# Works in linear light: a sky mask, a rough depth map, then light, haze, mist, stars and lamps per hour.
import sys, numpy as np, cv2
src, out = sys.argv[1:3]
rng = np.random.default_rng(5)
im = cv2.imread(src)[:, :, ::-1].astype(np.float32) / 255
H0, W0 = im.shape[:2]
x0 = int(W0 * .155); im = im[:, x0:x0 + H0]                     # square: river, ridge, sky, grass
S = 1700; im = cv2.resize(im, (S, S), interpolation=cv2.INTER_AREA)
# plastic greenhouses out: they would shine brighter than the river
u8 = (im * 255).astype(np.uint8); m = np.zeros((S, S), np.uint8); cv2.fillPoly(m, [np.array([(815, 868), (1005, 868), (1050, 945), (1052, 1012), (930, 1002), (826, 984), (800, 962), (812, 930)])], 255)
bx, by, bw, bh = cv2.boundingRect(m); piece = u8.copy(); piece[by:by + bh, bx:bx + bw] = u8[by + 22:by + 22 + bh, bx + 300:bx + 300 + bw]   # woods from the same valley, further right
im = cv2.seamlessClone(piece, u8, m, (bx + bw // 2, by + bh // 2), cv2.NORMAL_CLONE).astype(np.float32) / 255
lin = np.where(im <= .04045, im / 12.92, ((im + .055) / 1.055) ** 2.4)
lum = lin @ np.array([.2126, .7152, .0722], np.float32)
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) / S
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
def fbm(sx, sy, seed, octs=6):
    r = np.random.default_rng(seed); a = np.zeros((S, S), np.float32); w = 1; t = 0
    for o in range(octs):
        n = r.random((int(sy * 2 ** o) + 3, int(sx * 2 ** o) + 3), np.float32)
        a += w * cv2.resize(n, (S, S), interpolation=cv2.INTER_CUBIC); t += w; w *= .52
    a /= t; return (a - a.min()) / (a.max() - a.min())

# The ridge line, traced by hand and then pulled onto the strongest edge near it.
from scipy.ndimage import gaussian_filter1d
R = [(0,634),(35,632),(60,620),(100,609),(130,594),(180,590),(200,597),(260,600),(310,610),(360,600),(400,591),(440,579),(480,586),(520,598),(560,592),(610,583),(650,563),(700,557),(720,563),(800,570),(830,555),(860,547),(900,540),(925,533),(960,539),(1000,543),(1060,533),(1100,522),(1200,503),(1290,489),(1340,482),(1365,475),(1400,479),(1470,477),(1500,481),(1560,462),(1600,459),(1650,467),(1700,470)]
trace = np.interp(np.arange(S), *zip(*R)); g = blur(lum, 1.6); edge = trace.copy()
for x in range(S):
    t = int(trace[x]); c = g[t - 14:t + 15, x]; d = c[:-4] - c[4:]
    k = np.argmax(d * np.exp(-((np.arange(len(d)) - 12) / 7) ** 2))
    if d[k] > .02: edge[x] = t - 12 + k
edge = gaussian_filter1d(edge, 1.2)
E = edge[None, :] / S
sky = 1 - ss(-.0012, .0022, yy - E)
E1 = gaussian_filter1d(edge, 160)[None, :] / S
cloud = np.clip((lum - .30) / .5, 0, 1)                             # how much cloud the photo has there
# depth: 1 far ridge, 0 the grass at the sill
far = np.clip(1 - (yy - E1) / (.60 - E1), 0, 1)
grass = blur((ss(.62, .70, yy + .03 * np.sin(xx * 9))).astype(np.float32), 4)
depth = far * (1 - grass)
river = ss(.42, .60, lum) * ss(.43, .46, yy) * (1 - ss(.625, .635, yy)) * (1 - ss(-.12, .12, (im[:, :, 1] - im[:, :, 2]) * 4 - .1))
river = np.clip(blur(river.astype(np.float32), 1), 0, 1)
detail = lum / (blur(lum, 40) + .02)
P3 = lambda *c: np.array(c, np.float32)
def grad(stops):                                                    # sky colour by height above the ridge
    t = np.clip(yy / E1, 0, 1); k = [s[0] for s in stops]
    return np.stack([np.interp(t, k, [s[1][i] for s in stops]).astype(np.float32) for i in range(3)], -1)
grey = lum[..., None]
flat = lin / (blur(lum, 120)[..., None] * .8 + .06) * .16             # land with its big light and shade evened out
def tone(x):                                                        # soft shoulder, then sRGB
    x = np.clip(x, 0, None); x = np.where(x > .7, .7 + .3 * np.tanh((x - .7) / .3), x)
    x = np.where(x <= .0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - .055); return x
def sat(a, s): l = (a @ P3(.2126, .7152, .0722))[..., None]; return np.clip(l + (a - l) * s, 0, None)
mistA, mistB, clouds = fbm(3, 9, 1), fbm(5, 16, 2), fbm(3, 7, 9)
fine = blur(np.maximum(0, detail - 1).astype(np.float32), 1)

def hour(name):
    land = lin.copy(); m3 = lambda a: a[..., None]
    if name == 'dawn':
        s = grad([(0, (.13, .19, .27)), (.55, (.33, .37, .41)), (.85, (.72, .55, .44)), (1, (.86, .66, .50))]) * m3(.78 + .5 * cloud * (.4 + .6 * yy / E1))
        land = sat(flat, .55) * P3(.50, .66, .80) * m3(.55 + .55 * depth)
        land = land * m3(1 - .8 * depth ** 1.5) + P3(.36, .42, .47) * m3(.8 * depth ** 1.5)
        f = ss(.40, .47, yy + (mistB - .5) * .05) * (1 - ss(.53, .66, yy + (mistA - .5) * .16)) * ss(.12, .62, mistA + .22)
        f = np.clip(f * 1.15 + .30 * ss(.5, .85, mistB) * ss(E - .01, E + .05, yy) * (1 - ss(.5, .75, yy)), 0, .97)
        land = land * m3(1 - f) + P3(.66, .64, .63) * m3(f * (.50 + .55 * mistB + .35 * (mistA - .5))); lift = .01
    elif name == 'morning':
        s = sat(lin, .9) * P3(1.14, 1.05, .93) * 1.02
        side = 1 + .55 * ss(.95, .1, xx) * (1 - depth)
        land = sat(.5 * lin + .62 * flat, 1.02) * P3(1.24, 1.08, .74) * m3(side)
        h = .42 * depth ** 1.3; land = land * m3(1 - h) + P3(.62, .62, .56) * m3(h)
        f = .55 * ss(.40, .46, yy + (mistB - .5) * .04) * (1 - ss(.46, .56, yy + (mistA - .5) * .12)) * ss(.4, .8, mistA)
        land = land * m3(1 - f) + P3(.86, .80, .70) * m3(f); lift = 0
    elif name == 'noon':
        blue = grad([(0, (.10, .26, .56)), (.6, (.24, .46, .74)), (1, (.56, .72, .84))]); c = ss(.30, .80, lum) ** 1.1
        s = blue * m3(1 - c) + P3(.96, .97, .98) * m3(c * (.72 + .36 * lum))
        land = sat(.45 * lin + .80 * flat, 1.18) * P3(1.10, 1.12, .92)
        h = .34 * depth ** 1.6; land = land * m3(1 - h) + P3(.34, .47, .60) * m3(h); lift = 0
    elif name == 'afternoon':
        blue = grad([(0, (.20, .33, .50)), (.6, (.42, .54, .62)), (1, (.92, .74, .48))]); c = ss(.34, .80, lum)
        s = blue * m3(1 - c) + P3(1.0, .86, .66) * m3(c * (.72 + .3 * lum))
        side = 1 + .6 * ss(.1, .95, xx) * (1 - depth)
        land = sat(.5 * lin + .72 * flat, 1.05) * P3(1.50, 1.02, .46) * m3(side * .86)
        h = .40 * depth ** 1.3; land = land * m3(1 - h) + P3(.66, .52, .34) * m3(h); lift = 0
    elif name == 'sunset':
        s = grad([(0, (.10, .11, .25)), (.4, (.32, .19, .31)), (.75, (.86, .33, .19)), (1, (1.0, .58, .20))])
        c = ss(.28, .75, lum); s = s * m3(1 - .55 * c) + (P3(1.0, .42, .26) * m3(.35 + .65 * yy / E1)) * m3(.55 * c * (.7 + .5 * lum))
        land = sat(flat, .62) * P3(.62, .42, .42) * m3(.62 + .3 * depth)
        rim = fine * (1 - depth) * ss(.55, .75, yy); land += P3(.50, .20, .06) * m3(np.clip(rim, 0, 1.2) * .30)
        h = .74 * depth ** 1.2; land = land * m3(1 - h) + P3(.40, .20, .21) * m3(h)
        r = river; land = land * m3(1 - r) + P3(1.0, .47, .22) * m3(r * .95); lift = 0
    else:
        s = grad([(0, (.004, .008, .024)), (.6, (.009, .021, .052)), (1, (.030, .058, .100))])
        c = ss(.45, .85, lum) * ss(0, .5, yy / E1); s = s * m3(1 - .5 * c) + P3(.026, .042, .068) * m3(.7 * c)
        st = np.zeros((S, S), np.float32); n = 900; X = rng.integers(4, S - 4, n); Y = rng.integers(4, int(.36 * S), n); b = rng.pareto(2.1, n) * .16 + .05
        for x, y, v in zip(X, Y, b): st[y, x] = min(v, 1.6)
        st = blur(st, 1.0) * 9 + blur(st, 3.2) * 6
        s = s + P3(.86, .92, 1.0) * m3(st * (1 - .85 * c) * (1 - .5 * yy / E1))
        land = sat(flat, .35) * P3(.050, .085, .125) * m3(1.0 - .25 * depth)
        h = .75 * depth ** 1.2; land = land * m3(1 - h) + P3(.020, .038, .062) * m3(h)
        land = land * m3(1 - river) + P3(.20, .29, .38) * m3(river * .9)
        warm = grass * ss(.62, 1.0, yy); land += sat(flat, .8) * P3(.50, .26, .09) * m3(warm * .60)       # light from the room falls on the grass
        lamps = np.zeros((S, S), np.float32)
        for x, y, v in [(.27,.437,.7),(.33,.445,1),(.345,.441,.5),(.39,.436,.7),(.455,.452,.8),(.52,.441,.6),(.60,.447,1),(.64,.440,.5),(.71,.455,.7),(.605,.658,1.5),(.622,.660,1.0),(.555,.675,1.2),(.78,.672,1.2),(.12,.50,.8),(.86,.50,.6)]:
            cv2.circle(lamps, (int(x * S), int(y * S)), 2 if v < 1 else 3, float(v), -1)
        glow = blur(lamps, 1.6) * 1.4 + blur(lamps, 9) * 2.2 + blur(lamps, 30) * 2.5
        land += P3(1.0, .55, .18) * m3(glow); lift = 0
    a = m3(sky); x = s * a + land * (1 - a)
    if name in ('dawn', 'sunset', 'morning', 'afternoon'):          # air light over the ridge line
        glow = np.exp(-((yy - E) / .10) ** 2) * {'dawn': .10, 'morning': .10, 'afternoon': .10, 'sunset': .17}[name]
        x = x + {'dawn': P3(.9, .7, .55), 'morning': P3(1, .92, .74), 'afternoon': P3(1, .84, .55), 'sunset': P3(1, .45, .16)}[name] * m3(glow)
    x = tone(x + lift) + (rng.random((S, S, 1)) - .5) / 255
    cv2.imwrite(f'{out}/view-{name}.png', (np.clip(x, 0, 1)[:, :, ::-1] * 255 + .5).astype(np.uint8))
only = sys.argv[4].split(',') if len(sys.argv) > 4 else ['dawn', 'morning', 'noon', 'afternoon', 'sunset', 'night']
for n in only: hour(n)
