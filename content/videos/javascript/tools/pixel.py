#!/usr/bin/env python3
"""Pixel art for Peep Scope: backgrounds, pose sheets, point-of-view close-ups and first-person hands, raw (snap.py
then snaps them to the pixel grid). Run from the repo root; name prompts to make only those:

  python3 content/videos/javascript/tools/pixel.py javascript-rent-book
  python3 content/videos/javascript/tools/pixel.py javascript-rent-book sheet_clive_pov

Raw images go to content/videos/javascript/<slug>/out/pixel_raw/ (git-ignored). Uses OpenRouter's image API (through
the proxy; the key is a dummy). A third item in a prompt names the raw sheet it's drawn from, so a character stays the
same: those are made after the rest. Raw sheets don't last, so for a new pose of an old character put the committed
sprites in SPRITES."""
import base64, io, json, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

HOME = Path(__file__).resolve().parents[1]
PIX = ("16-bit pixel art in the style of a 1990s point-and-click adventure game: chunky visible pixels, a limited palette of "
       "drab beige, mustard, brown and damp grey-green with bright cobalt blue and tomato red accents, hard pixel edges, no "
       "anti-aliasing, no blur, no painterly texture. Absolutely no text, letters, numbers, logos or readable writing anywhere: "
       "every poster, book, screen and label is blank or abstract. ")
BG = PIX + ("A wide 16:9 side-on game background with NO people or characters in it: an empty stage, with a clear open floor "
            "across the lower third where characters will stand. ")
POV = PIX + ("A wide 16:9 FIRST-PERSON point-of-view background, seen through somebody's own eyes at standing head height, slightly "
             "wide-angle, with NO people, hands or characters in it. The middle is left plain so a face can be placed there. ")
SHEET = PIX + ("A character sprite sheet on a fully transparent background: the SAME original cartoon character, not resembling any "
               "actor or real person, drawn three times side by side, full body head to feet, facing three-quarters toward the "
               "viewer, evenly spaced with wide clear empty gaps between them, no ground, no shadow, no background, no frames, no "
               "labels. Mouth closed in every pose, face fully visible. ")
FACES = PIX + ("A sheet of three head-and-shoulders portraits on a fully transparent background: exactly the character in the reference "
               "image (same face, same hair, same clothes, same palette), seen in a first-person point-of-view shot from very close "
               "up: he faces the camera STRAIGHT ON and stares directly into the lens, slightly too close, wide-angle, awkward. "
               "Cropped at the chest with a flat bottom edge. Drawn exactly THREE times side by side, same size, with wide clear "
               "empty gaps, no background, no frames, no labels. Mouth closed in every one. ")
HANDS = PIX + ("First-person point-of-view hands on a fully transparent background, seen from the owner's own eyes looking down and "
               "ahead, both forearms coming up from the bottom edge of the picture, no face, no body, no background. ")
SAME = (SHEET + "Exactly the character in the reference image (same face, hair, clothes, proportions, palette). ")
CLIVE = ("Clive, an uptight office worker in his thirties, an original cartoon character: tall and very thin with a long neck, big "
         "sticking-out ears, a long pointed nose, neat ginger-brown hair in a severe side parting, thin worried eyebrows, a cobalt blue "
         "V-neck jumper over a white shirt collar and a tomato red tie, beige trousers with a sharp crease, brown sensible shoes")
JAZZ = ("Jazz, a lazy would-be rock star in his thirties, an original cartoon character: short, round-shouldered and broad, with a huge "
        "shaggy mane of straw-blond hair held by a mustard headband, a snub nose, blond stubble and sleepy half-closed eyes, a tomato "
        "red zip hoodie with a blank mustard patch, baggy faded jeans, scuffed white trainers")
