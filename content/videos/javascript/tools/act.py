#!/usr/bin/env python3
"""Turn the poses in content/videos/javascript/art/ into layers the stage can act with. Run after snap.py:

  python3 content/videos/javascript/tools/act.py

For each pose in RIG it writes art/act/<pose>_b<k>.png (the body, k = 1 with a breath in) and <pose>_m<mouth>e<shut>.png
(the head: mouth 0 closed, 1 half open, 2 open), and rig.json, which says how big each is and where it stands. Mouths and
eyelids are painted over the sprite, so nobody's face drifts. Numbers are the sprite's own pixels: `mouth` is the box round
the drawn mouth, `eyes` the box round each eye, `neck` the row the head ends at (`cols` its sides), `belt` the row breathing
stops at."""
import json
from pathlib import Path
import numpy as np
from PIL import Image

ART = Path(__file__).resolve().parents[1] / "art"
OUT, K = ART / "act", 2
RIG = {
    "clive_fold": dict(mouth=(35, 62, 47, 68), eyes=[(29, 36, 42, 47), (47, 36, 54, 47)], neck=86, belt=180),
    "clive_book": dict(mouth=(56, 66, 68, 72), eyes=[(58, 38, 70, 51), (74, 39, 81, 51)], neck=88, belt=188),
    "clive_hair": dict(mouth=(71, 70, 82, 76), eyes=[(68, 39, 80, 55), (84, 40, 91, 53)]),
    "jazz_slouch": dict(mouth=(61, 63, 88, 72), eyes=[(56, 47, 71, 60), (81, 48, 90, 58)], neck=84, belt=196),
    "jazz_shrug": dict(mouth=(96, 63, 123, 73), eyes=[(86, 47, 101, 61), (106, 42, 120, 53)], neck=80, cols=(40, 150), belt=196),
    "jazz_guitar": dict(mouth=(83, 56, 108, 64), eyes=[(76, 43, 91, 56), (98, 41, 108, 50)], neck=78, cols=(20, 134)),
    "jazz_bag": dict(mouth=(81, 53, 104, 61), eyes=[(73, 41, 88, 52), (96, 38, 104, 47)]),
    "jazz_mug": dict(mouth=(79, 56, 104, 65), eyes=[(65, 43, 79, 55), (83, 37, 96, 48)]),
    "jazz_joy": dict(mouth=(86, 55, 114, 65), eyes=[(87, 41, 100, 55), (105, 36, 119, 50)]),
    "clive_cheese": dict(mouth=(38, 62, 50, 70), eyes=[(33, 36, 47, 50), (51, 35, 59, 49)]),
    "clive_sniff": dict(mouth=(36, 64, 47, 72), eyes=[(34, 37, 49, 52), (52, 37, 62, 51)]),
    "clive_label": dict(mouth=(39, 67, 52, 75), eyes=[(41, 39, 55, 54), (58, 41, 66, 55)]),
    "jazz_haul": dict(mouth=(55, 61, 81, 71), eyes=[(44, 45, 62, 60), (66, 41, 80, 54)]),
    "jazz_tub": dict(mouth=(65, 71, 84, 81), eyes=[(53, 49, 71, 65), (74, 49, 89, 64)]),
    "jazz_innocent": dict(mouth=(73, 64, 100, 75), eyes=[(66, 44, 84, 64), (85, 41, 101, 56)]),
    "clive_key": dict(mouth=(63, 63, 78, 71), eyes=[(58, 36, 72, 50), (76, 36, 86, 49)]),
    "clive_rota": dict(mouth=(61, 66, 76, 74), eyes=[(60, 39, 75, 54), (78, 40, 88, 54)]),
    "clive_hanger": dict(mouth=(40, 68, 56, 76), eyes=[(41, 41, 56, 56), (59, 42, 69, 57)]),
    "jazz_rota": dict(mouth=(65, 66, 93, 75), eyes=[(59, 47, 77, 62), (81, 47, 95, 60)]),
    "jazz_key": dict(mouth=(63, 66, 91, 76), eyes=[(53, 47, 72, 64), (74, 43, 91, 57)]),
    "jazz_shifty": dict(mouth=(70, 59, 96, 68), eyes=[(60, 42, 78, 61), (79, 37, 95, 54)]),
    "jazz_dressed": dict(mouth=(91, 64, 119, 73), eyes=[(83, 45, 104, 62), (107, 44, 122, 58)]),
    "jazz_stroke": dict(mouth=(58, 63, 85, 73), eyes=[(46, 45, 65, 63), (66, 40, 84, 56)]),
    "jazz_caught": dict(mouth=(87, 61, 114, 70), eyes=[(81, 43, 100, 58), (105, 42, 121, 56)]),
    "jazz_proud": dict(mouth=(100, 202, 223, 234), eyes=[(96, 140, 151, 193), (171, 140, 225, 193)]),
    "jazz_sheepish": dict(mouth=(129, 238, 174, 249), eyes=[(85, 156, 137, 200), (163, 150, 215, 198)]),
    "jazz_bliss": dict(mouth=(110, 220, 214, 244), eyes=[(93, 157, 147, 198), (170, 156, 223, 198)]),
    "clive_wait": dict(mouth=(60, 64, 75, 72), eyes=[(56, 37, 70, 52), (74, 37, 83, 51)]),
    "clive_queue": dict(mouth=(65, 66, 80, 74), eyes=[(63, 38, 78, 53), (82, 39, 91, 52)]),
    "clive_apron": dict(mouth=(53, 66, 67, 74), eyes=[(52, 37, 67, 53), (70, 37, 80, 52)]),
    "clive_laptop": dict(mouth=(53, 62, 67, 70), eyes=[(52, 35, 67, 51), (71, 36, 80, 50)]),
    "clive_hide": dict(mouth=(74, 65, 89, 74), eyes=[(69, 33, 84, 56), (86, 32, 95, 53)]),
    "clive_moved": dict(mouth=(39, 62, 53, 71), eyes=[(31, 34, 45, 52), (48, 32, 58, 49)]),
    "jazz_dryer": dict(mouth=(79, 62, 102, 72), eyes=[(78, 43, 92, 56), (95, 47, 111, 61)]),
    "jazz_gloves": dict(mouth=(79, 61, 106, 72), eyes=[(68, 46, 85, 61), (88, 42, 104, 56)]),
    "jazz_paper": dict(mouth=(55, 58, 83, 67), eyes=[(47, 44, 64, 59), (70, 40, 83, 53)]),
    "jazz_laptop": dict(mouth=(61, 64, 88, 83), eyes=[(53, 47, 71, 63), (75, 43, 90, 60)]),
    "jazz_cushion": dict(mouth=None, eyes=[(61, 47, 80, 66), (83, 44, 100, 60)]),
    "jazz_money": dict(mouth=(60, 63, 87, 73), eyes=[(49, 47, 66, 63), (72, 43, 84, 57)]),
    "jazz_plates": dict(mouth=(106, 200, 226, 227), eyes=[(103, 137, 156, 189), (175, 137, 228, 189)]),
    "jazz_promise": dict(mouth=(131, 229, 175, 242), eyes=[(91, 140, 143, 193), (164, 140, 216, 193)]),
    "jazz_asleep": dict(mouth=(141, 198, 206, 228), eyes=[]),
    "jazz_cash": dict(mouth=(105, 208, 229, 236), eyes=[(103, 145, 156, 198), (177, 145, 230, 198)]),
    "jazz_cagey": dict(mouth=(131, 233, 175, 245), eyes=[(90, 159, 141, 199), (164, 146, 217, 199)]),
    "jazz_hush": dict(mouth=None, eyes=[(94, 146, 147, 201), (167, 146, 218, 201)]),
    "clive_weary": dict(mouth=(106, 254, 162, 270), eyes=[(82, 144, 124, 176), (150, 143, 192, 171)]),
    "clive_suspect": dict(mouth=(106, 254, 156, 268), eyes=[(82, 146, 124, 174), (146, 131, 184, 167)]),
    "clive_horror": dict(mouth=(110, 258, 158, 272), eyes=[(84, 122, 124, 178), (143, 122, 185, 178)]),
    "jazz_smile": dict(mouth=(104, 203, 231, 234), eyes=[(104, 144, 153, 192), (180, 144, 230, 192)]),
    "jazz_vacant": dict(mouth=(132, 235, 178, 243), eyes=[(94, 152, 141, 192), (169, 148, 218, 192)]),
    "jazz_guilty": dict(mouth=(146, 227, 191, 246), eyes=[(103, 149, 156, 191), (173, 138, 221, 187)]),
    "jazz_toast": dict(mouth=(117, 203, 183, 217), eyes=[(91, 128, 141, 178), (159, 128, 209, 178)]),
    "jazz_offer": dict(mouth=(103, 190, 208, 222), eyes=[(95, 133, 146, 183), (164, 133, 215, 183)]),
    "jazz_crust": dict(mouth=(136, 212, 176, 231), eyes=[(91, 137, 141, 183), (156, 128, 205, 180)]),
}
POV = {"clive_weary", "clive_suspect", "clive_horror", "jazz_smile", "jazz_vacant", "jazz_guilty", "jazz_toast", "jazz_offer", "jazz_crust",
       "jazz_proud", "jazz_sheepish", "jazz_bliss", "jazz_plates", "jazz_promise", "jazz_asleep", "jazz_cash", "jazz_cagey", "jazz_hush"}
