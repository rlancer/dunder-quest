#!/usr/bin/env python3
"""Pixel art for Token's Eleven: empty backgrounds and character pose sheets, raw (snap.py then snaps them to
the pixel grid). Run from the repo root; name prompts to make only those (the FROM_SHEET poses are only made
when named):

  python3 content/videos/ai/tools/pixel.py ai-first-tool-call
  python3 content/videos/ai/tools/pixel.py ai-first-tool-call bg_van sheet_max

A pose drawn from a sheet that's no longer around (raw sheets are git-ignored) uses the committed sprites named in
SPRITES as its reference instead, so the character stays the same.

Raw images go to content/videos/ai/<slug>/out/pixel_raw/ (git-ignored). Uses OpenRouter's image API (through the
proxy; the key is a dummy). A new episode adds its own bg_* set to EPISODES and keeps PIX, BG, SHEET and the cast
as written, so the series matches. The cast's sprites are already in content/videos/ai/art/."""
import base64, io, json, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

AI = Path(__file__).resolve().parents[1]
PIX = ("16-bit pixel art in the style of a 1990s point-and-click adventure game: chunky visible pixels, a limited "
       "palette of midnight blue, tangerine and casino gold, hard pixel edges, no anti-aliasing, no blur, no painterly "
       "texture. Absolutely no text, letters, numbers, logos or readable writing anywhere: every sign, screen, dial and "
       "label is blank or abstract. ")
BG = PIX + ("A wide 16:9 side-on game background with NO people or characters in it: an empty stage, with a clear open floor "
            "across the lower third where characters will stand. ")
SHEET = PIX + ("A character sprite sheet on a fully transparent background: the SAME original cartoon character, not resembling "
               "any actor or real person, drawn three times side by side, full body head to feet, facing three-quarters toward "
               "the viewer, evenly spaced with wide clear empty gaps between them, no ground, no shadow, no background, no "
               "frames, no labels. ")
MAX = ("Max, a suave smooth-talking caper mastermind, an original cartoon character: a lean man in his sixties with a long "
       "narrow face, a big swept-back silver pompadour, a thin silver pencil moustache, a pointed chin and heavy arched black "
       "eyebrows, in a razor-sharp midnight-blue velvet dinner suit with a gold cravat and a tangerine pocket square, always "
       "lounging in the same navy leather swivel armchair with brass studs (the whole chair is part of the sprite in every pose)")
FINGERS = ("Fingers, a wiry woman in her thirties with brown skin, a short black afro with a pencil in it, a tangerine "
           "jumpsuit with rolled sleeves and brown boots")
PENNY = ("Penny, a tiny, stern, deadpan elderly East Asian woman with a silver bun, square black glasses, a mustard cardigan and "
         "dark trousers, always seated on a stool behind the same small wooden table with a brass adding machine, with blank "
         "paper tape spilling from it to the floor (table, stool and machine are part of the sprite in every pose)")
DUARTE = ("Senhor Duarte, the immaculate maitre d' of a grand casino restaurant, an original cartoon character: a very tall, very "
          "thin, very upright man in his fifties with olive skin, slicked-back black hair with a widow's peak, a tiny waxed black "
          "moustache, heavy-lidded unimpressed eyes, a long burgundy tailcoat with gold buttons, white gloves, a black bow tie, black "
          "trousers and polished black shoes, carrying a big closed dark-green leather reservations book")
