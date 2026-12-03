"""Cut Grid Designs' trailer from Movie Maker captures of the bot.

A fast run of highlights on the beat of one original cue (hard-strummed
acoustic guitar, staccato strings, claps, glockenspiel and brass, in the
style of a lively British factual-television building programme): the
muddy field and "how hard can it be?" on the guitar alone; the name as the
band comes in; Hugh Lintel, and one rule on a room (`display: flex`) that
lays the post out along the wall; Big Al asking what he's for, in the
cue's break, and Hugh's answer ("Tea, mostly."); then a card ("Write the
rule. The house lays itself out.") and the drawing board at speed: the
coats jumping onto their pegs, the inspector's stamp and SIGNED OFF with a
star, and `space-around` signed off where the drawing wanted
`space-evenly`. The band stops dead for Marcus and his spreadsheet, and a
chip too many: the budget goes red, OVER BUDGET, while Hugh stands in the
rain looking worried. The band comes back for `gap: 20px` failing and
`gap: 10px` passing, Hugh on the grid, the island spanning three columns,
Julian supervising with his face, the whole floor of the glass box drawn
in four chips, and Big Al, who moved the sofa. A card says it's real CSS,
and the end card has the URL. It doesn't play the game through. The voices
are the game's own clips (assets/voice/), laid in here rather than taken
from the captures, so a line can be trimmed to the sentence that lands;
Hugh's word on the budget, which the game shows but doesn't read, was
voiced for the trailer by tools/trailer_audio.py.

Shots are laid out in the game's native 480x270 units but composed at
1920x1080 (`S` times that), so text is sharp: the game draws its text at
window resolution and is captured at 1920x1080 (`trailer/capture.sh`), and
the trailer's own cards are drawn at full size too. The pixel art stays on
whole-number nearest-neighbor scales. The mixing and encoding helpers come
from the Dunder Quest trailer (../../dunder-quest/tools/make_trailer.py).

The cue (`trailer/audio/cue_grid.wav`: take 1 of tools/trailer_audio.py's
`cue_grid`) was measured at 130 BPM (a beat is 0.4615 s), its first note at
0.08 s. The trailer and the cue start together. In trailer time: the guitar
alone until the band comes in on 7.0; a break (almost nothing) from 22.0,
with the band back on 25.92; the band stops dead on a hit at 36.06, then
eleven seconds of near silence, a plucked note now and then, until it comes
back on 47.6; its last hit is on 71.6, and its tail rings out under the
real-CSS card. Cuts are on the cue's eighth notes, counted from the band's
entry. The opening's guitar comes back, quietly, under the end card.

Shots find their capture frames by name in the MARK logs
(`trailer/captures/<name>.log`), so a fresh capture needs no renumbering.
Needs ffmpeg on the PATH.

    bash trailer/capture.sh                 # -> trailer/captures/{open,e1..e5}/ + logs, at 1920x1080
    python tools/make_trailer.py            # -> trailer/out/grid_trailer_{1080p,4k}.mp4 + grid_thumbnail.png
    python tools/make_trailer.py --stills   # one frame per shot, for checking the cut
    python tools/make_trailer.py --at 3 12.5   # frames at those trailer times
    python tools/make_trailer.py --thumb    # just the thumbnail (also copied to the site)
    python tools/make_trailer.py --audio-only   # remix over the video already rendered
"""

from __future__ import annotations

import hashlib
import re
import subprocess
import sys
import wave
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path
from typing import Callable

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parent.parent
sys.path.insert(0, str(ROOT.parent / "dunder-quest" / "tools"))

import make_trailer as dq  # noqa: E402
from make_trailer import flash  # noqa: E402

CAPTURES = ROOT / "trailer" / "captures"
AUDIO = ROOT / "trailer" / "audio"
OUT = ROOT / "trailer" / "out"
SITE_THUMB = REPO / "site" / "static" / "img" / "grid" / "trailer.png"
TITLES = ROOT / "assets" / "fonts" / "JosefinSans.ttf"
MONO = ROOT / "assets" / "fonts" / "VT323.ttf"
PIXEL = ROOT / "assets" / "fonts" / "PixelifySans.ttf"
GAME_AUDIO = ROOT / "assets" / "audio"
VOICE = ROOT / "assets" / "voice"

## Layout units are the game's native pixels; frames are S times that.
W, H = dq.W, dq.H
S = 4
CW, CH = W * S, H * S
FPS = dq.FPS
RATE = dq.RATE


def rgb(r: float, g: float, b: float) -> tuple[int, int, int]:
    return (round(r * 255), round(g * 255), round(b * 255))


