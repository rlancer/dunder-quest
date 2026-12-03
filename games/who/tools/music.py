"""Generate the title, prologue and episode music with ElevenLabs Music.

Original retro-futurist adventure music: analog synthesizers, a twangy
baritone guitar, a punchy live rhythm section and dockyard percussion
(anvils, chains, oil drums). The briefs ask for a style and instruments
only; they never name or describe any show's music or any existing song,
and none of them recreates a theme tune.

It calls ElevenLabs' own music API (POST /v1/music) with its newest model,
`music_v2_5`, instrumental only, in loop mode. Loop mode mostly ends a
track at full volume, but not always (some end in a short tail), so the
seams are still smoothed with make_loops.py afterwards. OpenRouter
carries ElevenLabs' voices but not its music, so this needs
ELEVENLABS_API_KEY in .env. In a cloud session for this repo the
environment holds it as a network secret, and
`ELEVENLABS_API_KEY=proxy-injected` is enough. The key is never printed.

    python tools/music.py                    # every track that's missing
    python tools/music.py title docks        # just these, again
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
    "Instrumental only, no vocals. Original music for a comic pixel-art science-fiction adventure game about a "
    "time-travelling shipping container and a night clerk at a container port. Retro-futurist and punchy: "
    "analog synthesizers, a twangy baritone electric guitar, a tight live rhythm section, and dockyard "
    "percussion (anvil hits, chains, struck oil drums). Do not imitate or quote any existing song, television "
    "theme or film soundtrack: a brand-new melody and a brand-new bass line. Not ambient, not lounge, not "
    "smooth jazz. "
)

# Each: the brief, and its length in seconds.
TRACKS = {
    "title": (COMMON + (
        "A bold, cheeky title theme at 128 BPM in E minor. A twangy baritone guitar plays a big adventurous "
        "riff with a wink, answered by a bright analog synth lead in short stabbing phrases. A driving "
        "sixteenth-note sequencer bass, a punchy kit with a cracking snare, anvil hits on the turnarounds, "
        "full-band stops where only the sequencer keeps running, then everybody slams back in. Heroic, "
        "funny and impossible to sit still to."), 60),
    # Under the prologue's narration: it sits lower to leave room for the voice, but it still moves.
    "intro": (COMMON + (
        "A sneaky, curious storytelling underscore for a narrator at a container port at night, 104 BPM in "
        "D minor. A muted baritone guitar plays a tiptoeing riff with gaps for the voice, a bubbling analog "
        "sequencer underneath, brushed snare and a shaker, a struck oil drum on the off-beats, a low synth "
        "answering the guitar. Mostly low and middle register so a speaking voice sits on top, but with a "
        "groove you can nod to and a sense that something odd is about to happen."), 70),
    "docks": (COMMON + (
        "Night-shift caper music for a container port, 112 BPM in A minor. A sly walking synth bass, a "
        "twangy baritone guitar riff with attitude, chains shaken on the backbeat, a tight kit with rim "
        "clicks, a reedy analog synth lead with a jaunty tune, sudden stops with a single anvil clang. "
        "Curious, cheeky and wide awake."), 65),
    "lighthouse": (COMMON + (
        "Stormy seaside adventure music for a sealed lighthouse, 116 BPM in G minor, with the swing of a "
        "sea shanty played by a synth band. A stomping kick and oil-drum beat, a wheezy analog synth "
        "playing a rollicking tune like a squeezebox, baritone guitar tremolo chords like waves, a bold "
        "bass line, a ship's-bell hit on the turnarounds. Bracing, salty and comic."), 65),
    "crate": (COMMON + (
        "Bubbly workshop music for the inside of an impossible machine, 120 BPM in C major. A bright "
        "arpeggiated analog sequencer, a bouncy synth bass, a baritone guitar doubling a cheerful tune "
        "with a glockenspiel-like synth, a tight shuffling kit, little rising synth zips at the end of "
        "phrases. Inventive, busy and warm, like a kettle about to boil."), 65),
    "foundry": (COMMON + (
        "Industrial marching music for a robot factory, 124 BPM in F minor. Anvil hits and struck oil "
        "drums as the beat, a growling saw-wave synth bass riff, staccato synth brass in stiff robotic "
        "phrases, a snare drum playing a mechanical march, a baritone guitar chugging on the off-beats, "
        "full stops with a hiss of steam. Menacing, clanking and a bit ridiculous."), 65),
    "flagship": (COMMON + (
        "Pompous villain music for the bridge of a flagship, 132 BPM in B-flat minor. A galumphing synth "
        "organ fanfare that thinks it is very grand, a pounding kit with timpani-like toms, a snarling "
        "synth bass, a baritone guitar answering in sneering little phrases, cymbal crashes, anvil on "
        "the downbeats. Big, fast, self-important and funny, building to a showdown."), 70),
    "pruners": (COMMON + (
        "Comic menace for an advancing row of big industrial robots, 108 BPM in C-sharp minor. A stomping "
        "low synth brass ostinato, two metallic snips on a pair of struck steel blades at the end of every "
        "bar, a heavy kick and a clanking oil drum, a siren-like synth rising slowly, a baritone guitar "
        "playing one low growling note. Relentless and stompy, more silly than scary."), 50),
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
