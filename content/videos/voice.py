"""Voice a long-form video lesson's lines with Google or ElevenLabs, or a Short's with Google.

Reads content/videos/<topic>/<slug>/video.json and makes a normalized mono Ogg
clip for every beat missing from content/videos/<topic>/<slug>/voice/, named for
who says it and what they say, so editing one line only regenerates that clip. It
takes a Short's name too, if its cast has Google's voices; content/shorts/voice.py
is for the rest.

    python3 content/videos/voice.py mcp-complete-guide          # missing clips
    python3 content/videos/voice.py mcp-complete-guide --redo   # every clip
    python3 content/videos/voice.py mcp-complete-guide --prune  # remove unused

A character whose voice in video.json's cast is "google:<name>" (google:Charon) is
spoken by Google's Gemini, and a "style" beside it says how they talk ("mournful,
speaking slowly"); a beat's own "style" replaces it for that line. Put directions
there, never in the line: words in the line are read out. Sounds go in the line,
like <sigh>, <laugh> or <short pause>. After changing only a style, use --redo.
It uses GEMINI_API_KEY; the cloud environment's proxy adds it. Any other voice is
ElevenLabs', for the series that already have one.

ElevenLabs uses ELEVENLABS_API_KEY (or ELEVEN_RAW_API_KEY) from .env or the environment, never
printed; in a cloud session on the dunder-quest environment,
`ELEVENLABS_API_KEY=proxy-injected` is enough. Goes through OpenRouter only when
there's an OPENROUTER_API_KEY and no ElevenLabs one. Needs ffmpeg.
"""

from __future__ import annotations

import base64
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
MODEL = "elevenlabs/eleven-v4"
ELEVEN_MODEL = "eleven_v4"
GOOGLE_MODEL = "gemini-3.8-flash-tts"
GOOGLE = "google:"
GOOGLE_PRICE = 18 / 1e6  # dollars per token of speech, 25 tokens a second (January 2027)
LOUDNESS = -16.0


def script_of(name: str) -> Path:
    """A video's video.json, or a Short's short.json."""
    found = [*HERE.glob(f"*/{name}/video.json"), *(HERE.parent / "shorts").glob(f"*/{name}/short.json")]
    if not found:
        raise SystemExit(f"no video lesson or Short called {name} under content/videos/<topic>/ or content/shorts/<topic>/")
    return found[0]


def load_env() -> dict[str, str]:
    values: dict[str, str] = {}
    env = REPO / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.strip().startswith("#"):
                name, _, value = line.partition("=")
                values[name.strip()] = value.strip().strip("\"'")
    for k in ("OPENROUTER_API_KEY", "OPENROUTER_BASE_URL", "ELEVEN_RAW_API_KEY", "ELEVENLABS_API_KEY", "GEMINI_API_KEY"):
        if not values.get(k) and os.environ.get(k):
            values[k] = os.environ[k]
    return values


def api() -> tuple[str, str, str, dict[str, str]]:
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
    if beat.get("clip"):
        return Path(beat["clip"]).stem
    said = spoken(beat)
    return f"{beat['who']}_{hashlib.md5((beat['who'] + '|' + said).encode('utf-8')).hexdigest()[:10]}"


