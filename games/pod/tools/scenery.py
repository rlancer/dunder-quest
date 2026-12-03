"""Generate the backdrops and the cast's portraits.

Uses the Dunder Quest scenery helpers (the request and the pixel pass) from
../../dunder-quest/tools/generate_scenery.py, with this game's prompts. The
prompts describe an original white cruise ship of the late 1970s and an
original crew and passengers; they never name or describe any show, its
sets, its ship or its actors, and every portrait is asked to resemble no
real person. Raw output lands in tools/generated/, pixel art in
assets/backgrounds/ and assets/sprites/. Never prints the key.

    python tools/scenery.py                  # generate everything missing
    python tools/scenery.py pier coral       # just these
    python tools/scenery.py --install        # redo the pixel pass only

The portraits are one set: if one is regenerated, look at it beside the rest.
"""

from __future__ import annotations

import sys
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT.parent / "dunder-quest" / "tools"))
sys.path.insert(0, str(HERE))

import generate_scenery as base  # noqa: E402
from common import api  # noqa: E402

RAW = HERE / "generated"
BACKDROPS = ROOT / "assets" / "backgrounds"
SPRITES = ROOT / "assets" / "sprites"

STYLE = (
    "16-bit pixel art video game background, chunky readable shapes, a bright late-1970s palette of white, "
    "ocean blue, navy, sunset orange, coral pink, turquoise and brass, sunny and a little comic, no people, "
    "no text, no letters, no numbers, no writing, no signs with words, no logos, no watermark, no UI."
)
PORTRAIT = (
    "Pixel art character portrait for a comic romantic-comedy video game dialogue box: head and shoulders "
    "bust, facing three-quarters toward the viewer, big readable expressive face, bold dark outline, flat "
    "shading, limited palette, 16-bit console style, centered, filling most of the frame, plain fully "
    "transparent background, no text, no letters, no frame, no border. An original character, not resembling "
    "any real person, actor or existing fictional character. The character: "
)

