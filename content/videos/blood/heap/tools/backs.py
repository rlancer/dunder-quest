"""Paints What We Do in the Heap's rooms into art/, from Google's Gemini API: empty paper-theatre sets, in the look of
the cast's line-up (../art/flat/lineup.webp), for the puppets to stand in. About 5 cents each. The ones called tall-
are for the Shorts: upright, with the floor higher up, above the words.

    python3 content/videos/blood/heap/tools/backs.py parlour [...]    # the ones named
    python3 content/videos/blood/heap/tools/backs.py                  # any that are missing
"""

import io
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE.parents[3] / "games/dunder-quest/tools"))
from google_image import request_image  # noqa: E402

LOOK = (
    "An EMPTY stage set made entirely of cut and layered coloured paper, photographed straight on as a miniature paper theatre: "
    "the same hand-made paper-craft look, colours and candlelight as the reference picture, which shows the same crumbling gothic house. "
    "Absolutely no people, no characters, no puppets, no faces except in framed portraits, no animals. No text, no letters, no logos. "
    "Flat frontal view at eye level, wide 16:9. The floor is a level strip across the bottom fifth of the picture, clear of furniture, so puppets can stand on it. "
    "Keep the middle of the picture simple and a little darker, so characters in front of it read clearly. "
)
ROOMS = {
    "parlour": "The parlour: dark carved wood panelling, peeling sage-green damask wallpaper, a big stone fireplace with a low fire at the far left, a tall gothic window with blue moonlight at the far right behind burgundy velvet curtains, two gilt-framed gloomy portraits, candle sconces. The centre of the back wall, above waist height, is a broad EMPTY stretch of bare panelling with nothing hanging on it.",
    "study": "The study: a cramped room with sagging bookshelves of old leather books on the left, a round cobwebbed window with moonlight, wallpaper in faded burgundy, stacks of yellow paper notes, a dim green-shaded lamp on the wall, and an EMPTY middle and floor with no desk.",
    "nook": "A close view of one corner of the parlour used for filmed interviews: a single huge worn wine-red velvet wing-backed armchair's back is NOT present; only the wall: dark wood panelling, peeling sage wallpaper, one small oval portrait high up at the right, one lit candelabra at the far left, heavy burgundy curtain edge at the far right. Soft pool of warm light in the middle.",
    "attic": "The attic at night, seen from below: big dark timber rafters running straight across the upper third of the picture from edge to edge, sloping roof boards, a round window with a big pale moon at the centre back, cobwebs, old trunks at the far edges.",
    "crypt": "The cellar where they sleep: a stone vaulted crypt with four upright closed wooden coffins leaning side by side along the back wall, evenly spaced, each with a different carved lid, wall candles, cold blue light from a high small barred window.",
    "dressing": "A dressing room: burgundy damask wallpaper, and in the middle of the back wall one very large ornate gilt-framed mirror, tall and wide, whose glass is dark and shows only an empty dim room. Candles on either side, a velvet curtain at the left edge.",
    "roof": "Outside on the roof terrace at the very end of the night: a low stone balustrade across the picture, chimney pots, crooked slate roofs and bare trees beyond, a huge deep blue night sky with stars and the first thin band of orange along the horizon.",
    "cottage": "Outside, at night: the front of a small, well-kept, friendly cottage seen straight on. A white plaster wall with dark beams, a thatched roof edge across the top, one glowing round window with flower boxes at the left, one glowing round window at the right, neat shrubs, lanterns, a cobbled path across the bottom fifth. The MIDDLE THIRD of the wall is completely plain, empty plaster with NO door, because a door is added later. Deep blue night sky at the edges.",
    "cosy": "Inside a small, warm, cheerful cottage: pale wood panelling, a stone hearth with a bright fire at the far left, shelves of handmade clay pots and mugs, knitted blankets, a round window with closed blinds at the far right, pot plants, warm golden lamplight. Tidy and happy, the opposite of the gloomy house in the reference. The middle of the back wall is plain and empty.",
    "workshop": "Helga's pottery workshop and craft shed at night: warm pale wood walls, shelves of colourful clay pots, hanging paintbrushes, jars of green, yellow and pink paint, bunting made of knitted triangles, a kiln glowing orange at the far left, a round window with a moon at the far right. Cheerful and tidy. The middle of the back wall is plain and empty.",
    "dining": "The gloomy house's long dining hall: dark panelling, deep red damask, a big unlit chandelier of paper bones at the very top, tall candelabras, a large open casement window with moonlight and blowing thin curtains at the far right, a grandfather clock at the far left. NO table and no chairs: the middle and the floor are empty.",
    "drive": "Outside the front of the crumbling gothic mansion at night: a gravel drive across the bottom fifth, the mansion's stone front with glowing windows and a big arched front door at the far left, iron gates and bare trees at the far right, a huge moon, drifting mist, bats in the distance. The middle is open and empty.",
    "seaside": "A bright sunny British seaside made of cut paper, in full daylight: yellow sand across the bottom fifth, turquoise sea with white paper waves, blue sky with a big smiling-warm yellow sun (no face), striped beach huts at the far right, a pier in the distance, seagull-free. Cheerful, completely unlike the gloomy reference, but the same paper-craft technique.",
    "morning": "The same parlour as in the reference, in full morning sunlight: curtains wide open at the right, golden sunbeams across dark panelling, sage-green peeling wallpaper, fireplace at the far left burnt out, candles out, dust glowing in the air, peaceful and warm. The centre of the back wall is a broad EMPTY stretch of bare panelling.",
}

