"""Makes the "glass plates": negatives of the real sky around each star, the way astronomers photographed it before film.

    python3 scripts/make-plates.py path/to/hygdata_v41.csv
    node scripts/make-pictures.mjs --encode

Dark dots are stars from the HYG catalogue, at their real positions and brightness.
"""

import csv
import math
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

FIELDS = {  # name: right ascension, declination, width in degrees
    "sirius": (101.287, -16.716, 26),
    "luhman": (162.329, -53.319, 24),
    "barnard": (269.452, 4.693, 20),
    "centauri": (219.902, -60.834, 26),
    "oort": (83.0, 22.0, 34),
    "orion": (84.0, -1.0, 34),
    "geminga": (98.476, 17.77, 26),
    "cygnus": (299.59, 35.2, 26),
}
S = 1.6  # everything below is measured on a plate 1600 wide, then drawn this much larger
W, H = int(1600 * S), int(1000 * S)

rows = [r for r in csv.DictReader(open(sys.argv[1])) if r["id"] != "0"]
RA = np.radians([float(r["ra"]) * 15 for r in rows])
DEC = np.radians([float(r["dec"]) for r in rows])
MAG = np.array([float(r["mag"]) for r in rows])
rng = np.random.default_rng(1950)

for name, (ra, dec, width) in FIELDS.items():
    a, d = math.radians(ra), math.radians(dec)
    # Gnomonic projection, the one a flat plate at the end of a telescope really gives. East is to the left.
    c = math.sin(d) * np.sin(DEC) + math.cos(d) * np.cos(DEC) * np.cos(RA - a)
    x = np.cos(DEC) * np.sin(RA - a) / c
    y = (math.cos(d) * np.sin(DEC) - math.sin(d) * np.cos(DEC) * np.cos(RA - a)) / c
    k = W / (2 * math.tan(math.radians(width / 2)))
    px, py = W / 2 - x * k, H / 2 - y * k
    keep = (c > 0) & (px > -60 * S) & (px < W + 60 * S) & (py > -60 * S) & (py < H + 60 * S)
    ink = np.zeros((H, W), np.float32)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    order = np.argsort(MAG[keep])[::-1]
    for sx, sy, m in zip(px[keep][order], py[keep][order], MAG[keep][order]):
        r = max(0.62, 1.05 * (9.4 - m) ** 1.16 * 0.62) if m < 9.3 else 0.62
        r *= S
        R = int(r * 5 + 6 * S)
        x0, x1, y0, y1 = max(0, int(sx) - R), min(W, int(sx) + R), max(0, int(sy) - R), min(H, int(sy) + R)
        if x0 >= x1 or y0 >= y1:
            continue
        q = np.hypot(xx[y0:y1, x0:x1] - sx, yy[y0:y1, x0:x1] - sy)
        dot = 1 / (1 + np.exp((q - r) * 2.4))
        halo = 0.20 * np.exp(-((q / (r * 2.2 + S)) ** 2)) if m < 5 else 0
        ink[y0:y1, x0:x1] = np.maximum(ink[y0:y1, x0:x1], np.clip(dot + halo, 0, 1) * min(1, 0.30 + (9.8 - m) * 0.16))
    # The emulsion was never even: slow stains, and darker edges where the plate holder let light in.
    stain = gaussian_filter(rng.normal(size=(125, 200)), 9)
    stain = np.asarray(Image.fromarray(stain / np.abs(stain).max()).resize((W, H), Image.BICUBIC))
    edge = np.minimum(np.minimum(xx, W - xx) / W, np.minimum(yy, H - yy) / W)
    base = 0.815 + 0.022 * stain - 0.10 * np.exp(-edge * 26)
    v = base * (1 - ink) + 0.055 * ink
    rgb = np.stack([v * 0.985, v * 1.0, v * 0.998], -1)
    Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).save(f".masters/plate-{name}.png")
    print(name, int(keep.sum()), "stars")
