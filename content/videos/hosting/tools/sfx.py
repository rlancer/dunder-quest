"""Sound effects for Hosting Nightmares, from ElevenLabs' sound-generation API (through the proxy; the key is
a dummy), into content/videos/hosting/sfx/ as .ogg. Run from that folder; name effects to make only those:

  cd content/videos/hosting/sfx && python3 ../tools/sfx.py sting whoosh

Then: for f in *.wav; do ffmpeg -y -loglevel error -i $f -c:a libvorbis -q:a 5 ${f%.wav}.ogg && rm $f; done
Two at a time: more get HTTP 429."""
import json, sys, subprocess, urllib.request
from concurrent.futures import ThreadPoolExecutor
SFX = {
  "sting": ("Dramatic reality TV show tension sting: three heavy orchestral brass and timpani hits, dun dun DUNNN, cinematic", 2.5),
  "whoosh": ("Fast punchy cartoon whoosh swipe transition", 0.8),
  "slam": ("Deep punchy bass impact hit for a title card slamming onto the screen, short", 1.0),
  "scratch": ("Vinyl record scratch stop, comedic", 1.0),
  "alarm": ("Short cartoon alarm bell and siren, two seconds, comedic panic", 2.0),
  "till": ("Old cash register cha-ching with a bell ding", 1.2),
  "sad": ("Sad trombone wah wah wah waaah, comedic fail", 2.5),
  "cheer": ("Small happy crowd cheering and clapping in a shop", 2.5),
  "blip": ("Retro 8-bit video game blip, short positive chirp", 0.5),
  "type": ("Fast laptop keyboard typing burst", 1.2),
}
def one(name):
    text, dur = SFX[name]
    req = urllib.request.Request("https://api.elevenlabs.io/v1/sound-generation", method="POST",
        data=json.dumps({"text": text, "duration_seconds": dur, "prompt_influence": 0.6}).encode(),
        headers={"xi-api-key": "dummy", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r: open(f"{name}.mp3", "wb").write(r.read())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{name}.mp3", "-ar", "48000", "-ac", "2", f"{name}.wav"], check=True)
    return name
with ThreadPoolExecutor(2) as ex:
    for n in ex.map(one, sys.argv[1:] or SFX): print("ok", n)
