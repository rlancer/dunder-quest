#!/usr/bin/env python3
"""Turn the pose sprites in content/videos/ai/art/ into a rig the stage can act with. Run from the repo root after
snap.py:

  python3 content/videos/ai/tools/act.py

For every pose in RIG it writes layers the size of the sprite to art/act/: <pose>_b<k>.png (the body: k is a
variant, such as a wagging finger, typing hands or a breath in), <pose>_m<mouth>e<shut>.png (the head: mouth 0
closed, 1 half open, 2 open) and <pose>_t<n>.png (Penny's paper tape, three steps). act/rig.json says what each pose
has, and how far to shift it so that feet, chair and table stay put when the pose changes.

Mouths and eyelids are drawn here, over the sprite as it is, so nobody's face drifts. A patch is
(row, first column, letters); the letters are colours (see INK) and '.' leaves a pixel alone. Every number here is in the stage's art pixels; the sprites have K = 2 pixels to
each (see snap.py), so patches are doubled with their corners rounded off."""
import json
from pathlib import Path
import numpy as np
from PIL import Image

ART = Path(__file__).resolve().parents[1] / "art"
OUT = ART / "act"
INK = {
    "max": {"s": (255, 146, 73), "d": (196, 114, 53), "k": (30, 10, 20), "m": (112, 100, 110)},
    "fingers": {"s": (192, 76, 22), "d": (120, 40, 22), "k": (40, 14, 24), "t": (240, 205, 160), "l": (146, 40, 18)},
    "duarte": {"s": (214, 130, 64), "d": (166, 90, 40), "k": (22, 12, 14)},
    "graca": {"s": (255, 158, 78), "d": (200, 96, 36), "k": (40, 14, 10)},
    "penny": {"s": (255, 148, 56), "d": (196, 104, 24), "k": (56, 18, 20)},
}
# head: rows (from, to) -> columns (from, to) that belong to the head.
RIG = {
    "max_explain": {"head": [(0, 28, 17, 50), (28, 38, 19, 42)], "fps_wag": True,
        "m0": [(30, 31, "mmmm"), (31, 31, "sdkkd"), (32, 31, "sssss"), (33, 31, "sssss"), (34, 31, "ssssd")],
        "m1": [(30, 31, "mmmm"), (31, 31, "dkkkd"), (32, 31, "sdkds"), (33, 31, "sssss"), (34, 31, "ssssd")], "m2": [],
        "shut": [(20, 29, "sss"), (21, 30, "dddds"), (22, 30, "kkkkd"), (22, 37, "ss"), (23, 38, "kk")]},
    "max_smooth": {"head": [(0, 38, 20, 51)], "m0": [], "m1": [(33, 33, "kkk"), (34, 33, "sds")],
        "m2": [(33, 32, "kkkk"), (34, 33, "kkk"), (35, 33, "dds")],
        "shut": [(22, 30, "dddd"), (23, 30, "skkkk"), (24, 39, "dkkk"), (25, 40, "s")]},
    "max_baffled": {"head": [(0, 38, 24, 54)], "m0": [(34, 46, "ssdd"), (35, 46, "sssd")], "m1": [],
        "m2": [(33, 47, "kk"), (34, 46, "kkkk"), (35, 46, "kkkk"), (36, 47, "kk")],
        "shut": [(22, 39, "sssss"), (23, 39, "sddds"), (24, 39, "kkkkk"), (25, 40, "ssss"), (21, 47, "sss"), (22, 47, "sss"), (23, 47, "kkk")]},
    "fingers_fold": {"head": [(0, 35, 5, 44)], "breath": 82, "m0": [], "m1": [(30, 31, "dkkkd"), (31, 32, "kkk"), (32, 32, "lll")],
        "m2": [(29, 32, "kkk"), (30, 31, "dtttd"), (31, 31, "dkkkd"), (32, 32, "kkk"), (33, 32, "lll")],
        "shut": [(23, 24, "ddddd"), (24, 24, "sssss"), (25, 24, "skkkks"), (21, 34, "sss"), (22, 34, "ddd"), (23, 34, "kkk")]},
    "fingers_radio": {"head": [(0, 22, 7, 44), (22, 28, 8, 44), (28, 30, 12, 44), (30, 31, 13, 44), (31, 35, 14, 40), (35, 36, 17, 30)], "breath": 82,
        "m0": [(30, 16, "sdddd"), (31, 16, "dkkkd"), (32, 16, "sllls")], "m1": [],
        "m2": [(30, 16, "dkkkd"), (31, 16, "ktttk"), (32, 16, "kkkkk"), (33, 17, "lll")],
        "shut": [(23, 21, "ddddd"), (24, 21, "sssss"), (25, 21, "kkkkk"), (24, 15, "ddd"), (25, 15, "kkk")]},
    "fingers_explain": {"head": [(0, 36, 34, 71)], "breath": 82,
        "m0": [(29, 44, "sssss"), (30, 44, "dkkkd"), (31, 44, "sllls"), (32, 45, "sss")], "m1": [],
        "m2": [(29, 44, "dkkkd"), (30, 44, "ktttk"), (31, 44, "kkkkk"), (32, 45, "lll")],
        "shut": [(22, 49, "dddddd"), (23, 50, "sssss"), (24, 50, "sssss"), (25, 50, "kkkkk"), (22, 42, "dd"), (23, 42, "ss"), (24, 42, "kk")]},
    "fingers_wave0": {"head": [(0, 35, 22, 61)], "m0": [], "m1": [(31, 51, "kkkk"), (32, 51, "lll")],
        "m2": [(30, 51, "kkkk"), (31, 51, "kttk"), (32, 51, "kkkk"), (33, 51, "lll")],
        "shut": [(24, 44, "ddddds"), (25, 44, "ssssss"), (26, 45, "kkkkk"), (23, 54, "ddd"), (24, 54, "kkk")]},
    "fingers_wave1": {"head": [(0, 36, 24, 64)], "m0": [], "m1": [(32, 54, "kkkk"), (33, 54, "lll")],
        "m2": [(31, 54, "kkkk"), (32, 54, "kttk"), (33, 54, "kkkk"), (34, 54, "lll")],
        "shut": [(25, 47, "dddddd"), (26, 48, "kkkkk"), (23, 57, "dd"), (24, 57, "kk")]},
    "fingers_shrug": {"head": [(0, 37, 20, 65)], "breath": 82,
        "m0": [(32, 39, "ssssss"), (33, 39, "dkkkkd"), (34, 40, "llll")], "m1": [],
        "m2": [(32, 39, "dkkkkd"), (33, 39, "kttttk"), (34, 39, "kkkkkk"), (35, 40, "llll")],
        "shut": [(25, 34, "dddd"), (26, 34, "ssss"), (27, 34, "kkkk"), (24, 43, "ddddd"), (25, 43, "sssss"), (26, 43, "kkkkk")]},
    "fingers_carry": {"head": [(0, 27, 6, 46), (27, 36, 6, 43)], "breath": 78, "m0": [], "m1": [(31, 32, "kkkk"), (32, 32, "llll")],
        "m2": [(30, 32, "kkkk"), (31, 32, "kttk"), (32, 32, "kkkk"), (33, 33, "ll")],
        "shut": [(23, 24, "ddddd"), (24, 23, "ssssss"), (25, 23, "sssssss"), (26, 24, "kkkkk"), (27, 25, "ssss"),
                 (22, 35, "sss"), (23, 34, "ssss"), (24, 34, "kkkk"), (25, 35, "ss")]},
    "fingers_tired": {"head": [(0, 30, 0, 38), (30, 34, 9, 25)], "breath": 60, "m0": [(31, 14, "ssss"), (32, 14, "kkkk"), (33, 14, "llll")], "m1": [],
        "m2": [(30, 14, "dkkd"), (31, 14, "kttk"), (32, 14, "kkkk"), (33, 14, "kllk")],
        "shut": [(23, 9, "ddddd"), (24, 9, "sssss"), (25, 9, "kkkkk"), (26, 10, "sss"),
                 (22, 19, "dddd"), (23, 18, "ssssss"), (24, 18, "ssssss"), (25, 18, "kkkkkk"), (26, 18, "ssss")]},
    "max_point": {"head": [(0, 32, 44, 76), (32, 38, 52, 66)],
        "m0": [(31, 59, "dk"), (32, 60, "dkkkkd"), (33, 60, "ssssss"), (34, 61, "ssss")], "m1": [],
        "m2": [(33, 61, "kkkkk"), (34, 61, "kkkk"), (35, 62, "kk")],
        "shut": [(21, 58, "dddd"), (22, 57, "ssssss"), (23, 58, "kkkkk"), (24, 58, "ssss"), (22, 66, "sss"), (23, 66, "kkk"), (24, 66, "ss")]},
    "max_form": {"head": [(0, 32, 18, 48), (32, 38, 26, 42)], "m0": [], "m1": [(34, 34, "kkkk"), (35, 34, "dddd")],
        "m2": [(34, 34, "kkkk"), (35, 34, "kkkk"), (36, 35, "dd")],
        "shut": [(y, x, "skkkkks" if y == 24 else "sssssss") for y in range(20, 27) for x in (29, 36)]},
    "duarte_book": {"head": [(0, 29, 22, 46), (29, 32, 29, 40)], "breath": 72, "m0": [], "m1": [(22, 39, "kkk"), (23, 39, "ddd")],
        "m2": [(21, 39, "kkkk"), (22, 39, "kkkk"), (23, 40, "dd")],
        "shut": [(13, 32, "sssss"), (14, 32, "kkkkk"), (15, 32, "ssss"), (13, 40, "kkk"), (14, 40, "ss")]},
    "duarte_refuse": {"head": [(0, 25, 10, 34), (25, 29, 13, 34), (29, 32, 18, 28)], "breath": 72, "m0": [], "m1": [(23, 27, "kkk"), (24, 27, "ddd")],
        "m2": [(22, 27, "kkkk"), (23, 27, "kkkk"), (24, 28, "dd")]},
    "duarte_bow": {"head": [(0, 29, 12, 38), (29, 32, 20, 31)], "breath": 72, "m0": [], "m1": [(22, 31, "kkk"), (23, 31, "ddd")],
        "m2": [(22, 30, "kkkk"), (23, 31, "kkk"), (24, 31, "dd")],
        "shut": [(13, 23, "ssssss"), (14, 24, "kkkkk"), (15, 24, "sss"), (12, 32, "sss"), (13, 32, "kkk"), (14, 32, "ss")]},
    # Episodes 3 to 5.
    "graca_hush": {"head": [(0, 50, 0, 55)], "m0": [], "m1": [], "m2": []},
    "graca_point": {"head": [(0, 43, 0, 50), (43, 46, 0, 46), (46, 50, 19, 41)], "m0": [], "m1": [(44, 34, "kkkk"), (45, 35, "dd")],
        "m2": [(43, 34, "kkkkk"), (44, 34, "kkkkk"), (45, 35, "kkk")],
        "shut": [(y, 23, "k" * 10 if y == 38 else "s" * 10) for y in range(33, 42)] + [(y, 38, "k" * 5 if y == 36 else "s" * 5) for y in range(32, 39)]},
    "graca_offer": {"head": [(0, 43, 0, 50), (43, 46, 8, 44), (46, 50, 16, 38)], "m0": [], "m1": [(44, 31, "kkkk"), (45, 32, "dd")],
        "m2": [(43, 31, "kkkkk"), (44, 31, "kkkkk"), (45, 32, "kkk")],
        "shut": [(y, 20, "k" * 9 if y == 38 else "s" * 9) for y in range(34, 42)] + [(y, 35, "k" * 5 if y == 36 else "s" * 5) for y in range(32, 39)]},
    "fingers_plans": {"head": [(0, 16, 7, 44), (16, 24, 7, 41), (24, 35, 7, 38)], "breath": 82, "m0": [], "m1": [(29, 30, "kkkk"), (30, 30, "llll")],
        "m2": [(28, 30, "kkkk"), (29, 29, "dkttkd"), (30, 30, "kkkk"), (31, 31, "ll")],
        "shut": [(22, 23, "dddd"), (23, 22, "sssssss"), (24, 23, "kkkkkk"), (25, 24, "sssss"), (20, 34, "sss"), (21, 33, "ssss"), (22, 33, "kkkk"), (23, 34, "sss")]},
    "fingers_scissors": {"head": [(0, 35, 20, 60)], "breath": 82, "m0": [], "m1": [(30, 32, "kkkk"), (31, 32, "llll")],
        "m2": [(29, 32, "kkkk"), (30, 31, "dkttkd"), (31, 32, "kkkk"), (32, 33, "ll")],
        "shut": [(21, 28, "ddd"), (22, 28, "ssss"), (23, 28, "kkkkk"), (24, 29, "sss"), (22, 37, "dddd"), (23, 36, "ssssss"), (24, 36, "kkkkkk"), (25, 37, "sssss")]},
    "fingers_reading": {"head": [(0, 36, 17, 60)], "breath": 82, "m0": [], "m1": [(32, 35, "kkkk"), (33, 35, "llll")],
        "m2": [(31, 35, "kkkk"), (32, 34, "dkttkd"), (33, 35, "kkkk"), (34, 36, "ll")],
        "shut": [(24, 30, "dddd"), (25, 30, "sssss"), (26, 30, "kkkkk"), (27, 31, "ssss"), (23, 40, "dddd"), (24, 39, "ssssss"), (25, 39, "kkkkkk"), (26, 39, "sssss")]},
    "fingers_waiter": {"head": [(0, 30, 8, 43), (30, 35, 8, 38)], "breath": 82, "m0": [], "m1": [(29, 32, "kkkk"), (30, 32, "llll")],
        "m2": [(28, 32, "kkkk"), (29, 31, "dkttkd"), (30, 32, "kkkk"), (31, 33, "ll")],
        "shut": [(22, 24, "ddddd"), (23, 23, "ssssss"), (24, 23, "kkkkkk"), (25, 25, "ssss"), (20, 34, "sss"), (21, 33, "ssss"), (22, 33, "kkkk"), (23, 34, "ss")]},
    "fingers_folder": {"head": [(0, 36, 1, 45)], "breath": 82, "m0": [(32, 20, "dkkd"), (33, 20, "ssss"), (34, 20, "ssss")], "m1": [],
        "m2": [(31, 20, "kkkk"), (32, 19, "dkttkd"), (33, 20, "kkkk"), (34, 20, "llll")],
        "shut": [(24, 14, "dddd"), (25, 14, "sssss"), (26, 14, "kkkkk"), (27, 15, "sss"), (28, 15, "sss"), (24, 24, "dddd"), (25, 23, "ssssss"), (26, 23, "kkkkkk"), (27, 23, "ssss")]},
    "max_read": {"head": [(0, 30, 20, 54), (30, 37, 26, 43)], "m0": [], "m1": [(33, 34, "kkkk")], "m2": [(33, 34, "kkkk"), (34, 34, "kkkk"), (35, 35, "dd")],
        "shut": [(21, 32, "dddd"), (22, 32, "sssss"), (23, 32, "kkkkk"), (24, 33, "ssss"), (23, 40, "sss"), (24, 40, "kkk"), (25, 40, "ss")]},
    "max_note": {"head": [(0, 32, 14, 46), (32, 37, 27, 43)], "m0": [], "m1": [(32, 36, "kkkk"), (33, 36, "dddd")],
        "m2": [(31, 36, "kkkk"), (32, 36, "kkkk"), (33, 37, "kk")],
        "shut": [(21, 30, "sssss"), (22, 30, "sssss"), (23, 30, "kkkkk"), (24, 31, "ssss"), (20, 37, "sss"), (21, 37, "kkk"), (22, 38, "ss")]},
    "max_triumph": {"head": [(0, 33, 23, 53), (33, 39, 29, 54), (39, 45, 37, 51)], "m0": [], "m1": [(39, 44, "kkkk"), (40, 44, "dddd")],
        "m2": [(38, 44, "kkkk"), (39, 44, "kkkk"), (40, 45, "kk")],
        "shut": [(27, 38, "ssss"), (28, 38, "ssss"), (29, 37, "kkkkk"), (30, 38, "ssss"), (31, 38, "sss"), (27, 46, "sss"), (28, 46, "kkk"), (29, 46, "ss")]},
    "fingers_bell": {"head": [(0, 29, 14, 52), (29, 36, 14, 50)], "breath": 82, "m0": [], "m1": [(30, 36, "kkkk"), (31, 36, "llll")],
        "m2": [(29, 36, "kkkk"), (30, 35, "dkttkd"), (31, 36, "kkkk"), (32, 37, "ll")],
        "shut": [(23, 30, "ddddd"), (24, 29, "ssssss"), (25, 30, "kkkkk"), (26, 31, "ssss"), (21, 41, "sss"), (22, 40, "ssss"), (23, 40, "kkkk"), (24, 41, "ss")]},
    "fingers_receipt": {"head": [(0, 37, 25, 68)], "breath": 82, "m0": [], "m1": [(33, 43, "kkkk"), (34, 43, "llll")],
        "m2": [(32, 43, "kkkk"), (33, 42, "dkttkd"), (34, 43, "kkkk"), (35, 44, "ll")],
        "shut": [(24, 38, "dddd"), (25, 38, "ssss"), (26, 38, "kkkkk"), (27, 39, "sss"), (24, 48, "dddd"), (25, 47, "ssssss"), (26, 47, "kkkkkk"), (27, 47, "ssss")]},
    "duarte_bell": {"head": [(0, 28, 10, 37), (28, 31, 20, 30)], "breath": 72, "m0": [], "m1": [(22, 30, "kkk"), (23, 30, "ddd")],
        "m2": [(21, 30, "kkk"), (22, 29, "kkkk"), (23, 30, "dd")]},
    "duarte_receipt": {"head": [(0, 28, 10, 37), (28, 31, 20, 30)], "breath": 72, "m0": [], "m1": [(22, 29, "kkk"), (23, 29, "ddd")],
        "m2": [(21, 29, "kkk"), (22, 29, "kkkk"), (23, 30, "dd")],
        "shut": [(13, 22, "sssss"), (14, 22, "kkkkk"), (15, 22, "sss"), (12, 29, "sss"), (13, 29, "kkk")]},
    "fingers_flambe": {"head": [(0, 34, 54, 94)], "breath": 82, "m0": [(29, 64, "ssss"), (30, 64, "dkkd")], "m1": [],
        "m2": [(29, 64, "kkkk"), (30, 64, "kttk"), (31, 64, "kkkk")],
        "shut": [(y, 61, "kkkkk" if y == 23 else "sssss") for y in range(20, 26)] + [(y, 69, "kkkkkk" if y == 25 else "ssssss") for y in range(21, 28)]},
    # Episode 6.
    "fingers_both": {"head": [(0, 30, 18, 60), (30, 36, 21, 57)], "breath": 82, "m0": [], "m1": [(31, 44, "kkkk"), (32, 44, "llll")],
        "m2": [(30, 44, "kkkk"), (31, 43, "dkttkd"), (32, 44, "kkkk"), (33, 45, "ll")],
        "shut": [(23, 36, "dddddd"), (24, 35, "ssssssss"), (25, 35, "ssssssss"), (26, 36, "kkkkkk"), (27, 38, "ssss"), (22, 46, "ssss"), (23, 46, "ssss"), (24, 46, "kkkk"), (25, 47, "sss")]},
    "fingers_suitcase": {"head": [(0, 37, 21, 63)], "breath": 82, "m0": [], "m1": [(31, 35, "kkkkk"), (32, 35, "kkkkk"), (33, 36, "lll")],
        "m2": [(31, 35, "kkkkk"), (32, 35, "ktttk"), (33, 35, "kkkkk"), (34, 36, "lll")],
        "shut": [(23, 32, "ddd"), (24, 31, "sssss"), (25, 31, "kkkkk"), (26, 32, "ssss"), (23, 40, "ddddd"), (24, 40, "ssssss"), (25, 40, "kkkkkk"), (26, 40, "sssss")]},
    "fingers_open": {"head": [(0, 38, 8, 50)], "breath": 100, "m0": [(33, 26, "ssss"), (34, 25, "dkkkkd"), (35, 26, "llll")], "m1": [],
        "m2": [(33, 25, "dkkkkd"), (34, 25, "kttttk"), (35, 25, "kkkkkk"), (36, 26, "llll")],
        "shut": [(25, 21, "dddd"), (26, 20, "sssss"), (27, 20, "kkkkk"), (28, 20, "sssss"), (29, 21, "ssss"), (24, 31, "dddd"), (25, 30, "sssss"), (26, 29, "kkkkkk"), (27, 29, "ssssss"), (28, 30, "ssss")]},
    "duarte_phone": {"head": [(0, 13, 15, 37), (13, 20, 20, 37), (20, 27, 22, 36)], "breath": 80, "m0": [], "m1": [(22, 30, "kkk"), (23, 30, "ddd")],
        "m2": [(21, 30, "kkk"), (22, 29, "kkkk"), (23, 30, "dd")],
        "shut": [(12, 23, "sssss"), (13, 23, "sssss"), (14, 23, "kkkkk"), (15, 24, "sss"), (12, 31, "ssss"), (13, 31, "kkkk")]},
    "duarte_lookup": {"head": [(0, 13, 16, 38), (13, 20, 20, 38), (20, 28, 22, 36)], "breath": 80, "m0": [], "m1": [(23, 28, "kkk"), (24, 28, "ddd")],
        "m2": [(22, 28, "kkk"), (23, 27, "kkkk"), (24, 28, "dd")],
        "shut": [(13, 24, "ssss"), (14, 24, "sssss"), (15, 24, "kkkkk"), (14, 31, "sss"), (15, 31, "kkk")]},
    "penny_type": {"head": [(0, 31, 19, 55), (31, 34, 25, 50), (34, 40, 30, 50)], "tape": True,
        "hands": [(26, 53, 39, 61), (41, 50, 51, 57)], "m0": [], "m1": [(39, 36, "kkk")], "m2": [(38, 36, "kkk"), (39, 36, "kkk")]},
    "penny_look": {"head": [(0, 35, 11, 45), (35, 37, 20, 37), (37, 38, 21, 36), (38, 40, 23, 35)], "tape": True,
        "m0": [], "m1": [(37, 27, "kkkk")], "m2": [(37, 27, "kkkk"), (38, 27, "dkkd")],
        "shut": [(28, 21, "ddddd"), (28, 32, "ddddd")]},
    "penny_stamp": {"head": [(14, 49, 20, 51), (49, 54, 24, 41)], "tape": True, "m0": [], "m1": [(52, 30, "kkk")], "m2": [(52, 30, "kkk"), (53, 30, "kkk")]},
}