# The game's palette (core/palette.gd), as 8-bit RGB.
INK = rgb(0.08, 0.1, 0.15)
PAPER = rgb(0.96, 0.95, 0.91)
PAPER_DARK = rgb(0.86, 0.85, 0.8)
BLUE = rgb(0.11, 0.24, 0.43)
BLUE_DARK = rgb(0.06, 0.12, 0.23)
BLUE_LIGHT = rgb(0.52, 0.7, 0.9)
BLUE_PALE = rgb(0.82, 0.89, 0.96)
SLATE_DARK = rgb(0.12, 0.14, 0.18)
CONCRETE = rgb(0.62, 0.62, 0.6)
ORANGE = rgb(0.96, 0.5, 0.12)
ORANGE_LIGHT = rgb(1.0, 0.74, 0.4)
GREEN = rgb(0.2, 0.55, 0.32)
RED = rgb(0.72, 0.22, 0.18)
CREAM = rgb(0.99, 0.97, 0.9)
DIM = rgb(0.47, 0.5, 0.55)
NIGHT = (10, 12, 18)
BLACK = (0, 0, 0)
PIECES = [rgb(0.82, 0.42, 0.32), rgb(0.3, 0.6, 0.58), rgb(0.86, 0.68, 0.3), rgb(0.5, 0.42, 0.7),
          rgb(0.42, 0.64, 0.32), rgb(0.78, 0.5, 0.62), rgb(0.36, 0.52, 0.78), rgb(0.66, 0.48, 0.3)]

# --- The cue -----------------------------------------------------------------

CUE = "cue_grid"
BEAT = 0.46154
## The cue starts with the trailer.
LEAD = 0.0
## Trailer times of the cue's landmarks.
BAND = 7.0        # the band comes in
BREAK = 22.0      # a bar and a half of almost nothing
BREAK_BACK = 25.92  # the band again
STOP = 36.06      # the band stops dead on a hit
BACK = 47.6       # and comes back
LAST_HIT = 71.6   # its last hit; the tail rings out to about 74
## Where the end card comes up, after the tail.
TAG = 74.37
## Where the cue is stopped, in cue time.
CUE_END = 76.0
## The cue's guitar-alone opening, in cue time: it comes back under the end card.
CUE_SOLO = (0.05, 6.9)
## How long the end card runs.
END_HOLD = 6.5


def on(k: int) -> float:
    """The k-th eighth note after the band comes in, in trailer time: the
    cue's hits fall on these."""
    return round(BAND + k * BEAT / 2, 3)


# --- The capture's MARK logs ---------------------------------------------------

@lru_cache(maxsize=None)
def marks(cap: str) -> list[tuple[int, str]]:
    log = CAPTURES / f"{cap}.log"
    if not log.exists():
        sys.exit(f"no {log.name}: run bash trailer/capture.sh")
    out = []
    for line in log.read_text(encoding="utf-8", errors="replace").splitlines():
        m = re.match(r"MARK (\d+) (.*)$", line)
        if m:
            out.append((int(m.group(1)), m.group(2)))
    return out


def mark(cap: str, text: str, nth: int = 0) -> int:
    """The frame of the `nth` MARK in `cap`'s log that starts with `text`."""
    found = [f for f, s in marks(cap) if s.startswith(text)]
    if len(found) <= nth:
        sys.exit(f"no MARK '{text}' #{nth} in {cap}.log")
    return found[nth]


def said(cap: str, start: str) -> int:
    """The frame a line of talk starting with `start` came up."""
    for f, s in marks(cap):
        if s.startswith("say ") and s.split("| ", 1)[-1].startswith(start):
            return f
    sys.exit(f"no line '{start}' in {cap}.log")


# --- Sharp drawing, in native units --------------------------------------------

@lru_cache(maxsize=None)
def font(path: Path, size: int) -> ImageFont.FreeTypeFont:
    fnt = ImageFont.truetype(str(path), size)
    if path == TITLES:
        # Josefin Sans at its boldest, as the game draws its titles.
        fnt.set_variation_by_axes([700])
    return fnt


def width(s: str, path: Path, size: float) -> float:
    return font(path, round(size * S)).getlength(s) / S


def text(img: Image.Image, xy: tuple[float, float], s: str, path: Path, size: float, color,
         anchor: str = "lt", outline=None, thick: float = 1, shadow=None, shadow_dy: float = 0,
         shadow_dx: float = 0) -> None:
    """`s` antialiased at full resolution; `xy`, `size`, `thick` and the
    shadow's offset are in native pixels. `anchor` is 'lt', 'mt' or 'rt'."""
    fnt = font(path, round(size * S))
    x, y = xy[0] * S, xy[1] * S
    pil_anchor = {"lt": "la", "mt": "ma", "rt": "ra"}[anchor]
    d = ImageDraw.Draw(img)
    stroke = round(thick * S) if outline is not None else 0
    if shadow is not None and (shadow_dy or shadow_dx):
        d.text((x + shadow_dx * S, y + shadow_dy * S), s, font=fnt, fill=shadow, anchor=pil_anchor,
               stroke_width=stroke, stroke_fill=shadow)
    d.text((x, y), s, font=fnt, fill=color, anchor=pil_anchor, stroke_width=stroke, stroke_fill=outline)


