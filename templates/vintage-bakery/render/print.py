"""Cuts a bake out of a photo and prints it in the bakery's two inks.

    python print.py jobs.json [name ...]

A job names the photo, a rough outline (points as fractions of the picture)
and the width to make. GrabCut finds the real edge inside that outline. Then
the light and dark of the photo become dots: cherry for the middle tones, and
the dark overprint for the shadows. Same screen, same inks for every picture.
"""
import json, sys, os
import numpy as np, cv2
from scipy import ndimage as nd

CHERRY = np.array([212, 24, 47], float)
DARK = np.array([86, 16, 29], float)
here = os.path.dirname(os.path.abspath(__file__))

def cut(img, job):
    h, w = img.shape[:2]
    s = 900 / max(h, w)
    small = cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    H, W = small.shape[:2]
    pts = np.array([[x * W, y * H] for x, y in job["outline"]], np.int32)
    inside = np.zeros((H, W), np.uint8)
    cv2.fillPoly(inside, [pts], 1)
    if job.get("exact"):
        mask = inside
    else:
        core = nd.binary_erosion(inside, iterations=job.get("core", 45))
        m = np.full((H, W), cv2.GC_BGD, np.uint8)
        m[inside > 0] = cv2.GC_PR_FGD
        m[core] = cv2.GC_FGD
        for poly in job.get("keep", []):
            cv2.fillPoly(m, [np.array([[x * W, y * H] for x, y in poly], np.int32)], cv2.GC_FGD)
        for poly in job.get("drop", []):
            cv2.fillPoly(m, [np.array([[x * W, y * H] for x, y in poly], np.int32)], cv2.GC_BGD)
        cv2.grabCut(small, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
        mask = ((m == 1) | (m == 3)).astype(np.uint8)
        lab, n = nd.label(mask)
        if n > 1 and not job.get("parts"):
            mask = (lab == 1 + np.argmax(nd.sum(mask, lab, range(1, n + 1)))).astype(np.uint8)
        mask = nd.binary_fill_holes(mask)
        r = job.get("smooth", 5)
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
        mask = cv2.morphologyEx(mask.astype(np.uint8), cv2.MORPH_OPEN, k)
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, k)
        mask = nd.binary_erosion(mask, iterations=job.get("trim", 1))
    soft = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 1.6)
    return cv2.resize(soft, (w, h), interpolation=cv2.INTER_CUBIC)

def dots(cover, pitch, angle):
    h, w = cover.shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    a = np.deg2rad(angle)
    u = (x * np.cos(a) + y * np.sin(a)) * 2 * np.pi / pitch
    v = (-x * np.sin(a) + y * np.cos(a)) * 2 * np.pi / pitch
    wave = (np.cos(u) + np.cos(v)) / 4 + 0.5
    # an even spread, so 30% cover really prints 30% ink
    order = np.sort(wave[: min(h, 600), : min(w, 600)].ravel())
    rank = np.searchsorted(order, wave) / order.size
    return (1 - rank) < cover

def ramp(t, a, b):
    return np.clip((t - a) / (b - a), 0, 1)

def make(name, job):
    img = cv2.imread(os.path.join(job["dir"], job["photo"]))
    mask = cut(img, job)
    ys, xs = np.where(mask > 0.5)
    pad = 4
    y0, y1, x0, x1 = max(ys.min() - pad, 0), ys.max() + pad, max(xs.min() - pad, 0), xs.max() + pad
    img, mask = img[y0:y1, x0:x1], mask[y0:y1, x0:x1]
    if job.get("turn"):
        h, w = mask.shape; a = np.deg2rad(job["turn"])
        W, H = int(abs(w*np.cos(a))+abs(h*np.sin(a)))+8, int(abs(w*np.sin(a))+abs(h*np.cos(a)))+8
        M = cv2.getRotationMatrix2D((w/2, h/2), job["turn"], 1); M[:, 2] += [(W-w)/2, (H-h)/2]
        img = cv2.warpAffine(img, M, (W, H), borderMode=cv2.BORDER_REPLICATE); mask = cv2.warpAffine(mask, M, (W, H))
        ys, xs = np.where(mask > 0.5); sl = np.s_[ys.min():ys.max()+1, xs.min():xs.max()+1]; img, mask = img[sl], mask[sl]
    S = 3
    width = job["width"] * S
    f = width / img.shape[1]
    size = (width, int(img.shape[0] * f))
    img = cv2.resize(img, size, interpolation=cv2.INTER_CUBIC)
    mask = cv2.resize(mask, size, interpolation=cv2.INTER_CUBIC)
    b, g, r = [img[..., i].astype(np.float32) for i in range(3)]
    mix = job.get("mix", [0.35, 0.5, 0.15])  # red reads as light, as an orthochromatic plate would not
    light = (r * mix[0] + g * mix[1] + b * mix[2]) / 255
    lo, hi = np.percentile(light[mask > 0.9], job.get("levels", [2, 97]))
    light = np.clip((light - lo) / (hi - lo), 0, 1) ** job.get("gamma", 1.0)
    grey = cv2.createCLAHE(job.get("clahe", 1.0), (6, 6)).apply((light * 255).astype(np.uint8)).astype(np.float32) / 255
    fine = cv2.GaussianBlur(grey, (0, 0), 1.2 * S)
    grey = np.clip(fine + job.get("sharp", 0.6) * (fine - cv2.GaussianBlur(grey, (0, 0), 6 * S)), 0, 1)
    dark = 1 - grey
    pitch = job.get("pitch", 7) * S
    red = dots(ramp(dark, *job.get("red", [0.18, 1.0])) ** 0.9, pitch, 45)
    deep = dots(ramp(dark, *job.get("deep", [0.7, 1.05])), pitch, 15)
    red |= deep
    out = np.full((*dark.shape, 3), 255.0)
    out[red] = CHERRY
    out[deep] = DARK
    # the outline, printed dark, holds light bakes together on white paper
    edge = job.get("edge", 2.2) * S
    solid = mask > 0.5
    rim = solid & (nd.distance_transform_edt(solid) < edge)
    out[rim] = DARK
    alpha = solid.astype(np.float32) * 255
    rgba = np.dstack([out[..., ::-1], alpha])
    W, H = job["width"], size[1] // S
    # premultiplied, so no white line shows around the edge
    a = rgba[..., 3:] / 255
    small = cv2.resize(rgba[..., :3] * a, (W, H), interpolation=cv2.INTER_AREA)
    sa = cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA)[..., None]
    res = np.dstack([np.where(sa > 0, small / np.maximum(sa, 1e-3), DARK[::-1]), sa * 255])
    from PIL import Image
    im = Image.fromarray(np.clip(res[..., [2, 1, 0, 3]], 0, 255).astype(np.uint8), "RGBA")
    path = os.path.join(here, "..", "media", f"vintage-{name}.webp")
    im.save(path, quality=job.get("quality", 78), method=6, alpha_quality=90)
    print(name, im.size, os.path.getsize(path) // 1024, "KB")

if __name__ == "__main__":
    jobs = json.load(open(sys.argv[1]))
    base = jobs.pop("dir")
    for name, job in jobs.items():
        if len(sys.argv) > 2 and name not in sys.argv[2:]: continue
        make(name, {"dir": base, **job})
