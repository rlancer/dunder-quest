"""Generate the backdrops and the cast's portraits.

Uses the Dunder Quest scenery helpers (the request and the pixel pass) from
../../dunder-quest/tools/generate_scenery.py, with this game's prompts. The
prompts describe original building sites (a seaside townhouse, a back-to-back
terrace, a barn, a warehouse, a glass house on a cliff) and an original cast
of home-building-programme types; they never name or describe any show, its
presenter or its actors. Raw output lands in
tools/generated/, pixel art in assets/backgrounds/ and assets/sprites/. Never
prints the key.

    python tools/scenery.py                  # generate everything missing
    python tools/scenery.py site hugh        # just these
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
    "16-bit pixel art video game background, chunky readable shapes, a British palette of slate grey, wet "
    "concrete, blueprint blue, raw oak, field green and hi-vis orange, soft overcast light, a little comic, no "
    "people, no text, no letters, no writing, no signs with words, no logos, no watermark, no UI."
)
PORTRAIT = (
    "Pixel art character portrait for a comic British home-building TV programme video game dialogue box: head "
    "and shoulders bust, facing three-quarters toward the viewer, big readable expressive face, bold dark "
    "outline, flat shading, limited palette, 16-bit console style, centered, filling most of the frame, plain "
    "fully transparent background, no text, no letters, no frame, no border. An original character, not "
    "resembling any real person, presenter or actor. The character: "
)

# name -> (prompt, aspect, transparent, size, colors)
JOBS: dict[str, tuple[str, str, bool, tuple[int, int], int]] = {
    "title": (
        "Key art for a comic pixel-art game title screen: on the left third, a half-built modern house on a "
        "muddy hillside in the English countryside, its timber frame and one huge glass wall up, scaffolding "
        "round it, a yellow digger parked beside it, a blue tarpaulin flapping, a single orange traffic cone. "
        "Heavy grey rain clouds with one bright gap of sun breaking through. The right two thirds are rolling "
        "green fields under the sky, left fairly empty for a title and a menu. No people. "
        + STYLE, "16:9", False, (480, 270), 48),
    "site": (
        "A muddy building site in a green English field on a drizzly day, seen from the gate: concrete "
        "foundations poured in the shape of a house with no walls yet, stacks of breeze blocks and timber under "
        "a blue tarpaulin, a cement mixer, puddles reflecting the grey sky, a site cabin to one side, hedges and "
        "a hill behind. No people. " + STYLE, "16:9", False, (480, 270), 48),
    "office": (
        "Inside a cramped site office in a portable cabin on a rainy day: a big drafting table with a blueprint "
        "pinned to it, rolls of drawings in a bin, a hard hat and a hi-vis vest on a hook, a kettle and three "
        "mismatched mugs on a filing cabinet, a calendar with no words, rain streaking the small window onto a "
        "muddy field. No people. " + STYLE, "16:9", False, (480, 270), 48),
    "hastings": (
        "A tall, narrow Victorian seaside townhouse being renovated on a steep street in an English seaside "
        "town, its front door open onto a long narrow hallway, scaffolding up the front, a skip outside full of "
        "old plaster, grey sea and a pier in the distance, seagulls on the chimney pots, a squall coming in. No "
        "people. " + STYLE, "16:9", False, (480, 270), 48),
    "leeds": (
        "A row of red-brick back-to-back terraced houses in a northern English city on a damp evening, one of "
        "them gutted for a new kitchen, its back wall open to show a very narrow galley kitchen half fitted with "
        "steel worktops, washing lines across the cobbled back street, warm light from neighbours' windows. No "
        "people. " + STYLE, "16:9", False, (480, 270), 48),
    "devon": (
        "An old stone barn in the Devon countryside being converted into a home, its huge cart-door opening now "
        "a wall of glass, a new oak frame showing inside, a thatched roof half re-done, a muddy farmyard with "
        "two dog bowls by the door, green hills and a hedge of wild flowers, soft drizzle. No people. "
        + STYLE, "16:9", False, (480, 270), 48),
    "bristol": (
        "A vast empty Victorian red-brick tobacco warehouse being turned into one enormous open-plan home: cast "
        "iron columns in a long row, tall arched windows onto a harbour with coloured houses on the hill beyond, "
        "a single sofa marooned in the middle of a huge concrete floor, crates of vinyl records, a laptop on a "
        "trestle table. No people. " + STYLE, "16:9", False, (480, 270), 48),
    "cornwall": (
        "A daring modern house made almost entirely of glass on the edge of a Cornish clifftop, its glass walls "
        "half fitted and the rest leaning in crates, an Atlantic gale whipping the sea white below, rain "
        "sheeting sideways, a lighthouse far off, gorse on the cliff. No people. " + STYLE, "16:9", False,
        (480, 270), 48),
    "hugh": (PORTRAIT + "a friendly, inquisitive TV presenter and architecture writer in his late forties with "
             "close-cropped dark hair going grey at the sides, a neat short beard, round tortoiseshell glasses, "
             "one eyebrow raised in amused doubt, wearing a crumpled oatmeal linen jacket over a white shirt and a "
             "loose blue scarf.", "1:1", True, (96, 96), 28),
    "al": (PORTRAIT + "a huge, cheerful site foreman in his fifties with a shaved head, a bushy ginger beard and "
           "a broad grin, a pencil behind one ear, wearing a hi-vis orange vest over a muddy grey hoodie and a "
           "white hard hat pushed back.", "1:1", True, (96, 96), 28),
    "fern": (PORTRAIT + "a brisk, determined woman in her forties with a short silver-blonde bob, bright eyes and "
             "a confident smile, wearing a yellow raincoat with the hood down, holding up a paper napkin with a "
             "sketch on it.", "1:1", True, (96, 96), 28),
    "nigel": (PORTRAIT + "a cheerful, slightly smug man in his fifties with a ruddy round face, a bald head with "
              "a fringe of brown hair, a big moustache, wearing a green waxed jacket over a checked shirt.",
              "1:1", True, (96, 96), 28),
    "priya": (PORTRAIT + "an exacting chef in her late thirties with long black hair tied back tightly, sharp "
              "dark eyes and a small precise smile, wearing a crisp white chef's jacket, a tape measure round "
              "her neck.", "1:1", True, (96, 96), 28),
    "hattie": (PORTRAIT + "a practical, dry-humoured farmer's daughter in her thirties with curly auburn hair "
               "under a knitted beanie, freckles and a wry half smile, wearing a navy fleece over a checked "
               "flannel shirt.", "1:1", True, (96, 96), 28),
    "tom": (PORTRAIT + "a gentle, soft-spoken carpenter in his thirties with shaggy fair hair, a short scruffy "
            "beard and kind tired eyes, wearing a cream cable-knit jumper with sawdust on it.", "1:1", True,
            (96, 96), 28),
    "marcus": (PORTRAIT + "a nervous, overconfident first-time self-builder in his early thirties with gelled "
               "black hair, wide anxious eyes and a forced grin, wearing a slim navy suit jacket over a t-shirt, "
               "clutching a tablet showing a spreadsheet of coloured cells.", "1:1", True, (96, 96), 28),
    "anouk": (PORTRAIT + "a calm, elegant woman in her fifties with a grey pixie crop, high cheekbones and an "
              "amused look, wearing a black roll-neck jumper and chunky red-framed glasses.", "1:1", True,
              (96, 96), 28),
    "julian": (PORTRAIT + "a tall, grand, bookish man in his sixties with swept-back white hair, a long thin "
               "face and a bow tie, wearing a tweed jacket with elbow patches, a pair of reading glasses on a "
               "cord round his neck.", "1:1", True, (96, 96), 28),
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
