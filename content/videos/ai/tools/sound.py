#!/usr/bin/env python3
"""The theme and sound effects for Token's Eleven, from ElevenLabs (through the proxy; the key is a dummy), into
content/videos/ai/. Run from the repo root; name items to make only those:

  python3 content/videos/ai/tools/sound.py theme stamp"""
import json, subprocess, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

AI = Path(__file__).resolve().parents[1]
THEME = ("Instrumental only, no vocals. An original, brand-new theme for a comic caper in Lisbon; do not imitate any existing song or "
         "film score. 116 BPM funk with attitude from the first beat: a strutting fuzzy bass guitar riff, tight dry drums, "
         "congas and shaker, a chattering clavinet, a nylon Portuguese guitar answering the riff, punchy low brass stabs, comic "
         "stops and a cheeky bicycle bell. Clear groove, driving, playful. Not smooth jazz, not lounge, not ambient. "
         "Steady energy throughout, loops cleanly.")
SFX = {
    "sting": ("Short funky caper sting: bass guitar slide, bongo fill and one punchy brass stab", 1.8),
    "whoosh": ("Fast sliding panel swipe whoosh, crisp", 0.6),
    "tape": ("Vintage mechanical adding machine: keys, then the lever cranks and paper tape prints", 1.5),
    "stamp": ("Heavy wooden rubber stamp slammed on a desk, single hit", 0.6),
    "radio": ("Walkie-talkie radio click and short static squelch", 0.6),
    "bell": ("A single bright old brass bicycle bell, ring ring", 1.2),
    "cut": ("Tape machine abruptly stops, power-down cut, comedic", 0.8),
    "coo": ("A single plump pigeon cooing close up, comedic, dry", 1.3),
    "steps": ("Quick running footsteps in work boots on a wooden floor, passing by", 1.6),
    "rain": ("Heavy rain on cobblestones, short burst, no thunder", 2.0),
    "snip": ("Big scissors cutting thick paper, two crisp snips", 0.9),
    "flames": ("Sudden whoosh of a pan catching fire, flames crackle briefly, comedic", 1.6),
    "door": ("Van sliding door opens with a clunk, then distant city night air", 1.2),
}
def post(path, body):
    req = urllib.request.Request("https://api.elevenlabs.io/v1/" + path, method="POST", data=json.dumps(body).encode(),
                                 headers={"xi-api-key": "dummy", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=500) as r: return r.read()
def one(name):
    if name == "theme":
        audio, out = post("music", {"prompt": THEME, "music_length_ms": 100000, "force_instrumental": True}), AI / "music_caper.ogg"
    else:
        text, dur = SFX[name]
        audio, out = post("sound-generation", {"text": text, "duration_seconds": dur, "prompt_influence": 0.6}), AI / f"sfx/{name}.ogg"
    out.parent.mkdir(exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "-", "-ar", "48000", "-c:a", "libvorbis", "-q:a", "5", str(out)], input=audio, check=True)
    return out.name
with ThreadPoolExecutor(2) as ex:
    for n in ex.map(one, sys.argv[1:] or ["theme", *SFX]): print("ok", n, flush=True)
