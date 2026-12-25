#!/usr/bin/env python3
"""The theme and sound effects for Peep Scope, from ElevenLabs (through the proxy; the key is a dummy), into
content/videos/javascript/. Run from the repo root; name items to make only those:

  python3 content/videos/javascript/tools/sound.py theme slap"""
import json, subprocess, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

AI = Path(__file__).resolve().parents[1]
THEME = ("Instrumental only, no vocals. An original, brand-new theme for a British flat-share comedy; do not imitate any existing song "
         "or TV theme. 118 BPM scrappy indie garage rock with attitude from the first beat: a jangly, slightly out-of-tune electric "
         "guitar riff, a cheeky fuzz bass answering it, tight dry drums, a cheap toy organ stab, handclaps and comic stops. "
         "Clear groove, awkward and funny. Not smooth jazz, not lounge, not ambient. Steady energy throughout, loops cleanly.")
SFX = {
    "sting": ("Short scrappy garage rock ending: one jangly electric guitar chord, a snare flam and a cymbal choke", 1.6),
    "blink": ("Very short soft low whoosh, like a heavy eyelid opening, muffled heartbeat thump", 0.5),
    "slap": ("Heavy ledger book dropped flat on a table, single thud", 0.6),
    "till": ("Old cash register ka-ching with bell", 1.1),
    "crunch": ("One loud bite of crunchy toast, close up, comedic, then chewing", 1.3),
    "type": ("Fast laptop keyboard typing burst", 1.0),
    "twang": ("Clumsy out-of-tune electric guitar strum, single, comedic", 1.0),
    "whoosh": ("Quick crisp swipe whoosh", 0.5),
}
def post(path, body):
    req = urllib.request.Request("https://api.elevenlabs.io/v1/" + path, method="POST", data=json.dumps(body).encode(),
                                 headers={"xi-api-key": "dummy", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=500) as r: return r.read()
def one(name):
    if name == "theme":
        audio, out = post("music", {"prompt": THEME, "music_length_ms": 100000, "force_instrumental": True}), AI / "music_flat.ogg"
    else:
        text, dur = SFX[name]
        audio, out = post("sound-generation", {"text": text, "duration_seconds": dur, "prompt_influence": 0.6}), AI / f"sfx/{name}.ogg"
    out.parent.mkdir(exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "-", "-ar", "48000", "-c:a", "libvorbis", "-q:a", "5", str(out)], input=audio, check=True)
    return out.name
with ThreadPoolExecutor(2) as ex:
    for n in ex.map(one, sys.argv[1:] or ["theme", *SFX]): print("ok", n, flush=True)
