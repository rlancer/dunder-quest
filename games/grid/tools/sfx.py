"""Synthesize the sound effects with numpy: no samples, nothing borrowed.

    python tools/sfx.py                # -> assets/audio/*.wav (mono, 44.1 kHz, 16-bit)
    python tools/sfx.py sting card     # just these

A building site's worth: chips pressed on the card and rubbed off, a pencil
tap, the inspector's rubber stamp, a tape measure snapping back on a miss,
a hammer and a drill between rooms, rain on a muddy field, and the clients
clapping at the reveal.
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
    """A chip pressed onto the card: a soft paper tap."""
    x = lowpass(noise(0.05), 2200) * 2.0 + tone(sweep(420, 240, 0.05), 0.05) * 0.4
    return x * env(len(x), 0.001, 0.045) * 0.5


def erase() -> np.ndarray:
    """A chip rubbed back off: an eraser, two quick scrubs."""
    scrub = highpass(lowpass(noise(0.07), sweep(2600, 1200, 0.07)), 500)
    scrub = scrub * env(len(scrub), 0.01, 0.05) * 0.45
    return mix((scrub, 0.0), (scrub * 0.8, 0.08))


def tick() -> np.ndarray:
    """A pencil tapped on the drawing board."""
    x = highpass(noise(0.02), 2500) + tone(1800, 0.02) * 0.3
    return x * env(len(x), 0.0005, 0.018) * 0.35


def buzz() -> np.ndarray:
    """Can't be signed: two short flat honks."""
    a = tone(140, 0.11, "square") * env(int(RATE * 0.11), 0.003, 0.05)
    return mix((a, 0.0), (a * 0.9, 0.14)) * 0.3


def stamp() -> np.ndarray:
    """The inspector's rubber stamp: lifted off the pad, then thumped down."""
    lift = highpass(noise(0.05), 1200) * env(int(RATE * 0.05), 0.005, 0.04) * 0.25
    thud = (lowpass(noise(0.12), 500) * 1.6 + tone(sweep(110, 60, 0.12), 0.12) * 0.8) * env(int(RATE * 0.12), 0.001, 0.11)
    return mix((lift, 0.0), (thud, 0.12)) * 0.7


def miss() -> np.ndarray:
    """Not to the drawing: a tape measure whizzing back into its case, clack."""
    n = int(RATE * 0.32)
    ratchet = np.zeros(n)
    rate = np.linspace(60, 140, n)
    phase = np.cumsum(rate) / RATE
    clicks = np.diff(np.floor(phase), prepend=0) > 0
    ratchet[clicks] = 1.0
    ratchet = highpass(lowpass(np.convolve(ratchet, np.exp(-np.arange(80) / 12.0))[:n], 4000), 800) * 0.8
    whizz = highpass(lowpass(noise(0.32), sweep(1500, 5000, 0.32)), 900) * 0.25
    body = (ratchet + whizz) * env(n, 0.005, 0.03)
    clack = (lowpass(noise(0.05), 1800) * 1.4 + tone(620, 0.05, "tri") * 0.4) * env(int(RATE * 0.05), 0.0005, 0.045)
    return mix((body, 0.0), (clack, 0.31)) * 0.55


def hammer(freq: float = 900.0) -> np.ndarray:
    """A hammer on a nail: a bright ping with a knock under it."""
    ping = bell(freq, 0.25) * 0.35
    knock = lowpass(noise(0.03), 1500) * env(int(RATE * 0.03), 0.0005, 0.025) * 1.3
    return mix((knock, 0.0), (ping, 0.0))


def drill(seconds: float = 0.45) -> np.ndarray:
    """A cordless drill: a whine that spins up and down."""
    n = int(RATE * seconds)
    pitch = np.concatenate([np.linspace(180, 520, n // 2), np.linspace(520, 300, n - n // 2)])
    whine = tone(pitch, seconds, "saw") * 0.18 + tone(pitch * 2, seconds, "square") * 0.05
    whine = lowpass(whine, 3500) + highpass(noise(seconds), 3000) * 0.05
    return whine * env(n, 0.03, 0.12)


def sting() -> np.ndarray:
    """Between rooms: tap, tap, a bigger bang, and a burst of the drill."""
    return mix((hammer(880), 0.0), (hammer(880), 0.16), (hammer(660) * 1.3, 0.34), (drill(), 0.52)) * 0.9


def claps(seconds: float, density: float) -> np.ndarray:
    """A few people clapping: little bursts of noise, all at once."""
    n = int(RATE * seconds)
    out = np.zeros(n)
    count = int(seconds * density)
    for _ in range(count):
        at = int(RNG.uniform(0, n - 2000))
        length = int(RNG.uniform(250, 700))
        burst = RNG.uniform(-1, 1, length) * np.exp(-np.arange(length) / (length / 4))
        out[at:at + length] += burst * RNG.uniform(0.3, 1.0)
    out = highpass(lowpass(out, 3500), 500)
    return out * env(n, seconds * 0.15, seconds * 0.5)


def applause() -> np.ndarray:
    """Signed off: the clients clapping, and a cheer of a chime."""
    chime = mix((bell(1046.5, 0.6) * 0.25, 0.0), (bell(1318.5, 0.6) * 0.25, 0.09), (bell(1568.0, 0.8) * 0.3, 0.18))
    return mix((chime, 0.0), (claps(1.6, 160) * 0.45, 0.1))


def page() -> np.ndarray:
    """A sheet turned over: paper, then the card set down."""
    flap = highpass(lowpass(noise(0.16), sweep(1200, 5000, 0.16)), 600) * env(int(RATE * 0.16), 0.03, 0.1) * 0.6
    return mix((flap, 0.0), (card() * 0.9, 0.15))


def rain() -> np.ndarray:
    """Rain on a muddy field, and a roll of thunder a long way off."""
    seconds = 3.5
    n = int(RATE * seconds)
    hiss = highpass(lowpass(noise(seconds), 6000), 700) * 0.18
    drops = np.zeros(n)
    for _ in range(int(seconds * 220)):
        at = int(RNG.uniform(0, n - 400))
        length = int(RNG.uniform(60, 300))
        drops[at:at + length] += RNG.uniform(-1, 1, length) * np.exp(-np.arange(length) / (length / 5)) * RNG.uniform(0.1, 0.6)
    drops = highpass(drops, 1500) * 0.5
    rumble = lowpass(noise(2.4), sweep(140, 60, 2.4)) * env(int(RATE * 2.4), 0.6, 1.4) * 2.2
    return mix(((hiss + drops) * env(n, 0.4, 1.2), 0.0), (rumble, 0.7)) * 0.7


def win() -> np.ndarray:
    """The reveal: the hammer's sting, then the clients properly clapping."""
    return mix((sting(), 0.0), (claps(2.6, 420) * 0.35, 0.7))


SOUNDS = {
    "card": card, "erase": erase, "tick": tick, "buzz": buzz, "stamp": stamp, "miss": miss, "sting": sting,
    "applause": applause, "page": page, "rain": rain, "win": win,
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
