"""Synthesize the sound effects with numpy: no samples, nothing borrowed.

    python tools/sfx.py                # -> assets/audio/*.wav (mono, 44.1 kHz, 16-bit)
    python tools/sfx.py run rewind     # just these

A container port's worth, and a console's: cards put on the line and taken
off, a command run, the dock rewound, a steel box set down somewhere new, a
hum from inside one, a robot dog's bark, and a pair of shears.
"""

from __future__ import annotations

import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "audio"
RATE = 44100
RNG = np.random.default_rng(1971)


def t(seconds: float) -> np.ndarray:
    return np.arange(int(RATE * seconds)) / RATE


def env(n: int, attack: float, release: float) -> np.ndarray:
    """A linear attack and a curved release, in seconds."""
    out = np.ones(n)
    a = max(1, min(n, int(RATE * attack)))
    out[:a] = np.linspace(0.0, 1.0, a)
    r = max(1, min(n, int(RATE * release)))
    out[-r:] *= np.linspace(1.0, 0.0, r) ** 2
    return out


def tone(freq: float | np.ndarray, seconds: float, shape: str = "sine") -> np.ndarray:
    x = t(seconds)
    phase = 2 * np.pi * np.cumsum(np.broadcast_to(freq, x.shape)) / RATE
    if shape == "square":
        return np.sign(np.sin(phase)) * 0.6
    if shape == "saw":
        return (phase / np.pi) % 2.0 - 1.0
    if shape == "tri":
        return 2 / np.pi * np.arcsin(np.sin(phase))
    return np.sin(phase)


def noise(seconds: float) -> np.ndarray:
    return RNG.uniform(-1.0, 1.0, int(RATE * seconds))


def lowpass(x: np.ndarray, cutoff: float | np.ndarray) -> np.ndarray:
    """One-pole lowpass; `cutoff` in Hz may sweep."""
    alpha = np.broadcast_to(1.0 - np.exp(-2 * np.pi * np.asarray(cutoff, dtype=float) / RATE), x.shape)
    out = np.empty_like(x)
    y = 0.0
    for i in range(len(x)):
        y += alpha[i] * (x[i] - y)
        out[i] = y
    return out


def highpass(x: np.ndarray, cutoff: float) -> np.ndarray:
    return x - lowpass(x, cutoff)


def mix(*parts: tuple[np.ndarray, float]) -> np.ndarray:
    """Layers (sound, start in seconds)."""
    length = max(int(RATE * start) + len(sound) for sound, start in parts)
    out = np.zeros(length)
    for sound, start in parts:
        at = int(RATE * start)
        out[at:at + len(sound)] += sound
    return out


def sweep(a: float, b: float, seconds: float) -> np.ndarray:
    return np.geomspace(a, b, int(RATE * seconds))


def pluck(freq: float, seconds: float, bright: float = 0.5) -> np.ndarray:
    """A Karplus-Strong string: a burst of noise going round a short loop."""
    period = max(2, int(RATE / freq))
    buf = RNG.uniform(-1.0, 1.0, period)
    n = int(RATE * seconds)
    out = np.empty(n)
    for i in range(n):
        j = i % period
        out[i] = buf[j]
        buf[j] = (bright * buf[j] + (1.0 - bright) * buf[(j + 1) % period]) * 0.996
    return out * env(n, 0.001, seconds * 0.5)


def bell(freq: float, seconds: float) -> np.ndarray:
    """A struck bell: a note and the partials that sit oddly over it."""
    n = int(RATE * seconds)
    x = tone(freq, seconds) + 0.5 * tone(freq * 2.76, seconds) + 0.25 * tone(freq * 5.4, seconds) + 0.12 * tone(freq * 8.9, seconds)
    return x * np.exp(-t(seconds) * 5.0 / seconds) * env(n, 0.001, 0.02)


def card() -> np.ndarray:
    """A card put down on the line."""
    x = lowpass(noise(0.05), 2200) * 2.0 + tone(sweep(420, 240, 0.05), 0.05) * 0.4
    return x * env(len(x), 0.001, 0.045) * 0.5


def erase() -> np.ndarray:
    """A card pulled back off."""
    x = highpass(lowpass(noise(0.09), sweep(3000, 900, 0.09)), 400)
    return x * env(len(x), 0.01, 0.07) * 0.5


def tick() -> np.ndarray:
    """A switch on the console."""
    x = highpass(noise(0.02), 2500) + tone(1800, 0.02) * 0.3
    return x * env(len(x), 0.0005, 0.018) * 0.35


def buzz() -> np.ndarray:
    a = tone(140, 0.11, "square") * env(int(RATE * 0.11), 0.003, 0.05)
    return mix((a, 0.0), (a * 0.9, 0.14)) * 0.3


def miss() -> np.ndarray:
    """Docker says no: a low note bent down."""
    x = tone(sweep(130, 70, 0.22), 0.22, "tri") + lowpass(noise(0.22), 400) * 0.6
    return x * env(len(x), 0.002, 0.2) * 0.5


def run() -> np.ndarray:
    """Enter: a key's clack, then the console chattering as the line goes in."""
    clack = lowpass(noise(0.03), 1800) * env(int(RATE * 0.03), 0.0005, 0.025) * 1.4
    parts = [(clack, 0.0)]
    for i in range(7):
        freq = 900.0 + 260.0 * ((i * 5) % 4)
        blip = tone(freq, 0.022, "square") * env(int(RATE * 0.022), 0.001, 0.012) * 0.22
        parts.append((blip, 0.05 + i * 0.032))
    return mix(*parts)


