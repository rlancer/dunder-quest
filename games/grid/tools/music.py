"""Generate the title, prologue and build music with ElevenLabs Music.

Original music with drive for a comic home-building programme: a title
theme of sawing strings and a hammering kit, a voice-over underscore that
keeps moving, and a cue for each build's place (seaside surf, northern
indie-dance, a barn-dance reel, a warehouse breakbeat, a stormy shanty).
The briefs ask for a style and instruments only; they never name or
describe any show's music or any existing song, and none of them recreates
a theme tune.

It calls ElevenLabs' own music API (POST /v1/music) with its newest model,
`music_v2_5`, instrumental only, in loop mode. Loop mode mostly ends a
track at full volume, but not always (some end in a short tail), so the
seams are still smoothed with make_loops.py afterwards. OpenRouter
carries ElevenLabs' voices but not its music, so this needs
ELEVENLABS_API_KEY in .env. In a cloud session for this repo the
environment holds it as a network secret, and
`ELEVENLABS_API_KEY=proxy-injected` is enough. The key is never printed.

    python tools/music.py                    # every track that's missing
    python tools/music.py title leeds        # just these, again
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
    "Instrumental only, no vocals. Original music for a comic pixel-art game about building houses in Britain, "
    "in the rain, against the clock and the budget. Punchy, live-sounding band, recorded close, with energy and "
    "drive. Do not imitate or quote any existing song, television theme or soundtrack: a brand-new melody and a "
    "brand-new riff. "
)

# Each: the brief, and its length in seconds.
TRACKS = {
    "title": (COMMON + (
        "A big, driving title theme at 124 BPM in D major. A pulsing eighth-note bass and a tight rock kit with "
        "a hammering floor tom, a bright staccato string section sawing away like power tools, a cheeky "
        "glockenspiel melody on top, clapped hits and a full-band stop every eight bars like a dropped brick "
        "before the band crashes back in. Optimistic, cocky and a little reckless: how hard can it be?"), 60),
    "intro": (COMMON + (
        "A propulsive storytelling underscore at 110 BPM in A minor for a presenter's voice-over. A plucky "
        "pizzicato string ostinato, a ticking hi-hat and a rim-click groove, a muted electric guitar riff with "
        "some bite, short brass stabs on the turns. Mostly low and middle register so a speaking voice sits on "
        "top, but always moving forward, like a time-lapse of a house going up. Not ambient, not smooth."), 70),
    "hastings": (COMMON + (
        "Breezy but busy seaside music at 118 BPM in G major. A twangy reverb surf guitar riff, an upright bass "
        "slapping out a fast walking line, brushes on a snare played hard, a cheeky accordion answering the "
        "guitar, seagull-ish slide whistles on the stops. Windy, jaunty and comic, with sudden stops for a gust "
        "of wind."), 65),
    "leeds": (COMMON + (
        "Cocky northern indie-dance at 120 BPM in E minor. A loose, shuffling baggy breakbeat, a chiming jangly "
        "guitar riff, a bouncing bass line with attitude, a tambourine on every off-beat, a piano house stab on "
        "the turns. Swaggering and comic, a chef counting the seconds. Short stops where everything freezes "
        "except the tambourine."), 65),
    "devon": (COMMON + (
        "A stomping country folk-rock reel at 128 BPM in D major. A fiddle playing a fast, bright tune with "
        "some grit, a strummed acoustic guitar pushing hard, a thumping kick on every beat, a bouncing "
        "double bass, hand claps and a banjo roll. Muddy boots and a barn dance with a deadline, comic stops "
        "where the fiddle squeaks."), 60),
    "bristol": (COMMON + (
        "Energetic, comic breakbeat music at 128 BPM in F minor for a warehouse conversion run by a man with "
        "a spreadsheet. A chopped, skittering breakbeat, a fat rubbery synth bass riff, an echoing dub melodica "
        "line with some bite, scratchy turntable cuts on the turns, an alarm-like synth blip when things go "
        "over budget. Busy, nervous and funny, never chilled."), 65),
    "cornwall": (COMMON + (
        "A rousing, stormy finale at 126 BPM in D minor. A stamping sea-shanty rhythm on a big kick and floor "
        "tom, a squeezebox and a fiddle playing a bold new tune in unison, driving strings, a pounding piano, "
        "crashing cymbals like waves on the cliff, a brass section that rises for the reveal. Windswept, "
        "defiant and triumphant: the glass arrived, and it was the wrong glass."), 70),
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
