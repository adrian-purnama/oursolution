"""Cuts a bake out of a photo, in its own colours, for the flat printed ground.

    python cut.py jobs.json [name ...]

A job names the photo, a rough outline (points as fractions of the picture)
and the width to make. GrabCut finds the real edge inside that outline. Every
cut-out then gets the same light: neutral whites, warm middle tones, a firm
black. "print": true makes it in the two inks instead (print.py).
"""
import json, os, sys
import cv2, numpy as np
from PIL import Image
from print import cut, make, here

def grade(rgb, mask, job):
    x = rgb.astype(np.float32) / 255
    sel = mask > 0.95
    light = x @ np.array([0.3, 0.59, 0.11], np.float32)
    lo, hi = np.percentile(light[sel], [1, 99])
    lo, hi = min(lo, 0.12) * 0.9, max(hi, 0.82)
    x = np.clip((x - lo) / (hi - lo), 0, 1)
    mid = np.median((x @ np.array([0.3, 0.59, 0.11], np.float32))[sel])
    gamma = np.clip(np.log(job.get("mid", 0.5)) / np.log(max(mid, 0.05)), 0.6, 1.35)
    x = x ** gamma
    grey = (x @ np.array([0.3, 0.59, 0.11], np.float32))[..., None]
    x = grey + (x - grey) * job.get("colour", 0.88)
    x *= np.array(job.get("warm", [1.02, 1.0, 0.95]), np.float32)
    x = np.clip(x, 0, 1)
    return (np.clip(x + job.get("snap", 0.08) * np.sin((x - 0.5) * np.pi * 2) * 0.5, 0, 1) * 255).astype(np.uint8)

def natural(name, job):
    img = cv2.imread(os.path.join(job["dir"], job["photo"]))[..., ::-1].copy()
    mask = cut(img[..., ::-1].copy(), job)
    rgb = grade(img, mask, job)
    # pull the edge in and paint bread over the old background, so no rim shows
    solid = (mask > 0.92).astype(np.uint8)
    dist, near = cv2.distanceTransformWithLabels(1 - solid, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.where(solid > 0)
    table = np.zeros((near.max() + 1, 2), int); table[near[ys, xs]] = np.c_[ys, xs]
    src = table[near]; rgb = rgb[src[..., 0], src[..., 1]]
    alpha = np.clip((mask - 0.35) / 0.5, 0, 1)
    ys, xs = np.where(alpha > 0.02)
    box = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    im = Image.fromarray(np.dstack([rgb[box], (alpha[box] * 255).astype(np.uint8)]), "RGBA")
    if job.get("turn"):
        im = im.convert("RGBa").rotate(job["turn"], Image.BICUBIC, expand=True).convert("RGBA"); im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
    if job.get("flip"): im = im.transpose(Image.FLIP_LEFT_RIGHT)
    w = min(job["width"], im.width) if not job.get("grow") else job["width"]
    im = im.convert("RGBa").resize((w, round(im.height * w / im.width)), Image.LANCZOS).convert("RGBA")
    path = os.path.join(here, "..", "media", f"vintage-{name}.webp")
    im.save(path, quality=job.get("quality", 84), method=6)
    print(name, im.size, os.path.getsize(path) // 1024, "KB")

if __name__ == "__main__":
    jobs = json.load(open(sys.argv[1])); base = jobs.pop("dir")
    for name, job in jobs.items():
        if len(sys.argv) > 2 and name not in sys.argv[2:]: continue
        (make if job.get("print") else natural)(name, {"dir": base, **job})
