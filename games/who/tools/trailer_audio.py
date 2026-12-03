"""Generate the trailer's music cue and its sound effects.

An original retro-futurist adventure cue (a twangy baritone guitar riff,
analog synths and a sequencer, a punchy kit, dockyard percussion: anvils,
chains and struck oil drums) at 128 BPM, cut into sections the trailer is
timed to: the riff alone, the band in, bigger, a stop to almost nothing for
the Docker's regeneration, the band back, one last hit and a short tag. The
briefs ask for a style and instruments only and never name or describe any
show's music; nothing here recreates a theme tune, and they ask outright
for none of the sounds a science-fiction television theme is known by.

Two sources, to choose between:

    python tools/trailer_audio.py                    # one take from each, and the effects
    python tools/trailer_audio.py cue_who:3          # three takes from OpenRouter (Lyria): cue_who_1.wav ...
    python tools/trailer_audio.py cue_who_el:2       # two takes from ElevenLabs Music, sections timed exactly
    python tools/trailer_audio.py whoosh             # just this effect

ElevenLabs Music (`music_v2_5`, a composition plan with each section's
length) needs ELEVENLABS_API_KEY, like tools/music.py; the rest goes
through OpenRouter with the Dunder Quest trailer's request helpers
(../../dunder-quest/tools/generate_trailer_audio.py). In a cloud session
for this repo, a `.env` with `OPENROUTER_API_KEY=proxy-injected` and
`ELEVENLABS_API_KEY=proxy-injected` is enough. Lands in
`who/trailer/audio/` as 48 kHz WAV, outside the game so the web build stays
small. Never prints a key.

Every run writes new music: the cue the trailer was cut to is kept outside
the worktree (see trailer/README.md), not made again.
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
sys.path.insert(0, str(ROOT.parent / "dunder-quest" / "tools"))

import common  # noqa: E402
import generate_trailer_audio as base  # noqa: E402

OUT = ROOT / "trailer" / "audio"
base.RAW = HERE / "generated" / "trailer"

COMMON = (
    "Instrumental only. No vocals, no lyrics, no speech, no humming, no choir. Original trailer music for a "
    "small comic pixel-art science-fiction adventure game about a time-travelling blue shipping container and "
    "a night clerk at a container port. Do not imitate or quote any existing song, television theme, film "
    "score or game soundtrack; write a brand-new melody and a brand-new riff. No theremin, no wailing or "
    "swooping electronic lead, no galloping bass ostinato, no radiophonic whooshes. Not ambient, not lounge, "
    "not smooth jazz. Exactly 128 BPM, 4/4, about 73 seconds, with a clean hard ending, not a fade. "
)

base.MUSIC = {
    "cue_who": COMMON + (
        "A bold, cheeky, driving retro-futurist adventure cue played by a tight band: a twangy baritone "
        "electric guitar playing an original riff with bite, a bright analog synth lead answering it in short "
        "stabbing phrases, a pulsing analog sequencer, a punchy live drum kit with a cracking snare, and "
        "dockyard percussion: anvil hits, shaken chains, struck oil drums. Heroic, funny and wide awake. "
        "Minor key. It starts on the very first beat, no silence. From 0 to 7.5 seconds: the baritone guitar "
        "riff alone over the sequencer pulse, no drums. At exactly 7.5 seconds the whole band slams in with an "
        "anvil hit. Bigger from 22.5 seconds, the synth lead taking the tune. At exactly 37.5 seconds the band "
        "stops dead on one hit: eleven seconds of almost nothing, only the sequencer ticking quietly and one "
        "soft anvil ping. At 48.75 seconds a snare fill brings the full band back for the busiest, most "
        "triumphant section. One final full-band hit with an anvil at exactly 67.5 seconds, then a short solo "
        "baritone-guitar tag on the riff, ending cleanly at 73 seconds."
    ),
}

base.SFX = {
    "whoosh": "A single 0.5 second fast airy whoosh swipe for a title card. No voice, no music.",
    "clang": "A single heavy steel anvil clang with a short metallic ring, one second, dry and close. "
             "No voice, no music.",
}


# The same cue from ElevenLabs Music (`music_v2_5`), as a composition plan:
# the sections and their lengths are asked for exactly, so the band's entry,
# the stop and the last hit land where the cut wants them. Ask for it as
# `cue_who_el` (or `cue_who_el:2`).
ELEVEN_URL = "https://api.elevenlabs.io/v1/music"
ELEVEN_STYLE = [
    "instrumental", "original retro-futurist adventure trailer cue", "128 BPM", "4/4", "minor key",
    "twangy baritone electric guitar playing an original riff with bite", "bright analog synth lead in short stabs",
    "pulsing analog sequencer", "punchy live drum kit with a cracking snare",
    "dockyard percussion: anvil hits, shaken chains, struck oil drums",
    "heroic, cheeky, funny and wide awake", "recorded dry and punchy",
]
ELEVEN_AVOID = [
    "vocals", "lyrics", "speech", "choir", "theremin", "wailing or swooping electronic lead",
    "galloping bass ostinato", "radiophonic whooshes", "smooth jazz", "lounge", "ambient", "fade out",
    "any existing song or television theme",
]
ELEVEN_SECTIONS = [
    ("Riff alone", ["the baritone guitar riff alone over a quiet sequencer pulse", "no drums yet"],
     ["drums", "synth lead", "full band"], 7500),
    ("Band in", ["an anvil hit, then the whole band slams in", "the guitar riff driving, the synth answering it"],
     [], 15000),
    ("Bigger", ["full band, bigger", "the synth lead takes the tune", "chains on the backbeat",
                "ends dead on one tight full-band hit"], [], 15000),
    ("Almost nothing", ["near silence", "only the sequencer ticking quietly", "one soft anvil ping"],
     ["drums", "guitar riff", "synth lead", "bass", "pad"], 11250),
    ("Band back", ["a snare fill brings the full band back", "the busiest, most triumphant section, building",
                   "ends on one final full-band hit with an anvil"], [], 18750),
    ("Tag", ["a short solo baritone-guitar tag on the riff", "clean hard ending"],
     ["drums", "synth lead", "full band"], 5625),
]


def eleven(name: str) -> Path:
    key = os.environ.get("ELEVENLABS_API_KEY") or common.load_env().get("ELEVENLABS_API_KEY", "")
    if not key:
        raise RuntimeError("ELEVENLABS_API_KEY is missing from .env")
    plan = {"chunks": [{"text": f"[{n}]", "duration_ms": ms, "positive_styles": ELEVEN_STYLE + pos,
                        "negative_styles": ELEVEN_AVOID + neg, "context_adherence": "high"}
                       for n, pos, neg, ms in ELEVEN_SECTIONS]}
    body = json.dumps({"composition_plan": plan, "model_id": "music_v2_5",
                       "respect_sections_durations": True}).encode("utf-8")
    request = urllib.request.Request(f"{ELEVEN_URL}?output_format=mp3_44100_192", data=body, method="POST",
                                     headers={"xi-api-key": key, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=600) as response:
            audio = response.read()
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f"HTTP {exc.code}: {exc.read().decode('utf-8', 'replace')[:400]}") from None
    if len(audio) < 10000 or audio[:1] in (b"{", b"["):
        raise RuntimeError(f"not audio: {audio[:200]!r}")
    base.RAW.mkdir(parents=True, exist_ok=True)
    raw = base.RAW / f"{name}.mp3"
    raw.write_bytes(audio)
    return raw


def eleven_wav(raw: Path, dest: Path) -> None:
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-ac", "2", "-ar", "48000",
                    "-c:a", "pcm_s16le", str(dest)], check=True)


def main() -> None:
    wanted = sys.argv[1:] or ["cue_who", "cue_who_el", *base.SFX]
    # "cue_who:3" asks for three takes of the same brief.
    jobs: list[str] = []
    for arg in wanted:
        name, _, takes = arg.partition(":")
        if name.startswith("cue_who_el"):
            jobs += [f"{name}_{k}" for k in range(1, int(takes) + 1)] if takes else [name]
        elif takes:
            for k in range(1, int(takes) + 1):
                base.MUSIC[f"{name}_{k}"] = base.MUSIC[name]
                jobs.append(f"{name}_{k}")
        else:
            jobs.append(name)
    env = common.load_env()
    key = env.get("OPENROUTER_API_KEY", "")
    url = env.get("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1").rstrip("/")
    if not key and any(not j.startswith("cue_who_el") for j in jobs):
        sys.exit("OPENROUTER_API_KEY is missing from .env")
    OUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=4) as pool:
        futures = {}
        for name in jobs:
            if name.startswith("cue_who_el"):
                futures[pool.submit(eleven, name)] = name
            else:
                futures[pool.submit(base.generate, url, key, name)] = name
        for future in as_completed(futures):
            name = futures[future]
            try:
                if name.startswith("cue_who_el"):
                    eleven_wav(future.result(), OUT / f"{name}.wav")
                else:
                    base.to_wav(future.result(), OUT / f"{name}.wav")
                print(f"WROTE {name}.wav", flush=True)
            except Exception as exc:  # keep the others going
                print(f"FAIL {name}: {str(exc).replace(key, '[REDACTED]') if key else exc}", flush=True)


if __name__ == "__main__":
    main()