SAME = "exactly the character in the reference image (same face, same hair, same clothes, same proportions, same pixel size, same palette)"
# Extra poses, drawn from a sheet we already have, so the character stays the same: name -> (reference sheet, prompt).
FROM_SHEET = {
    "sheet_fingers_walk": ("sheet_fingers", PIX + """A walk-cycle sprite sheet on a fully transparent background: exactly the character in the reference image (same face, afro with pencil, tangerine jumpsuit, brown boots, same proportions, same pixel size, same palette), walking to the right, body in side view, drawn exactly FOUR times side by side with wide clear empty gaps: contact (right leg forward, left leg back), passing (legs together, one knee bent), contact (left leg forward, right leg back), passing (other knee bent). Arms swing naturally and stay close to the body, hands empty. Head at the same height in every frame. No ground, no shadow, no labels."""),
    "sheet_fingers_wave": ("sheet_fingers", PIX + """A sprite sheet on a fully transparent background: exactly the character in the reference image (same face, afro with pencil, tangerine jumpsuit, brown boots, same proportions, same pixel size, same palette), standing facing right in three-quarter view, drawn exactly THREE times side by side with wide clear empty gaps. Pose 1: leaning slightly forward, one arm stretched out to the right at face height, palm open, fingers up, as if waving a hand in front of someone's face. Pose 2: the same, the outstretched hand tilted the other way in the wave. Pose 3: turned to the viewer, both palms up in a baffled shrug. Feet identical in poses 1 and 2. No ground, no shadow, no labels."""),
    "sheet_fingers_errand": ("sheet_fingers", PIX + f"""A sprite sheet on a fully transparent background: {SAME}, standing, facing three-quarters toward the viewer, full body head to feet, drawn exactly THREE times side by side with wide clear empty gaps, the pencil always in her afro. Pose 1: arms full of absurd errands held against her chest: a pile of small custard tarts on a plate, a folded umbrella and a brass candlestick, unamused face fully visible above them, mouth closed. Pose 2: exhausted, bent forward a little with both hands on her knees, looking up at the viewer, mouth slightly open, out of breath. Pose 3: standing with arms folded, perfectly deadpan, mouth closed, with one plump grey pigeon standing on top of her afro. No ground, no shadow, no labels."""),
    "sheet_max_orders": ("sheet_max", PIX + f"""A sprite sheet on a fully transparent background: {SAME}, always seated in the same navy leather swivel armchair with brass studs (the whole chair is part of every pose, same size), face fully visible in three-quarter view, drawn exactly TWO times side by side with a wide clear empty gap. Pose 1: grandly giving an order, one arm stretched out to the LEFT pointing a finger to the left, looking left, eager smile, mouth slightly open. Pose 2: sitting bolt upright like an obedient schoolboy, both feet flat on the chair base, knees together, both hands flat on his knees, wide blank eyes staring straight ahead, eyebrows raised, mouth closed in a tiny straight line. No ground, no shadow, no labels."""),
}
# Reference sheets that can be put back together from the sprites in content/videos/ai/art/.
SPRITES = {"sheet_max": ["max_explain", "max_baffled", "max_smooth"], "sheet_fingers": ["fingers_fold", "fingers_explain", "fingers_shrug"],
           "sheet_penny": ["penny_type", "penny_look", "penny_stamp"], "sheet_duarte": ["duarte_book", "duarte_refuse", "duarte_bow"]}
