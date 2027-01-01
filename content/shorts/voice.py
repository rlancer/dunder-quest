"""Voice a Short's lines with ElevenLabs.

Reads content/shorts/<topic>/<short>/short.json and makes a clip for every beat that's
missing from content/shorts/<topic>/<short>/voice/, named for who says it and what they say
(as the games name theirs), so editing a line and running this again makes
just that clip. The model and the voices are the games' own: ElevenLabs' v4,
the stock voice each game's tools/voice.py casts for that character. A beat's
`say` may carry v4 directions in square brackets ("[sighs]"), which it acts
and doesn't read; the `text` is what goes on screen.

    python content/shorts/voice.py grid-center-a-div          # the missing clips
    python content/shorts/voice.py grid-center-a-div --redo   # every clip, again
    python content/shorts/voice.py grid-center-a-div --prune  # and drop clips no beat uses

The key is ELEVENLABS_API_KEY in the repo's .env or the environment (in a cloud
session on the dunder-quest environment, `ELEVENLABS_API_KEY=proxy-injected` is
enough); it is never printed. Goes through OpenRouter only when there's an
OPENROUTER_API_KEY and no ElevenLabs one. Needs ffmpeg.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]


def short_folder(name: str) -> Path:
    """A Short's folder, content/shorts/<topic>/<name>/, whichever topic it's under."""
    found = [p.parent for p in HERE.glob(f"*/{name}/short.json")]
    if not found:
        raise SystemExit(f"no Short called {name} under content/shorts/<topic>/")
    return found[0]
MODEL = "elevenlabs/eleven-v4"
ELEVEN_MODEL = "eleven_v4"
LOUDNESS = -16.0


def load_env() -> dict[str, str]:
    values: dict[str, str] = {}
    env = REPO / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.strip().startswith("#"):
                name, _, value = line.partition("=")
                values[name.strip()] = value.strip().strip("\"'")
    for k in ("OPENROUTER_API_KEY", "OPENROUTER_BASE_URL", "ELEVEN_RAW_API_KEY", "ELEVENLABS_API_KEY"):
        if not values.get(k) and os.environ.get(k):
            values[k] = os.environ[k]
    return values


def api() -> tuple[str, str, str, dict[str, str]]:
    """Return (provider, base_url, key, voice_map)."""
    values = load_env()
    el_key = values.get("ELEVEN_RAW_API_KEY") or values.get("ELEVENLABS_API_KEY", "")
    or_key = values.get("OPENROUTER_API_KEY", "")
    if not el_key and or_key:
        return "openrouter", values.get("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1").rstrip("/"), or_key, {}
    if not el_key:
        raise SystemExit("ELEVENLABS_API_KEY is missing from .env and the environment (ELEVENLABS_API_KEY=proxy-injected is enough in a dunder-quest cloud session)")
    req = urllib.request.Request("https://api.elevenlabs.io/v1/voices", headers={"xi-api-key": el_key})
    voice_map: dict[str, str] = {}
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            for v in json.loads(response.read().decode("utf-8")).get("voices", []):
                vid = v.get("voice_id", "")
                name = v.get("name", "")
                if vid and name:
                    voice_map[name.lower()] = vid
                    voice_map[name.split(" - ")[0].strip().lower()] = vid
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", "replace").replace(el_key, "[REDACTED]")
        raise RuntimeError(f"ElevenLabs voices HTTP {exc.code}: {detail[:300]}") from None
    return "elevenlabs", "https://api.elevenlabs.io/v1", el_key, voice_map


def spoken(beat: dict) -> str:
    return str(beat.get("say") or beat["text"]).strip()


def clip_name(beat: dict) -> str:
    """The clip a beat plays: `who_<md5 of who|words>`, the games' scheme."""
    if beat.get("clip"):
        return Path(beat["clip"]).stem
    said = spoken(beat)
    return f"{beat['who']}_{hashlib.md5((beat['who'] + '|' + said).encode('utf-8')).hexdigest()[:10]}"


def speak(provider: str, url: str, key: str, voice_map: dict[str, str], text: str, voice: str) -> bytes:
    if provider == "elevenlabs":
        vid = voice_map.get(voice.lower(), voice)
        body = json.dumps({"text": text, "model_id": ELEVEN_MODEL}).encode("utf-8")
        request = urllib.request.Request(
            f"{url}/text-to-speech/{vid}?output_format=mp3_44100_128",
            data=body,
            method="POST",
            headers={"xi-api-key": key, "Content-Type": "application/json"},
        )
    else:
        body = json.dumps({"model": MODEL, "input": text, "voice": voice, "response_format": "mp3"}).encode("utf-8")
        request = urllib.request.Request(
            f"{url}/audio/speech",
            data=body,
            method="POST",
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
        )
    try:
        with urllib.request.urlopen(request, timeout=180) as response:
            audio = response.read()
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", "replace").replace(key, "[REDACTED]")
        raise RuntimeError(f"HTTP {exc.code}: {detail[:400]}") from None
    if len(audio) < 2000 or audio[:1] in (b"{", b"["):
        raise RuntimeError(f"not audio: {audio[:200]!r}")
    return audio


def to_ogg(source: Path, dest: Path) -> None:
    """Mono Ogg, silence trimmed off both ends, levelled to LOUDNESS: the
    same treatment as the games' clips, so they sit together in a mix."""
    trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05"
    trimmed = f"{trim},areverse,{trim},areverse"
    heard = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(source), "-af", f"{trimmed},ebur128=framelog=quiet",
                            "-f", "null", "-"], capture_output=True, text=True, check=True).stderr
    gain = LOUDNESS - float(re.findall(r"I:\s+(-?[\d.]+) LUFS", heard)[-1])
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(source), "-af",
                    f"{trimmed},volume={gain:.2f}dB,alimiter=limit=0.84:level=false",
                    "-ac", "1", "-ar", "44100", "-c:a", "libvorbis", "-q:a", "5", str(dest)], check=True)


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    folder = short_folder(args[0])
    short = json.loads((folder / "short.json").read_text(encoding="utf-8"))
    out = folder / "voice"
    out.mkdir(exist_ok=True)
    redo = "--redo" in sys.argv
    beats = [b for b in short["beats"] if not b.get("clip")]
    todo = [b for b in beats if redo or not (out / f"{clip_name(b)}.ogg").exists()]
    provider, url, key, voice_map = api() if todo else ("", "", "", {})

    def one(beat: dict) -> bool:
        name = clip_name(beat)
        try:
            raw = out / f"{name}.mp3"
            raw.write_bytes(speak(provider, url, key, voice_map, spoken(beat), short["cast"][beat["who"]]["voice"]))
            to_ogg(raw, out / f"{name}.ogg")
            raw.unlink()
            print(f"SPOKE {name}: {spoken(beat)}", flush=True)
            return True
        except Exception as exc:  # keep the other lines going
            print(f"VOICE fail {name}: {str(exc).replace(key, '[REDACTED]')}", flush=True)
            return False

    workers = 2 if provider == "elevenlabs" else 4
    with ThreadPoolExecutor(max_workers=workers) as pool:
        failed = sum(0 if ok else 1 for ok in pool.map(one, todo))
    if "--prune" in sys.argv:
        keep = {f"{clip_name(b)}.ogg" for b in short["beats"]}
        for clip in out.glob("*.ogg"):
            if clip.name not in keep:
                clip.unlink()
                print(f"PRUNED {clip.name}")
    print(f"{len(beats) - failed} of {len(beats)} lines have a voice")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
