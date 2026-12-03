"""Make the site's art for Grid Designs.

Copies the screenshots the page uses out of tests/shots/ (made by
`godot --path . res://tests/shots.tscn`, which needs a window; in a cloud
session, under `xvfb-run`) into site/static/img/grid/, the cast's portraits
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
OUT = REPO / "site" / "static" / "img" / "grid"
OG = REPO / "site" / "static" / "img" / "og" / "grid.png"
FONTS = ROOT / "assets" / "fonts"

# Part of a screenshot's name -> the name the page uses.
PAGE = {
    "_title.png": "title", "prologue_4": "intro", "card_space": "card", "1d_missed": "hall",
    "2c_card": "kitchen", "3d_card": "barn", "4d_card": "warehouse", "5d_card": "glassbox",
}
CAST = ["hugh", "al", "fern", "nigel", "priya", "hattie", "tom", "marcus", "anouk", "julian"]

CREAM = (244, 241, 232)
ORANGE = (232, 130, 42)
ORANGE_LIGHT = (255, 178, 102)
SLATE = (27, 36, 48)
INK = (20, 27, 36)
PAPER = (238, 243, 248)
BLUE = (47, 93, 158)
GREEN = (46, 125, 74)
RED = (181, 60, 46)
PIECES = [(133, 104, 176), (86, 133, 201), (66, 150, 132), (214, 160, 66)]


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
    shade = Image.new("RGBA", card.size, (0, 0, 0, 0))
    ImageDraw.Draw(shade).rectangle((612, 0, 1200, 630), fill=(*SLATE, 150))
    card.alpha_composite(shade)
    d = ImageDraw.Draw(card)
    josefin = ImageFont.truetype(str(FONTS / "JosefinSans.ttf"), 112)
    josefin.set_variation_by_axes([700])
    josefin_small = ImageFont.truetype(str(FONTS / "JosefinSans.ttf"), 84)
    josefin_small.set_variation_by_axes([700])
    mono = ImageFont.truetype(str(FONTS / "VT323.ttf"), 44)
    small = ImageFont.truetype(str(FONTS / "VT323.ttf"), 36)
    left = 640

    def put(at: tuple[int, int], words: str, font: ImageFont.FreeTypeFont, fill: tuple[int, int, int]) -> None:
        d.text((at[0] + 5, at[1] + 5), words, font=font, fill=(10, 14, 20))
        d.text(at, words, font=font, fill=fill)

    put((left - 4, 18), "GRID", josefin, ORANGE)
    put((left, 128), "DESIGNS", josefin_small, CREAM)
    put((left, 226), "Write the rule. The house", mono, CREAM)
    put((left, 262), "lays itself out.", mono, CREAM)
    words = "Learn CSS flexbox and grid"
    d.rectangle((left, 312, left + 32 + int(d.textlength(words, font=small)), 356), fill=BLUE)
    d.text((left + 16, 314), words, font=small, fill=CREAM)
    put((left, 372), "a __dunder_quest__ game", small, ORANGE_LIGHT)
    # A stylesheet and the room it lays out, so the card says what kind of game it is.
    sheet = (left, 424, 930, 604)
    d.rectangle(sheet, fill=PAPER, outline=(150, 160, 175), width=3)
    for row, (word, fill) in enumerate([(".room {", INK), ("  display: flex;", RED), ("  justify-content:", GREEN),
                                        ("    space-between;", GREEN), ("}", INK)]):
        d.text((left + 14, 428 + row * 34), word, font=small, fill=fill)
    plan = (942, 424, 1168, 604)
    d.rectangle(plan, fill=BLUE, outline=(30, 58, 100), width=3)
    room = (954, 470, 1156, 558)
    d.rectangle(room, fill=(214, 228, 244), outline=(60, 66, 78), width=4)
    for i, (w, h) in enumerate([(40, 70), (60, 44), (44, 58)]):
        x = [room[0] + 4, (room[0] + room[2]) // 2 - 30, room[2] - 4 - 44][i]
        d.rectangle((x, room[1] + 4, x + w, room[1] + 4 + h), fill=PIECES[i], outline=tuple(c // 2 for c in PIECES[i]), width=2)
    # Hugh and Big Al, on site.
    for who, x in (("al", 20), ("hugh", 260)):
        face = Image.open(ROOT / "assets" / "sprites" / f"{who}.png").convert("RGBA").resize((288, 288), Image.NEAREST)
        card.alpha_composite(face, (x, 630 - 288))
    OG.parent.mkdir(parents=True, exist_ok=True)
    card.convert("RGB").save(OG, optimize=True)
    print(f"og/grid.png {card.size[0]}x{card.size[1]}")


if __name__ == "__main__":
    shots()
    card()