TALL = LOOK.replace("Flat frontal view at eye level, wide 16:9. The floor is a level strip across the bottom fifth of the picture, clear of furniture, so puppets can stand on it. ",
                    "Flat frontal view, a TALL upright 9:16 picture with a very high wall. The floor is a level strip across the bottom quarter of the picture, clear of furniture, so puppets can stand on it. "
                    "The upper half is plain, dim wall with little detail, because things get hung over it. ")
ROOMS |= {
    "tall-crypt": "The cellar where they sleep: a high stone-vaulted crypt, wall candles at the far left and far right edges, a small high barred window near the top right with the first pink light of dawn in it. The MIDDLE of the back wall is completely empty stone with NO coffins, because a coffin is added later.",
    "tall-hall": "The entrance hall just inside the gloomy house: dark carved wood panelling, peeling sage-green damask wallpaper above it, heavy burgundy velvet curtains drawn shut at the far left and far right edges, a candle sconce on each side. The MIDDLE THIRD of the back wall is completely plain, empty panelling with NO door, because a door is added later.",
    "tall-nook": "One wall of the parlour used for filmed interviews: dark wood panelling to waist height, peeling sage-green damask wallpaper above, one small oval portrait high up at the right, one lit candelabra at the far left edge, a heavy burgundy curtain at the far right edge. A soft pool of warm light in the middle.",
    "tall-garden": "Helga's back garden at night: the plain white plaster side of a small friendly cottage with dark beams and a thatched roof edge across the top, a tidy stack of chopped firewood against the wall at the far left, sunflowers and clay pots at the far right edge, a lantern glowing. The middle of the wall is plain and empty. Short grass across the bottom quarter.",
}


def main() -> None:
    reference = io.BytesIO()
    Image.open(HERE.parent / "art/flat/lineup.webp").convert("RGB").resize((1376, 774)).save(reference, "PNG")
    names = sys.argv[1:] or [n for n in ROOMS if not (HERE / f"art/{n}.jpg").exists()]
    for name in names:
        tall = name.startswith("tall-")
        picture = request_image(f"{TALL if tall else LOOK}{ROOMS[name]}", "9:16" if tall else "16:9", False, reference=reference.getvalue()).convert("RGB")
        # A little more than the screen (1920 by 1080, or a Short's 1080 by 1920), so a shake never shows an edge.
        W, H = (1140, 1980) if tall else (1980, 1140)
        w, h = picture.size
        k = max(W / w, H / h)
        picture = picture.resize((round(w * k), round(h * k)), Image.LANCZOS)
        x, y = (picture.width - W) // 2, (picture.height - H) // 2
        picture.crop((x, y, x + W, y + H)).save(HERE / f"art/{name}.jpg", quality=86)
        print("painted", name, flush=True)


if __name__ == "__main__":
    main()