DARK, TEETH, TONGUE = (52, 16, 14), (246, 234, 210), (190, 66, 52)

def skin_of(a, box):
    """The commonest light skin colour round a box."""
    x0, y0, x1, y1 = box
    px = a[max(0, y0 - 6):y1 + 8, x0:x1][:, :, :3].reshape(-1, 3).astype(int)
    px = px[(px[:, 0] > 215) & (px[:, 1] > 120) & (px[:, 1] < 190) & (px[:, 2] < 140)]
    vals, n = np.unique(px, axis=0, return_counts=True)
    return vals[n.argmax()]

def mouth(a, box, much):
    if not much or box is None: return a
    a, skin, s = a.copy(), skin_of(a, box), 2 if box[3] > 200 else 1
    x0, y0, x1, y1 = box
    face = a[y0:y1, x0:x1]; face[face[:, :, 3] > 0, :3] = skin
    wide, big = x1 - x0, box[3] > 200
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 + (3 if big else 0)
    rx = min(wide * .36, 26 if big else 8) * (1 if much == 1 else .9)
    ry = {1: 5, 2: 13}[much] if big else {1: 2, 2: 4.6}[much]
    for y in range(int(cy - ry) - 2, int(cy + ry) + 3):
        for x in range(int(cx - rx) - 2, int(cx + rx) + 3):
            u, v = ((x // s) * s + s / 2 - cx) / rx, ((y // s) * s + s / 2 - cy) / ry
            if u * u + v * v > 1 or not a[y, x, 3]: continue
            c = DARK
            if u * u + v * v < .72 and much == 2: c = TEETH if v < -.42 else TONGUE if v > .4 else DARK
            a[y, x, :3] = c
    return a

def shut(a, boxes):
    a = a.copy()
    for x0, y0, x1, y1 in boxes:
        skin, big = skin_of(a, (x0, y1 - 4, x1, y1)), x1 - x0 > 25
        cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
        ys, xs = np.mgrid[y0:y1, x0:x1]
        inside = ((xs + .5 - cx) / rx) ** 2 + ((ys + .5 - cy) / ry) ** 2 <= 1.15
        a[y0:y1, x0:x1, :3][inside] = skin
        t = 4 if big else 2
        for x in range(x0 + 1, x1 - 1):  # the lid, a shallow curve
            y = int(cy + ry * .35 + (1 - ((x + .5 - cx) / rx) ** 2) * ry * .3) // (2 if big else 1) * (2 if big else 1)
            a[y:y + t // (1 if big else 2) , x, :3] = DARK
    return a

if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for old in OUT.glob("*.png"): old.unlink()
    save = lambda a, name: Image.fromarray(a, "RGBA").save(OUT / f"{name}.png", optimize=True)
    rig = {}
    for pose, r in RIG.items():
        a = np.array(Image.open(ART / f"{pose}.png").convert("RGBA"))
        h, w = a.shape[:2]
        mask = np.ones((h, w), bool)
        moves = bool(r.get("neck"))
        if moves:
            mask[:] = False
            c0, c1 = r.get("cols", (0, w)); mask[:r["neck"], c0:c1] = True
            body = a.copy(); body[mask & (np.arange(h)[:, None] < r["neck"] - 2 * K)] = 0
        else:
            # Nothing to tell the head from here (or a close-up, where the whole shot moves): only the face changes.
            body = a.copy()
            parts = [b for b in (r["mouth"], *r["eyes"]) if b]  # no mouth: it's hidden; no eyes: they're shut already
            face = [min(b[i] for b in parts) - 6 for i in (0, 1)] + [max(b[i] for b in parts) + 14 for i in (2, 3)]
            mask[:] = False; mask[max(0, face[1]):face[3], max(0, face[0]):face[2]] = True
        bodies = [body]
        if r.get("belt"):
            up = body.copy(); up[:r["belt"] - K] = body[K:r["belt"]]; bodies.append(up)
        for k, b in enumerate(bodies): save(b, f"{pose}_b{k}")
        for m in range(3):
            for e in range(2):
                f = mouth(a, r["mouth"], m)
                if e: f = shut(f, r["eyes"])
                f = f.copy(); f[~mask] = 0
                save(f, f"{pose}_m{m}e{e}")
        feet = np.flatnonzero(a[-24:, :, 3].any(0)) if pose not in POV else np.array([0, w])
        rig[pose] = {"w": w // K, "h": h // K, "left": -round((feet.min() + feet.max()) / 2 / K), "bodies": len(bodies), "head": moves, "pov": pose in POV}
    (OUT / "rig.json").write_text(json.dumps(rig, indent=1) + "\n")
    print(len(list(OUT.glob("*.png"))), "layers")
