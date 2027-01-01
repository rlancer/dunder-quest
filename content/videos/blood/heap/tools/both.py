"""The line Kor and Helga say at once, in the Short against Rust: each of them says it, and the two are laid together.

    python3 content/videos/blood/heap/tools/both.py
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[5]
sys.path.insert(0, str(ROOT / "content/videos"))
from voice import GOOGLE, speak_google, to_ogg  # noqa: E402

SHORT = ROOT / "content/shorts/blood/blood-vs-rust"
short = json.loads((SHORT / "short.json").read_text(encoding="utf-8"))
beat = next(b for b in short["beats"] if b.get("also"))
with tempfile.TemporaryDirectory() as tmp:
    clips, spent = [], 0.0
    for who in [beat["who"], *beat["also"]]:
        cast = short["cast"][who]
        sound, cost = speak_google(beat["text"], cast["voice"].removeprefix(GOOGLE), f"{cast['style']}; here, shouting in alarm, quickly")
        raw, clip = Path(tmp) / f"{who}.wav", Path(tmp) / f"{who}.ogg"
        raw.write_bytes(sound)
        to_ogg(raw, clip)
        clips.append(clip)
        spent += cost
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", clips[0], "-i", clips[1], "-filter_complex", "amix=inputs=2:normalize=0:duration=longest,volume=-3dB",
                    "-ac", "1", "-c:a", "libvorbis", "-q:a", "5", str(ROOT / beat["clip"])], check=True)
print(f"both of them: ${spent:.3f}")
