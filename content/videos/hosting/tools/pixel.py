#!/usr/bin/env python3
"""Pixel art for Hosting Nightmares: empty backgrounds and character pose sheets, raw (snap.py then
snaps them to the pixel grid). Run from the repo root:

  python3 content/videos/hosting/tools/pixel.py hosting-deploy-your-app            # every prompt below
  python3 content/videos/hosting/tools/pixel.py hosting-deploy-your-app bg_shop    # just one
  python3 content/videos/hosting/tools/pixel.py hosting-domains-and-platforms      # episode 2's

Raw images go to content/videos/hosting/<slug>/out/pixel_raw/ (git-ignored). Uses OpenRouter's image API
(gpt-image, through the proxy; the key is a dummy). EPISODES holds each episode's prompts: a new episode adds
its own bg_* set and its owner's sheet_*, keeping PIX, BG and SHEET (the shared style) and VERA as written,
so the series matches. Vera, the Meter and every owner so far already have sprites in content/videos/hosting/art/."""
import base64, io, json, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

HOSTING = Path(__file__).resolve().parents[1]
SLUG = sys.argv[1]
RAW = HOSTING / SLUG / "out/pixel_raw"
RAW.mkdir(parents=True, exist_ok=True)
PIX = ("16-bit pixel art in the style of a 1990s point-and-click adventure game: chunky visible pixels, a limited "
       "palette, hard pixel edges, no anti-aliasing, no blur, no painterly texture. Absolutely no text, letters, "
       "numbers, logos or readable writing anywhere: every sign, screen and label is blank or abstract. ")
BG = PIX + ("A wide 16:9 side-on game background with NO people or characters in it: an empty stage, with a clear open floor "
            "across the lower third where characters will stand. ")
SHEET = PIX + ("A character sprite sheet on a fully transparent background: the SAME character drawn three times side by side, "
               "full body head to feet, facing three-quarters toward the viewer, evenly spaced with clear gaps between them, "
               "no ground, no shadow, no background, no frames, no labels. ")
VERA = ("Vera, a sharp no-nonsense hosting consultant in her late forties: short dark hair streaked with silver, rolled-sleeve "
        "charcoal work shirt, dark jeans, boots, a worn olive canvas tool bag with a screwdriver and cables poking out over one shoulder")
THEO = "Theo, a lanky young baker in his twenties: curly brown hair, flour-dusted cream apron over a grey shirt, dark trousers"
DARLENE = ("Darlene, a big-hearted dog groomer in her fifties: warm brown skin, curly black hair streaked with grey tied up in "
           "a teal bandana, a teal grooming smock with a towel over one shoulder, a dog brush in her smock pocket, rubber clogs")
