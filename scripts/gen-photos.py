"""Generates the placeholder trek photos in public/photos/ (procedural, no external assets).
Run: python3 scripts/gen-photos.py   (needs numpy + Pillow)"""
import numpy as np
from PIL import Image, ImageFilter
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "photos")

def fbm1(n, seed, octaves=6, base=4):
    r = np.random.default_rng(seed); out = np.zeros(n)
    amp = 1.0
    for o in range(octaves):
        k = base * 2 ** o
        pts = r.uniform(-1, 1, k + 2)
        out += amp * np.interp(np.linspace(0, k, n), np.arange(k + 2), pts)
        amp *= 0.5
    return out

def fbm2(h, w, seed, octaves=5, base=3):
    r = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); amp = 1.0
    for o in range(octaves):
        k = base * 2 ** o
        small = Image.fromarray((r.uniform(0, 1, (k + 1, int(k * w / h) + 1)) * 255).astype(np.uint8))
        out += amp * (np.asarray(small.resize((w, h), Image.BICUBIC), np.float32) / 255 - 0.5)
        amp *= 0.5
    return out

def scene(W, H, seed, sky_top, sky_bot, sun, ridges, ground, extras):
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    img = np.zeros((H, W, 3), np.float32)
    t = (y / H)[..., None]
    img[:] = np.array(sky_top) * (1 - t / 0.6).clip(0, 1) + np.array(sky_bot) * (t / 0.6).clip(0, 1)
    if sun:
        sx, sy, sr, sc = sun
        d = np.hypot(x - sx * W, y - sy * H)
        glow = np.exp(-(d / (sr * W * 6)) ** 2)[..., None]
        img = img * (1 - 0.35 * glow) + np.array(sc) * 0.35 * glow
        img[d < sr * W] = np.array(sc)
    tex = fbm2(H, W, seed + 99, 6, 4)
    for i, (base, amp, col, snow, rough) in enumerate(ridges):
        prof = base * H + amp * H * fbm1(W, seed + i * 7, 7, 3)
        mask = y > prof[None, :]
        slope = np.convolve(np.gradient(prof), np.ones(15) / 15, mode="same")
        light = np.clip(1 + np.tanh(slope * 0.8)[None, :] * 0.14 + tex * rough * 0.7, 0.6, 1.4)[..., None]
        layer = np.array(col) * light
        if snow is not None:
            # snow collects on the high parts of the ridge: deeper where the peak rises above snow level
            cover = np.clip(snow * H - prof, 0, None) * 0.55 + 0.01 * H * fbm1(W, seed + i * 3, 6, 8)
            depth = y - prof[None, :]
            streak = 0.02 * H * fbm2(H, W, seed + i, 5, 10)
            sm = (depth < cover[None, :] + streak)[..., None]
            layer = np.where(sm, np.array([0.93, 0.94, 0.96]) * (0.88 + 0.18 * light / 1.4), layer)
        img = np.where(mask[..., None], layer, img)
    gb, gcol = ground
    gprof = gb * H + 0.02 * H * fbm1(W, seed + 50, 5, 2)
    gm = (y > gprof[None, :])[..., None]
    gtex = fbm2(H, W, seed + 77, 6, 8)[..., None]
    img = np.where(gm, np.array(gcol) * (1 + gtex * (0.15 if min(gcol) > 0.7 else 0.6)), img)
    for e in extras:
        e(img, W, H, x, y)
    img += np.random.default_rng(seed).normal(0, 0.012, img.shape)
    return np.clip(img, 0, 1)

FLAGS = [(0.16, 0.33, 0.68), (0.95, 0.95, 0.93), (0.78, 0.16, 0.14), (0.18, 0.55, 0.24), (0.95, 0.76, 0.12)]

def flags(x0, y0, x1, y1, n=22):
    def f(img, W, H, x, y):
        for k in range(n):
            u = (k + 0.5) / n
            px = (x0 + (x1 - x0) * u) * W
            py = (y0 + (y1 - y0) * u) * H + 0.05 * H * np.sin(np.pi * u)
            w, h = 0.6 * (x1 - x0) * W / n, 0.035 * H
            m = (x > px - w / 2) & (x < px + w / 2) & (y > py) & (y < py + h)
            img[m] = FLAGS[k % 5]
        for xx in np.linspace(x0 * W, x1 * W, 400):
            u = (xx / W - x0) / (x1 - x0)
            yy = int((y0 + (y1 - y0) * u) * H + 0.05 * H * np.sin(np.pi * u))
            img[max(yy - 1, 0):yy + 1, int(xx)] = (0.15, 0.13, 0.12)
    return f