# Fingers with a pigeon on her head is her folded-arms pose, 19 rows lower (snap.py's LIFT); the pigeon nods with her.
down = lambda rows: [(y + 19, x, c) for y, x, c in rows]
_f = RIG["fingers_fold"]
RIG["fingers_pigeon"] = {"head": [(0, 54, 5, 44)], "breath": _f["breath"] + 19, **{k: down(_f[k]) for k in ("m0", "m1", "m2", "shut")}}

K = 2
def double(g):
    """Scale2x: twice the size, with diagonal steps smoothed."""
    p = np.pad(g, 1, constant_values=".")
    up, left, right, down, c = p[:-2, 1:-1], p[1:-1, :-2], p[1:-1, 2:], p[2:, 1:-1], g
    out = np.repeat(np.repeat(g, 2, 0), 2, 1)
    ok = (up != down) & (left != right)
    for dy, dx, v, h in ((0, 0, up, left), (0, 1, up, right), (1, 0, down, left), (1, 1, down, right)):
        out[dy::2, dx::2] = np.where(ok & (v == h), v, c)
    return out

def patch(a, rows, ink):
    a = a.copy()
    g = np.full((a.shape[0] // K, a.shape[1] // K), ".")
    for y, x, letters in rows:
        for i, c in enumerate(letters):
            if c != ".": g[y, x + i] = c
    g = double(g)
    for c in set(g.flat) - {"."}: a[(g == c) & (a[:, :, 3] > 0), :3] = ink[c]
    return a

def local(ink, a):
    """INK's colours, matched to the ones this sprite's face really uses."""
    px = a[: a.shape[0] // 3][a[: a.shape[0] // 3, :, 3] > 0][:, :3].astype(int)
    out = {}
    for c, want in ink.items():
        near = px[np.abs(px - want).sum(1) < 60]
        vals, n = np.unique(near, axis=0, return_counts=True) if len(near) else ([want], np.array([1]))
        out[c] = tuple(int(v) for v in vals[n.argmax()])
    return out

def shift(a, box, dx, dy):
    """Move a box of pixels, leaving what was under it (so a hand pressed down leaves no hole)."""
    x0, y0, x1, y1 = (K * v for v in box)
    dx, dy = K * dx, K * dy
    out, part = a.copy(), a[y0:y1, x0:x1]
    if dx: out[y0:y1, x0:x1] = 0  # a finger tilts against empty air
    for y in range(part.shape[0]):
        for x in range(part.shape[1]):
            if part[y, x, 3]: out[y0 + y + dy, x0 + x + dx] = part[y, x]
    return out

def save(a, name): Image.fromarray(a, "RGBA").save(OUT / f"{name}.png", optimize=True)
def load(pose): return np.array(Image.open(ART / f"{pose}.png").convert("RGBA"))

def align(a, ref):
    """How far right to move pose `a` so its lower part (boots, chair, table) sits on ref's."""
    a, ref, rows = a[::K, ::K], ref[::K, ::K], 40
    A, B = a[-rows:, :, 3] > 0, ref[-rows:, :, 3] > 0
    best = max(range(-50, 51), key=lambda d: sum(np.logical_and(A[:, x], B[:, x + d]).sum() for x in range(A.shape[1]) if 0 <= x + d < B.shape[1]))
    return best

OUT.mkdir(exist_ok=True)
for old in OUT.glob("*.png"): old.unlink()
rig = {}
for pose, r in RIG.items():
    who = pose.split("_")[0]
    a = load(pose); ink = local(INK[who], a)
    mask = np.zeros(a.shape[:2], bool)
    for y0, y1, x0, x1 in r["head"]: mask[K * y0:K * y1, K * x0:K * x1] = True
    neck = K * max(y1 for _, y1, _, _ in r["head"])
    head = a.copy(); head[~mask] = 0
    body = a.copy(); body[mask & (np.arange(a.shape[0])[:, None] < neck - 2 * K)] = 0  # two rows of neck stay, under the head
    bodies = [body]
    if r.get("breath"):  # chest and shoulders rise a pixel; the belt row stretches to cover it
        up, y = body.copy(), K * r["breath"]
        up[: y - K] = body[K:y]
        bodies.append(up)
    if r.get("fps_wag"):
        for d in (-1, 1):
            b = shift(body, (12, 36, 19, 40), d, 0)
            bodies.append(shift(b, (11, 30, 20, 36), 2 * d, 0))
    for box in r.get("hands", []): bodies.append(shift(body, box, 0, 1))
    for k, b in enumerate(bodies): save(b, f"{pose}_b{k}")
    for m in range(3):
        for e in range(2 if r.get("shut") else 1):
            h = patch(head, r[f"m{m}"], ink)
            if e:
                if who != "penny":  # no sliver of eye white round a shut lid (Penny's glasses are that colour)
                    ys, xs = [y for y, _, _ in r["shut"]], [x + i for _, x, s in r["shut"] for i in range(len(s))]
                    eye = np.zeros(h.shape[:2], bool)
                    eye[K * (min(ys) - 1):K * (max(ys) + 2), K * (min(xs) - 1):K * (max(xs) + 2)] = True
                    h[eye & (h[:, :, 2] > 95) & (h[:, :, 3] > 0), :3] = ink["s"]
                h = patch(h, r["shut"], ink)
            save(h, f"{pose}_m{m}e{e}")
    if r.get("tape"):
        rgb = a[:, :, :3].astype(int)
        cream = (rgb[:, :, 0] > 215) & (rgb[:, :, 1] > 185) & (rgb[:, :, 2] > 120) & (a[:, :, 3] > 0)
        cream[: 49 * K] = False; cream[:, : 46 * K] = False
        for n in range(3):
            line = np.zeros_like(a)
            on = cream & (((np.arange(a.shape[0])[:, None] - 2 * K * n) % (6 * K)) < K)
            line[on] = (190, 150, 96, 255)
            save(line, f"{pose}_t{n}")
    rig[pose] = {"w": a.shape[1] // K, "h": a.shape[0] // K, "bodies": len(bodies), "breath": bool(r.get("breath")), "blink": bool(r.get("shut")), "tape": bool(r.get("tape"))}
for n in range(4):
    a = load(f"fingers_walk{n}")
    save(a, f"fingers_walk{n}_b0")
    rig[f"fingers_walk{n}"] = {"w": a.shape[1] // K, "h": a.shape[0] // K, "bodies": 1}
REF = {"max": "max_explain", "fingers": "fingers_fold", "penny": "penny_type", "duarte": "duarte_book", "graca": "graca_offer"}
for pose, r in rig.items():
    ref = REF[pose.split("_")[0]]
    # Left edge, in pixels from the spot the character stands on.
    r["left"] = align(load(pose), load(ref)) - load(ref).shape[1] // K // 2
    if "walk" in pose: r["left"] = -round(np.where(load(pose)[60 * K:80 * K, :, 3].any(0))[0].mean() / K)
(OUT / "rig.json").write_text(json.dumps(rig, indent=1) + "\n")
print(len(list(OUT.glob("*.png"))), "layers;", {p: r["left"] for p, r in rig.items()})
