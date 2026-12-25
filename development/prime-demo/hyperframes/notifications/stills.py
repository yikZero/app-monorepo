# Makes the stills index.html shows out of the raw captures (README.md):
#   stills.py <captures dir>   writes assets/{aod,lit,clock}.png
# - The date: simctl's fixed clock drops the year and takes the weekday of
#   2000, so "Tue Jan 12" (2027) cannot be captured. It is set from the
#   system's own glyphs in two captures, "Tue Jan 11" and "Wed Jan 12".
# - The clock comes off the lit screen as a layer of its own, so it can move.
import os
import sys

import numpy as np
from PIL import Image

RAW = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")


def load(name):
    return np.asarray(Image.open(os.path.join(RAW, name)).convert("RGB")).astype(float)


def background(image, y0, y1):
    """The wallpaper behind rows y0..y1: it only changes from row to row."""
    row = np.median(image[y0:y1, 30:110], axis=1)
    return np.repeat(row[:, None, :], image.shape[1], axis=1)


def set_date(wed, tue, rows, start, one, two, shift):
    """`Tue Jan 1` from one capture, `2` from the other (x ranges, 3x px)."""
    y0, y1 = rows
    out = wed.copy()
    out[y0:y1, 380:800] = background(wed, y0, y1)[:, 380:800]
    for src, (x0, x1), dx in ((tue, (start, one), shift[0]), (wed, two, shift[1])):
        out[y0:y1, x0 + dx : x1 + dx] = src[y0:y1, x0:x1]
    return out


def save(name, image):
    mode = "RGBA" if image.shape[2] == 4 else "RGB"
    Image.fromarray(image.round().clip(0, 255).astype("uint8"), mode).save(
        os.path.join(OUT, name)
    )


aod = set_date(
    load("aod-wed.png"), load("aod-tue.png"), (275, 340), 438, 706, (717, 757), (-3, -12)
)
save("aod.png", aod)

lit = set_date(
    load("lit-wed.png"), load("lit-tue.png"), (245, 310), 434, 709, (721, 762), (-4, -13)
)
y0, y1 = 235, 625
clean = lit.copy()
clean[y0:y1, 110:1070] = background(lit, y0, y1)[:, 110:1070]
save("lit.png", clean)
difference = np.abs(lit - clean).max(2)
alpha = np.clip((difference - 1) / 6, 0, 1) * 255
save("clock.png", np.dstack([lit, alpha]))

over = clean + (lit - clean) * (alpha.round() / 255)[..., None]
print("clock over lit vs the capture, max difference:", np.abs(over - lit).max().round(1))