EP1 = {
    "bg_street": (BG + "Dawn on a rainy small-town high street, outside a tiny cosy bakery with a blank wooden sign, glowing fogged "
                  "shop windows full of bread, a green door, wet cobbled pavement with puddles, street lamps, purple-orange dawn sky.", "16:9"),
    "bg_office": (BG + "The cramped back office of a small bakery: a desk with a laptop showing abstract glowing blocks, a tangle of "
                  "cables, a small server box with a blinking red light, flour sacks, proofing racks of loaves, sticky notes, a bare bulb. "
                  "Warm light with a cold blue screen glow.", "16:9"),
    "bg_shop": (BG + "Inside a bright cheerful bakery on a sunny morning: a long counter with a glass case of pastries, a tablet till "
                "with an abstract screen, shelves of bread, hanging lamps, big sunny windows, potted plants.", "16:9"),
    "bg_confess": (BG + "A reality-TV interview corner: a dim corner of a bakery with soft out-of-focus bokeh fairy lights, a "
                   "single tall wooden stool in the centre, shelves of bread far behind in shadow, moody purple and amber lighting.", "16:9"),
    "sheet_vera": (SHEET + f"{VERA}. Pose 1: standing, arms folded, unimpressed. Pose 2: pointing sharply to the side with one arm "
                   "straight out. Pose 3: hand on hip, one eyebrow raised, the other hand gesturing as if explaining.", "3:2"),
    "sheet_theo": (SHEET + f"{THEO}. Pose 1: standing nervously, rubbing the back of his neck. Pose 2: panicking, both hands "
                   "clutching his hair, mouth open. Pose 3: cheering, both fists in the air, huge grin.", "3:2"),
    "sheet_meter": (SHEET.replace("full body head to feet, facing three-quarters toward the viewer", "full body, facing the viewer") +
                    "The Meter: a boxy vintage cream-and-brass utility billing meter with a round glass dial and needle on its front, "
                    "a small dark display window with two simple glowing pixel eyes, and two short stubby legs. Pose 1: calm, deadpan, "
                    "needle low. Pose 2: alarmed, needle slammed to the far side, red light on top flashing, little sparks. "
                    "Pose 3: serene and content, needle at zero, eyes closed peacefully.", "3:2"),
}
EP2 = {
    "bg_street": (BG + "A drizzly evening on a small-town side street, outside a tiny cheerful dog-grooming salon with a blank "
                  "teal awning, a big window with a fluffy white poodle sitting in it, a bone-shaped blank sign, a bicycle "
                  "against the wall, wet pavement with puddles, street lamps, deep blue and pink dusk sky.", "16:9"),
    "bg_office": (BG + "The cramped back room of a dog-grooming salon: a desk with a laptop showing abstract glowing blocks, a "
                  "router with blinking lights, stacked dog crates, piles of folded towels, shampoo bottles, a pegboard of brushes "
                  "and clippers, sticky notes, a lamp. No grooming tables, arms, poles or hanging loops. Warm light with a cold blue screen glow.", "16:9"),
    "bg_shop": (BG + "Inside a bright, cheerful dog-grooming salon on a sunny morning: a low steel grooming table with no arm or loop, a big tiled dog "
                "bath with a shower hose, a hanging dryer, shelves of colourful shampoo bottles, a front desk with a tablet "
                "showing an abstract screen, paw-print floor tiles, big sunny windows, potted plants.", "16:9"),
    "bg_confess": (BG + "A reality-TV interview corner: a dim corner of a dog-grooming salon with soft out-of-focus bokeh fairy "
                   "lights, a single tall wooden stool in the centre, dog crates and towel shelves far behind in shadow, no grooming "
                   "tables, arms, poles or hanging loops, moody teal and amber lighting.", "16:9"),
    "sheet_darlene": (SHEET + f"{DARLENE}. Pose 1: standing nervously, hands clasped under her chin, worried smile. Pose 2: "
                      "panicking, both hands pressed to her cheeks, mouth wide open. Pose 3: celebrating, one arm punching the "
                      "air, the other hand on her hip, huge grin.", "3:2"),
}
EPISODES = {"hosting-deploy-your-app": EP1, "hosting-domains-and-platforms": EP2}
PROMPTS = EPISODES[SLUG]

def one(name):
    prompt, ratio = PROMPTS[name]
    body = {"model": "openai/gpt-image-2.5-flare", "prompt": prompt, "n": 1, "aspect_ratio": ratio, "quality": "high",
            "background": "transparent" if name.startswith("sheet") else "opaque"}
    req = urllib.request.Request("https://openrouter.ai/api/v1/images", data=json.dumps(body).encode(), method="POST",
        headers={"Authorization": "Bearer dummy", "Content-Type": "application/json", "HTTP-Referer": "http://localhost", "X-Title": "Dunder Quest"})
    with urllib.request.urlopen(req, timeout=600) as r:
        data = json.loads(r.read())["data"][0]["b64_json"]
    im = Image.open(io.BytesIO(base64.b64decode(data)))
    im.save(RAW / f"{name}.png")
    return f"{name} {im.size} {im.mode}"

names = sys.argv[2:] or list(PROMPTS)
with ThreadPoolExecutor(4) as ex:
    for r in ex.map(one, names): print(r, flush=True)
