"""What every Token's Eleven episode shares from episode 3 on: the shots, the cast, and writing video.json. An episode's
script (episode3.py and on) imports this, says its lines and calls write(). Episodes 1 and 2 carry their own copy.

Shots: scene (the cast on a background), panels (the split screen), split (the speaker and a lesson card), diagram
(columns) and outro. x is in background pixels (528 wide). `zoom` is the index in chars of who to zoom in on, `hold` the
silence after a line. A cue's time is seconds from the start of the shot, or a word of the line: to(("tart",
"fingers_shrug")) shrugs as "tart" is said ("tart#2": the second time), so gestures keep their place when a line is
voiced again. sfxAt takes a word too, and then("word", shot) cuts to another shot on it."""
import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
AI = REPO / "content/videos/ai"
lessons = json.loads((REPO / "content/lessons/ai.json").read_text())
cards = {c["id"]: c for l in lessons["lessons"] for c in l["cards"]}

def snip(card, title, lines=None):
    c = cards[card]
    code = c["code"] if lines is None else c["code"][lines[0] - 1 : lines[1]]
    return {"card": card, "lang": c["lang"], "title": title, "code": code}

def M(pose, x=264, **k): return {"who": f"max_{pose}", "x": x, **k}
def F(pose, x=130, **k): return {"who": f"fingers_{pose}", "x": x, **k}
def D(pose, x=330, **k): return {"who": f"duarte_{pose}", "x": x, **k}
def G(pose, x=340, **k): return {"who": f"graca_{pose}", "x": x, **k}
def P(pose, x=400, **k): return {"who": f"penny_{pose}", "x": x, **k}

# What each pose can do (tools/act.py), and every layer it's made of.
RIG = json.loads((REPO / "content/videos/ai/art/act/rig.json").read_text())
LAYERS = sorted(p.stem for p in (REPO / "content/videos/ai/art/act").glob("*.png"))
def cue(at, pose=None, **k): return {"at": at, **({"pose": pose} if pose else {}), **k}

def act(kind, art, **k):
    a = {"at": 0, "art": art, "kind": kind}
    a.update({key: v for key, v in k.items() if v is not None})
    return [a]
def to(*steps):
    """Pose changes: to((1.2, "fingers_shrug"), (2.5, "max_explain", "wag")). Seconds from the start of the shot."""
    return [cue(at, pose, **({"wag": True} if "wag" in rest else {"type": False} if "still" in rest else {})) for at, pose, *rest in steps]
def scene(art, chars, heading=None, detail=None, sfx=None, zoom=None, shake=None, freeze=None, slam=None, turns=None, cap=None, sfxAt=None, lookAt=None):
    return act("scene", art, chars=chars, heading=heading, detail=detail, sfx=sfx, zoom=zoom, shake=shake, freeze=freeze, slam=slam, turns=turns, cap=cap, sfxAt=sfxAt, lookAt=lookAt)
def panels(art, items, heading=None, sfx="whoosh"):
    return act("panels", art, panels=items, heading=heading, sfx=sfx)
def split(snippet, who, heading, detail, focus, sfx=None, art="van", cues=None):
    return act("split", art, snippet=snippet, chars=[{"who": who, **({"cues": cues} if cues else {})}], heading=heading, detail=detail, focus=focus, sfx=sfx)
def diagram(art, heading, detail, columns, sfx="stamp"):
    return act("diagram", art, heading=heading, detail=detail, columns=columns, sfx=sfx)
def beat(who, text, do=None, say=None, chapter=None, hold=None):
    b = {"who": who, "text": text}
    if say: b["say"] = say
    if chapter: b["chapter"] = chapter
    if hold: b["hold"] = hold
    if do: b["do"] = do
    return b
def then(at, shot):
    """A second shot in the same line, `at` seconds in, or on a word."""
    return [{**shot[0], "at": f"@{at}" if isinstance(at, str) else at}]
def outro(chars, heading, detail, kicker=None):
    return act("outro", "van", chars=chars, heading=heading, detail=detail, kicker=kicker, sfx="sting")

