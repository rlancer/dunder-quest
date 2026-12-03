"""Cut Docker Who's trailer from Movie Maker captures of the bot.

A fast run of highlights on the beat of one original cue (a twangy baritone
guitar riff, analog synths and a sequencer, a punchy kit, anvils and
chains): forty thousand and one containers, a box that's bigger inside, and
"Docker who?" just before the band slams in on the name; the last of the
Uptime Lords, whose long story is mostly logs, and `docker run` in the
Crate; then a card at a time between the moments that teach: a box run in
the background and named, Pid (process one: while he's up, the box is Up),
and a Pruner promising to prune whatever's left lying about. The cue stops
dead for the Docker's regeneration: he's removed and run again from the same
image, and what he remembers is in the volume ("Kit is a friend."). The
band comes back for Docker's own error when a name's in use, a build with
its cache, a Pruner who has stood down and likes it, and the Root, who
loses her port. It doesn't play the game through. The voices are the game's
own clips (assets/voice/), laid in here rather than taken from the
captures, so a line can be trimmed to the sentence that lands.

Shots are laid out in the game's native 480x270 units but composed at
1920x1080 (`S` times that), so text is sharp: the game draws its text at
window resolution and is captured at 1920x1080 (`trailer/capture.sh`), and
the trailer's own cards are drawn at full size too. The pixel art stays on
whole-number nearest-neighbor scales. The mixing and encoding helpers come
from the Dunder Quest trailer (../../dunder-quest/tools/make_trailer.py).

The cue (`trailer/audio/cue_who.wav`: take 2 of tools/trailer_audio.py's
`cue_who`) was measured at 120 BPM exactly (a beat is 0.5 s), on a grid of
x.04 and x.54 s. Its first 2.04 s (count-in clicks and silence) are skipped,
so trailer time is cue time less 2.04: the riff alone until the band comes
in on 8.0; the band's last hit on 35.0, then stop-time (a hit every bar or
so, and nothing between) until it comes back on 45.5. One four-bar phrase
(cue 55.54 to 63.54, the pair that sounds most alike either side) is played
twice, so the band's last hit is on 73.0 and the guitar tag after it ends
with two hits on 76.46 and 76.96. The riff comes back, quietly, under the
end card.

Shots find their capture frames by name in the MARK logs
(`trailer/captures/<name>.log`), so a fresh capture needs no renumbering.
Needs ffmpeg on the PATH.

    bash trailer/capture.sh                 # -> trailer/captures/{open,e1..e5}/ + logs, at 1920x1080
    python tools/make_trailer.py            # -> trailer/out/who_trailer_{1080p,4k}.mp4 + who_thumbnail.png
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
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parent.parent
sys.path.insert(0, str(ROOT.parent / "dunder-quest" / "tools"))

import make_trailer as dq  # noqa: E402
from make_trailer import flash, font  # noqa: E402

CAPTURES = ROOT / "trailer" / "captures"
AUDIO = ROOT / "trailer" / "audio"
OUT = ROOT / "trailer" / "out"
SITE_THUMB = REPO / "site" / "static" / "img" / "who" / "trailer.png"
TITLES = ROOT / "assets" / "fonts" / "Audiowide.ttf"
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

# The game's palette (core/palette.gd), as 8-bit RGB.
INK = (18, 23, 36)
PAPER = (242, 240, 224)
PAPER_DARK = (212, 209, 191)
NAVY = (26, 56, 107)
NAVY_DARK = (10, 23, 51)
AMBER = (245, 176, 33)
AMBER_LIGHT = (255, 219, 115)
STEEL = (51, 110, 133)
STEEL_LIGHT = (140, 217, 230)
RUST = (184, 77, 36)
GREEN_LIGHT = (122, 235, 153)
CREAM = (250, 247, 230)
GLASS = (8, 15, 20)
GLASS_TEXT = (214, 237, 230)
NIGHT = (5, 8, 16)
BLACK = (0, 0, 0)

# --- The cue -----------------------------------------------------------------

CUE = "cue_who"
BEAT = 0.5
## Cue time at trailer time 0: the riff's first note.
CUE_START = 2.04
## Trailer times of the cue's landmarks.
BAND = 8.0        # the band slams in
STOP = 35.0       # the band's last hit before the stop-time
BACK = 45.5       # the band again, after a snare fill
LAST_HIT = 73.0   # the band's last hit (cue 67.04, after the repeat)
FINAL = 76.46     # the tag's two closing hits: the end card comes up on the first
## The phrase played twice, in cue time: the cue runs to its end, then
## jumps back to its start, and goes on from there.
REPEAT = (55.54, 63.54)
## Where the cue is stopped, in cue time: after its closing hits.
CUE_END = 71.6
## The riff alone, in cue time: it comes back under the end card.
CUE_SOLO = (2.04, 8.9)
## How long the end card runs.
END_HOLD = 7.5


def cue_to_trailer(c: float) -> float:
    return c - CUE_START + (REPEAT[1] - REPEAT[0] if c >= REPEAT[1] else 0.0)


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
    """The frame a line of talk starting with `start` (quote marks aside) came up."""
    for f, s in marks(cap):
        if s.startswith("say ") and s.split("| ", 1)[-1].replace('"', "").startswith(start):
            return f
    sys.exit(f"no line '{start}' in {cap}.log")


def secs(seconds: float) -> int:
    return round(seconds * FPS)


# --- Sharp drawing, in native units --------------------------------------------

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
def portrait(name: str, scale: int) -> Image.Image:
    """One of the cast's portraits (96x96), at a whole-number scale of the frame."""
    art = Image.open(ROOT / "assets" / "sprites" / f"{name}.png").convert("RGBA")
    return art.resize((96 * scale * S, 96 * scale * S), Image.NEAREST)


