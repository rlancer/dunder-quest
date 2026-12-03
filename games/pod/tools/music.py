"""Generate the title, prologue and episode music with ElevenLabs Music.

Original late-1970s show-band music for a comic cruise: a brassy horn
section, a funky bass, wah-wah guitar, strings that stab rather than swoon,
congas and a tight kit. The briefs ask for a style and instruments only;
they never name or describe any show's music or any existing song, and
none of them recreates a theme tune (no ballad, no love song: the music
keeps players awake, as AGENTS.md asks).

It calls ElevenLabs' own music API (POST /v1/music) with its newest model,
`music_v2_5`, instrumental only, in loop mode. Loop mode mostly ends a
track at full volume, but not always (some end in a short tail), so the
seams are still smoothed with make_loops.py afterwards. OpenRouter
carries ElevenLabs' voices but not its music, so this needs
ELEVENLABS_API_KEY in .env. In a cloud session for this repo the
environment holds it as a network secret, and
`ELEVENLABS_API_KEY=proxy-injected` is enough. The key is never printed.

    python tools/music.py                    # every track that's missing
    python tools/music.py title pier         # just these, again
    python ../dunder-quest/tools/make_loops.py assets/audio/music_*.ogg   # then smooth the seams
    godot --headless --path . --import       # and import them

The smaller ElevenLabs plans run two requests at a time, so it makes two at
once.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))

from common import load_env  # noqa: E402

OUT = ROOT / "assets" / "audio"
RAW = HERE / "generated" / "music"
URL = "https://api.elevenlabs.io/v1/music"
MODEL = os.environ.get("MUSIC_MODEL", "music_v2_5")

COMMON = (
    "Instrumental only, no vocals. Original music for a comic pixel-art video game set on a white cruise ship "
    "in the late 1970s, where a new assistant cruise director keeps the ship running with a clipboard. A "
    "late-1970s show band with attitude: a punchy horn section (trumpets, trombone, tenor sax), a funky "
    "slap-and-pop electric bass, wah-wah rhythm guitar, string stabs, congas and bongos, and a tight kit. "
    "Do not imitate or quote any existing song, television theme or film soundtrack: a brand-new melody and "
    "a brand-new bass line. No ballad, no love song. Not smooth jazz, not lounge, not ambient, not yacht rock. "
)

# Each: the brief, and its length in seconds.
TRACKS = {
    "title": (COMMON + (
        "A big, cheeky title theme at 124 BPM in B-flat major. The horns blast a bold, catchy fanfare riff, "
        "answered by a strutting slap bass and wah guitar; string stabs on the off-beats, congas driving "
        "underneath, a timbale fill into every chorus, full-band stops with a single cymbal choke, then "
        "everybody slams back in. Sunny, brassy, full of swagger, like setting sail with the whole band "
        "on deck."), 60),
    # Under the prologue's narration: it sits lower to leave room for the voice, but it still moves.
    "intro": (COMMON + (
        "A bouncy storytelling underscore for a narrator on sailing day, 108 BPM in F major. A walking, "
        "funky bass line, muted wah guitar chicken-scratch, soft but busy congas and shaker, short muted "
        "trumpet answers in the gaps, a little string pizzicato riff. Mostly low and middle register so a "
        "speaking voice sits on top, but with a groove you can nod to and a sense that something fun is "
        "about to happen."), 70),
    "pier": (COMMON + (
        "Sailing-day bustle music at 120 BPM in C major. A brisk, jaunty horn riff, a bustling bass, a "
        "bright clavinet comping, handclaps on the backbeat, a cheeky trombone slide at the end of phrases, "
        "a tambourine, and stop-time hits where the band freezes and a lone ship's horn-like baritone sax "
        "blares. Busy, excited and comic, like two thousand people boarding at once."), 65),
    "bar": (COMMON + (
        "Funky cocktail-bar caper music at 104 BPM in D minor, with a sly strut. A tight, nimble bass "
        "riff, rimshots and a crisp hi-hat, a wah guitar answering a sneaky tenor sax melody with some "
        "bite, Fender Rhodes stabs on the off-beat (punchy, not soft), a bongo break, sudden stops on "
        "a muted trumpet squawk. Curious and wide awake, like a bartender who sees everything."), 65),
    "lido": (COMMON + (
        "A full-tilt disco floor-filler for a dance party on the pool deck at night, 126 BPM in A minor. "
        "Four-on-the-floor kick, open hi-hat on the off-beat, an octave-jumping disco bass, sweeping string "
        "runs and stabs, a blazing horn riff, a funky guitar, a breakdown with only congas and handclaps "
        "before the whole band crashes back in. Glittery, euphoric and ridiculous."), 70),
    "galley": (COMMON + (
        "Frantic kitchen-rush music for a ship's galley, 132 BPM in G minor. A galloping bass, clattering "
        "timbales and cowbell like pans, rapid-fire horn stabs, a chattering clavinet, a trombone that "
        "grumbles a comic melody, sudden stops with a single 'ding' of a service bell. Hot, hurried and "
        "funny, like a dinner service that's about to go wrong."), 65),
    "storm": (COMMON + (
        "Comic peril for a cruise ship in a squall, 116 BPM in E minor. Driving tom-toms and a pounding "
        "bass ostinato like waves, string tremolo swells, the horns blaring a stern minor riff, a wah "
        "guitar wailing like the wind, cymbal crashes, sudden lurching stops and starts. Urgent and "
        "dramatic, but with a wink, like everybody running about in life jackets."), 65),
}


def key() -> str:
    found = os.environ.get("ELEVENLABS_API_KEY") or load_env().get("ELEVENLABS_API_KEY", "")
    if not found:
        raise SystemExit("ELEVENLABS_API_KEY is missing from .env")
    return found


def target(name: str) -> Path:
    return OUT / f"music_{name}.ogg"


def generate(api_key: str, name: str, mode: str = "loop") -> Path:
    brief, seconds = TRACKS[name]
    body = json.dumps({"prompt": brief, "model_id": MODEL, "music_length_ms": seconds * 1000,
                       "force_instrumental": True, "generation_mode": mode}).encode("utf-8")
    request = urllib.request.Request(f"{URL}?output_format=mp3_44100_192", data=body, method="POST", headers={
        "xi-api-key": api_key, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=600) as response:
            audio = response.read()
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f"HTTP {exc.code}: {exc.read().decode('utf-8', 'replace')[:400]}") from None
    if len(audio) < 10000 or audio[:1] in (b"{", b"["):
        raise RuntimeError(f"not audio: {audio[:200]!r}")
    RAW.mkdir(parents=True, exist_ok=True)
    path = RAW / f"{name}.mp3"
    path.write_bytes(audio)
    return path


def to_ogg(source: Path, dest: Path) -> None:
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(source), "-ac", "2", "-ar", "44100",
                    "-c:a", "libvorbis", "-q:a", "4", str(dest)], check=True)
    print(f"INSTALLED {dest.name} {dest.stat().st_size // 1024} KiB", flush=True)


def main() -> None:
    names = [a for a in sys.argv[1:] if not a.startswith("--")]
    names = names or [n for n in TRACKS if not target(n).exists()]
    api_key = key()
    OUT.mkdir(parents=True, exist_ok=True)
    failed = 0
    # ElevenLabs runs two requests at a time on the smaller plans.
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = {pool.submit(generate, api_key, name): name for name in names}
        for future in as_completed(futures):
            name = futures[future]
            try:
                to_ogg(future.result(), target(name))
            except Exception as exc:  # keep the other tracks going
                failed += 1
                print(f"MUSIC fail {name}: {str(exc).replace(api_key, '[REDACTED]')}", flush=True)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
