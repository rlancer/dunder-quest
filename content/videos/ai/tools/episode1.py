#!/usr/bin/env python3
"""Writes content/videos/ai/ai-first-tool-call/video.json (Token's Eleven, episode 1; lessons 1 to 4): the script,
the shots and the YouTube form. Copy it for the next episode. It keeps chapter times, duration and the YouTube ID
already in video.json, so after `render.ts --stills` prints the real chapter times, put them in video.json and run
this again.

Shots: scene (the cast on a background), panels (the split screen), split (the speaker and a lesson card), diagram
(columns) and outro. x is in background pixels (528 wide). `zoom` is the index in chars of who to zoom in on.
`hold` is the silence after a line: for a joke to land, or for a viewer to guess."""
import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
SLUG = "ai-first-tool-call"
OUT = REPO / "content/videos/ai" / SLUG / "video.json"
lessons = json.loads((REPO / "content/lessons/ai.json").read_text())
cards = {c["id"]: c for l in lessons["lessons"] for c in l["cards"]}

def snip(card, title, lines=None):
    c = cards[card]
    code = c["code"] if lines is None else c["code"][lines[0] - 1 : lines[1]]
    return {"card": card, "lang": c["lang"], "title": title, "code": code}

snippets = {
    "request": snip("the-request", "What you send", (7, 14)),
    "response": snip("the-response", "What comes back", (6, 11)),
    "stateless": snip("stateless", "Send the whole conversation, every time"),
    "cost": snip("cost", "Price a call from its usage"),
    "growth": snip("agent-loop-growth", "Ten turns of resending the history"),
    "schema": snip("weather-schema", "The form"),
    "pass": snip("which-pass", "Which of these match?"),
    "tool": snip("define-tool", "Offer a tool in the request", (6, 15)),
    "tooluse": snip("tool-use-block", "The model asks"),
    "result": snip("tool-result-block", "Your code answers"),
}

def M(pose, x=264, **k): return {"who": f"max_{pose}", "x": x, **k}
def F(pose, x=130, **k): return {"who": f"fingers_{pose}", "x": x, **k}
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
def scene(art, chars, heading=None, detail=None, sfx=None, zoom=None, shake=None, freeze=None, slam=None):
    return act("scene", art, chars=chars, heading=heading, detail=detail, sfx=sfx, zoom=zoom, shake=shake, freeze=freeze, slam=slam)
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

C1, C2, C3, C4 = "How a model API call works", "Tokens and what they cost", "JSON Schema", "Your first tool call"