# name -> (prompt, aspect, transparent, size, colors)
JOBS: dict[str, tuple[str, str, bool, tuple[int, int], int]] = {
    "title": ('Key art for a comic pixel-art game title screen: a gleaming white cruise ship of the late 1970s moored at a pier at sunset, seen from the quay, filling the left half of the picture, with a single raked funnel in orange and navy stripes, rows of round portholes and lit windows, coloured paper streamers and confetti trailing from the rails, a red and white lifebuoy on the quay. The right half is open sunset sky over calm sea, peach, orange and pink fading to deep blue, left empty for a title and a menu. No people.' + " " + STYLE, "16:9", False, (480, 270), 48),
    "board": ("A cruise ship's promenade deck at dusk seen along its length: varnished teak boards, white rails, a row of empty striped deck chairs, round brass-rimmed portholes on a white bulkhead, a red and white lifebuoy on the wall, the sea and an orange and violet sunset beyond the rail. Calm and open in the middle, for notices pinned over it. No people." + " " + STYLE, "16:9", False, (480, 270), 48),
    "harbour": ('A busy cruise harbour on a sunny late afternoon, seen from the water: a big white 1970s cruise liner with a striped orange and navy funnel at its berth, gulls, little tugboats, a terminal building with flags, palm trees and white apartment blocks on the hills behind, a sky of warm gold and pale blue. No people close up.' + " " + STYLE, "16:9", False, (480, 270), 48),
    "pier": ('Sailing day at a cruise pier, seen from the quay: the white steel side of a cruise ship rising out of the left of the picture with a gangway sloping up to an open door, rows of portholes, coloured streamers and balloons, luggage trolleys stacked with old leather suitcases and hat boxes, a striped awning over a check-in desk, bunting, bright afternoon sun. No people.' + " " + STYLE, "16:9", False, (480, 270), 48),
    "bridge": ("The bridge of a 1970s cruise ship: a wide curved row of big windows looking out over the bow at open blue sea and sky, a polished wooden ship's wheel in the middle, brass telegraphs and dials, a radar screen glowing green, chart table with a rolled chart and dividers, white and navy paintwork with brass fittings. Bright, clean, orderly. No people." + " " + STYLE, "16:9", False, (480, 270), 48),
    "bar": ('A cosy 1970s cruise ship cocktail lounge in the evening: a curved bar of polished wood with a brass foot rail and round leather stools, shelves of bottles lit amber from below, round portholes with a moonlit sea outside, little round tables with lamps, a small stage with a gold curtain and a harp standing on it. Warm and inviting. No people.' + " " + STYLE, "16:9", False, (480, 270), 48),
    "lido": ('The lido deck of a cruise ship at night, set up for a disco: a turquoise swimming pool glowing from below, a raised dance floor of coloured light-up squares in pink, orange and violet, a mirror ball strung above it scattering spots of light, strings of coloured bulbs to the funnel, a band stand with drums and amplifiers, the starry sea beyond the rails. Exciting and a bit kitsch. No people.' + " " + STYLE, "16:9", False, (480, 270), 48),
    "galley": ("A big gleaming ship's galley: rows of stainless steel counters and hobs, copper pans hanging from racks, steam rising from stockpots, a pass with heat lamps and a brass bell, tickets clipped on a rail, a round porthole showing the sea, white tiles and a red and white checked floor. Busy-looking, bright. No people." + " " + STYLE, "16:9", False, (480, 270), 48),
    "sickbay": ("A ship's sickbay in a 1970s cruise liner during a storm: white walls and a round porthole with rain and grey heaving waves outside, a neatly made examination bed with a pale blue curtain on a rail, a glass medicine cabinet with brown bottles, a desk with a stethoscope and an old telephone, a swaying lamp. Clean and calm inside, wild outside. No people." + " " + STYLE, "16:9", False, (480, 270), 48),
    "coral": (PORTRAIT + 'a brisk, cheerful cruise director in her forties with warm brown skin, a short black bob and cat-eye glasses pushed up on her head, a big confident smile, a clipboard held against her shoulder, wearing a coral-pink blazer with a white collar and a little gold anchor brooch.', "1:1", True, (96, 96), 28),
    "captain": (PORTRAIT + "a tall, lean, kindly ship's captain in his sixties with pale skin, neat silver hair and a short trimmed white beard, a calm faint smile, wearing a white captain's uniform with gold epaulettes and a white peaked cap with a gold anchor badge.", "1:1", True, (96, 96), 28),
    "theo": (PORTRAIT + "a tall, rangy ship's bartender in his fifties with pale freckled skin, a big ginger beard and swept-back ginger hair going grey at the temples, a sly knowing look, wearing a burgundy waistcoat over a white shirt with a black bow tie and a bar towel over one shoulder.", "1:1", True, (96, 96), 28),
    "liv": (PORTRAIT + "a no-nonsense ship's doctor in her thirties with East Asian features, her black hair tied back in a low bun, a raised eyebrow and a dry smile, wearing a white short-sleeved doctor's tunic with a stethoscope round her neck and a pen in the breast pocket.", "1:1", True, (96, 96), 28),
    "penny": (PORTRAIT + "a precise, dry-humoured ship's purser in her fifties with pale skin, a grey bun held with a pencil, half-moon reading glasses on a chain, pursed lips and a ring of keys held up, wearing a navy uniform jacket with brass buttons and a neat white blouse.", "1:1", True, (96, 96), 28),
    "rosalind": (PORTRAIT + 'a beaming bride in her thirties with brown skin and curly dark hair pinned up under a short white veil with a little flower crown, laughing, wearing a simple white 1970s wedding dress with puffed sleeves.', "1:1", True, (96, 96), 28),
    "norman": (PORTRAIT + 'a nervous, gangly groom in his thirties with pale skin, floppy sandy hair, big round wire glasses and a hopeful wobbly smile, wearing a powder-blue 1970s tuxedo with wide lapels, a ruffled shirt and a carnation buttonhole.', "1:1", True, (96, 96), 28),
    "rex": (PORTRAIT + 'a shy, gentle harpist in his forties with dark brown skin, a neat short afro and a thin moustache, looking up hopefully, wearing a lilac velvet jacket and a silk cravat, a small gold harp brooch on his lapel.', "1:1", True, (96, 96), 28),
    "dolly": (PORTRAIT + 'a glamorous, flustered widow in her sixties with pale skin, a towering platinum-blonde beehive, big pearl earrings and lots of blue eyeshadow, a hand to her chest, wearing a sequinned emerald-green evening gown and a feather boa.', "1:1", True, (96, 96), 28),
    "duke": (PORTRAIT + "a flamboyant disco bandleader in his forties with olive skin, a big black moustache and glossy black hair in a pompadour, a huge grin, wearing a white sparkly suit with an enormous collar open over a gold medallion, holding a conductor's baton.", "1:1", True, (96, 96), 28),
    "bastien": (PORTRAIT + "a gloomy, proud ship's chef in his fifties with pale skin, a drooping grey moustache and heavy eyebrows, arms folded, wearing a tall white chef's toque and a white double-breasted chef's jacket with a red neckerchief.", "1:1", True, (96, 96), 28),
    "morty": (PORTRAIT + 'a sweet, anxious passenger in his late twenties with tan skin and a curly brown mullet, sweating, clutching a small velvet ring box, wearing a mustard-yellow 1970s three-piece suit with wide lapels and a brown kipper tie.', "1:1", True, (96, 96), 28),
}


def is_portrait(name: str) -> bool:
    return JOBS[name][2]


def install(name: str) -> None:
    _prompt, _aspect, transparent, size, colors = JOBS[name]
    raw = Image.open(RAW / f"{name}.png").convert("RGBA")
    if transparent:
        # Crop to what's drawn, then pad square, so every bust fills its box.
        box = raw.getchannel("A").point(lambda a: 255 if a >= 128 else 0).getbbox()
        if box:
            raw = raw.crop(box)
        side = max(raw.size)
        square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        square.paste(raw, ((side - raw.width) // 2, side - raw.height))
        raw = square
    art = base.pixelate(raw, size, colors, transparent)
    out = SPRITES if transparent else BACKDROPS
    out.mkdir(parents=True, exist_ok=True)
    art.save(out / f"{name}.png")
    print("installed", name, flush=True)


def generate(name: str, url: str, key: str) -> str:
    prompt, aspect, transparent, _size, _colors = JOBS[name]
    image = base.request_image(url, key, prompt, aspect, transparent)
    RAW.mkdir(parents=True, exist_ok=True)
    image.save(RAW / f"{name}.png")
    install(name)
    return name


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    names = args or [n for n in JOBS if not ((SPRITES if is_portrait(n) else BACKDROPS) / f"{n}.png").exists()]
    if "--install" in sys.argv:
        for name in args or list(JOBS):
            if (RAW / f"{name}.png").exists():
                install(name)
        return
    url, key = base.credentials() if base.uses_grok() else api()
    with ThreadPoolExecutor(max_workers=5) as pool:
        futures = {pool.submit(generate, name, url, key): name for name in names}
        for future in as_completed(futures):
            try:
                future.result()
            except Exception as exc:  # noqa: BLE001
                print("failed", futures[future], str(exc)[:300].replace(key, "[REDACTED]"), flush=True)


if __name__ == "__main__":
    main()