EPISODES = {"ai-first-tool-call": {
    "bg_street": (BG + "Night on a steep cobbled Lisbon street with tiled houses and tram tracks. On the left, a parked midnight-blue "
                  "van with bicycle wheels on its roof, closed doors. On the right across the street, a grand glowing golden casino "
                  "with a domed roof, palm trees and a blank sign. Moon, river and bridge far behind.", "16:9"),
    "bg_van": (BG + "Inside the back of a van at night, a long cutaway side view, much wider than a real van: a wall of dials and a big "
               "vintage radio with a microphone, bicycle wheels, tyres and tools on hooks, an abstract casino floor plan pinned up, "
               "a hanging lamp, wooden shelves, and a patterned rug on a wide empty floor. No chairs and no tables.", "16:9"),
    "bg_shop": (BG + "Inside a cosy little bicycle shop in warm daylight: bicycles and wheels on the walls, a wooden counter with, in the "
                "exact centre, an EMPTY red velvet cushion on a small brass stand under a spotlight, with a clean round patch where "
                "something used to sit. Blue and orange tiles, open wooden floor.", "16:9"),
    "bg_doors": (BG + "The grand entrance of a golden casino in Lisbon at night, seen straight on: tall gilded double doors, a tangerine "
                 "carpet running down wide stone steps, brass posts with velvet ropes, potted palms, glowing lamps, tiled walls, a "
                 "wide empty pavement in front.", "16:9"),
    "sheet_max": (SHEET + f"{MAX}. Pose 1: legs crossed, one finger raised, mouth open mid-speech, supremely confident. Pose 2: utterly "
                  "baffled, both palms up, eyebrows high, small mouth. Pose 3: charming half-smile, relaxed, one hand adjusting his cuff.", "3:2"),
    "sheet_fingers": (SHEET + f"{FINGERS}. Pose 1: standing with arms folded, one eyebrow raised, sceptical. Pose 2: explaining, one "
                      "open hand out to the side and a clipboard held in the other arm. Pose 3: talking into a radio handset "
                      "held to her mouth, other hand on her hip.", "3:2"),
    "sheet_penny": (SHEET + f"{PENNY}. Pose 1: typing on the adding machine, looking down. Pose 2: looking up flatly over her glasses "
                    "straight at the viewer, hands folded. Pose 3: one arm raised high holding a big wooden rubber stamp, about to "
                    "slam it down, face still deadpan.", "3:2"),
}, "ai-agent-loop": {
    "bg_dining": (BG + "The grand dining room of a golden casino in Lisbon at night, seen straight on: tall windows with midnight-blue "
                  "curtains, crystal chandeliers, blue and white tile panels, round tables with white cloths and candles along the back "
                  "wall. In the exact centre at the back, on a tall marble pedestal under a spotlight, a small brass BICYCLE BELL (a "
                  "polished dome with a thumb lever) on a red velvet cushion. Polished wide empty floor with a tangerine carpet.", "16:9"),
    "bg_porto": (BG + "A rainy night on the riverside quay in Porto: narrow colourful tiled houses stacked up a hill, a tall double-deck "
                 "iron arch bridge over the river, wooden wine boats, falling rain, puddles, a row of closed cafe umbrellas, warm lamps, "
                 "a wide empty wet cobbled quay in front.", "16:9"),
    "sheet_duarte": (SHEET + f"{DUARTE}. Pose 1: standing very straight, the reservations book open on one forearm, a fountain pen in the "
                     "other hand, looking down his nose at the viewer, mouth closed. Pose 2: refusing, the closed book under one arm, the other "
                     "white-gloved palm raised flat toward the viewer, eyes nearly closed, mouth closed. Pose 3: a small gracious welcoming "
                     "gesture, one arm swept out to the side, the closed book under the other arm, a thin polite smile, head up.", "3:2"),
}}

def sheet(ref, raw):
    """The reference picture: the raw sheet, or the committed sprites side by side at the size they were drawn."""
    if (raw / f"{ref}.png").exists(): return (raw / f"{ref}.png").read_bytes()
    ims = [Image.open(AI / f"art/{p}.png").convert("RGBA") for p in SPRITES[ref]]
    ims = [i.resize((i.width * 2, i.height * 2), Image.NEAREST) for i in ims]
    out = Image.new("RGBA", (sum(i.width + 90 for i in ims) + 90, max(i.height for i in ims) + 80))
    x = 90
    for i in ims:
        out.alpha_composite(i, (x, out.height - 40 - i.height)); x += i.width + 90
    buf = io.BytesIO(); out.save(buf, "PNG")
    return buf.getvalue()

def one(name, prompt, ratio, raw, ref=None):
    body = {"model": "openai/gpt-image-2.5-flare", "prompt": prompt, "n": 1, "aspect_ratio": ratio, "quality": "high",
            "background": "transparent" if name.startswith("sheet") else "opaque"}
    if ref:
        url = "data:image/png;base64," + base64.b64encode(sheet(ref, raw)).decode()
        body["input_references"] = [{"type": "image_url", "image_url": {"url": url}}]
    req = urllib.request.Request("https://openrouter.ai/api/v1/images", data=json.dumps(body).encode(), method="POST",
        headers={"Authorization": "Bearer dummy", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=600) as r:
        data = json.loads(r.read())["data"][0]["b64_json"]
    im = Image.open(io.BytesIO(base64.b64decode(data)))
    im.save(raw / f"{name}.png")
    return f"{name} {im.size} {im.mode}"

if __name__ == "__main__":
    slug = sys.argv[1]
    raw = AI / slug / "out/pixel_raw"
    raw.mkdir(parents=True, exist_ok=True)
    prompts = EPISODES[slug]
    names = sys.argv[2:] or list(prompts)
    make = lambda n: one(n, FROM_SHEET[n][1], "3:2", raw, FROM_SHEET[n][0]) if n in FROM_SHEET else one(n, *prompts[n], raw)
    with ThreadPoolExecutor(7) as ex:
        for r in ex.map(make, names): print(r, flush=True)