def speak_google(text: str, voice: str, style: str) -> tuple[bytes, float]:
    """A WAV of the line, and what it cost in dollars."""
    key = load_env().get("GEMINI_API_KEY", "")
    part = {"type": "text", "text": text, **({"annotations": [{"type": "speech_metadata", "style": style}]} if style else {})}
    body = {"model": GOOGLE_MODEL, "input": [part], "response_format": {"type": "audio"}, "generation_config": {"speech_config": [{"voice": voice}]}}
    request = urllib.request.Request(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json", **({"x-goog-api-key": key} if key else {})},
    )
    for attempt in range(5):
        try:
            with urllib.request.urlopen(request, timeout=180) as response:
                reply = json.loads(response.read())
            break
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", "replace")
            if exc.code not in (429, 500, 503) or attempt == 4:
                raise RuntimeError(f"HTTP {exc.code}: {(detail.replace(key, '[REDACTED]') if key else detail)[:400]}") from None
            time.sleep(2 + 3 * attempt)
    sound = [c for s in reply.get("steps", []) for c in s.get("content", []) if c.get("type") == "audio"]
    audio = base64.b64decode(sound[0]["data"]) if sound else b""
    if audio[:4] != b"RIFF":
        raise RuntimeError(f"not a WAV: {json.dumps(reply)[:200]}")
    return audio, reply["usage"]["total_output_tokens"] * GOOGLE_PRICE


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
        for attempt in range(7):
            try:
                with urllib.request.urlopen(request, timeout=180) as response:
                    audio = response.read()
                break
            except urllib.error.HTTPError as exc:
                if exc.code != 429 or attempt == 6:  # 429: too many at once for this plan, so wait for a slot
                    raise
                time.sleep(2 + 2 * attempt)
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", "replace").replace(key, "[REDACTED]")
        raise RuntimeError(f"HTTP {exc.code}: {detail[:400]}") from None
    if len(audio) < 2000 or audio[:1] in (b"{", b"["):
        raise RuntimeError(f"not audio: {audio[:200]!r}")
    return audio


def to_ogg(source: Path, dest: Path) -> None:
    trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05"
    trimmed = f"{trim},areverse,{trim},areverse"
    heard = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(source), "-af", f"{trimmed},ebur128=framelog=quiet", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    ).stderr
    gain = LOUDNESS - float(re.findall(r"I:\s+(-?[\d.]+) LUFS", heard)[-1])
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(source), "-af",
         f"{trimmed},volume={gain:.2f}dB,alimiter=limit=0.84:level=false",
         "-ac", "1", "-ar", "44100", "-c:a", "libvorbis", "-q:a", "5", str(dest)],
        check=True,
    )


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    script = script_of(args[0])
    folder = script.parent
    video = json.loads(script.read_text(encoding="utf-8"))
    out = folder / "voice"
    out.mkdir(exist_ok=True)
    if script.name == "short.json" and any(not c["voice"].startswith(GOOGLE) for c in video["cast"].values()):
        raise SystemExit("this Short has ElevenLabs voices: use content/shorts/voice.py")
    redo = "--redo" in sys.argv
    beats = [b for b in video["beats"] if not b.get("clip")]
    todo = [b for b in beats if redo or not (out / f"{clip_name(b)}.ogg").exists()]
    total_chars = sum(len(spoken(b)) for b in todo)
    print(f"{len(todo)} clips to voice ({total_chars} characters)")
    provider, url, key, voice_map = api() if any(not video["cast"][b["who"]]["voice"].startswith(GOOGLE) for b in todo) else ("", "", "", {})

    spent: list[float] = []

    def one(beat: dict) -> bool:
        name = clip_name(beat)
        try:
            who = video["cast"][beat["who"]]
            voice = who["voice"]
            raw = out / f"{name}.raw"  # ffmpeg goes by what's in it
            if voice.startswith(GOOGLE):
                audio, cost = speak_google(spoken(beat), voice.removeprefix(GOOGLE), beat.get("style") or who.get("style", ""))
                spent.append(cost)
            else:
                audio = speak(provider, url, key, voice_map, spoken(beat), voice)
            raw.write_bytes(audio)
            to_ogg(raw, out / f"{name}.ogg")
            raw.unlink()
            print(f"SPOKE {name} ({voice}): {spoken(beat)[:90]}", flush=True)
            return True
        except Exception as exc:
            print(f"VOICE fail {name}: {str(exc).replace(key, '[REDACTED]') if key else exc}", flush=True)
            return False

    workers = 2 if provider == "elevenlabs" else 4
    with ThreadPoolExecutor(max_workers=workers) as pool:
        failed = sum(0 if ok else 1 for ok in pool.map(one, todo))
    if "--prune" in sys.argv:
        keep = {f"{clip_name(b)}.ogg" for b in video["beats"]}
        for clip in out.glob("*.ogg"):
            if clip.name not in keep:
                clip.unlink()
                print(f"PRUNED {clip.name}")
    if spent:
        print(f"Google speech cost about ${sum(spent):.3f}")
    print(f"{len(beats) - failed} of {len(beats)} lines have a voice")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