CAST = {
    "max": {"name": "Max Tokens", "voice": "ktrGUw7rURIQyMrQZqCu"},
    "fingers": {"name": "Fingers", "voice": "a1OczCXSqtrzJryFHE6V"},
    "penny": {"name": "Penny Ledger", "voice": "jVMsZEw3hfmEAe9OUUtS"},
    "duarte": {"name": "Senhor Duarte", "voice": "uKrIE6rRnTbWQegQc2T4"},
    "graca": {"name": "Dona Graça", "voice": "cyD08lEy76q03ER1jZ7y"},
}
SFX = {"sting": -11, "whoosh": -17, "tape": -9, "stamp": -10, "radio": -18, "bell": -13, "cut": -11, "door": -17,
       "coo": -13, "steps": -20, "rain": -18, "snip": -12, "flames": -14}
# The episode each background was drawn for.
BACKS = {"street": "ai-first-tool-call", "van": "ai-first-tool-call", "shop": "ai-first-tool-call", "doors": "ai-first-tool-call",
         "dining": "ai-agent-loop", "porto": "ai-agent-loop", "archive": "ai-embeddings-rag", "kitchen": "ai-skills-caching",
         "mock": "ai-evals-safety", "dining_bare": "ai-evals-safety"}
PARODY = ("A parody of Ocean's Eleven in which the mastermind is an AI model: ")

def write(slug, episode, beats, snippets, title, summary, story, thumb, thumb_cast, thumb_alt, tags, hashtags, level, thumb_art="van", music_db=-9):
    """Writes the episode's video.json. Chapter times, duration and the YouTube ID already in it are kept: run
    render.ts --stills, then times.py, then this again."""
    out = AI / slug / "video.json"
    old = json.loads(out.read_text()) if out.exists() else {}
    chapters = [{"at": f"{i}:00", "title": b["chapter"]} for i, b in enumerate(b for b in beats if b.get("chapter"))]
    for c, o in zip(chapters, old.get("chapters", [])): c["at"] = o["at"]
    shots = [a for b in beats for a in b.get("do", [])]
    backs = sorted({thumb_art, *(a["art"] for a in shots), *(p["art"] for a in shots for p in a.get("panels", []) if "art" in p)})
    sprites = sorted({p["who"] for a in shots for p in a.get("panels", []) if p.get("who")})
    times = "\n".join(f"{c['at']} {c['title']}" for c in chapters)
    video = {
        "episode": episode, "series": "Token's Eleven", "title": title, "summary": summary, "level": level,
        "duration": old.get("duration", "4 min"), "durationIso": old.get("durationIso", "PT4M0S"),
        "thumbnail": f"videos/{slug}.png", "thumbnailAlt": thumb_alt, "thumb": thumb, "thumbArt": thumb_art, "thumbCast": thumb_cast,
        "url": "dunderquest.com/learn/ai", "fps": 30, "tempo": 1.07, "lipsync": True, "rig": RIG,
        "art": {**{k: f"content/videos/ai/{BACKS[k]}/art/{k}.png" for k in backs},
                **{k: f"content/videos/ai/art/{k}.png" for k in sprites},
                **{f"act/{k}": f"content/videos/ai/art/act/{k}.png" for k in LAYERS}},
        "music": {"file": "content/videos/ai/music_caper.ogg", "gain_db": music_db, "duck": True},
        "sfxFiles": {k: f"content/videos/ai/sfx/{k}.ogg" for k in SFX}, "sfxGain": SFX,
        "cast": {k: v for k, v in CAST.items() if any(b["who"] == k for b in beats)},
        "chapters": chapters,
        "youtube": {
            "title": title,
            "description": (f"{summary}\n\nToken's Eleven • AI engineering course, {'bonus episode' if episode > 5 else f'episode {episode} of 5'}. {PARODY}{story} The snippets on "
                            "screen come from our checked lesson cards; they follow the Claude Messages API. Not affiliated with or "
                            f"endorsed by the makers of Ocean's Eleven.\n\nChapters\n{times}\n\n"
                            "Read the lessons and take the quick checks for free at https://dunderquest.com/learn/ai/\n\n"
                            f"Like and subscribe for more Dunder Quest coding lessons! {hashtags}"),
            "tags": tags, "playlists": ["AI Engineering", "Lessons"],
            **{k: old["youtube"][k] for k in ("video", "published") if old.get("youtube", {}).get(k)},
        },
        "snippets": snippets, "beats": beats,
    }
    video["youtube"].setdefault("video", "")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(video, indent=2, ensure_ascii=False) + "\n")
    print(out.relative_to(REPO), sum(len(b["text"]) for b in beats), "characters")