def ok() -> np.ndarray:
    """A command that worked, with more still to do: two soft rising notes."""
    a = tone(660, 0.07, "tri") * env(int(RATE * 0.07), 0.003, 0.05)
    b = tone(880, 0.1, "tri") * env(int(RATE * 0.1), 0.003, 0.08)
    return mix((a, 0.0), (b, 0.07)) * 0.3


def rewind() -> np.ndarray:
    """The dock put back as it was: tape run backwards, and a click as it stops."""
    n = 0.42
    whirr = tone(sweep(300, 1500, n), n, "saw") * 0.14 + highpass(lowpass(noise(n), sweep(800, 4000, n)), 500) * 0.3
    flutter = 0.75 + 0.25 * np.sin(2 * np.pi * 28 * t(n))
    whirr = whirr * flutter * env(len(whirr), 0.04, 0.03)
    click = lowpass(noise(0.03), 1500) * env(int(RATE * 0.03), 0.0005, 0.025) * 1.2
    return mix((whirr, 0.0), (click, n)) * 0.6


def chime(freqs: list[float], gap: float, hold: float) -> np.ndarray:
    return mix(*[(bell(f, hold) * 0.5, i * gap) for i, f in enumerate(freqs)])


def win_scene() -> np.ndarray:
    """The dock is as it should be: three bells going up."""
    return chime([659.3, 830.6, 987.8], 0.09, 0.7) * 0.6


def win() -> np.ndarray:
    """An episode done: a peal, and a ship's horn under it."""
    horn = (tone(110, 1.3, "saw") * 0.3 + tone(165, 1.3, "saw") * 0.2)
    horn = lowpass(horn, 900) * env(len(horn), 0.12, 0.5)
    return mix((chime([523.3, 659.3, 784.0, 1046.5, 1318.5], 0.11, 1.1) * 0.6, 0.0), (horn * 0.6, 0.15))


def land() -> np.ndarray:
    """A steel box set down somewhere new: a rising shimmer, then a heavy clang
    and the corrugated sides ringing."""
    n = 0.9
    shimmer = (tone(sweep(180, 720, n), n, "tri") * 0.3 + tone(sweep(271, 1085, n), n) * 0.2) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t(n)))
    shimmer = shimmer * env(len(shimmer), 0.5, 0.05)
    thud = (lowpass(noise(0.5), 300) * 2.0 + tone(sweep(80, 42, 0.5), 0.5) * 0.9) * env(int(RATE * 0.5), 0.001, 0.45)
    ring = (bell(196.0, 1.2) + bell(293.0, 1.2) * 0.6) * 0.35
    return mix((shimmer, 0.0), (thud, n), (ring, n)) * 0.7


def hum() -> np.ndarray:
    """A box that shouldn't be humming."""
    n = 1.6
    x = tone(55, n) * 0.5 + tone(110.5, n) * 0.3 + tone(165, n, "tri") * 0.15 + tone(331, n) * 0.05
    wobble = 0.8 + 0.2 * np.sin(2 * np.pi * 3.1 * t(n))
    return x * wobble * env(len(x), 0.5, 0.7) * 0.6


def woof() -> np.ndarray:
    """A robot dog's bark: two square yaps, each falling."""
    def yap(top: float) -> np.ndarray:
        x = tone(sweep(top, top * 0.55, 0.11), 0.11, "square") + highpass(noise(0.11), 3000) * 0.15
        return lowpass(x, 3200) * env(len(x), 0.004, 0.06)
    return mix((yap(520.0), 0.0), (yap(470.0), 0.19)) * 0.4


def prune() -> np.ndarray:
    """Shears: two metal blades meeting, twice, and something heavy rolling under them."""
    def snip() -> np.ndarray:
        slide = highpass(noise(0.07), sweep(2500, 6000, 0.07)) * env(int(RATE * 0.07), 0.03, 0.01) * 0.5
        clash = (bell(1870.0, 0.25) + bell(2930.0, 0.25) * 0.7) * 0.5
        return mix((slide, 0.0), (clash, 0.07))
    rumble = lowpass(noise(1.0), 120) * 2.5 * env(int(RATE * 1.0), 0.2, 0.4)
    return mix((rumble, 0.0), (snip(), 0.15), (snip(), 0.5)) * 0.6


def page() -> np.ndarray:
    """A page of the manual turned: paper, then the card set down."""
    flap = highpass(lowpass(noise(0.16), sweep(1200, 5000, 0.16)), 600) * env(int(RATE * 0.16), 0.03, 0.1) * 0.6
    return mix((flap, 0.0), (card() * 0.9, 0.15))


SOUNDS = {
    "card": card, "erase": erase, "tick": tick, "buzz": buzz, "miss": miss, "run": run, "ok": ok,
    "rewind": rewind, "win_scene": win_scene, "win": win, "land": land, "hum": hum, "woof": woof,
    "prune": prune, "page": page,
}


def save(name: str, sound: np.ndarray) -> None:
    peak = float(np.max(np.abs(sound))) or 1.0
    if peak > 0.95:
        sound = sound * (0.95 / peak)
    data = (sound * 32767).astype("<i2")
    OUT.mkdir(parents=True, exist_ok=True)
    with wave.open(str(OUT / f"{name}.wav"), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(RATE)
        out.writeframes(data.tobytes())
    print(f"synthesized {name}.wav {len(sound) / RATE:.2f}s")


def main() -> None:
    for name in sys.argv[1:] or SOUNDS:
        save(name, SOUNDS[name]())


if __name__ == "__main__":
    main()
