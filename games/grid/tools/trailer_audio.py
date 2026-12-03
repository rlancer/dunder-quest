"""Generate the trailer's music cue and its sound effects.

Uses the Dunder Quest trailer's request helpers
(../../dunder-quest/tools/generate_trailer_audio.py) with this trailer's
briefs: an original cue in the style of a lively British factual-television
building programme (driving strummed acoustic guitar, staccato strings,
hand claps, a punchy kit and brass stabs), which starts on the guitar alone,
and stops dead two thirds of the way through for Hugh standing in the rain
looking at the budget. The briefs ask for a style and instruments only and
never name or describe any programme's music; nothing here recreates a
theme tune. Lands in `grid/trailer/audio/` as 48 kHz WAV, outside the game
so the web build stays small. Finds the key the way the game's other tools
do (tools/common.py) and never prints it.

    python tools/trailer_audio.py                  # everything
    python tools/trailer_audio.py cue_grid whoosh  # just these
    python tools/trailer_audio.py cue_grid:3       # three takes: cue_grid_1.wav ... to choose from
    python tools/trailer_audio.py hugh_budget      # Hugh's word on the budget, voiced for the trailer

The game shows what Hugh says when a card goes over budget but doesn't read
it aloud, so the trailer has it read here, by Hugh's voice from
tools/voice.py, as trailer/audio/hugh_budget.ogg.

Every run writes new music: the cue the trailer was cut to is kept outside
the worktree (see trailer/README.md), not made again.
"""

from __future__ import annotations

import sys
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
    "Instrumental only. No vocals, no lyrics, no speech, no humming, no choir, no audience. Original trailer "
    "music for a small comic 2D pixel-art puzzle game about building houses in the British rain. Do not imitate "
    "or quote any existing song, television theme, score or game soundtrack; write a brand-new melody and a "
    "brand-new riff. Not smooth jazz, not lounge, not ambient, not cinematic piano. Exactly 124 BPM, 4/4, about "
    "76 seconds, with a clean hard ending, not a fade. "
)

base.MUSIC = {
    "cue_grid": COMMON + (
        "Bright, driving, cheeky British factual-television energy, like a lively weekend show about people "
        "building their own homes: a hard-strummed steel-string acoustic guitar riff with real bite, staccato "
        "string section ostinatos, hand claps on two and four, a punchy kick and snare, a plucky glockenspiel "
        "hook, a bouncy electric bass and short brass stabs. Optimistic, busy, a little comic, like a montage "
        "of power tools and scaffolding going up. Major key. It starts on the very first beat with the "
        "acoustic guitar alone, muted and chugging, no silence. At exactly 6 seconds the whole band kicks in "
        "with a drum fill and the glockenspiel hook. Bigger from 22 seconds, strings and brass driving. At "
        "exactly 38 seconds everything stops dead on one hit: eight seconds of almost nothing, only a single "
        "plucked pizzicato note every beat, like a nervous clock ticking. At 46 seconds a snare fill brings the "
        "full band back for the biggest, most triumphant section, building to a peak. One final tight "
        "full-band hit at exactly 72 seconds, then a short guitar strum to finish."
    ),
}

base.SFX = {
    "whoosh": "A single 0.5 second fast airy whoosh swipe for a title card. No voice, no music.",
    "stamp": "A single heavy rubber stamp thumped down hard on a wooden desk, one dry close thud with a little "
             "paper rustle. No voice, no music.",
}


## Lines the game shows but doesn't voice, read for the trailer by
## tools/voice.py's cast: name -> (who, what they say, with directions).
VOICED = {
    "hugh_budget": ("hugh", "[worried, deadpan] That's over budget. I'm not saying anything. "
                            "[beat] I'm just standing here, in the rain, looking worried."),
}


def voiced(name: str) -> None:
    import voice

    who, words = VOICED[name]
    url, key = common.api()
    raw = voice.speak(url, key, {"key": f"trailer_{name}", "text": words, "voice": who}, True)
    voice.to_ogg(raw, OUT / f"{name}.ogg")


def main() -> None:
    wanted = sys.argv[1:] or [*base.MUSIC, *base.SFX, *VOICED]
    # "cue_grid:3" asks for three takes of the same brief.
    jobs: list[str] = []
    for arg in wanted:
        name, _, takes = arg.partition(":")
        if takes:
            for k in range(1, int(takes) + 1):
                base.MUSIC[f"{name}_{k}"] = base.MUSIC[name]
                jobs.append(f"{name}_{k}")
        else:
            jobs.append(name)
    env = common.load_env()
    key = env.get("OPENROUTER_API_KEY", "")
    url = env.get("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1").rstrip("/")
    if not key:
        sys.exit("OPENROUTER_API_KEY is missing from .env")
    OUT.mkdir(parents=True, exist_ok=True)
    for name in [n for n in jobs if n in VOICED]:
        try:
            voiced(name)
            print(f"WROTE {name}.ogg", flush=True)
        except Exception as exc:  # keep the others going
            print(f"FAIL {name}: {str(exc).replace(key, '[REDACTED]')}", flush=True)
    jobs = [n for n in jobs if n not in VOICED]
    with ThreadPoolExecutor(max_workers=4) as pool:
        futures = {pool.submit(base.generate, url, key, name): name for name in jobs}
        for future in as_completed(futures):
            name = futures[future]
            try:
                base.to_wav(future.result(), OUT / f"{name}.wav")
                print(f"WROTE {name}.wav", flush=True)
            except Exception as exc:  # keep the others going
                print(f"FAIL {name}: {str(exc).replace(key, '[REDACTED]')}", flush=True)


if __name__ == "__main__":
    main()