def rect(img: Image.Image, box: tuple[float, float, float, float], fill=None, border=None, thick: float = 1) -> None:
    x0, y0, x1, y1 = (round(v * S) for v in box)
    d = ImageDraw.Draw(img)
    if fill is not None:
        d.rectangle((x0, y0, x1 - 1, y1 - 1), fill=fill)
    if border is not None:
        d.rectangle((x0, y0, x1 - 1, y1 - 1), outline=border, width=round(thick * S))


@lru_cache(maxsize=None)
def backdrop(name: str, dark: float) -> Image.Image:
    """One of the game's backdrops, at full size, dimmed towards night."""
    art = Image.open(ROOT / "assets" / "backgrounds" / f"{name}.png").convert("RGB").resize((CW, CH), Image.NEAREST)
    return Image.blend(art, Image.new("RGB", (CW, CH), NIGHT), dark)


@lru_cache(maxsize=None)
def sprite(name: str, scale: int) -> Image.Image:
    art = Image.open(ROOT / "assets" / "sprites" / f"{name}.png").convert("RGBA")
    return art.resize((art.width * scale * S, art.height * scale * S), Image.NEAREST)


# --- Overlays -----------------------------------------------------------------

def flash_fx(at: float, frames: int = 4, peak: float = 0.8, color=(255, 240, 210)):
    def fx(img: Image.Image, t: float) -> Image.Image:
        k = (t - at) * FPS
        return flash(img, peak * (1 - k / frames), color) if 0 <= k < frames else img
    return fx


def fade_in_fx(at: float, length: float = 0.5):
    def fx(img: Image.Image, t: float) -> Image.Image:
        k = (t - at) / length
        return Image.blend(Image.new("RGB", img.size, BLACK), img, max(k, 0.0)) if k < 1 else img
    return fx


# --- Cards ----------------------------------------------------------------------

def card(lines: list[str], size: float = 28, place: str = "site", dark: float = 0.72):
    """A card over one of the game's backdrops, dimmed: lines in the titles'
    capitals, centered on a slate band ruled in hi-vis orange, the last in
    orange. A line that starts with ` is a line of CSS, on drawing-office
    paper."""
    def draw(_t: float) -> Image.Image:
        img = backdrop(place, dark).copy()
        fitted = []
        for s in lines:
            code = s.startswith("`")
            s = s.lstrip("`")
            path = MONO if code else TITLES
            px = size * (1.25 if code else 1.0)
            while width(s, path, px) > W - 40:
                px -= 1
            fitted.append((s, code, path, px))
        step = size * 1.5
        y = (H - step * len(lines)) / 2 + 3
        band_under(img, y - 16, y + step * len(lines) + 10)
        for k, (s, code, path, px) in enumerate(fitted):
            if code:
                w = width(s, path, px) + 16
                rect(img, ((W - w) / 2, y - 2, (W + w) / 2, y + px + 1), fill=PAPER, border=PAPER_DARK)
                text(img, (W / 2, y - 1), s, path, px, RED, anchor="mt")
            else:
                color = ORANGE if k == len(lines) - 1 else CREAM
                text(img, (W / 2, y), s, path, px, color, anchor="mt", shadow=BLACK, shadow_dy=2)
            y += step
        return img
    return draw


def band_under(img: Image.Image, top: float, bottom: float) -> None:
    """The slate band the game's own title cards sit on, ruled in orange."""
    shade = Image.new("RGB", (CW, round((bottom - top) * S)), SLATE_DARK)
    y = round(top * S)
    img.paste(Image.blend(img.crop((0, y, CW, y + shade.height)), shade, 0.9), (0, y))
    rect(img, (0, top, W, top + 2), fill=ORANGE)
    rect(img, (0, bottom - 2, W, bottom), fill=ORANGE)


def name_block(img: Image.Image, top: float, big: float = 64) -> None:
    """The game's name, centered, lettered as on its title screen: GRID in
    orange and DESIGNS in cream, each with a slate drop shadow, like a
    hoarding."""
    text(img, (W / 2, top), "GRID", TITLES, big, ORANGE, anchor="mt", shadow=SLATE_DARK, shadow_dy=3, shadow_dx=3)
    text(img, (W / 2, top + big * 0.95), "DESIGNS", TITLES, big * 0.77, CREAM, anchor="mt", shadow=SLATE_DARK,
         shadow_dy=3, shadow_dx=3)


def title_card(_t: float) -> Image.Image:
    img = backdrop("title", 0.3).copy()
    band_under(img, 58, 212)
    name_block(img, 74, 68)
    return img


