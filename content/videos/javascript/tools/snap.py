"""Snap pixel.py's raw art to a true pixel grid: every bg_<name>.png becomes the episode's art/<name>.png at 1056x594,
and each sheet in SHEETS is cut into its poses in content/videos/javascript/art/, shared by every episode. The stage
counts in 480x270 art pixels and the art has K = 2 pixels for each, as in Token's Eleven, so close-ups stay sharp.

  python3 content/videos/javascript/tools/snap.py javascript-rent-book

Add a new sheet to SHEETS (its poses, and how tall the tallest is) first, and run act.py after it."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, label

HOME = Path(__file__).resolve().parents[1]
RAW, EP, ART, K = HOME / sys.argv[1] / "out/pixel_raw", HOME / sys.argv[1] / "art", HOME / "art", 2
EP.mkdir(exist_ok=True); ART.mkdir(exist_ok=True)
SHEETS = {"sheet_clive": (["clive_fold", "clive_book", "clive_hair"], 188),
          "sheet_jazz": (["jazz_slouch", "jazz_shrug", "jazz_guitar"], 166),
          "sheet_jazz_bag": (["jazz_bag", "jazz_mug", "jazz_joy"], 134),
          # Point of view: whoever we're looking at, and the hands of whoever is looking.
          "sheet_clive_pov": (["clive_weary", "clive_suspect", "clive_horror"], 226),
          "sheet_jazz_pov": (["jazz_smile", "jazz_vacant", "jazz_guilty"], 214),
          "sheet_jazz_toast": (["jazz_toast", "jazz_offer", "jazz_crust"], 214),
          "sheet_clive_fridge": (["clive_cheese", "clive_sniff", "clive_label"], 188),
          "sheet_jazz_fridge": (["jazz_haul", "jazz_tub", "jazz_innocent"], 166),
          "hands_clive_cheese": (["hands_clive_cheese"], 210), "hands_jazz_tub": (["hands_jazz_tub"], 205),
          "sheet_clive_key": (["clive_key", "clive_rota", "clive_hanger"], 188),
          "sheet_jazz_key": (["jazz_rota", "jazz_key", "jazz_shifty"], 166),
          "sheet_jazz_dressed": (["jazz_dressed", "jazz_stroke", "jazz_caught"], 166),
          "sheet_jazz_borrowed": (["jazz_proud", "jazz_sheepish", "jazz_bliss"], 214),
          "hands_jazz_rota": (["hands_jazz_rota"], 225), "hands_clive_key": (["hands_clive_key"], 215),
          "sheet_clive_wait": (["clive_wait", "clive_queue", "clive_apron"], 188),
          "sheet_jazz_late": (["jazz_dryer", "jazz_gloves", "jazz_paper"], 166),
          "sheet_jazz_plates": (["jazz_plates", "jazz_promise", "jazz_asleep"], 214),
          "hands_clive_phone": (["hands_clive_phone"], 235),
          "sheet_clive_laptop": (["clive_laptop", "clive_hide", "clive_moved"], 188),
          "sheet_jazz_laptop": (["jazz_laptop", "jazz_cushion", "jazz_money"], 166),
          "sheet_jazz_cash": (["jazz_cash", "jazz_cagey", "jazz_hush"], 214),
          "hands_clive_laptop": (["hands_clive_laptop"], 250),
          "hands_clive": (["hands_clive"], 230), "hands_jazz": (["hands_jazz"], 190)}

def quant(im, n): return im.quantize(colors=n, method=Image.Quantize.MEDIANCUT, kmeans=3, dither=Image.Dither.NONE).convert("RGB")

for raw in sorted(RAW.glob("bg_*.png")):
    quant(Image.open(raw).convert("RGB").resize((528 * K, 297 * K), Image.LANCZOS), 128).save(EP / f"{raw.stem[3:]}.png", optimize=True)

for sheet, (names, height) in SHEETS.items():
    if not (RAW / f"{sheet}.png").exists(): continue
    im = Image.open(RAW / f"{sheet}.png").convert("RGBA")
    a = np.array(im)[:, :, 3] > 40
    # The poses are the biggest separate shapes, left to right; loose bits belong to the nearest one.
    parts, n = label(a)
    size = np.bincount(parts.ravel())[1:]
    if len(names) == 1: owner = np.where(a, 0, -1)
    else:
        big = sorted(np.argsort(size)[-len(names):] + 1, key=lambda p: np.nonzero(parts == p)[1].mean())
        assert size[big[0] - 1] > 5000, (sheet, "poses run into each other")
        owner = np.where(a, np.argmin([distance_transform_edt(parts != p) for p in big], axis=0), -1)
    boxes = []
    for i in range(len(names)):
        ys, xs = np.nonzero(owner == i)
        boxes.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    k = height * K / max(b[3] - b[1] for b in boxes)  # one scale for the sheet, so poses line up
    for i, (name, box) in enumerate(zip(names, boxes)):
        mine = np.array(im); mine[owner != i] = 0
        crop = Image.fromarray(mine, "RGBA").crop(box)
        small = crop.resize((round(crop.width * k / K) * K, round(crop.height * k / K) * K), Image.LANCZOS)
        px, alpha = np.array(small.convert("RGB")), np.array(small)[:, :, 3] > 110
        px[alpha] = np.array(quant(Image.fromarray(px[alpha][None]), 96))[0]  # colours picked from the character only
        Image.fromarray(np.dstack([px, alpha.astype("uint8") * 255]), "RGBA").save(ART / f"{name}.png", optimize=True)
        print(name, small.size)

# The offered toast hangs below the bottom of the portrait; cut it level, so it meets the bottom of the screen.
if (RAW / "sheet_jazz_toast.png").exists():
    offer = Image.open(ART / "jazz_offer.png")
    offer.crop((0, 0, offer.width, 406)).save(ART / "jazz_offer.png", optimize=True)
