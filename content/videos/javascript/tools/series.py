"""What every Peep Scope episode shares: the shots, the cast, and writing video.json. An episode's script (episode1.py)
imports this, says its lines and calls write().

Shots: scene (the cast in a room, seen from outside), pov (out of one flatmate's eyes at the other), split (the speaker
and a lesson card) and outro. `think(...)` is a line nobody says aloud. x is in background pixels (528 wide); `zoom` is
the index in chars of who to zoom in on; `hold` the silence after a line. A cue's time is seconds from the start of the
shot or a word of the line: to(("toast", "jazz_shrug")), and then("word", shot) cuts to another shot on it."""
import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
HOME = REPO / "content/videos/javascript"
cards = {c["id"]: c for l in json.loads((REPO / "content/lessons/javascript.json").read_text())["lessons"] for c in l["cards"]}
RIG = json.loads((HOME / "art/act/rig.json").read_text())
LAYERS = sorted(p.stem for p in (HOME / "art/act").glob("*.png"))
PARODY = "A parody of Peep Show"

def snip(card, title, lines=None):
    c = cards[card]
    return {"card": card, "lang": c["lang"], "title": title, "code": c["code"] if lines is None else c["code"][lines[0] - 1 : lines[1]]}
def to(*steps): return [{"at": at, "pose": pose} for at, pose in steps]
def C(pose, x=165, cues=None): return {"who": f"clive_{pose}", "x": x, **({"cues": cues} if cues else {})}
def J(pose, x=355, cues=None, flip=True): return {"who": f"jazz_{pose}", "x": x, **({"flip": True} if flip else {}), **({"cues": cues} if cues else {})}
def act(kind, art, **k): return [{"at": 0, "art": art, "kind": kind, **{a: b for a, b in k.items() if b is not None}}]
def scene(art, chars, heading=None, detail=None, **k): return act("scene", art, chars=chars, heading=heading, detail=detail, **k)
def pov(pose, head=None, hands=False, art="pov_flat", cues=None, sfx="blink", **k):
    """Looking at `pose` out of `head`'s eyes; `hands` holds up what they're carrying (True for the usual,
    or the name of a picture). With no head, `label` says where we're looking from."""
    return act("pov", art, chars=[{"who": pose, **({"cues": cues} if cues else {})}] if pose else [], head=head, hands=f"hands_{head}" if hands is True else hands or None, sfx=sfx, **k)
def split(snippet, who, heading, detail, focus, sfx=None, art="flat", cues=None):
    return act("split", art, snippet=snippet, chars=[{"who": who, **({"cues": cues} if cues else {})}], heading=heading, detail=detail, focus=focus, sfx=sfx)
def beat(who, text, do=None, say=None, chapter=None, hold=None, think=None):
    return {"who": who, "text": text, **{k: v for k, v in dict(say=say, chapter=chapter, hold=hold, think=think, do=do).items() if v}}
def think(who, text, do, **k): return beat(who, text, do, think=True, **k)
def then(at, shot): return [{**shot[0], "at": f"@{at}" if isinstance(at, str) else at}]
def outro(art, chars, heading, detail, kicker=None): return act("outro", art, chars=chars, heading=heading, detail=detail, kicker=kicker, sfx="sting")

# The voices they have in the Flatmates.js Shorts.
CAST = {"clive": {"name": "Clive", "voice": "daniel"}, "jazz": {"name": "Jazz", "voice": "callum"}}
SFX = {"sting": -12, "blink": -15, "slap": -11, "till": -13, "crunch": -14, "type": -19, "twang": -14, "whoosh": -18}
BACKS = {k: "javascript-rent-book" for k in ("flat", "kitchen", "landing", "pov_flat", "pov_kitchen")} | {"pov_fridge": "javascript-fridge"} \
    | {k: "javascript-spare-key" for k in ("hall", "pov_hall", "bedroom")} \
    | {k: "javascript-in-a-minute" for k in ("sink", "pov_sink", "bathroom")} \
    | {k: "javascript-inspection" for k in ("peephole", "empty", "pov_landing")}  # the episode each was drawn for