def end_card(at: float):
    def draw(t: float) -> Image.Image:
        img = backdrop("title", 0.45).copy()
        band_under(img, 10, 260)
        local = t - at
        name_block(img, 20, 50)
        if local >= 0.6:
            text(img, (W / 2, 114), "Learn CSS: flexbox and grid.", MONO, 30, CREAM, anchor="mt", shadow=BLACK,
                 shadow_dy=1)
        if local >= 1.2:
            text(img, (W / 2, 158), "Play free in your browser", PIXEL, 11, CREAM, anchor="mt", shadow=BLACK, shadow_dy=1)
            text(img, (W / 2, 172), "dunderquest.com/grid", MONO, 38, ORANGE_LIGHT, anchor="mt", shadow=BLACK,
                 shadow_dy=2)
        if local >= 1.8:
            text(img, (W / 2, 226), "a __dunder_quest__ game", MONO, 18, PAPER, anchor="mt", shadow=BLACK, shadow_dy=1)
        return img
    return draw


# --- Gameplay source ------------------------------------------------------------

@lru_cache(maxsize=48)
def capture(cap: str, frame: int) -> Image.Image:
    path = CAPTURES / cap / f"f{frame:08d}.png"
    if not path.exists():
        return Image.new("RGB", (CW, CH), NIGHT)
    img = Image.open(path).convert("RGB")
    return img if img.size == (CW, CH) else img.resize((CW, CH), Image.NEAREST)


@dataclass
class Shot:
    """`start`..`end` in trailer seconds. `src` is the frame of capture `cap`
    shown at `start`; `draw` paints a card instead. `fx` paint on top, in
    order. `audio` is how loud the capture's own sound (its effects) goes
    in, 0 for none; the voices are laid in separately (`voices()`)."""
    start: float
    end: float
    cap: str = ""
    src: int | None = None
    speed: float = 1.0
    draw: Callable[[float], Image.Image] | None = None
    fx: list[Callable[[Image.Image, float], Image.Image]] = field(default_factory=list)
    audio: float = 0.0
    label: str = ""

    def frame_at(self, t: float) -> int:
        return int(self.src + round((t - self.start) * FPS * self.speed))


def sec(x: float) -> int:
    """Seconds, as capture frames."""
    return round(x * FPS)


## Where Hugh's word on the budget starts: as the chip too many goes on.
OVER_AT = 41.9


def edit() -> list[Shot]:
    shots: list[Shot] = []

    def add(start: float, end: float, **kw) -> Shot:
        shot = Shot(start, end, **kw)
        shots.append(shot)
        return shot

    # The guitar alone: the muddy field.
    add(0.0, BAND, cap="open", src=mark("open", "page 0"), label="muddy field", fx=[fade_in_fx(0.0, 0.6)])
    # The band comes in on the name.
    add(BAND, on(8), draw=title_card, label="title", fx=[flash_fx(BAND, 5, 0.8)])
    # Hugh, and one rule that lays the post out along the wall.
    add(on(8), on(32), cap="open", src=mark("open", "page 1") + sec(0.2), label="hugh")
    add(on(32), on(54), cap="open", src=mark("open", "page 4"), label="display flex")
    # Big Al, in the break: what's he for? Tea, mostly.
    add(on(54), on(73), cap="open", src=mark("open", "page 6") + sec(0.2), label="al")
    add(on(73), BREAK_BACK, cap="open", src=mark("open", "page 7"), label="tea")
    # The band's back on the card.
    add(BREAK_BACK, on(95), draw=card(["Write the rule.", "The house lays itself out."], 30), label="card rule",
        fx=[flash_fx(BREAK_BACK, 4, 0.6)])
    # The drawing board, at speed: coats onto their pegs, the stamp, SIGNED OFF.
    chip = mark("e1", "chip 1a 0")
    add(on(95), on(101), cap="e1", src=chip - sec(0.25), audio=1.0, label="coats jump")
    sign = mark("e1", "sign 1a 0")
    add(on(101), on(109), cap="e1", src=sign - sec(0.05), audio=1.0, label="stamp 1a")
    # A near miss: space-around, where the drawing wants space-evenly.
    add(on(109), on(115), cap="e2", src=mark("e2", "chip 2d 1") - sec(0.3), audio=1.0, label="space-around")
    add(on(115), on(121), cap="e2", src=mark("e2", "missed 2d 0") + sec(0.2), audio=0.6, label="2d missed")
    start = mark("e2", "chip 2d 2") - sec(0.2)
    stop = mark("e2", "won 2d") + sec(0.4)
    add(on(121), STOP, cap="e2", src=start, speed=(stop - start) / ((STOP - on(121)) * FPS), label="space-evenly")
    # The band stops dead: Marcus and his spreadsheet; a chip too many.
    add(STOP, OVER_AT - 0.3, cap="e4", src=said("e4", "I've got a Gantt chart") + sec(0.1), label="gantt")
    # The card holds still while it's over budget, so the shot is slowed a
    # little to run under all of Hugh's line, up to the chip coming off.
    start = mark("e4", "chip 4a 2") - sec(0.3)
    stop = mark("e4", "chip 4a 3") - sec(0.1)
    add(OVER_AT - 0.3, BACK, cap="e4", src=start, speed=(stop - start) / ((BACK - OVER_AT + 0.3) * FPS),
        label="over budget")
    # The band's back: the chip comes off, signed off with a star.
    add(BACK, on(182), cap="e4", src=mark("e4", "won 4a") + sec(0.1), label="4a star",
        fx=[flash_fx(BACK, 4, 0.6)])
    # gap: 20px fails, gap: 10px passes.
    add(on(182), on(190), cap="e3", src=mark("e3", "missed 3b 0") + sec(0.15), audio=0.6, label="gap 20")
    add(on(190), on(198), cap="e3", src=mark("e3", "chip 3b 2") - sec(0.2), audio=1.0, label="gap 10")
    add(on(198), on(204), cap="e3", src=mark("e3", "won 3b") + sec(0.1), label="3b star")
    # The grid: Hugh's piece to camera, then the island across three columns.
    add(on(204), on(226), cap="e5", src=mark("e5", "card grid") + sec(0.4), label="grid card")
    start = mark("e5", "chip 5c 0") - sec(0.2)
    add(on(226), on(238), cap="e5", src=start, speed=1.8, audio=0.0, label="span 3")
    add(on(238), on(260), cap="e5", src=said("e5", "I did not carry it") + sec(0.1), label="julian")
    # The whole floor, four chips, the stamp and SIGNED OFF.
    start = mark("e5", "brief 5d") + sec(0.4)
    stop = mark("e5", "won 5d") + sec(0.9)
    add(on(260), on(274), cap="e5", src=start, speed=(stop - start) / ((on(274) - on(260)) * FPS), label="whole floor")
    add(on(274), LAST_HIT, cap="e5", src=said("e5", "I moved the sofa.") + sec(0.05), label="moved the sofa")
    add(LAST_HIT, TAG, draw=card(["Real CSS. Every room is laid out", "the way a real browser lays it out."], 22),
        label="card real", fx=[flash_fx(LAST_HIT, 4, 0.5)])
    add(TAG, TAG + END_HOLD, draw=end_card(TAG), label="end card", fx=[flash_fx(TAG, 5, 0.6)])
    return shots


