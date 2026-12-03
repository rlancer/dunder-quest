"""Generate the backdrops and the cast's portraits.

Uses the Dunder Quest scenery helpers (the request and the pixel pass) from
../../dunder-quest/tools/generate_scenery.py, with this game's prompts. The
prompts describe an original container port, a blue shipping container and
the room inside it, a lighthouse, a robot foundry and a flagship, and an
original cast; they never name or describe any show, its sets, its props,
its monsters or its actors. Raw output lands in tools/generated/, pixel art
in assets/backgrounds/ and assets/sprites/. Never prints the key.

    python tools/scenery.py                  # generate everything missing
    python tools/scenery.py docks kit        # just these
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
    "16-bit pixel art video game background, chunky readable shapes, a night palette of deep container blue, "
    "navy, sodium-lamp amber, hi-vis yellow, rust orange and steel grey, moody but a little comic, no people, "
    "no text, no letters, no numbers, no writing, no signs with words, no logos, no watermark, no UI."
)
PORTRAIT = (
    "Pixel art character portrait for a comic science-fiction adventure video game dialogue box: head and "
    "shoulders bust, facing three-quarters toward the viewer, big readable expressive face, bold dark outline, "
    "flat shading, limited palette, 16-bit console style, centered, filling most of the frame, plain fully "
    "transparent background, no text, no letters, no frame, no border. An original character, not resembling any "
    "real person, actor or existing fictional character. The character: "
)

# name -> (prompt, aspect, transparent, size, colors)
JOBS: dict[str, tuple[str, str, bool, tuple[int, int], int]] = {
    "title": (
        "Key art for a comic pixel-art game title screen: a container port at night. On the left third of the "
        "picture one plain corrugated blue steel shipping container stands alone on wet concrete under a sodium "
        "lamp, its double doors slightly ajar with warm golden light and a little mist spilling out, far more "
        "light than a box that size should hold. Behind it, stacks of dull grey and rust containers and the "
        "legs of a gantry crane. The right two thirds are a calm deep navy night sky with a few stars and "
        "far-off harbour lights, left empty for a title and a menu. No people. " + STYLE, "16:9", False, (480, 270), 48),
    "docks": (
        "A vast container port at three in the morning, seen straight-on: tall stacks of shipping containers in "
        "rust red, grey and green receding in rows, giant gantry cranes with amber warning lights against a "
        "navy sky, sodium lamps on tall poles throwing pools of amber light on wet concrete, a small lit "
        "clerk's cabin with a window on the right, puddles and painted lane lines in the lower third. Quiet "
        "and enormous. No people. " + STYLE, "16:9", False, (480, 270), 48),
    "berth": (
        "A container port berth at night, seen straight-on and close: one plain corrugated blue steel shipping "
        "container sitting alone in the middle of an empty painted bay on wet concrete, a faint glow leaking "
        "round the edges of its closed double doors, a thin mist round its base, a sodium lamp overhead, "
        "stacks of ordinary rust and grey containers dark on either side. Mysterious, a little funny. "
        "No people. " + STYLE, "16:9", False, (480, 270), 48),
    "crate": (
        "The impossible room inside a shipping container, seen straight-on: the corrugated blue steel walls of "
        "a container opening out into a huge cosy workshop far too big to fit, with a round brass and wood "
        "control desk in the middle covered in chunky switches, dials, a ship's wheel and a glowing green "
        "glass screen, cables looping up to a ceiling lost in shadow, shelves of crates and jars, a tea "
        "kettle steaming on a little stove, a worn armchair, warm amber lamps against the blue walls. A "
        "riveted steel floor in the lower third. No people. " + STYLE, "16:9", False, (480, 270), 48),
    "lighthouse": (
        "A lonely lighthouse on a black rock in a rough sea at night, seen straight-on: a tall white and red "
        "banded tower with its lamp room dark, a heavy riveted iron door at its foot sealed with chains, "
        "waves breaking on the rocks, a stormy navy and teal sky with a gap of moonlight, a small wooden "
        "jetty and stone steps in the lower third. No people. " + STYLE, "16:9", False, (480, 270), 48),
    "foundry": (
        "The inside of a huge robot factory, seen straight-on: an assembly line running left to right with "
        "robotic arms on gantries, glowing orange furnaces and crucibles of molten metal, steam vents, "
        "hazard-striped walkways, racks of identical boxy machine shells waiting in rows in the shadows, "
        "pipes and chimneys overhead, sparks. Rust orange and furnace glow against cold blue steel. A steel "
        "grating floor in the lower third. No people, no robots in the foreground. " + STYLE, "16:9", False, (480, 270), 48),
    "flagship": (
        "The bridge of a gigantic container ship turned warship sailing through a storm of stars, seen "
        "straight-on from inside: a wide curved window onto deep space with green and violet nebula clouds "
        "and a long fleet of container ships with running lights trailing away into the distance, a raised "
        "captain's chair like a throne with its back to the viewer, banks of brass consoles and green glass "
        "screens on either side, black and gold banners. A polished dark deck in the lower third. Grand and "
        "sinister, faintly ridiculous. No people. " + STYLE, "16:9", False, (480, 270), 48),
    "pruners": (
        "A night scene in a container port, seen straight-on: three big industrial robots advancing in a row "
        "between stacks of shipping containers. Each robot is built like a rusty orange forklift truck crossed "
        "with a crab: a boxy cab body with a single glowing red slit visor, yellow and black hazard stripes, "
        "caterpillar tracks, and two huge garden-shear blades held up on hydraulic arms. Sparks and cut steel "
        "at their feet, their red visors the brightest thing in the picture. Menacing and a bit silly. No "
        "people. " + STYLE, "16:9", False, (480, 270), 48),
    "docker": (PORTRAIT + "a wiry, twinkly-eyed, eccentric dock engineer in his fifties with a short grey beard "
               "and wild salt-and-pepper hair, a yellow hard hat pushed back on his head, round brass welding "
               "goggles up on the hat, a delighted grin, wearing a navy blue workman's donkey jacket with orange "
               "hi-vis shoulder patches over a cream cable-knit jumper.", "1:1", True, (96, 96), 28),
    "kit": (PORTRAIT + "a sharp, sceptical night-shift shipping clerk in her late twenties with brown skin, "
            "short black curly hair under an orange knitted beanie, one eyebrow raised, an unimpressed half "
            "smile, a pencil behind her ear, wearing a hi-vis yellow vest with silver reflective stripes over "
            "a grey hoodie.", "1:1", True, (96, 96), 28),
    "pid": (PORTRAIT + "a small friendly robot dog shaped like a scruffy terrier, built from a dented round blue "
            "oil drum with rivets, one big round amber lamp for an eye, one floppy ear made from a rubber "
            "flap and one stiff aerial ear, a little speaker grille for a mouth, a spring for a neck, head "
            "tilted, looking helpful.", "1:1", True, (96, 96), 28),
    "pruner": (PORTRAIT + "a menacing industrial robot built like a rusty orange forklift truck crossed with a "
               "crab: a boxy square cab for a head and body with a single glowing red horizontal slit visor, "
               "yellow and black hazard stripes, exhaust stacks, and two huge garden-shear blades raised on "
               "hydraulic arms either side of it. Angular, heavy, rusty, a bit silly.", "1:1", True, (96, 96), 28),
    "root": (PORTRAIT + "a suave, imperious fleet admiral in her sixties with a sharp silver bob, pale skin, a "
             "thin amused smile and one arched eyebrow, wearing a black greatcoat with a high collar, gold "
             "braid on the shoulders and a small gold key on a chain round her neck.", "1:1", True, (96, 96), 28),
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