def write(slug, episode, beats, snippets, title, summary, story, thumb, thumb_thought, thumb_cast, thumb_alt, tags, hashtags, level, thumb_art="pov_flat", thumb_pan=0):
    """Writes the episode's video.json, keeping its chapter times, length and YouTube ID: run render.ts --stills, then
    times.py, then this again."""
    out = HOME / slug / "video.json"
    old = json.loads(out.read_text()) if out.exists() else {}
    chapters = [{"at": f"{i}:00", "title": b["chapter"]} for i, b in enumerate(b for b in beats if b.get("chapter"))]
    for c, o in zip(chapters, old.get("chapters", [])): c["at"] = o["at"]
    shots = [a for b in beats for a in b.get("do", [])]
    # Only the poses this episode uses, so drawing one for the next leaves this file alone.
    poses = {*(p for p, _ in thumb_cast), *(p for a in shots for c in a.get("chars", []) for p in [c["who"], *(q["pose"] for q in c.get("cues", []))])}
    times = "\n".join(f"{c['at']} {c['title']}" for c in chapters)
    video = {
        "episode": episode, "series": "Peep Scope", "title": title, "summary": summary, "level": level,
        "duration": old.get("duration", "4 min"), "durationIso": old.get("durationIso", "PT4M0S"),
        "thumbnail": f"videos/{slug}.png", "thumbnailAlt": thumb_alt, "thumb": thumb, "thumbThought": thumb_thought,
        "thumbArt": thumb_art, "thumbFloor": 288, "thumbCast": thumb_cast, **({"thumbPan": thumb_pan} if thumb_pan else {}),
        "url": "dunderquest.com/learn/javascript", "fps": 30, "tempo": 1.07, "lipsync": True, "rig": {k: v for k, v in RIG.items() if k in poses},
        "art": {**{k: f"content/videos/javascript/{BACKS[k]}/art/{k}.png" for k in sorted({thumb_art, *(a["art"] for a in shots)})},
                **{k: f"content/videos/javascript/art/{k}.png" for k in sorted({a["hands"] for a in shots if a.get("hands")})},
                **{f"act/{k}": f"content/videos/javascript/art/act/{k}.png" for k in LAYERS if k.rsplit("_", 1)[0] in poses}},
        "music": {"file": "content/videos/javascript/music_flat.ogg", "gain_db": -10, "duck": True},
        "sfxFiles": {k: f"content/videos/javascript/sfx/{k}.ogg" for k in SFX}, "sfxGain": SFX,
        "cast": CAST, "chapters": chapters,
        "youtube": {
            "title": title,
            "description": (f"{summary}\n\nPeep Scope • JavaScript course, episode {episode} of 5. {PARODY}, in which two flatmates in a "
                            f"small Croydon flat learn JavaScript and you hear everything they think. {story} Every snippet on screen "
                            "comes from our lessons, and its output is checked in Node.js and Chrome. Not affiliated with or endorsed "
                            f"by the makers of Peep Show.\n\nChapters\n{times}\n\n"
                            "Read the lessons, run the code and take the quick checks for free at https://dunderquest.com/learn/javascript/\n\n"
                            f"Like and subscribe for more Dunder Quest coding lessons! {hashtags}"),
            "tags": tags, "playlists": ["JavaScript", "Lessons"],
            "video": old.get("youtube", {}).get("video", ""),
            **{k: old["youtube"][k] for k in ("published",) if old.get("youtube", {}).get(k)},
        },
        "snippets": snippets, "beats": beats,
    }
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(video, indent=2, ensure_ascii=False) + "\n")
    print(out.relative_to(REPO), sum(len(b["text"]) for b in beats), "characters")