# --- Overlays -----------------------------------------------------------------

def flash_fx(at: float, frames: int = 4, peak: float = 0.8, color=(255, 240, 200)):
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

def card(lines: list[str], size: float = 26, place: str = "crate", dark: float = 0.8):
    """A card over one of the game's backdrops with the lights down: lines
    in the titles' wide capitals, centered, the last in amber. A line that
    starts with ` is a command, on the console's glass."""
    def draw(_t: float) -> Image.Image:
        img = backdrop(place, dark).copy()
        fitted = []
        for s in lines:
            code = s.startswith("`")
            s = s.lstrip("`")
            path = MONO if code else TITLES
            px = size * (1.3 if code else 1.0)
            while width(s, path, px) > W - 40:
                px -= 1
            fitted.append((s, code, path, px))
        step = size * 1.5
        y = (H - step * len(lines)) / 2
        for k, (s, code, path, px) in enumerate(fitted):
            if code:
                w = width(s, path, px) + 16
                rect(img, ((W - w) / 2, y - 2, (W + w) / 2, y + px + 1), fill=GLASS, border=STEEL)
                text(img, (W / 2, y - 1), s, path, px, GREEN_LIGHT, anchor="mt")
            else:
                color = AMBER if k == len(lines) - 1 else CREAM
                text(img, (W / 2, y), s, path, px, color, anchor="mt", shadow=BLACK, shadow_dy=2)
            y += step
        return img
    return draw


def name_block(img: Image.Image, top: float, big: float = 56) -> None:
    """The game's name, centered, lettered as its title screen letters it:
    DOCKER in amber over WHO in cream, each with a navy drop shadow."""
    text(img, (W / 2, top), "DOCKER", TITLES, big, AMBER, anchor="mt", shadow=NAVY_DARK, shadow_dy=2, shadow_dx=2)
    text(img, (W / 2, top + big * 1.0), "WHO", TITLES, big, CREAM, anchor="mt", shadow=NAVY_DARK, shadow_dy=2,
         shadow_dx=2)


def band_under(img: Image.Image, top: float, bottom: float) -> None:
    """The navy band the game's own title cards sit on, amber-ruled."""
    shade = Image.new("RGB", (CW, round((bottom - top) * S)), NAVY_DARK)
    y = round(top * S)
    img.paste(Image.blend(img.crop((0, y, CW, y + shade.height)), shade, 0.88), (0, y))
    rect(img, (0, top, W, top + 2), fill=AMBER)
    rect(img, (0, bottom - 2, W, bottom), fill=AMBER)


def title_card(_t: float) -> Image.Image:
    img = backdrop("berth", 0.3).copy()
    band_under(img, 70, 200)
    name_block(img, 80, 52)
    return img


def end_card(at: float):
    def draw(t: float) -> Image.Image:
        img = backdrop("title", 0.45).copy()
        band_under(img, 10, 260)
        local = t - at
        name_block(img, 18, 44)
        if local >= 0.75:
            text(img, (W / 2, 116), "Learn Docker and containers.", MONO, 30, CREAM, anchor="mt", shadow=BLACK,
                 shadow_dy=1)
        if local >= 1.5:
            text(img, (W / 2, 156), "Play free in your browser", PIXEL, 11, CREAM, anchor="mt", shadow=BLACK, shadow_dy=1)
            text(img, (W / 2, 168), "dunderquest.com/who", MONO, 38, AMBER_LIGHT, anchor="mt", shadow=BLACK,
                 shadow_dy=2)
        if local >= 2.25:
            text(img, (W / 2, 214), "a __dunder_quest__ game", MONO, 18, PAPER, anchor="mt", shadow=BLACK, shadow_dy=1)
            text(img, (W / 2, 238), "Docker is a trademark of Docker, Inc. This game is not affiliated with it.",
                 PIXEL, 8, PAPER_DARK, anchor="mt")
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


