"""Snap pixel.py's raw art to a true pixel grid: every bg_<name>.png becomes the episode's art/<name>.png
at 528x297 (72 colours, no dither), and each sheet in SHEETS is cut into three pose sprites in
content/videos/hosting/art/ (shared by every episode; humans about 170 px tall, the Meter about 110).

  python3 content/videos/hosting/tools/snap.py hosting-deploy-your-app

Add a new owner's sheet to SHEETS (sheet name, the three pose names, height) before running it."""
from pathlib import Path
from PIL import Image
import numpy as np
import sys
REPO = Path(__file__).resolve().parents[1]
SLUG = sys.argv[1]
RAW = REPO / SLUG / "out/pixel_raw"
EP = REPO / SLUG / "art"; EP.mkdir(exist_ok=True)
SPR = REPO / "art"; SPR.mkdir(exist_ok=True)

def quant(im, colors):
    return im.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")

for raw in sorted(RAW.glob("bg_*.png")):
    out = raw.stem[3:]
    im = Image.open(raw).convert("RGB").resize((528, 297), Image.LANCZOS)
    quant(im, 72).save(EP / f"{out}.png", optimize=True)

SHEETS = {"sheet_vera": (["vera_fold", "vera_point", "vera_explain"], 168),
          "sheet_theo": (["theo_nervous", "theo_panic", "theo_cheer"], 172),
          "sheet_meter": (["meter_calm", "meter_alarm", "meter_zen"], 112),
          "sheet_darlene": (["darlene_nervous", "darlene_panic", "darlene_cheer"], 166),
          "sheet_barry": (["barry_nervous", "barry_panic", "barry_cheer"], 170),
          "sheet_juno": (["juno_nervous", "juno_panic", "juno_cheer"], 164),
          "sheet_walt": (["walt_nervous", "walt_panic", "walt_cheer"], 166)}
for sheet, (names, height) in SHEETS.items():
    if not (RAW / f"{sheet}.png").exists():
        continue
    im = Image.open(RAW / f"{sheet}.png").convert("RGBA")
    a = np.array(im)[:, :, 3] > 40
    cols = a.any(axis=0)
    runs, start = [], None
    for x, on in enumerate(list(cols) + [False]):
        if on and start is None: start = x
        if not on and start is not None:
            if x - start > 40: runs.append((start, x))
            start = None
    assert len(runs) == 3, (sheet, runs)
    # One scale for all three poses, from the tallest, so they line up when a shot switches pose.
    boxes = []
    for x0, x1 in runs:
        rows = np.where(a[:, x0:x1].any(axis=1))[0]
        boxes.append((x0, rows[0], x1, rows[-1] + 1))
    k = height / max(b[3] - b[1] for b in boxes)
    for nm, (x0, y0, x1, y1) in zip(names, boxes):
        crop = im.crop((x0, y0, x1, y1))
        w, h = max(1, round(crop.width * k)), max(1, round(crop.height * k))
        small = crop.resize((w, h), Image.LANCZOS)
        rgb = quant(small.convert("RGB"), 40)
        alpha = small.getchannel("A").point(lambda v: 255 if v > 110 else 0)
        rgb.putalpha(alpha)
        rgb.save(SPR / f"{nm}.png", optimize=True)
        print(nm, rgb.size)