PROMPTS = {"javascript-rent-book": {
    "bg_flat": (BG + "The living room of a small, slightly depressing rented flat in a Croydon tower block, 2000s: beige textured "
                "wallpaper, a sagging brown corduroy sofa against the back wall, a boxy television on a pine unit, a clothes horse with "
                "drying socks, an electric guitar leaning on a small amp, a wide window with net curtains and grey tower blocks beyond, "
                "a radiator, a brown carpet with a stain.", "16:9"),
    "bg_kitchen": (BG + "A tiny grim kitchen in a rented Croydon flat, 2000s: beige units with one door hanging off, a humming fridge "
                   "covered in blank coloured notes, a tower of unwashed dishes in the sink, a kettle, a toaster, one bare strip light, "
                   "a small window showing a tower block, worn lino floor.", "16:9"),
    "bg_landing": (BG + "The outside walkway of a concrete Croydon tower block on a drizzly evening: a dark blue front door with a "
                   "doormat, a black bin bag beside it, a low concrete wall with tower blocks, tram lines and orange street lights "
                   "beyond, puddles, a buzzing wall lamp.", "16:9"),
    "bg_pov_flat": (POV + "Looking across the living room of a small, slightly depressing rented flat: beige textured wallpaper, the back "
                    "of a sagging brown sofa low down, a window with net curtains and grey tower blocks at the left, a guitar and a "
                    "clothes horse at the right, a lampshade above.", "16:9"),
    "bg_pov_kitchen": (POV + "Looking across a tiny grim kitchen: beige wall units above, a fridge covered in blank coloured notes at the "
                       "left, a stack of dirty dishes and a kettle low at the right, a bare strip light.", "16:9"),
    "sheet_clive": (SHEET + f"{CLIVE}. Pose 1: standing stiffly with arms folded, unimpressed. Pose 2: holding an open dark-green "
                    "ledger book on one forearm and pointing at its page with the other hand. Pose 3: appalled, both hands gripping "
                    "his own hair at the sides, eyebrows high.", "3:2"),
    "sheet_jazz": (SHEET + f"{JAZZ}. Pose 1: slouching with both hands in his hoodie pocket, smug. Pose 2: a huge innocent shrug, both "
                   "palms up. Pose 3: posing like a rock star with a red electric guitar held across his body, chin up.", "3:2"),
    "sheet_clive_pov": (FACES + "He wears a plain knitted V-neck jumper with a ribbed neckline over the shirt and tie, exactly as in the reference: NOT a jacket or blazer, no lapels, no buttons. Portrait 1: tight-lipped, weary, judging. Portrait 2: suspicious, eyes narrowed, one eyebrow up. "
                        "Portrait 3: horrified, eyes very wide, eyebrows high.", "3:2", "sheet_clive"),
    "sheet_jazz_pov": (FACES + "Portrait 1: a big pleased closed-mouth smile. Portrait 2: completely vacant, eyes slightly unfocused. "
                       "Portrait 3: guilty, eyes sliding off to one side, eyebrows up.", "3:2", "sheet_jazz"),
    "sheet_jazz_bag": (SHEET.replace("full body head to feet, facing three-quarters toward the viewer", "full body, facing three-quarters toward the viewer") +
                       "Exactly the character in the reference image (same face, hair, headband, clothes, palette), always sunk deep in the same big "
                       "mustard-yellow corduroy beanbag (the whole beanbag is part of the sprite in every pose, same size). Pose 1: lounging, "
                       "hands behind his head. Pose 2: holding a mug on his belly, one hand waving something away. Pose 3: sitting bolt "
                       "upright in the beanbag, delighted, both fists raised.", "3:2", "sheet_jazz"),
    "sheet_jazz_toast": (FACES.replace("Mouth closed in every one. ", "") + "His hand is visible in every one, holding a slice of brown toast. Portrait 1: "
                         "the toast, with a big bite missing, held up beside his chin, his cheeks full, mouth closed, wide innocent eyes. Portrait "
                         "2: pushing the half-eaten toast toward the lens to offer it, mouth closed in a friendly smile, his whole face clear of the "
                         "toast. Portrait 3: only a crust left between finger and thumb beside his chin, crumbs in his stubble, mouth closed, guilty eyes.", "3:2", "sheet_jazz_pov"),
    "hands_clive": (HANDS + "Thin pale hands with cobalt blue jumper cuffs and white shirt cuffs, holding open a dark-green ledger book "
                    "toward the viewer's own eyes, a red pen in one hand. The pages have only faint abstract ruled lines.", "3:2"),
    "hands_jazz": (HANDS + "Broad hands with tomato red hoodie cuffs, one holding a chipped mustard mug of tea and the other holding a "
                   "slice of toast with one bite out of it.", "3:2"),
}, "javascript-fridge": {
    "bg_pov_fridge": (PIX + "A wide 16:9 view from INSIDE a small, slightly grubby refrigerator, looking straight out through its open door into a "
                      "grim little kitchen at night: cold blue-white light, wire shelves running along the very top and very bottom edges with a milk "
                      "bottle, a jar, a wilted lettuce and a tub on them at the far left and far right, the white inner walls of the fridge at both sides, "
                      "the dim beige kitchen beyond in the middle, kept plain so a face can be placed there. NO people.", "16:9"),
    "sheet_clive_fridge": (SAME + "Pose 1: holding up a nearly empty clear packet with one single yellow slice of cheese in it, accusing. Pose 2: "
                           "holding a small plastic tub at arm's length with his other hand pinching his nose, disgusted. Pose 3: sticking a small blank "
                           "yellow label on a milk bottle he's holding, concentrating.", "3:2", "sheet_clive"),
    "sheet_jazz_fridge": (SAME + "Pose 1: both arms full of food hugged to his chest: a lettuce, a jar, a baguette and a tub, delighted. Pose 2: "
                          "cradling one small round plastic tub in both hands, protective and hurt. Pose 3: both hands raised, palms out, "
                          "completely innocent, eyebrows up.", "3:2", "sheet_jazz"),
    "hands_clive_cheese": (HANDS + "Thin pale hands with cobalt blue jumper cuffs and white shirt cuffs, holding open a clear plastic cheese packet "
                           "with only one yellow slice left inside it.", "3:2"),
    "hands_jazz_tub": (HANDS + "Broad hands with tomato red hoodie cuffs, one holding an open round plastic tub of beige hummus, the other "
                       "dipping a carrot stick in it.", "3:2"),
}, "javascript-spare-key": {
    "bg_hall": (BG + "The narrow hallway of a small rented Croydon flat, 2000s, seen side-on: beige textured wallpaper, a brown carpet. On the left a "
                "perfectly clean white bedroom door with FOUR different locks and bolts on it; on the right another bedroom door covered in blank "
                "band stickers, slightly ajar with clothes spilling out. Between them a coat rack, a small shelf with a key hook and a cork board "
                "with one blank sheet of paper pinned to it. A dim lampshade.", "16:9"),
    "bg_pov_hall": (POV + "Looking down the narrow hallway of a small rented flat: beige textured wallpaper, a clean white door with several locks "
                    "at the left, a door covered in blank stickers at the right, a cork board, a dim lampshade, brown carpet.", "16:9"),
    "bg_bedroom": (BG + "A painfully tidy small bedroom in a rented Croydon flat, 2000s: a single bed made with sharp corners and a plain blue "
                   "cover, a wardrobe with its doors wide open showing a row of identical cobalt blue jumpers on hangers with one EMPTY hanger in the "
                   "middle, an ironing board with an iron standing on it, a desk lamp, a neat row of plain books, a window with grey tower blocks.", "16:9"),
    "sheet_clive_key": (SAME + "Pose 1: holding up one small brass door key between finger and thumb, very serious. Pose 2: holding out a large "
                        "sheet of paper with abstract ruled lines and jabbing a finger at it, outraged. Pose 3: hugging a plain empty coat hanger to "
                        "his chest, bereft.", "3:2", "sheet_clive"),
    "sheet_jazz_key": (SAME + "Pose 1: holding a large sheet of paper with abstract ruled lines in one hand and a fat red marker pen in the "
                       "other, pleased with himself. Pose 2: twirling one small brass key on his finger, casual. Pose 3: scratching the back of "
                       "his head with one hand, shifty, looking up and away.", "3:2", "sheet_jazz"),
    "sheet_jazz_dressed": (SAME.replace("clothes, ", "") + "But he is NOT wearing the hoodie: he is wearing a cobalt blue V-neck jumper over a white shirt collar and a "
                           "tomato red tie, all clearly too small and stretched over his belly, sleeves too short, with his own baggy jeans, trainers "
                           "and headband. Pose 1: arms held out, showing it off, proud. Pose 2: stroking the soft sleeve lovingly. Pose 3: a guilty "
                           "shrug, palms up.", "3:2", "sheet_jazz"),
    "sheet_jazz_borrowed": (FACES.replace("same clothes, ", "") + "But he is NOT wearing the hoodie: he wears a plain knitted cobalt blue V-neck jumper with a ribbed "
                            "neckline over a white shirt collar and a tomato red tie, too tight for him, no lapels. Portrait 1: a big proud closed-mouth "
                            "smile. Portrait 2: guilty, eyes sliding off to one side. Portrait 3: blissful, eyes half closed.", "3:2", "sheet_jazz_pov"),
    "hands_jazz_rota": (HANDS + "Broad hands with tomato red hoodie cuffs, one holding up a sheet of paper with a blank ruled grid, the other holding "
                        "a fat red marker pen with its cap off.", "3:2"),
    "hands_clive_key": (HANDS + "Thin pale hands with cobalt blue jumper cuffs and white shirt cuffs, one holding out a single small brass door key "
                        "on a plain blank tag, the other open beneath it.", "3:2"),
}, "javascript-in-a-minute": {
    "bg_sink": (BG + "The same tiny grim kitchen of a rented Croydon flat late at night: beige units with one door hanging off, a fridge covered in "
                "blank coloured notes on the right, one bare strip light, a dark window with lit tower blocks. An ABSURD towering mountain of unwashed plates, "
                "pans and mugs fills the sink and worktop and leans up to the ceiling. Worn lino floor, clear in front.", "16:9", "bg_kitchen"),
    "bg_pov_sink": (POV + "Standing in a tiny grim kitchen late at night, looking at an ABSURD mountain of unwashed plates, pans and mugs piled up at "
                    "both the left and right sides nearly to the ceiling, a dark window with lit tower blocks high in the middle.", "16:9"),
    "bg_bathroom": (BG + "The only bathroom of a small rented Croydon flat, 2000s: avocado green basin, a steamed-up mirror cabinet, a bath with a "
                    "mouldy blank shower curtain, dozens of hair product bottles with blank labels, a hairdryer, damp beige tiles, wisps of steam, a "
                    "closed door on the left.", "16:9"),
    "sheet_clive_wait": (SAME + "Pose 1: sitting bolt upright on a plain wooden kitchen chair, hands on knees, waiting, tiny cobwebs hanging off his ears and "
                         "elbow (the chair is part of the sprite). Pose 2: standing with a folded towel over his arm and a toothbrush in his hand, looking "
                         "at his watch. Pose 3: standing in yellow rubber gloves and a blank striped apron, holding one dirty plate, defeated.", "3:2", "sheet_clive"),
    "sheet_jazz_late": (SAME + "Pose 1: blow-drying his enormous hair with a hairdryer, blissful. Pose 2: standing in yellow rubber gloves, hands on his "
                        "hips, heroic. Pose 3: proudly presenting a tall stack of plain white paper plates on both hands.", "3:2", "sheet_jazz"),
    "sheet_jazz_plates": (FACES + "His hands are visible in portraits 1 and 2. Portrait 1: holding a stack of plain white paper plates under his chin, a big proud "
                          "smile. Portrait 2: one hand on his heart, solemnly promising, eyes wide and sincere. Portrait 3: fast asleep, eyes shut, "
                          "cheek squashed, serene.", "3:2", "sheet_jazz_pov"),
    "hands_clive_phone": (HANDS + "Thin pale hands with cobalt blue jumper cuffs and white shirt cuffs, holding an old chunky mobile phone whose small "
                          "glowing screen shows only a blank speech bubble.", "3:2"),
}, "javascript-inspection": {
    "bg_peephole": (PIX + "The view through a front door PEEPHOLE: a circular fisheye picture in the exact centre with everything outside the circle pure "
                    "black. Inside the circle, warped by the lens: the concrete outdoor walkway of a Croydon tower block in drizzle, and standing far too close "
                    "to the door a stern, broad landlady in her sixties, an original cartoon character with a grey perm, a plum raincoat and a clipboard, "
                    "frowning straight into the lens.", "16:9"),
    "bg_empty": (BG + "Exactly the same tidy bedroom as in the reference picture, same furniture, same layout, but the wardrobe standing open is now "
                 "COMPLETELY EMPTY of clothes: only a row of bare wooden hangers. The ironing board is there but the iron is gone.", "16:9", "bg_bedroom"),
    "bg_pov_landing": (POV + "Standing in an open front door looking out at the concrete walkway of a Croydon tower block on a drizzly evening: a low concrete "
                       "wall, tower blocks, tram lines and orange street lights beyond, a buzzing wall lamp at the left.", "16:9"),
    "sheet_clive_laptop": (SAME + "Pose 1: standing holding an open laptop on one forearm and typing with the other hand, tense. Pose 2: flattened in "
                           "terror, both hands spread out at his sides, eyes wide, as if hiding against a wall. Pose 3: both hands clasped in front of his "
                           "chest, moved, almost tearful, hopeful.", "3:2", "sheet_clive"),
    "sheet_jazz_laptop": (SAME + "Pose 1: holding an open laptop on one forearm and jabbing one key with a finger, tongue out. Pose 2: crouching and peeking over "
                          "a brown cushion he's hiding behind. Pose 3: holding out a thick fan of plain banknotes with no markings, offering them, modest.",
                          "3:2", "sheet_jazz"),
    "sheet_jazz_cash": (FACES + "His hand is visible in portraits 1 and 2. Portrait 1: holding up a fan of plain unmarked banknotes beside his chin, a "
                        "warm kind smile. Portrait 2: holding the banknotes, eyes sliding off guiltily to one side. Portrait 3: one finger to his closed lips, "
                        "hushing, eyes wide.", "3:2", "sheet_jazz_pov"),
    "hands_clive_laptop": (HANDS + "Thin pale hands with cobalt blue jumper cuffs and white shirt cuffs, typing on an open chunky laptop seen from the "
                           "user's own eyes, its screen glowing with only blank boxes.", "3:2"),
}}
SPRITES = {"sheet_clive": ["clive_fold", "clive_book", "clive_hair"], "sheet_jazz": ["jazz_slouch", "jazz_shrug", "jazz_guitar"],
           "sheet_jazz_pov": ["jazz_smile", "jazz_vacant", "jazz_guilty"]}

