#!/usr/bin/env python3
"""Pixel art for Hosting Nightmares: empty backgrounds and character pose sheets, raw (snap.py then
snaps them to the pixel grid). Run from the repo root:

  python3 content/videos/hosting/tools/pixel.py hosting-deploy-your-app            # every prompt below
  python3 content/videos/hosting/tools/pixel.py hosting-deploy-your-app bg_shop    # just one
  python3 content/videos/hosting/tools/pixel.py hosting-domains-and-platforms      # episode 2's
  python3 content/videos/hosting/tools/pixel.py hosting-functions-and-data         # episode 3's, and so on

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
BARRY = ("Barry, a cheerful sunburnt Australian florist in his fifties: bald head, short grey beard, a green canvas apron over a "
         "rolled-sleeve checked shirt, khaki shorts, sneakers, pruning shears in his apron pocket")
JUNO = ("Juno, a dry, deadpan wedding photographer in her late twenties: a lilac-dyed bob, round black glasses, a black "
        "jumpsuit with rolled sleeves, white sneakers, a black camera held in her hands with no strap, nothing around her neck")
WALT = ("Walt, a cranky old record-shop owner in his seventies: white mutton-chop sideburns, a tweed flat cap, a brown cardigan "
        "with elbow patches over a mustard shirt, brown corduroy trousers, a vinyl record in a plain sleeve in one hand, no scarf, "
        "no necklace, nothing around his neck")
NOLOOPS = " No ropes, cords, strings, hanging loops, hanging baskets or dangling cables anywhere."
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
EP3 = {
    "bg_street": (BG + "A bright windy morning on a small-town high street, outside a tiny florist with a blank green awning, "
                  "galvanised buckets of sunflowers, tulips and roses on tiered wooden stands along the pavement, a big shop "
                  "window full of greenery, a delivery bicycle with an empty front crate, blue sky with puffy clouds." + NOLOOPS, "16:9"),
    "bg_office": (BG + "The cramped back room of a florist: a workbench with a laptop showing abstract glowing blocks, a small "
                  "router with blinking lights, buckets of cut flowers on the floor, rolls of brown wrapping paper lying flat, a "
                  "big walk-in cooler door with a frosted window, sticky notes, a desk lamp. Warm light with a cold blue screen glow." + NOLOOPS, "16:9"),
    "bg_shop": (BG + "Inside a bright, cheerful florist on a sunny morning: a long wooden counter with a tablet showing an abstract "
                "screen, rows of buckets full of colourful flowers, potted ferns and succulents on shelves, a big glass flower "
                "fridge, terracotta tiled floor, sunny windows." + NOLOOPS, "16:9"),
    "bg_confess": (BG + "A reality-TV interview corner: a dim corner of a florist with soft out-of-focus bokeh fairy lights, a single "
                   "tall wooden stool in the centre, buckets of flowers far behind in shadow, moody green and amber lighting." + NOLOOPS, "16:9"),
    "sheet_barry": (SHEET + f"{BARRY}. Pose 1: standing nervously, holding a single sunflower in both hands, worried grin. Pose 2: "
                    "panicking, both hands on top of his bald head, mouth wide open. Pose 3: celebrating, a big bunch of flowers held "
                    "up high in one hand, huge grin.", "3:2"),
}
EP4 = {
    "bg_street": (BG + "A grey afternoon on a city side street, outside a small photography studio with a blank white sign, a big "
                  "shop window showing framed blank photo prints on easels, a brick wall, a parked scooter, wet pavement, "
                  "overcast silver sky." + NOLOOPS, "16:9"),
    "bg_office": (BG + "The cramped editing room of a photography studio: a desk with two monitors showing abstract glowing blocks, "
                  "a stack of external hard drives with blinking lights, framed blank prints leaning against the wall, camera bags "
                  "on a shelf, a desk lamp, sticky notes. Dim room with a cold blue screen glow." + NOLOOPS, "16:9"),
    "bg_shop": (BG + "Inside a bright photography studio: a seamless pale backdrop sweeping onto the floor, two softbox lights on "
                "stands, a tripod, a low velvet posing bench, a front desk with a tablet showing an abstract screen, white walls "
                "with blank framed prints, big windows." + NOLOOPS, "16:9"),
    "bg_confess": (BG + "A reality-TV interview corner: a dim corner of a photography studio with soft out-of-focus bokeh fairy "
                   "lights, a single tall wooden stool in the centre, a softbox and backdrop far behind in shadow, moody violet and "
                   "amber lighting." + NOLOOPS, "16:9"),
    "sheet_juno": (SHEET + f"{JUNO}. Pose 1: standing, holding the camera against her chest with both hands, unimpressed deadpan "
                   "face. Pose 2: panicking, both hands pressed to her cheeks, the camera tucked under one arm, mouth open. Pose 3: "
                   "celebrating, the camera raised high above her head in one hand, a small dry smile.", "3:2"),
}
EP5 = {
    "bg_street": (BG + "A crisp autumn morning on a small-town high street, outside a tiny vintage record shop with a blank maroon "
                  "awning, crates of vinyl records on a trestle table on the pavement, a shop window full of record sleeves with "
                  "abstract colourful art and no writing, orange leaves on the pavement, a bench, clear blue sky." + NOLOOPS, "16:9"),
    "bg_office": (BG + "The cramped back room of a record shop: a desk with an old laptop showing abstract glowing blocks, a "
                  "router with blinking lights, towers of cardboard boxes of records, a turntable on a shelf, a stack of "
                  "speakers, sticky notes, a desk lamp. Warm light with a cold blue screen glow." + NOLOOPS, "16:9"),
    "bg_shop": (BG + "Inside a cosy, busy-looking vintage record shop: long wooden bins packed with vinyl records, a counter with a "
                "tablet showing an abstract screen and a turntable, record sleeves with abstract colourful art on the walls, a worn "
                "rug, warm lamps, big front windows." + NOLOOPS, "16:9"),
    "bg_confess": (BG + "A reality-TV interview corner: a dim corner of a record shop with soft out-of-focus bokeh fairy lights, a "
                   "single tall wooden stool in the centre, record bins far behind in shadow, moody maroon and amber lighting." + NOLOOPS, "16:9"),
    "sheet_walt": (SHEET + f"{WALT}. Pose 1: standing grumpily, the record clutched to his chest with both arms, scowling. Pose 2: "
                   "panicking, both arms thrown wide, the record in one hand, mouth wide open. Pose 3: triumphant, the record held up "
                   "high in one hand, a rare grin.", "3:2"),
}
EPISODES = {"hosting-deploy-your-app": EP1, "hosting-domains-and-platforms": EP2, "hosting-functions-and-data": EP3,
            "hosting-big-clouds-and-pricing": EP4, "hosting-cloudflare-and-launch-day": EP5}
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