def edit() -> list[Shot]:
    shots: list[Shot] = []

    def add(start: float, end: float, **kw) -> Shot:
        shot = Shot(start, end, **kw)
        shots.append(shot)
        return shot

    # The riff alone: berth nine, the inside, the Docker, and "Docker who?"
    add(0.0, 2.0, cap="open", src=mark("open", "page 1") + 20, audio=0.8, label="berth nine",
        fx=[fade_in_fx(0.0, 0.4)])
    add(2.0, 4.75, cap="open", src=mark("open", "page 2") + 4, label="the inside")
    add(4.75, 6.75, cap="open", src=mark("open", "page 3") + secs(3.2), label="hello")
    add(6.75, BAND, cap="open", src=mark("open", "page 4") + 4, label="docker who")
    # The band slams in on the name.
    add(BAND, 10.0, draw=title_card, label="title", fx=[flash_fx(BAND, 6, 0.9)])
    add(10.0, 16.75, cap="open", src=mark("open", "page 5") + 4, label="uptime lord")
    add(16.75, 20.5, cap="open", src=mark("open", "page 6") + secs(2.6), label="docker run")
    add(20.5, 21.5, draw=card(["Put the cards", "on the line."], 30), label="card line")
    add(21.5, 22.5, draw=card(["Run it.", "The dock changes."], 30), label="card run")
    # A box in the background, with a name; process one; and the Pruners.
    add(22.5, 26.75, cap="e1", src=mark("e1", "write 1c 0 0") - 6, audio=1.0, label="run lamp",
        fx=[flash_fx(22.5, 4, 0.5)])
    add(26.75, 29.75, cap="e1", src=said("e1", "Woof. I am process one") + 2, label="pid")
    add(29.75, 35.75, cap="e1", src=said("e1", "STOPPED BOXES") + 2, label="prune")
    # The band stops. The Docker regenerates, and the volume remembers.
    add(35.75, 37.5, cap="e3", src=said("e3", "The Docker is dying") + 2, label="dying")
    add(37.5, 40.75, cap="e3", src=said("e3", "An Uptime Lord") + 2, label="uptime lord dies")
    start, stop = mark("e3", "write 3c 0 0") - 4, mark("e3", "run 3c 0 2") - 20
    add(40.75, 42.5, cap="e3", src=start, speed=(stop - start) / secs(1.75), label="rm, run -v")
    add(42.5, 44.25, cap="e3", src=stop, audio=1.0, label="kit is a friend")
    add(44.25, 48.75, cap="e3", src=said("e3", "Kit is a friend. I've no idea") + secs(1.6), label="hello kit")
    # The band's back: Docker's own error, a build and its cache, a Pruner at ease.
    add(48.75, 52.25, cap="e2", src=mark("e2", "run 2c 0 0") - 30, audio=1.0, label="name in use",
        fx=[flash_fx(48.75, 4, 0.5)])
    add(52.25, 55.75, cap="e4", src=mark("e4", "run 4d 0 0") - 10, audio=1.0, label="cached")
    add(55.75, 60.5, cap="e4", src=said("e4", "STAND DOWN") + secs(2.0), label="stood down")
    # The Root, her port, and how she takes losing it.
    add(60.5, 63.0, cap="e5", src=said("e5", "Docker. Still asking") + 2, label="root")
    start, stop = mark("e5", "write 5c 0 0") - 4, mark("e5", "won 5c") + 40
    add(63.0, 69.25, cap="e5", src=start, speed=(stop - start) / secs(6.25), label="take the port")
    add(69.25, LAST_HIT, cap="e5", src=said("e5", "That was MY port") + 2, label="my port")
    add(LAST_HIT, FINAL, draw=card(["Real Docker. Every command is checked", "against a real Docker daemon."], 22),
        label="card real", fx=[flash_fx(LAST_HIT, 5, 0.6)])
    add(FINAL, FINAL + END_HOLD, draw=end_card(FINAL), label="end card", fx=[flash_fx(FINAL, 5, 0.7)])
    return shots