beats = [
    # 1. How a model API call works (lesson 1)
    beat("max", "Tonight, we walk into the Casino Grande, and take back what is ours.", chapter=C1,
         do=scene("street", [F("radio", 205, cues=[cue(2.9, x=290)])], "Token's Eleven", "Episode 1: The Man in the Van", "sting")),
    beat("max", "The brass bell, from our own bicycle shop.", hold=.5, do=scene("shop", [], sfx="bell")),
    beat("fingers", "Great. You coming in?", do=scene("van", [F("fold", cues=to((.75, "fingers_shrug"))), M("smooth"), P("type")], sfx="door")),
    beat("max", "I never leave this van. I don't do doors, Fingers. I do ideas.",
         do=scene("van", [F("shrug", cues=to((.7, "fingers_fold"))),
                          M("smooth", cues=to((2.3, "max_explain", "wag"), (3.7, "max_explain"), (4.6, "max_smooth"))),
                          P("type")], zoom=1)),
    beat("penny", "There are three of us. Why are we called Token's Eleven?",
         do=panels("van", [{"who": "max_smooth", "name": "Max Tokens", "note": "The model. Has ideas."},
                           {"who": "fingers_fold", "name": "Fingers", "note": "Your code. Does the work.", "art": "street",
                            "cues": to((1.7, "fingers_shrug"))},
                           {"who": "penny_look", "name": "Penny Ledger", "note": "The bill. Counts everything.", "art": "doors"}])),
    beat("fingers", "That's the budget. Eleven dollars.", hold=.5, do=scene("van", [F("fold", cues=to((1.15, "fingers_shrug"))), M("smooth"), P("look")], zoom=0)),
    beat("fingers", "Okay, a customer. We're a bike shop, stay in character. To ask Max anything, I send a request: which model, a cap on the reply, a system prompt that says who he is tonight, and a list of messages.",
         do=split("request", "fingers_radio", "A request", "A model, a cap, a role and some messages.", [2, 3, 4, 6], "radio",
                  cues=to((3.4, "fingers_explain"), (8.8, "fingers_fold"), (10.5, "fingers_explain")))),
    beat("max", "Yes. Presta tubeless valves, in forty-four and sixty millimeters.",
         do=split("response", "max_smooth", "The reply", "A list of content blocks.", [2],
                  cues=to((1.1, "max_explain"), (4.0, "max_smooth")))),
    beat("fingers", "And that's the reply. A list of content blocks, and a stop reason. End turn means he finished.",
         do=split("response", "fingers_explain", "Why did he stop?", "end_turn: he was done.", [4], cues=to((2.9, "fingers_fold"), (4.7, "fingers_shrug")))),
    beat("fingers", "Nice. Which length fits a forty millimeter deep rim?", do=scene("van", [F("radio"), M("smooth", cues=to((3.0, "max_baffled"))), P("type")])),
    beat("max", "Which length of what? Who are you? Why am I wearing velvet?", hold=.6,
         do=scene("van", [F("fold", cues=to((2.4, "fingers_shrug"))), M("baffled", cues=to((1.4, "max_explain"), (2.5, "max_baffled"))), P("look")], zoom=1, sfx="cut")),
    beat("fingers", "Every call starts blank. He only knows what's in the request. So I send the whole conversation again: the question, his answer, and then the new question.",
         do=split("stateless", "fingers_explain", "He remembers nothing", "Your code is the memory.", [5, 6, 7], "whoosh",
                  cues=to((1.4, "fingers_shrug"), (3.8, "fingers_explain"), (7.6, "fingers_fold")))),
    beat("max", "Ah, Fingers! It's as if I never left.", do=scene("van", [F("fold"), M("baffled", cues=to((.25, "max_explain"), (1.2, "max_smooth"))), P("type")], zoom=1)),

    # 2. Tokens and what they cost (lesson 2)
    beat("penny", "Everything he reads, and everything he says, is counted in tokens. Pieces of words. I count them all.", chapter=C2,
         do=scene("van", [F("fold"), M("smooth"), P("type", cues=to((2.9, "penny_look"), (4.2, "penny_type"), (5.6, "penny_look")))], "Pieces of words", "Everything in, everything out.", "tape")),
    beat("max", "And now, the single most important part of the plan. Whatever happens in there, whatever you do, never, ever touch the",
         say="And now, the single most important part of the plan. Whatever happens in there, whatever you do, never, EVER touch the...",
         hold=1.3, do=scene("van", [F("fold"), M("smooth", cues=[cue(.8, "max_explain"), cue(7.35, wag=True)]),
                                  P("type", cues=[cue(4.6, "penny_look")])], zoom=1)
         + [{"at": "end", "art": "van", "kind": "scene", "chars": [F("fold"), M("explain"), P("look")], "zoom": 1, "freeze": "max", "sfx": "cut"}]),
    beat("fingers", "Touch the what? Max? Touch the what?",
         do=scene("van", [M("explain"), P("look", cues=[cue(2.95, "penny_stamp")]),
                          F("fold", cues=[cue(0, x=192), cue(.85, "fingers_wave0"), cue(1.05, "fingers_wave1"), cue(1.25, "fingers_wave0"),
                                          cue(1.45, "fingers_wave1"), cue(1.65, "fingers_wave0"), cue(1.85, "fingers_shrug")])], freeze="max")),
    beat("penny", "Stop reason: max tokens. He hit the cap on his reply. It is literally his name.", hold=.5,
         do=scene("van", [M("explain"), F("shrug", 192, cues=[cue(2.2, "fingers_fold")]),
                          P("type", cues=[cue(0, type=False), cue(.9, "penny_look"), cue(2.3, "penny_type"), cue(4.5, "penny_look")])],
                  "max_tokens", "He hit the cap on his reply.", "stamp", freeze="max", slam=1.7)),
    beat("penny", "Claude Opus 5.5, December 2026. $4 per million tokens in. $20 per million out. Two hundred thousand in and ten thousand out is one dollar.",
         say="Clawed Opus five point five. December, twenty twenty-six. Four dollars per million tokens in. Twenty dollars per million out. Two hundred thousand in, and ten thousand out, is one dollar.",
         do=split("cost", "penny_type", "What a call costs", "Prices as of December 2026.", [2, 8], "tape",
                  cues=to((7.3, "penny_look"), (9.7, "penny_type"), (11.5, "penny_look")))),
    beat("fingers", "So we've got loads of budget.", do=scene("van", [F("fold", cues=to((.55, "fingers_shrug"))), M("smooth"), P("type")], zoom=0)),
    beat("penny", "You resend the history every turn. After ten turns the history is only 16,500 tokens. We are billed for reading 97,500.",
         say="You resend the history, every turn. After ten turns, the history is only sixteen and a half thousand tokens. We are billed for reading ninety-seven thousand, five hundred.",
         do=split("growth", "penny_look", "The history adds up", "Every turn rereads everything before it.", [5, 6, 8], "tape",
                  cues=to((3.2, "penny_type"), (7.8, "penny_look")))),
    beat("fingers", "Talk less, Max.", hold=.4, do=scene("van", [F("shrug", cues=to((.45, "fingers_fold"))), M("smooth", cues=to((1.0, "max_baffled"))), P("type")], zoom=0)),

    # 3. JSON Schema (lesson 3)
    beat("max", "I need to know the weather. Bring me weather.", chapter=C3,
         do=scene("van", [F("fold"), M("smooth", cues=to((.5, "max_explain"), (1.75, "max_baffled"))),
                          P("type", cues=to((2.1, "penny_look")))], "Bring me weather", "Vague in, vague out.", "whoosh", slam=1.5)),
    beat("fingers", "Last time you asked for a vehicle, I came back with a pedal boat. We're using a form.",
         do=scene("van", [F("fold", cues=to((1.7, "fingers_shrug"), (3.5, "fingers_explain"))), M("smooth"), P("look")], zoom=0)),
    beat("fingers", "JSON Schema. City is text, and it's required. Unit is Celsius or Fahrenheit, nothing else. Days is a whole number. And no extra fields.",
         say="Jason skeema. City is text, and it's required. Unit is Celsius or Fahrenheit, nothing else. Days is a whole number. And no extra fields.",
         do=split("schema", "fingers_explain", "The form", "Types, required fields, allowed values.", [4, 5, 6, 8, 9], "whoosh",
                  cues=to((5.5, "fingers_fold"), (6.7, "fingers_explain"), (8.6, "fingers_fold")))),
    beat("penny", "Five forms came in. Which ones pass?", hold=3,
         do=split("pass", "penny_type", "Which ones pass?", "Take a guess.", [], "tape",
                  cues=to((1.3, "penny_look"), (3.4, "penny_type"), (5.4, "penny_stamp")))),
    beat("penny", "The first two. That is all.",
         do=split("pass", "penny_type", "Two pass", "Leaving out an optional field is fine.", [2, 3], "stamp",
                  cues=[cue(0, type=False), *to((.85, "penny_look"), (1.8, "penny_stamp"))])),
    beat("penny", "This one has no city. This one wants two and a half days. And this one added a country.",
         do=[  # one stamp per reject: the arm goes up, and comes down with the sound
             {**split("pass", start, "Three rejected", "No city. Not a whole number. An extra field.", lines, "stamp", cues=to(*steps))[0],
              "at": at, "sfxAt": down}
             for at, start, lines, down, steps in (
                 (0, "penny_stamp", [4], 1.15, [(1.15, "penny_type", "still")]),
                 (1.35, "penny_look", [4, 5], 2.4, [(1.4, "penny_stamp"), (2.4, "penny_type", "still")]),
                 (4.0, "penny_look", [4, 5, 6], 1.85, [(.95, "penny_stamp"), (1.85, "penny_type", "still")]))]),
    beat("max", "I was being thorough.", do=scene("van", [F("fold"), M("smooth", cues=to((.5, "max_explain"))), P("look", cues=to((1.5, "penny_stamp")))], zoom=1)),
    beat("penny", "Rejected.", hold=.5, do=scene("van", [F("fold"), M("baffled"), P("type", cues=[cue(0, type=False), cue(.45, "penny_look")])], zoom=2, shake=True, sfx="stamp")),

    # 4. Your first tool call (lesson 4)
    beat("fingers", "Real question, Max. Do I need a jacket in Lisbon today?", chapter=C4,
         do=scene("doors", [F("radio", 230)], "The front door", "Do I need a jacket in Lisbon today?", "radio", slam=1.7)),
    beat("max", "I can't see outside. This van has no windows.", do=scene("van", [M("smooth", 250, cues=to((.2, "max_baffled"), (1.5, "max_explain", "wag"), (2.7, "max_baffled"))),
                          P("type", cues=to((2.9, "penny_look")))], zoom=0, sfx="radio")),
    beat("fingers", "So I give him a tool, in the request. A name, a description that says when to use it, and the form.",
         do=split("tool", "fingers_fold", "Offer him a tool", "A name, when to use it, and the form.", [1, 2, 3], "whoosh",
                  cues=to((.9, "fingers_explain"), (3.7, "fingers_shrug"), (5.2, "fingers_explain")))),
    beat("max", "Then get weather! For Lisbon! In Celsius!",
         do=split("tooluse", "max_smooth", "He asks for it", "A tool_use block, with the form filled in.", [6, 8, 9], "radio",
                  cues=to((.3, "max_explain"), (1.45, "max_baffled"), (2.6, "max_explain", "wag")))),
    beat("fingers", "Notice what he did. Nothing. He asked. Stop reason: tool use. My code decides whether to run it, and my code runs it.",
         do=split("tooluse", "fingers_fold", "He asked. That's all.", "Your code decides, and your code runs it.", [12],
                  cues=to((1.3, "fingers_shrug"), (2.7, "fingers_fold"), (4.7, "fingers_explain")))),
    beat("fingers", "Nineteen degrees. Light wind. No rain.",
         do=scene("street", [F("shrug", 260, cues=to((1.35, "fingers_explain"), (2.4, "fingers_radio")))], "19°C, light wind, no rain", "get_weather, run by Fingers.", "door", slam=1.8)),
    beat("fingers", "I send that back as a tool result, with the same ID as his request. Every request needs its result, or the API rejects the lot.",
         do=split("result", "fingers_radio", "Send the result back", "The ID says which request it answers.", [5, 6, 7], "radio",
                  cues=to((2.3, "fingers_explain"), (4.3, "fingers_fold"), (6.2, "fingers_shrug")))),
    beat("max", "Nineteen, with a light wind. A light jacket, Fingers. Preferably velvet.",
         do=scene("van", [M("smooth", 250, cues=to((2.1, "max_explain"), (3.8, "max_smooth"))), P("type", cues=to((3.9, "penny_look")))], zoom=0)),
    beat("fingers", "That's the whole trick. The model asks, your code acts, and the result goes back in.",
         do=panels("van", [{"who": "max_smooth", "name": "He asks", "note": "tool_use", "cues": to((1.6, "max_explain"))},
                           {"who": "fingers_fold", "name": "You run it", "note": "your code decides", "art": "street",
                            "cues": to((2.5, "fingers_explain"))},
                           {"who": "max_baffled", "name": "He answers", "note": "using the tool_result", "cues": to((3.5, "max_smooth"))}])),
    beat("penny", "We have been here four hours. We have checked the weather.", hold=.7,
         do=scene("van", [F("fold"), M("smooth"), P("type", cues=to((.35, "penny_look"), (3.4, "penny_type")))], zoom=2)),
    beat("fingers", "Next time, we let him ask for more than one thing. The lessons are at dunderquest dot com slash learn slash A I.",
         do=act("outro", "van", chars=[F("fold", 88, cues=to((.6, "fingers_explain"), (8.9, "fingers_shrug"))),
                                       M("smooth", 448, cues=to((7.5, "max_explain"), (8.8, "max_baffled")))], heading="The Walkthrough", detail="The agent loop: one errand becomes many.", sfx="sting")),
    beat("max", "Excellent. And who are you?"),
]