def chapters() -> list[tuple[float, str]]:
    """YouTube chapters (each at least 10 s long), for the video description."""
    return [(0.0, "How hard can it be?"), (BREAK_BACK, "Write the rule"), (STOP, "Over budget"),
            (BACK, "Near misses and the grid")]


# --- The voices -------------------------------------------------------------------

def voice_key(who: str, words: str) -> str:
    """The clip's name, as core/voice.gd makes it."""
    return f"{who}_{hashlib.md5((who + '|' + words).encode()).hexdigest()[:10]}"


@dataclass
class Line:
    """A voice clip laid into the trailer at `at`: `cut` is the part of it
    used, in seconds; `drop` is a stretch taken out of that; `tight` closes
    its pauses up to that many seconds. `file` is a clip in trailer/audio/
    instead of one of the game's."""
    at: float
    who: str
    words: str
    cut: tuple[float, float] | None = None
    drop: tuple[float, float] | None = None
    tight: float = 0.0
    gain: float = 1.0
    file: str = ""


def voices() -> list[Line]:
    return [
        Line(0.25, "narrator", "Every year, somebody stands in a muddy field in the rain, looks at a drawing, and says: "
             "how hard can it be?", tight=0.22),
        Line(on(8) + 0.1, "hugh", "I'm Hugh Lintel. For twenty years I've watched people build the house of their "
             "dreams. And watched the budget, the weather and the glazing go wrong.", cut=(0.0, 5.4), tight=0.3),
        Line(on(32) + 0.05, "hugh", "Write one rule on the room, display: flex, and the room takes charge. Everything "
             "lines up along the wall.", cut=(0.0, 5.25), tight=0.25),
        Line(on(54) + 0.1, "al", "[suspicious] Big Al, site foreman. Hang on. Nobody carries anything? [indignant] "
             "Then what am I for?", cut=(2.6, 6.57), tight=0.25),
        Line(on(73) + 0.2, "hugh", "Tea, mostly. You never move the furniture, Al. You write the rule, and the house "
             "lays itself out.", cut=(0.0, 0.5)),
        Line(BREAK_BACK + 0.15, "hugh", "Tea, mostly. You never move the furniture, Al. You write the rule, and the "
             "house lays itself out.", cut=(3.95, 6.95)),
        Line(STOP + 0.15, "marcus", "[confidently] I've got a Gantt chart. It's colour-coded. Purple's for "
             "contingencies. [proudly] There's no purple on it.", tight=0.3),
        Line(OVER_AT + 0.15, "hugh", "", file="hugh_budget.ogg", tight=0.3),
        Line(on(204) + 0.1, "hugh", "A grid draws the columns and the rows first, then puts one box in each cell, in "
             "order: along a row, then down to the next. grid template columns lists the columns: one F R one F R is "
             "two equal ones. A box with no size of its own fills its cell.", cut=(0.0, 5.45), tight=0.25),
        Line(on(238) + 0.1, "julian", "[defensive] I did not carry it. Al carried it. [proudly] I supervised it with "
             "my face."),
        Line(on(274) + 0.1, "al", "I moved the sofa."),
        Line(TAG + 3.0, "hugh", "Flexbox for a row. Grid for a floor. Write down what you mean, and the house does the "
             "rest. And always, always, keep a contingency.", cut=(6.9, 10.32), tight=0.25),
    ]


