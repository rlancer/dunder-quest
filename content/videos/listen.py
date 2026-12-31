"""Hear whether a video's or a Short's voice clips say what's written, by having a model write down each one.

The voice model sometimes says a short line twice, mumbles a command, or turns a name into something it shouldn't, and
nobody working from a cloud session can hear it. This prints every clip whose words differ from its line. The ear mishears
too ("Git" is often "get", "A tier" was "Aetia"), so read the list; SAID TWICE? is the one that's nearly always real.

    python3 content/videos/listen.py git-disaster-tier-list             # every line
    python3 content/videos/listen.py prince-worst-git-command dot_ -n 4 # just Dot's, four times each, to be sure

Needs ffmpeg and OPENROUTER_API_KEY (any value in a cloud session, where the proxy adds it). About a cent for 100 lines.
"""
import base64, hashlib, json, os, re, subprocess, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

CONTENT = Path(__file__).resolve().parents[1]
ASK = "Transcribe this clip exactly, verbatim, including any stray, repeated or half-said words. Output only the words."


def words(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+", re.sub(r"\[.*?\]", "", text).lower().replace("'", "").replace("’", ""))


def hear(clip: Path) -> str:
    mp3 = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(clip), "-b:a", "64k", "-f", "mp3", "-"], capture_output=True, check=True).stdout
    # Without max_tokens each call reserves enough credit that a few at once are refused.
    body = {"model": "google/gemini-3.5-flash", "max_tokens": 600, "reasoning": {"effort": "low"}, "messages": [{"role": "user", "content": [
        {"type": "text", "text": ASK}, {"type": "input_audio", "input_audio": {"data": base64.b64encode(mp3).decode(), "format": "mp3"}}]}]}
    request = urllib.request.Request("https://openrouter.ai/api/v1/chat/completions", json.dumps(body).encode(),
                                     {"Authorization": f"Bearer {os.environ.get('OPENROUTER_API_KEY', 'proxy')}", "Content-Type": "application/json"})
    for left in (2, 1, 0):
        try:
            with urllib.request.urlopen(request, timeout=40) as r:
                return re.sub(r"\d\d:\d\d", "", json.load(r)["choices"][0]["message"]["content"] or "").strip()
        except (OSError, KeyError) as error:
            if not left:
                return f"(couldn't listen: {error})"
    return ""


def main() -> None:
    args = sys.argv[1:]
    times = int(args.pop(args.index("-n") + 1)) if "-n" in args else 1
    name, *only = [a for a in args if a != "-n"]
    script = next((p for k in ("videos/*/{}/video.json", "shorts/*/{}/short.json") for p in CONTENT.glob(k.format(name))), None)
    if not script:
        raise SystemExit(f"no video or Short called {name}")
    jobs = []
    for beat in json.loads(script.read_text(encoding="utf-8"))["beats"]:
        said = (beat.get("say") or beat["text"]).strip()
        clip = script.parent / "voice" / f"{beat['who']}_{hashlib.md5(f'''{beat['who']}|{said}'''.encode()).hexdigest()[:10]}.ogg"
        if not clip.exists():
            print("NO CLIP", clip.name, beat["text"])
        elif not only or any(o in clip.name for o in only):
            jobs += [(beat["text"], clip)] * times
    with ThreadPoolExecutor(8) as pool:
        heard = list(pool.map(lambda job: hear(job[1]), jobs))
    same = 0
    for (text, clip), got in zip(jobs, heard):
        if words(text) == words(got):
            same += 1
        else:
            print(f"{'SAID TWICE?' if len(words(got)) >= len(words(text)) + 2 else 'differs'}  {clip.name}\n    written  {text}\n    heard    {got}")
    print(f"{same} of {len(jobs)} heard just as written")


if __name__ == "__main__":
    main()