def tent(cx, cy, s, col):
    def f(img, W, H, x, y):
        X, Y, S = cx * W, cy * H, s * W
        m = (y < Y) & (y > Y - S * 0.7) & (np.abs(x - X) < (y - (Y - S * 0.7)) / 0.7 * 0.9)
        img[m] = col
        img[m & (x > X)] = np.array(col) * 0.72
    return f

def lake(top, bottom):
    def f(img, W, H, x, y):
        a, b = int(top * H), int(bottom * H)
        refl = img[2 * a - b:a][::-1]
        n = b - a
        img[a:b] = refl[:n] * 0.72 + np.array([0.10, 0.16, 0.22]) * 0.28
    return f

photos = [
    ("kedarkantha-dawn", 1200, 800, 11, (0.29, 0.38, 0.62), (0.98, 0.72, 0.52), (0.72, 0.28, 0.018, (1.0, 0.9, 0.7)),
     [(0.36, 0.10, (0.55, 0.50, 0.58), 0.45, 0.4), (0.48, 0.08, (0.38, 0.35, 0.42), None, 0.4), (0.60, 0.06, (0.22, 0.24, 0.22), None, 0.5)],
     (0.80, (0.42, 0.36, 0.20)), [flags(0.05, 0.62, 0.6, 0.70)]),
    ("hampta-noon", 1200, 800, 23, (0.16, 0.36, 0.72), (0.66, 0.80, 0.92), (0.82, 0.12, 0.02, (1.0, 1.0, 0.96)),
     [(0.30, 0.12, (0.50, 0.46, 0.42), 0.42, 0.5), (0.46, 0.09, (0.40, 0.36, 0.30), 0.50, 0.5), (0.62, 0.06, (0.30, 0.36, 0.20), None, 0.5)],
     (0.78, (0.30, 0.45, 0.16)), [tent(0.32, 0.86, 0.07, (0.92, 0.48, 0.10)), tent(0.42, 0.85, 0.05, (0.95, 0.80, 0.15))]),
    ("rupin-lake", 1200, 800, 37, (0.20, 0.42, 0.70), (0.78, 0.86, 0.90), None,
     [(0.24, 0.12, (0.58, 0.56, 0.56), 0.36, 0.5), (0.38, 0.08, (0.34, 0.38, 0.36), None, 0.5)],
     (0.92, (0.36, 0.40, 0.22)), [lake(0.52, 0.92)]),
    ("brahmatal-dusk", 1200, 800, 51, (0.16, 0.14, 0.32), (0.95, 0.52, 0.36), (0.30, 0.46, 0.03, (1.0, 0.62, 0.32)),
     [(0.40, 0.08, (0.36, 0.26, 0.36), 0.45, 0.3), (0.52, 0.07, (0.20, 0.16, 0.22), None, 0.4), (0.66, 0.05, (0.10, 0.10, 0.12), None, 0.4)],
     (0.86, (0.08, 0.08, 0.08)), []),
    ("kang-yatse-snow", 1000, 1250, 67, (0.10, 0.28, 0.62), (0.62, 0.76, 0.90), (0.75, 0.10, 0.022, (1.0, 1.0, 0.98)),
     [(0.26, 0.10, (0.46, 0.42, 0.40), 0.48, 0.6), (0.44, 0.07, (0.60, 0.58, 0.58), 0.62, 0.5)],
     (0.74, (0.86, 0.88, 0.92)), [flags(0.15, 0.70, 0.85, 0.66, 18)]),
]
os.makedirs(OUT, exist_ok=True)
for name, W, H, seed, st, sb, sun, ridges, ground, extras in photos:
    img = scene(W, H, seed, st, sb, sun, ridges, ground, extras)
    im = Image.fromarray((img * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
    im.save(f"{OUT}/{name}.jpg", quality=86, optimize=True, progressive=True)
    th = im.copy(); th.thumbnail((360, 360)); th.save(f"{OUT}/{name}-thumb.jpg", quality=82)
    print(name, W, H)
