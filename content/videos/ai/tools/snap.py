"""Snap pixel.py's raw art to a true pixel grid: every bg_<name>.png becomes the episode's art/<name>.png
at 1056x594 (128 colours, no dither), and each sheet in SHEETS is cut into its pose sprites in
content/videos/ai/art/ (shared by every episode; Fingers stands 172 px tall, Max sits at 154 with his chair).

The stage counts in 480x270 art pixels, but the art is drawn at K = 2 pixels for each of those: at 1 the close-ups were
made of 6-pixel blocks and Max's gold cravat was gone (Rob, 21 December 2026: "it gets all pixelated").

  python3 content/videos/ai/tools/snap.py ai-first-tool-call

Add a new character's sheet to SHEETS (sheet name, the pose names, height) before running it."""
from pathlib import Path
from PIL import Image
import numpy as np
import sys
REPO = Path(__file__).resolve().parents[1]
SLUG = sys.argv[1]
RAW = REPO / SLUG / "out/pixel_raw"
EP = REPO / SLUG / "art"; EP.mkdir(exist_ok=True)
SPR = REPO / "art"; SPR.mkdir(exist_ok=True)

K = 2

def quant(im, colors):
    return im.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, kmeans=3, dither=Image.Dither.NONE).convert("RGB")

for raw in sorted(RAW.glob("bg_*.png")):
    out = raw.stem[3:]
    im = Image.open(raw).convert("RGB").resize((528 * K, 297 * K), Image.LANCZOS)
    quant(im, 128).save(EP / f"{out}.png", optimize=True)

SHEETS = {"sheet_max": (["max_explain", "max_baffled", "max_smooth"], 154),
          "sheet_fingers": (["fingers_fold", "fingers_explain", "fingers_radio"], 172),
          "sheet_penny": (["penny_type", "penny_look", "penny_stamp"], 138),
          "sheet_fingers_walk": (["fingers_walk0", "fingers_walk1", "fingers_walk2", "fingers_walk3"], 172),
          "sheet_fingers_wave": (["fingers_wave0", "fingers_wave1", "fingers_shrug"], 172),
          "sheet_duarte": (["duarte_book", "duarte_refuse", "duarte_bow"], 184),
          # Heights for each pose where they differ: tired is bent over, and the last one only lends its pigeon (below).
          "sheet_fingers_errand": (["fingers_carry", "fingers_tired", "fingers_pigeon"], (168, 139, 190)),
          "sheet_max_orders": (["max_point", "max_form"], 154),
          "sheet_graca": (["graca_hush", "graca_point", "graca_offer"], 128),
          "sheet_fingers_plans": (["fingers_plans", "fingers_scissors", "fingers_reading"], 172),
          "sheet_fingers_waiter": (["fingers_waiter", "fingers_flambe", "fingers_folder"], 172),
          "sheet_max_papers": (["max_read", "max_note", "max_triumph"], (154, 154, 162)),
          "sheet_fingers_bell": (["fingers_bell", "fingers_receipt"], 172),
          "sheet_duarte_bell": (["duarte_bell", "duarte_receipt"], 184),
          "sheet_fingers_suitcase": (["fingers_both", "fingers_suitcase", "fingers_open"], 172),
          "sheet_duarte_phone": (["duarte_phone", "duarte_lookup"], 184)}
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
    assert len(runs) == len(names), (sheet, runs)
    # One scale for all three poses, from the tallest, so they line up when a shot switches pose.
    boxes = []
    for x0, x1 in runs:
        rows = np.where(a[:, x0:x1].any(axis=1))[0]
        boxes.append((x0, rows[0], x1, rows[-1] + 1))
    for i, (nm, (x0, y0, x1, y1)) in enumerate(zip(names, boxes)):
        k = height[i] / (y1 - y0) if isinstance(height, tuple) else height / max(b[3] - b[1] for b in boxes)
        crop = im.crop((x0, y0, x1, y1))
        w, h = max(1, round(crop.width * k)), max(1, round(crop.height * k))
        small = crop.resize((w * K, h * K), Image.LANCZOS)
        # Colours are picked from the character only, so what's behind them doesn't use any up.
        solid = np.array(small)[:, :, 3] > 110
        px = np.array(small.convert("RGB"))
        pal = quant(Image.fromarray(px[solid][None]), 96)
        px[solid] = np.array(pal)[0]
        rgb = Image.fromarray(px)
        alpha = small.getchannel("A").point(lambda v: 255 if v > 110 else 0)
        rgb.putalpha(alpha)
        rgb.save(SPR / f"{nm}.png", optimize=True)
        print(nm, rgb.size)

# The drawn Fingers with a pigeon came out with a bigger head, so her pigeon is put on the pose we have: PIGEON is the
# bird's part of that picture, and its feet go on top of her hair.
if (RAW / "sheet_fingers_errand.png").exists():
    drawn, fold = Image.open(SPR / "fingers_pigeon.png"), Image.open(SPR / "fingers_fold.png")
    PIGEON = (0, 0, 128, 42)
    bird = drawn.crop(PIGEON); bird = bird.crop(bird.getbbox())
    up = 19 * K
    out = Image.new("RGBA", (fold.width, fold.height + up))
    out.alpha_composite(fold, (0, up))
    out.alpha_composite(bird, (56 - bird.width // 2, up + 6 - bird.height))
    out.save(SPR / "fingers_pigeon.png", optimize=True)
    print("fingers_pigeon", out.size)
