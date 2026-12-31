"""Packs the HYG star catalogue into the small binary file the site loads.

    python3 scripts/build-stars.py path/to/hygdata_v41.csv path/to/constellations.lines.json

Each star is 16 bytes: x, y, z in parsecs (equatorial, J2000) as float32, then absolute magnitude and B-V colour
as int16 thousandths. Positions stay float32 because the camera really flies between them.
"""

import csv
import json
import math
import struct
import sys

LIMIT = 7.0  # apparent magnitude: a little deeper than the naked eye
NEAR_PC = 12.0  # everything this close is kept, however dim, because you fly past it

csv_path, lines_path = sys.argv[1], sys.argv[2]
rows = [r for r in csv.DictReader(open(csv_path)) if r["id"] != "0"]

# Distances from the current List of nearest stars (Gaia); HYG still carries older values for these.
NEARER = {"Gl 244A": 8.7094, "Gl 244B": 8.7094, "Gl 699": 5.9629, "Gl 559A": 4.3441, "Gl 559B": 4.3441, "Gl 551": 4.2465}
LY = 3.261563777

stars = []
for r in rows:
    mag, dist = float(r["mag"]), float(r["dist"])
    if mag > LIMIT and dist > NEAR_PC:
        continue
    x, y, z = float(r["x"]), float(r["y"]), float(r["z"])
    absmag = float(r["absmag"])
    if dist >= 100000:  # HYG writes 100000 when the parallax is unknown. Put those at a plain 1000 pc.
        k = 1000 / dist
        x, y, z, absmag = x * k, y * k, z * k, mag - 10
    if r["gl"] in NEARER:
        k = NEARER[r["gl"]] / LY / dist
        x, y, z = x * k, y * k, z * k
    ci = float(r["ci"]) if r["ci"] else 0.6
    stars.append((mag, x, y, z, absmag, ci))

# Luhman 16 is too dim for HYG. RA 10h49m18.9s, Dec -53d19m10s, 6.5102 light years.
ra, dec, d = math.radians(162.329), math.radians(-53.319), 6.5102 / LY
stars.append((99, d * math.cos(dec) * math.cos(ra), d * math.cos(dec) * math.sin(ra), d * math.sin(dec), 16.0, 2.0))

stars.sort()
with open("public/data/stars.bin", "wb") as f:
    f.write(struct.pack("<I", len(stars)))
    for _, x, y, z, a, c in stars:
        f.write(struct.pack("<fffhh", x, y, z, round(a * 1000), round(max(-0.4, min(2.5, c)) * 1000)))
print(len(stars), "stars")

# Constellation figures near the end of the trip, as RA/Dec degree pairs.
WANT = ["Ori", "CMa", "Gem", "Tau", "CMi", "Aur", "Lep", "Mon", "Eri", "Per"]
figures = {}
for feature in json.load(open(lines_path))["features"]:
    if feature["id"] in WANT:
        figures[feature["id"]] = [[[round(a, 3), round(b, 3)] for a, b in line] for line in feature["geometry"]["coordinates"]]
json.dump(figures, open("public/data/figures.json", "w"), separators=(",", ":"))
print(list(figures))