def chapters() -> list[tuple[float, str]]:
    """YouTube chapters (each at least 10 s long), for the video description."""
    return [(0.0, "A box that's bigger inside"), (22.5, "Run it, name it, prune it"),
            (35.75, "Volumes: what outlives a box"), (48.75, "Errors, the build cache and ports")]


# --- The voices -------------------------------------------------------------------

def voice_key(who: str, words: str) -> str:
    """The clip's name, as core/voice.gd makes it."""
    return f"{who}_{hashlib.md5((who + '|' + words).encode()).hexdigest()[:10]}"


@dataclass
class Line:
    """A voice clip laid into the trailer at `at`: `cut` is the part of it
    used, in seconds; `drop` is a stretch taken out of that; `tight` closes
    its pauses up to that many seconds. `words` is the line as it's spoken
    (its `say`, or its text without quote marks), which names the clip."""
    at: float
    who: str
    words: str
    cut: tuple[float, float] | None = None
    drop: tuple[float, float] | None = None
    tight: float = 0.0
    gain: float = 1.0


def voices() -> list[Line]:
    return [
        Line(0.25, "narrator", "Forty thousand and one. On berth nine, where the manifest says there's nothing, "
             "there's a blue one. It's humming, and the door isn't locked.", cut=(0.0, 1.62)),
        Line(2.1, "kit", "[awed, quietly] The inside doesn't match the outside. It's got rooms. It's got its own "
             "weather. [beat] Is that a kitchen?", cut=(0.0, 2.48)),
        Line(4.85, "docker", "[brightly] Everything it needs, and nothing it doesn't. That's the whole trick. "
             "Hello! I'm the Docker.", cut=(4.3, 6.02)),
        Line(6.85, "kit", "[flatly] Docker who?"),
        Line(10.15, "docker", "Just the Docker. Last of the Uptime Lords. It's a long story, and most of it is "
             "logs.", tight=0.3),
        Line(16.85, "docker", "Every box out there began as an image: a sealed blueprint of a little world. Say "
             "docker run, and one comes to life. Watch.", cut=(5.75, 9.44)),
        Line(26.85, "pid", "Woof. I am process one in lamp. While I am up, it is Up.", cut=(0.0, 2.84)),
        Line(29.94, "pruner", "[deep, booming, flat, like a foghorn] Stopped boxes will be pruned! Spare volumes "
             "will be pruned! Prune!"),
        Line(35.9, "narrator", "The Docker is dying. He says this is perfectly all right, and happens to him about "
             "once a decade.", cut=(0.0, 1.36)),
        Line(37.6, "docker", "An Uptime Lord doesn't die. He's removed, and a new one is run from the same image. "
             "Same blueprint. New box.", cut=(0.0, 5.97)),
        Line(43.75, "docker", "Kit is a friend. I've no idea who wrote that, but it's my handwriting. Hello, Kit.",
             cut=(1.74, 6.67)),
        Line(52.4, "docker", "What changes least goes at the top. What changes most goes at the bottom. Remember "
             "that, and you'll spend much less of your life watching a progress bar.", cut=(0.0, 4.02), tight=0.3),
        Line(55.85, "pruner", "[deep, booming, flat] Stand down. [pause] Standing down. [flat, wondering] This unit "
             "has never stood down before. It is nice.", cut=(2.08, 7.24), tight=0.3),
        Line(60.6, "root", "[silky, amused] Docker. Still asking permission? I gave that up. I hold every port, "
             "every volume, and every box in this fleet.", cut=(0.12, 2.52)),
        Line(69.4, "root", "[outraged, spluttering] That was my port! I was using that port!"),
        Line(FINAL + 2.9, "pid", "Woof. Exit code zero."),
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
    path = VOICE / f"{voice_key(line.who, line.words)}.ogg"
    if not path.exists():
        sys.exit(f"no voice clip for {line.who}: {line.words[:40]}")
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
WHOOSH = 0.3


def cues() -> list[tuple[Path, float, float]]:
    """(sound, trailer time, gain): effects laid in by hand. The trailer's
    own are in trailer/audio/, the game's in assets/audio/."""
    return [
        (AUDIO / "whoosh.wav", 20.5 - WHOOSH, 0.5),
        (AUDIO / "whoosh.wav", 21.5 - WHOOSH, 0.5),
        (GAME_AUDIO / "prune.wav", 35.0, 0.5),
        (AUDIO / "whoosh.wav", LAST_HIT - WHOOSH, 0.5),
        (GAME_AUDIO / "land.wav", FINAL + 0.05, 0.6),
        (GAME_AUDIO / "woof.wav", FINAL + 2.5, 0.5),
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


def arranged(score: np.ndarray) -> np.ndarray:
    """The cue as the trailer plays it: from CUE_START to the end of REPEAT,
    then REPEAT's start again (a short crossfade over the jump), and on to
    CUE_END."""
    fade = int(0.02 * RATE)
    s, a, b, end = (int(t * RATE) for t in (CUE_START, *REPEAT, CUE_END))
    head = score[s:b + fade].copy()
    tail = score[a:end].copy()
    ramp = np.linspace(0, 1, fade)[:, None]
    tail[:fade] = tail[:fade] * ramp + head[-fade:] * (1 - ramp)
    tail[-int(0.3 * RATE):] *= np.linspace(1, 0, int(0.3 * RATE))[:, None]
    return np.concatenate([head[:-fade], tail])


def mix_audio(shots: list[Shot], total_s: float, path: Path) -> None:
    n = int(total_s * RATE)

    def at(seconds: float) -> int:
        return int(seconds * RATE)

    # The cue, arranged (`arranged`), from 0; and its riff alone again,
    # quietly, under the end card.
    score = load_audio(AUDIO / f"{CUE}.wav")
    music = np.zeros((n, 2), np.float32)
    dq.place(music, arranged(score), 0.0, 1.0)
    tag = soft_edges(score[at(CUE_SOLO[0]):at(CUE_SOLO[1])], 0.4)
    dq.place(music, tag, FINAL + 1.2, 0.6)
    # The captures' own sound: cards going on the line, RUN, Docker's answer.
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
    duck = (1.0 - np.clip(spoken * 14.0, 0.0, 0.62)) * (1.0 - np.clip(hits * 2.0, 0.0, 0.3))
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
    """A 1920x1080 YouTube thumbnail: the blue box on berth nine, the name
    over it, the Docker and Kit either side, and the command the game opens
    with."""
    img = backdrop("berth", 0.2).copy()
    rect(img, (0, 0, W, 84), fill=NAVY_DARK)
    rect(img, (0, 84, W, 86), fill=AMBER)
    text(img, (W / 2, 4), "DOCKER", TITLES, 38, AMBER, anchor="mt", shadow=BLACK, shadow_dy=2, shadow_dx=2)
    text(img, (W / 2, 42), "WHO", TITLES, 38, CREAM, anchor="mt", shadow=BLACK, shadow_dy=2, shadow_dx=2)
    docker = portrait("docker", 2)
    kit = portrait("kit", 2)
    img.paste(docker, (-14 * S, 82 * S), docker)
    img.paste(kit, (302 * S, 82 * S), kit)
    text(img, (W / 2, 98), "LEARN", TITLES, 22, CREAM, outline=INK, thick=2, anchor="mt")
    text(img, (W / 2, 122), "DOCKER", TITLES, 40, AMBER_LIGHT, outline=INK, thick=2, shadow=BLACK, shadow_dy=3,
         anchor="mt")
    # The game's first command, on the console's glass.
    line = "$ docker run -d --name lamp beacon"
    pw = width(line, MONO, 26)
    box = ((W - pw) / 2 - 12, 212, (W + pw) / 2 + 12, 262)
    rect(img, (box[0] + 3, box[1] + 3, box[2] + 3, box[3] + 3), fill=BLACK)
    rect(img, box, fill=GLASS, border=STEEL, thick=2)
    text(img, (box[0] + 8, 215), "THE CRATE'S CONSOLE", PIXEL, 9, STEEL_LIGHT)
    text(img, (W / 2, 230), line, MONO, 26, GREEN_LIGHT, anchor="mt")
    img.save(path, optimize=True)
    print(f"WROTE {path.relative_to(ROOT.parent)}")
    SITE_THUMB.parent.mkdir(parents=True, exist_ok=True)
    img.quantize(colors=255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(SITE_THUMB, optimize=True)
    print(f"WROTE {SITE_THUMB.relative_to(REPO)}")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    if "--thumb" in sys.argv:
        thumbnail(OUT / "who_thumbnail.png")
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
            print(f"VOICE {line.at:6.2f}-{line.at + len(voice_clip(line)) / RATE:6.2f} {line.who}: {line.words[:50]}")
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
    encode(native, OUT / "mix.wav", 1, OUT / "who_trailer_1080p.mp4", 12)
    if "--no-4k" not in sys.argv:
        encode(native, OUT / "mix.wav", 2, OUT / "who_trailer_4k.mp4", 16)
    thumbnail(OUT / "who_thumbnail.png")


if __name__ == "__main__":
    main()