def load_audio(path: Path) -> np.ndarray:
    """Any sound file as float32 stereo at RATE."""
    if path.suffix == ".wav":
        return dq.load_wav(path)
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(path), "-f", "s16le", "-ac", "2",
                          "-ar", str(RATE), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).reshape(-1, 2).astype(np.float32) / 32768.0


def tightened(clip: np.ndarray, keep: float) -> np.ndarray:
    """`clip` with every pause longer than `keep` seconds closed up to it."""
    hop = RATE // 100
    level = np.array([np.sqrt((clip[i:i + hop] ** 2).mean()) for i in range(0, len(clip) - hop, hop)])
    quiet = level < 0.012
    parts = []
    last = 0
    i = 0
    while i < len(quiet):
        if not quiet[i]:
            i += 1
            continue
        j = i
        while j < len(quiet) and quiet[j]:
            j += 1
        if (j - i) / 100 > keep + 0.1 and i > 0 and j < len(quiet):
            cut_from = int((i / 100 + keep / 2) * RATE)
            cut_to = int((j / 100 - keep / 2) * RATE)
            parts.append(clip[last:cut_from])
            last = cut_to
        i = j
    parts.append(clip[last:])
    return np.concatenate(parts)


def voice_clip(line: Line) -> np.ndarray:
    path = AUDIO / line.file if line.file else VOICE / f"{voice_key(line.who, line.words)}.ogg"
    if not path.exists():
        sys.exit(f"no voice clip for {line.who}: {(line.file or line.words)[:40]}")
    clip = load_audio(path)
    if line.cut is not None:
        clip = clip[int(line.cut[0] * RATE):int(line.cut[1] * RATE)].copy()
    if line.drop is not None:
        a, b = int(line.drop[0] * RATE), int(line.drop[1] * RATE)
        clip = np.concatenate([clip[:a], clip[b:]])
    if line.tight > 0:
        clip = tightened(clip, line.tight)
    soft = int(0.03 * RATE)
    clip = clip.copy()
    clip[:soft] *= np.linspace(0, 1, soft)[:, None]
    clip[-soft:] *= np.linspace(1, 0, soft)[:, None]
    return clip


## How far into whoosh.wav its swipe peaks: it's laid in to peak on the cut.
WHOOSH = 0.7


def cues() -> list[tuple[Path, float, float]]:
    """(sound, trailer time, gain): effects laid in by hand. The trailer's
    own are in trailer/audio/, the game's in assets/audio/."""
    return [
        (GAME_AUDIO / "rain.wav", 0.0, 0.35),
        (AUDIO / "whoosh.wav", BREAK_BACK - WHOOSH, 0.5),
        (AUDIO / "whoosh.wav", LAST_HIT - WHOOSH, 0.4),
        (GAME_AUDIO / "card.wav", OVER_AT, 0.6),
        (GAME_AUDIO / "applause.wav", on(198), 0.35),
        (GAME_AUDIO / "sting.wav", TAG + 0.05, 0.5),
    ]


# --- Rendering and sound --------------------------------------------------------

def render_frame(shots: list[Shot], t: float) -> Image.Image:
    shot = next((s for s in shots if s.start <= t < s.end), shots[-1])
    if shot.draw is not None:
        img = shot.draw(t)
    else:
        img = capture(shot.cap, shot.frame_at(t)).copy()
    for fx in shot.fx:
        img = fx(img, t)
    return img


def write_video(shots: list[Shot], total_s: float, path: Path) -> None:
    command = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
               "-s", f"{CW}x{CH}", "-r", str(FPS), "-i", "-", "-c:v", "ffv1", "-pix_fmt", "bgr0", str(path)]
    proc = subprocess.Popen(command, stdin=subprocess.PIPE)
    total = int(round(total_s * FPS))
    for n in range(total):
        proc.stdin.write(render_frame(shots, n / FPS).tobytes())
        if n % 600 == 0:
            print(f"frame {n}/{total}", flush=True)
    proc.stdin.close()
    if proc.wait() != 0:
        sys.exit("ffmpeg failed while writing the native video")


