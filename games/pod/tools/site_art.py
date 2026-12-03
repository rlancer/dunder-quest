"""Make the site's art for The Love Pod.

Copies the screenshots the page uses out of tests/shots/ (made by
`godot --path . res://tests/shots.tscn`, which needs a window; in a cloud
session, under `xvfb-run`) into site/static/img/pod/, the cast's portraits
beside them, and paints the social card (1200x630) from the title's art and
the game's own fonts.

    python tools/site_art.py
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
REPO = ROOT.parent.parent
SHOTS = ROOT / "tests" / "shots"
OUT = REPO / "site" / "static" / "img" / "pod"
OG = REPO / "site" / "static" / "img" / "og" / "pod.png"
FONTS = ROOT / "assets" / "fonts"

# Part of a screenshot's name -> the name the page uses.
PAGE = {
    "_title.png": "title", "prologue_5": "intro", "card_deployment": "card", "1c_clipboard_1": "pier",
    "2b_clipboard_1": "bar", "3b_missed": "lido", "4b_clipboard_1": "galley", "5d_missed": "sickbay",
}
CAST = ["coral", "captain", "theo", "penny", "liv"]

CREAM = (250, 245, 230)
AMBER = (249, 154, 51)
AMBER_LIGHT = (255, 214, 143)
NAVY = (8, 21, 43)
BLUE = (107, 163, 219)
GLASS = (8, 15, 23)
GLASS_TEXT = (219, 240, 235)
DIM = (120, 140, 170)
RUST = (217, 77, 84)


def shots() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for part, name in PAGE.items():
        found = sorted(p for p in SHOTS.glob("*.png") if part in p.name)
        if not found:
            raise SystemExit(f"no screenshot matching {part}: run tests/shots.tscn first")
        Image.open(found[0]).convert("RGB").resize((960, 540), Image.NEAREST).save(OUT / f"{name}.png", optimize=True)
        print(f"{name}.png <- {found[0].name}")
    for who in CAST:
        art = Image.open(ROOT / "assets" / "sprites" / f"{who}.png").convert("RGBA")
        art.resize((192, 192), Image.NEAREST).save(OUT / f"cast_{who}.png", optimize=True)
        print(f"cast_{who}.png")


def card() -> None:
    art = Image.open(ROOT / "assets" / "backgrounds" / "title.png").convert("RGB")
    card = art.resize((1200, 675), Image.NEAREST).crop((0, 22, 1200, 652)).convert("RGBA")
    # Darken the right-hand side, so the words read over the art.
    shade = Image.new("RGBA", card.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    for x in range(520, 1200):
        sd.line((x, 0, x, 630), fill=(*NAVY, min(215, int((x - 520) * 0.9))))
    card.alpha_composite(shade)
    d = ImageDraw.Draw(card)
    script = lambda size: ImageFont.truetype(str(FONTS / "Pacifico.ttf"), size)  # noqa: E731
    mono = ImageFont.truetype(str(FONTS / "VT323.ttf"), 44)
    small = ImageFont.truetype(str(FONTS / "VT323.ttf"), 36)
    left = 640

    def put(at: tuple[int, int], words: str, font: ImageFont.FreeTypeFont, fill: tuple[int, int, int]) -> None:
        d.text((at[0] + 5, at[1] + 5), words, font=font, fill=(3, 6, 14))
        d.text(at, words, font=font, fill=fill)

    put((left, 4), "The", script(56), AMBER_LIGHT)
    put((left + 20, 60), "Love Pod", script(104), CREAM)
    put((left, 262), "Write it down. Hand it in.", mono, CREAM)
    words = "Learn Kubernetes"
    d.rectangle((left, 318, left + 32 + int(d.textlength(words, font=small)), 364), fill=AMBER)
    d.text((left + 16, 322), words, font=small, fill=NAVY)
    put((left, 380), "a __dunder_quest__ game", small, AMBER_LIGHT)
    # A console, so the card says what kind of game it is.
    glass = (left, 436, 1168, 606)
    d.rectangle(glass, fill=GLASS, outline=BLUE, width=3)
    lines = [
        [("$ ", AMBER), ("kubectl apply -f clipboard.yaml", CREAM)],
        [("deployment.apps/band created", GLASS_TEXT)],
        [("$ ", AMBER), ("kubectl get deployments", CREAM)],
        [("band   3/3     3            3", GLASS_TEXT)],
    ]
    for row, words_on in enumerate(lines):
        x = left + 20
        for word, fill in words_on:
            d.text((x, 444 + row * 38), word, font=small, fill=fill)
            x += int(d.textlength(word, font=small))
    # The captain and Coral, on the quay.
    for who, x in (("captain", 20), ("coral", 250)):
        face = Image.open(ROOT / "assets" / "sprites" / f"{who}.png").convert("RGBA").resize((288, 288), Image.NEAREST)
        card.alpha_composite(face, (x, 630 - 288))
    OG.parent.mkdir(parents=True, exist_ok=True)
    card.convert("RGB").save(OG, optimize=True)
    print(f"og/pod.png {card.size[0]}x{card.size[1]}")


if __name__ == "__main__":
    shots()
    card()
