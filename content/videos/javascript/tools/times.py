"""Copies the chapter times and length that render.ts measured (out/timeline.json) into an episode's video.json; run
the episode's script again after it, so the YouTube description has them.

  python3 content/videos/javascript/tools/times.py javascript-rent-book"""
import json, sys
from pathlib import Path

ep = Path(__file__).resolve().parents[1] / sys.argv[1]
video, line = json.loads((ep / "video.json").read_text()), json.loads((ep / "out/timeline.json").read_text())
for c, t in zip(video["chapters"], line["chapters"], strict=True): c["at"] = t["at"]
s = round(line["T"])
video["duration"], video["durationIso"] = f"{max(1, round(s / 60))} min", f"PT{s // 60}M{s % 60}S"
(ep / "video.json").write_text(json.dumps(video, indent=2, ensure_ascii=False) + "\n")
print(video["durationIso"], [c["at"] for c in video["chapters"]])