def soft_edges(clip: np.ndarray, seconds: float) -> np.ndarray:
    clip = clip.copy()
    n = min(int(seconds * RATE), len(clip) // 2)
    ramp = np.linspace(0, 1, n)[:, None]
    clip[:n] *= ramp
    clip[-n:] *= ramp[::-1]
    return clip


def mix_audio(shots: list[Shot], total_s: float, path: Path) -> None:
    n = int(total_s * RATE)

    def at(seconds: float) -> int:
        return int(seconds * RATE)

    # The cue, from LEAD on, stopped at CUE_END; and its guitar opening again,
    # quietly, under the end card.
    score = load_audio(AUDIO / f"{CUE}.wav")
    music = np.zeros((n, 2), np.float32)
    head = score[:at(CUE_END)].copy()
    head[-at(0.4):] *= np.linspace(1, 0, at(0.4))[:, None]
    dq.place(music, head, LEAD, 1.0)
    tag = soft_edges(score[at(CUE_SOLO[0]):at(CUE_SOLO[1])], 0.4)
    dq.place(music, tag, TAG + 0.3, 0.6)
    # The captures' own sound: chips going on the card, the stamp, the verdict.
    game = np.zeros((n, 2), np.float32)
    for shot in shots:
        if shot.src is None or shot.audio <= 0 or shot.speed != 1.0:
            continue
        source = load_capture_audio(shot.cap)
        a = int(shot.src / FPS * RATE)
        clip = source[a:a + int((shot.end - shot.start) * RATE)]
        if len(clip) > RATE // 10:
            dq.place(game, soft_edges(clip, 0.01), shot.start, shot.audio * 0.7)
    sfx = np.zeros((n, 2), np.float32)
    for source, when, gain in cues():
        dq.place(sfx, load_audio(source), when, gain)
    talk = np.zeros((n, 2), np.float32)
    for line in voices():
        dq.place(talk, voice_clip(line), line.at, line.gain)
    # The music drops under a voice, and a little under the effects.
    window = np.ones(4800) / 4800
    spoken = np.convolve(np.abs(talk).max(axis=1), window, mode="same")
    hits = np.convolve(np.abs(game * 2.5 + sfx).max(axis=1), window, mode="same")
    duck = (1.0 - np.clip(spoken * 14.0, 0.0, 0.6)) * (1.0 - np.clip(hits * 2.0, 0.0, 0.3))
    game = 0.6 * np.tanh(game * 2.5 / 0.6)
    mix = music * 0.7 * duck[:, None] + game + sfx * 0.8 + talk * 1.25
    end = int(1.2 * RATE)
    mix[-end:] *= np.linspace(1, 0, end)[:, None]
    peak = np.abs(mix).max()
    if peak > 0.98:
        mix *= 0.98 / peak
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())


@lru_cache(maxsize=None)
def load_capture_audio(cap: str) -> np.ndarray:
    return dq.load_wav(CAPTURES / cap / "f.wav")


def encode(native: Path, audio: Path, scale: int, out: Path, crf: int) -> None:
    """Whole-number nearest-neighbor upscale of the 1920x1080 master to H.264
    + AAC, YouTube/Steam friendly."""
    command = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(native), "-i", str(audio),
               "-vf", f"scale={CW * scale}:{CH * scale}:flags=neighbor",
               "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-pix_fmt", "yuv420p",
               "-tune", "animation", "-r", str(FPS), "-c:a", "aac", "-b:a", "320k", "-ar", str(RATE),
               "-shortest", "-movflags", "+faststart", str(out)]
    subprocess.run(command, check=True)
    print(f"WROTE {out.relative_to(ROOT.parent)}", flush=True)