chapters = [{"at": "0:00", "title": C1}, {"at": "1:00", "title": C2}, {"at": "2:00", "title": C3}, {"at": "3:00", "title": C4}]
old = json.loads(OUT.read_text()) if OUT.exists() else {}
for c, o in zip(chapters, old.get("chapters", [])): c["at"] = o["at"]

summary = ("How an AI model calls your code: what an API request and reply look like, why the model forgets everything between "
           "calls, what tokens cost, JSON Schema, and your first tool call from start to finish.")
desc_chapters = "\n".join(f"{c['at']} {c['title']}" for c in chapters)
SPRITES = [f"{w}_{p}" for w, ps in {"max": ("explain", "baffled", "smooth"), "fingers": ("fold", "explain", "radio"),
                                    "penny": ("type", "look", "stamp")}.items() for p in ps]
SFX = {"sting": -11, "whoosh": -17, "tape": -9, "stamp": -10, "radio": -18, "bell": -13, "cut": -11, "door": -17}
TITLE = "How AI Tool Calling Works: API Calls, Tokens, JSON Schema and Your First Tool"
video = {
    "episode": 1,
    "series": "Token's Eleven",
    "title": TITLE,
    "summary": summary,
    "level": "beginner",
    "duration": old.get("duration", "4 min"),
    "durationIso": old.get("durationIso", "PT4M0S"),
    "thumbnail": f"videos/{SLUG}.png",
    "thumbnailAlt": "Pixel art: Max, a silver-haired mastermind in a velvet suit, holds court from an armchair in a van full of dials while Fingers, in a tangerine jumpsuit, folds her arms.",
    "thumb": ["HOW AI", "CALLS TOOLS", "API · tokens · JSON Schema"],
    "thumbArt": "van",
    "thumbCast": [["max_explain", 374], ["fingers_fold", 460]],
    "url": "dunderquest.com/learn/ai",
    "fps": 30,
    "tempo": 1.07,
    "lipsync": True,
    "rig": RIG,
    "art": {**{k: f"content/videos/ai/{SLUG}/art/{k}.png" for k in ("street", "van", "shop", "doors")},
            **{k: f"content/videos/ai/art/{k}.png" for k in SPRITES},
            **{f"act/{k}": f"content/videos/ai/art/act/{k}.png" for k in LAYERS}},
    "music": {"file": "content/videos/ai/music_caper.ogg", "gain_db": -9, "duck": True},
    "sfxFiles": {k: f"content/videos/ai/sfx/{k}.ogg" for k in SFX},
    "sfxGain": SFX,
    "cast": {
        "max": {"name": "Max Tokens", "voice": "ktrGUw7rURIQyMrQZqCu"},
        "fingers": {"name": "Fingers", "voice": "a1OczCXSqtrzJryFHE6V"},
        "penny": {"name": "Penny Ledger", "voice": "jVMsZEw3hfmEAe9OUUtS"},
    },
    "chapters": chapters,
    "youtube": {
        "title": TITLE,
        "description": (
            f"{summary}\n\n"
            "Token's Eleven • AI engineering course, episode 1 of 5. A parody of Ocean's Eleven in which the mastermind is an AI "
            "model: Max plans everything, can't leave the van, and forgets who everyone is between calls. Fingers is your code, "
            "and Penny counts the tokens. The snippets on screen come from our checked lesson cards; they follow the Claude "
            "Messages API, with prices as of December 2026. Not affiliated with or endorsed by the makers of Ocean's Eleven.\n\n"
            f"Chapters\n{desc_chapters}\n\n"
            "Read the lessons and take the quick checks for free at https://dunderquest.com/learn/ai/\n\n"
            "Like and subscribe for more Dunder Quest coding lessons! #AI #ToolCalling #LLM"
        ),
        "tags": ["ai tool calling", "function calling", "llm tool use", "how ai agents work", "llm api", "claude api", "json schema",
                 "llm tokens explained", "max tokens", "ai engineering", "ai for beginners", "Dunder Quest"],
        "playlists": ["AI Engineering", "Lessons"],
        "video": old.get("youtube", {}).get("video", ""),
        "published": old.get("youtube", {}).get("published", ""),
    },
    "snippets": snippets,
    "beats": beats,
}
if not video["youtube"]["published"]:
    del video["youtube"]["published"]
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(video, indent=2, ensure_ascii=False) + "\n")
print(OUT, sum(len(b["text"]) for b in beats), "characters")
