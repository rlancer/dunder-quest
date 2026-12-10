"""Doris's lines, heard down a telephone line, as the game has them.

In Just One More JOIN, Doris in Records is always on the telephone, so the
game's tools/voice.py puts her clips through a telephone's band. content/shorts/voice.py
doesn't, so her beats in short.json carry a "clip" in phone/ (which voice.py
skips), and this makes them: the same model and stock voice through
content/shorts/voice.py's request, then the game's telephone chain, levelled like
every other clip. A clip is made again when its words change (phone/<clip>.txt
keeps what it was made from).

    python3 content/shorts/lieutenant/join-count-star-vs-column/phone.py           # the missing or changed clips
    python3 content/shorts/lieutenant/join-count-star-vs-column/phone.py --redo    # all of them, again
"""

from __future__ import annotations

import importlib.util
import json
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[3]
spec = importlib.util.spec_from_file_location("short_voice", REPO / "content" / "shorts" / "voice.py")
voice = importlib.util.module_from_spec(spec)
spec.loader.exec_module(voice)

# The game's chain for Doris (games/lieutenant/tools/voice.py, to_ogg with phone=True).
PHONE = "highpass=f=350,lowpass=f=3200,acompressor=threshold=0.2:ratio=3"


def to_phone_ogg(source: Path, dest: Path) -> None:
    trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05"
    chain = f"{trim},areverse,{trim},areverse,{PHONE}"
    heard = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(source), "-af", f"{chain},ebur128=framelog=quiet",
                            "-f", "null", "-"], capture_output=True, text=True, check=True).stderr
    gain = voice.LOUDNESS - float(re.findall(r"I:\s+(-?[\d.]+) LUFS", heard)[-1])
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(source), "-af",
                    f"{chain},volume={gain:.2f}dB,alimiter=limit=0.84:level=false",
                    "-ac", "1", "-ar", "44100", "-c:a", "libvorbis", "-q:a", "5", str(dest)], check=True)


def main() -> None:
    short = json.loads((HERE / "short.json").read_text(encoding="utf-8"))
    redo = "--redo" in sys.argv
    todo = []
    for beat in short["beats"]:
        if not beat.get("clip") or not short["cast"][beat["who"]].get("phone"):
            continue
        dest = REPO / beat["clip"]
        made_from = f"{short['cast'][beat['who']]['voice']}|{voice.spoken(beat)}"
        note = dest.with_suffix(".txt")
        if redo or not dest.exists() or not note.exists() or note.read_text(encoding="utf-8") != made_from:
            todo.append((beat, dest, note, made_from))
    if not todo:
        print("every telephone line has a clip")
        return
    url, key = voice.api()
    for beat, dest, note, made_from in todo:
        dest.parent.mkdir(exist_ok=True)
        raw = dest.with_suffix(".mp3")
        raw.write_bytes(voice.speak(url, key, voice.spoken(beat), short["cast"][beat["who"]]["voice"]))
        to_phone_ogg(raw, dest)
        raw.unlink()
        note.write_text(made_from, encoding="utf-8")
        print(f"SPOKE {dest.name}: {voice.spoken(beat)}")


if __name__ == "__main__":
    main()