def thumbnail(path: Path) -> None:
    """A 1920x1080 YouTube thumbnail: Hugh and Big Al either side of the
    name, over the title's half-built house, with a room laid out on the
    plan by a grid and the inspector's SIGNED OFF stamp across it."""
    img = backdrop("title", 0.35).copy()
    hugh = sprite("hugh", 2)
    al = sprite("al", 2)
    img.paste(hugh, (-14 * S, 78 * S), hugh)
    img.paste(al, (302 * S, 78 * S), al)
    rect(img, (0, 0, W, 80), fill=SLATE_DARK)
    rect(img, (0, 80, W, 82), fill=ORANGE)
    text(img, (W / 2, 4), "GRID", TITLES, 40, ORANGE, anchor="mt", shadow=BLACK, shadow_dy=2, shadow_dx=2)
    text(img, (W / 2, 42), "DESIGNS", TITLES, 31, CREAM, anchor="mt", shadow=BLACK, shadow_dy=2, shadow_dx=2)
    text(img, (W / 2, 88), "LEARN CSS", TITLES, 30, CREAM, outline=INK, thick=2, anchor="mt")
    # The plan: a room on blueprint paper, laid out by a grid.
    room = (W / 2 - 80, 126, W / 2 + 80, 218)
    rect(img, (room[0] - 3, room[1] - 3, room[2] + 3, room[3] + 3), fill=INK)
    rect(img, (room[0] - 2, room[1] - 2, room[2] + 2, room[3] + 2), fill=CONCRETE)
    rect(img, room, fill=BLUE_PALE)
    x0, y0, x1, y1 = room
    pieces = [((x0, y0, x0 + 30, y1), "stairs", 3), ((x0 + 35, y0, x0 + 95, y1 - 35), "kitchen", 0),
              ((x0 + 100, y0, x1, y1 - 35), "lounge", 1), ((x0 + 35, y1 - 30, x1, y1), "deck", 2)]
    for box, name, colour in pieces:
        rect(img, box, fill=PIECES[colour], border=INK, thick=1)
        text(img, ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2 - 5), name, PIXEL, 9, CREAM, anchor="mt",
             shadow=INK, shadow_dy=1)
    # The inspector's stamp, at an angle, over the plan's corner.
    words = "SIGNED OFF"
    sw = width(words, TITLES, 17) + 14
    stamp = Image.new("RGBA", (round(sw * S), 28 * S), (0, 0, 0, 0))
    rect(stamp, (1, 1, sw - 1, 27), fill=PAPER + (235,), border=RED + (255,), thick=2.5)
    text(stamp, (sw / 2, 6), words, TITLES, 17, RED + (255,), anchor="mt")
    stamp = stamp.rotate(10, resample=Image.BICUBIC, expand=True)
    img.paste(stamp, (round((room[2] - 10) * S - stamp.width / 2), round((room[1] + 2) * S - stamp.height / 2)), stamp)
    # The rule that laid it out, on drawing-office paper.
    rule = "display: grid;"
    rw = width(rule, MONO, 30) + 18
    rect(img, ((W - rw) / 2 + 2, 230, (W + rw) / 2 + 2, 262), fill=BLACK)
    rect(img, ((W - rw) / 2, 228, (W + rw) / 2, 260), fill=PAPER, border=PAPER_DARK)
    text(img, (W / 2, 229), rule, MONO, 30, RED, anchor="mt")
    img.save(path, optimize=True)
    print(f"WROTE {path.relative_to(ROOT.parent)}")
    SITE_THUMB.parent.mkdir(parents=True, exist_ok=True)
    img.quantize(colors=255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(SITE_THUMB, optimize=True)
    print(f"WROTE {SITE_THUMB.relative_to(REPO)}")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    if "--thumb" in sys.argv:
        thumbnail(OUT / "grid_thumbnail.png")
        return
    shots = edit()
    total = shots[-1].end
    print(f"length {total:.2f}s")
    for at, name in chapters():
        print(f"CHAPTER {int(at) // 60}:{int(at) % 60:02d} {name}")
    if "--stills" in sys.argv:
        sheet = Image.new("RGB", (W * 4, H * ((len(shots) + 3) // 4)), "black")
        for k, shot in enumerate(shots):
            mid = min(shot.end - 1 / FPS, shot.start + (shot.end - shot.start) * 0.7)
            img = render_frame(shots, mid)
            text(img, (2, 2), f"{k} {shot.label} {shot.start:.1f}", MONO, 16, (255, 0, 255))
            sheet.paste(img.resize((W, H), Image.LANCZOS), ((k % 4) * W, (k // 4) * H))
        sheet.save(OUT / "stills.png")
        print(f"WROTE {(OUT / 'stills.png').relative_to(ROOT.parent)}")
        for shot in shots:
            print(f"{shot.start:6.2f}-{shot.end:6.2f} {shot.label} {shot.cap} src={shot.src}")
        for line in voices():
            print(f"VOICE {line.at:6.2f}-{line.at + len(voice_clip(line)) / RATE:6.2f} {line.who}: "
                  f"{(line.file or line.words)[:50]}")
        return
    if "--at" in sys.argv:
        times = [float(a) for a in sys.argv[sys.argv.index("--at") + 1:]]
        tw, th = (CW, CH) if len(times) == 1 else (CW // 2, CH // 2)
        sheet = Image.new("RGB", (tw * 2 if len(times) > 1 else tw, th * ((len(times) + 1) // 2)), "black")
        for k, t in enumerate(times):
            sheet.paste(render_frame(shots, t).resize((tw, th), Image.LANCZOS), ((k % 2) * tw, (k // 2) * th))
        sheet.save(OUT / "at.png")
        print(f"WROTE {(OUT / 'at.png').relative_to(ROOT.parent)}")
        return
    native = OUT / "native.mkv"
    if "--audio-only" not in sys.argv or not native.exists():
        write_video(shots, total, native)
    mix_audio(shots, total, OUT / "mix_raw.wav")
    dq.normalize(OUT / "mix_raw.wav", OUT / "mix.wav")
    encode(native, OUT / "mix.wav", 1, OUT / "grid_trailer_1080p.mp4", 12)
    if "--no-4k" not in sys.argv:
        encode(native, OUT / "mix.wav", 2, OUT / "grid_trailer_4k.mp4", 16)
    thumbnail(OUT / "grid_thumbnail.png")


if __name__ == "__main__":
    main()