def reference(name, raw):
    if (raw / f"{name}.png").exists(): return (raw / f"{name}.png").read_bytes()
    ims = [Image.open(HOME / f"art/{p}.png").convert("RGBA") for p in SPRITES[name]]
    out = Image.new("RGBA", (sum(i.width * 2 + 90 for i in ims) + 90, max(i.height for i in ims) * 2 + 80))
    x = 90
    for i in ims:
        i = i.resize((i.width * 2, i.height * 2), Image.NEAREST)
        out.alpha_composite(i, (x, out.height - 40 - i.height)); x += i.width + 90
    buf = io.BytesIO(); out.save(buf, "PNG")
    return buf.getvalue()

def one(name, raw, prompt, ratio, ref=None):
    body = {"model": "openai/gpt-image-2.5-flare", "prompt": prompt, "n": 1, "aspect_ratio": ratio, "quality": "high",
            "background": "opaque" if name.startswith("bg") else "transparent"}
    if ref:
        url = "data:image/png;base64," + base64.b64encode(reference(ref, raw)).decode()
        body["input_references"] = [{"type": "image_url", "image_url": {"url": url}}]
    req = urllib.request.Request("https://openrouter.ai/api/v1/images", data=json.dumps(body).encode(), method="POST",
        headers={"Authorization": "Bearer dummy", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=600) as r:
        im = Image.open(io.BytesIO(base64.b64decode(json.loads(r.read())["data"][0]["b64_json"])))
    im.save(raw / f"{name}.png")
    return f"{name} {im.size} {im.mode}"

if __name__ == "__main__":
    slug = sys.argv[1]
    raw = HOME / slug / "out/pixel_raw"
    raw.mkdir(parents=True, exist_ok=True)
    prompts = PROMPTS[slug]
    names = sys.argv[2:] or list(prompts)
    for batch in ([n for n in names if len(prompts[n]) == 2], [n for n in names if len(prompts[n]) == 3]):
        with ThreadPoolExecutor(6) as ex:
            for r in ex.map(lambda n: one(n, raw, *prompts[n]), batch): print(r, flush=True)
