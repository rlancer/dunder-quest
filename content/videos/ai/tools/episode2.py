#!/usr/bin/env python3
"""Writes content/videos/ai/ai-agent-loop/video.json (Token's Eleven, episode 2; lessons 5 and 6): the script,
the shots and the YouTube form. Copy it for the next episode. It keeps chapter times, duration and the YouTube ID
already in video.json, so after `render.ts --stills` prints the real chapter times, put them in video.json and run
this again.

Shots: scene (the cast on a background), panels (the split screen), split (the speaker and a lesson card), diagram
(columns) and outro. x is in background pixels (528 wide). `zoom` is the index in chars of who to zoom in on.
`hold` is the silence after a line: for a joke to land, or for a viewer to guess."""
import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
SLUG = "ai-agent-loop"
OUT = REPO / "content/videos/ai" / SLUG / "video.json"
lessons = json.loads((REPO / "content/lessons/ai.json").read_text())
cards = {c["id"]: c for l in lessons["lessons"] for c in l["cards"]}

def snip(card, title, lines=None):
    c = cards[card]
    code = c["code"] if lines is None else c["code"][lines[0] - 1 : lines[1]]
    return {"card": card, "lang": c["lang"], "title": title, "code": code}

snippets = {
    "loop": snip("loop", "The whole agent"),
    "runtool": snip("run-tool", "Turn failures into results"),
    "parallel": snip("parallel-results", "Two results, one message"),
    "order": snip("output-format", "An email to turn into data", (4, 6)),
    "format": snip("output-format", "Constrain the whole reply", (7, 22)),
    "strict": snip("strict-tool", "The booking form"),
    "check": snip("check-stop-reason", "Before you use the data"),
}

def M(pose, x=264, **k): return {"who": f"max_{pose}", "x": x, **k}
def F(pose, x=130, **k): return {"who": f"fingers_{pose}", "x": x, **k}
def D(pose, x=330, **k): return {"who": f"duarte_{pose}", "x": x, **k}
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

C1, C2, C3, C4 = "The agent loop", "Parallel calls and failed tools", "Structured outputs", "Strict tools, and what to check"

def then(at, shot):
    """A second shot in the same line, `at` seconds in."""
    return [{**shot[0], "at": at}]
def dash(at, right=True):
    """Fingers runs across the van behind the others."""
    return [cue(at, x=-60 if right else 590, speed=99), cue(at + .1, x=590 if right else -60, speed=6)]

beats = [
    # 1. The agent loop (lesson 5: the loop and its cap)
    beat("penny", "Last time: four hours, one weather report. Tonight, we look inside the casino.", chapter=C1,
         do=scene("street", [F("fold", 190, cues=[cue(3.2, x=330)])], "Token's Eleven", "Episode 2: The Walkthrough", "sting")),
    beat("fingers", "I found our bell. It's in the restaurant. They ring it for dessert.", hold=.4,
         do=scene("dining", [F("radio", 170, cues=to((.9, "fingers_explain")))], sfx="door")
         + then(1.9, scene("dining", [F("explain", 170, cues=to((.8, "fingers_shrug")))], lookAt=264, sfx="bell", sfxAt=.9))),
    beat("max", "Then we dine! Fingers, find out what time they open.",
         do=scene("van", [F("fold", cues=[cue(2.0, x=-60, speed=1.7)]), M("explain", cues=to((1.0, "max_point"))), P("type", cues=to((.3, "penny_look"), (1.2, "penny_type")))], turns=[[0, 1]], sfx="door")),
    beat("fingers", "Six o'clock.", do=scene("van", [F("fold", 20, cues=[cue(0, x=130, speed=2.6)]), M("smooth"), P("type")], turns=[[0, 1]])),
    beat("max", "Splendid. And which table is closest to the bell?",
         do=scene("van", [F("fold", cues=[cue(1.9, x=-60, speed=1.7)]), M("smooth", cues=to((.8, "max_point"))), P("type")], turns=[[0, 2]], sfx="whoosh")),
    beat("fingers", "Number nine.", do=scene("van", [F("fold", 20, cues=[cue(0, x=130, speed=2.6)]), M("smooth"), P("type")], turns=[[0, 2]])),
    beat("max", "Perfect. Now, one custard tart.", do=scene("van", [F("fold"), M("smooth", cues=to((1.1, "max_explain"), (2.0, "max_explain", "wag"))), P("type")], turns=[[0, 3]], zoom=1, sfx="whoosh")),
    beat("fingers", "Is that part of the plan?", do=scene("van", [F("fold", cues=to((.3, "fingers_shrug"))), M("smooth"), P("look")], turns=[[0, 3]], zoom=0)),
    beat("max", "It is now.", hold=.4, do=scene("van", [F("fold"), M("explain", cues=to((.5, "max_smooth"))), P("look")], turns=[[0, 3]], zoom=1)),
    beat("fingers", "One errand, then the next, depending on what came back. That's an agent. And the whole thing is a loop.",
         do=split("loop", "fingers_explain", "An agent is a loop", "Ask, act, report back, repeat.", [2], "whoosh", cues=to((1.5, "fingers_fold"), (3.9, "fingers_shrug"), (5.1, "fingers_explain")))),
    beat("fingers", "I call Max, and keep his entire reply. If he didn't ask for a tool, he's finished, and we stop.",
         do=split("loop", "fingers_explain", "Is he done?", "Only tool_use keeps the loop going.", [3, 9, 10], cues=to((2.2, "fingers_shrug"), (4.0, "fingers_fold")))),
    beat("fingers", "If he did, I run it, hand him the result, and go round again.",
         do=split("loop", "fingers_fold", "Go round again", "Run the tools, send back the results.", [12, 13, 14], cues=to((1.2, "fingers_explain"), (2.8, "fingers_fold")))),
    beat("max", "A second tart! A candlestick! Count the chandeliers. Now count them again, with feeling!",
         do=scene("van", [F("fold", -60, cues=dash(0) + dash(1.5, False) + dash(3.0) + dash(4.7, False)), M("point", cues=to((2.2, "max_explain", "wag"), (4.3, "max_point"), (5.8, "max_explain"))), P("look")],
                  turns=[[0, 11], [1.0, 12], [2.0, 13], [3.0, 14], [4.4, 15]], sfx="steps")),
    beat("fingers", "Does he ever stop?", do=scene("van", [F("carry", cues=to((.9, "fingers_tired"))), M("smooth"), P("look")], turns=[[0, 16], [.7, 17]], zoom=0)),
    beat("penny", "Eighteen. Nineteen. Twenty. Stop.", hold=.6,
         do=scene("van", [F("tired"), M("point"), P("look", cues=[cue(2.1, "penny_stamp"), cue(2.85, "penny_type", type=False), cue(3.4, "penny_look")])], turns=[[0, 18], [1.0, 19], [1.9, 20]], cap=20, zoom=2, sfx="stamp", sfxAt=2.85)),
    beat("penny", "Twenty turns, then it throws an error. Without a cap, he goes on forever. So does the bill.",
         do=split("loop", "penny_type", "Always cap the turns", "Somebody has to say stop.", [1, 16], "tape", cues=to((2.4, "penny_look"), (4.7, "penny_type")))),
    beat("max", "I was one tart away from genius.", hold=.4, do=scene("van", [F("carry"), M("baffled", cues=to((.9, "max_explain"), (2.3, "max_smooth"))), P("type")], zoom=1)),

    # 2. Parallel calls and failed tools (lesson 5)
    beat("max", "Two things at once! The weather in Lisbon, and the weather in Porto.", chapter=C2,
         do=scene("van", [F("fold"), M("explain", cues=to((2.4, "max_smooth"), (3.4, "max_explain"))), P("type", cues=to((3.0, "penny_look")))], "Two things at once", "Parallel tool calls.", "whoosh", slam=1.5)),
    beat("fingers", "Why Porto?", do=scene("van", [F("fold", cues=to((.35, "fingers_shrug"))), M("smooth"), P("type")], zoom=0)),
    beat("max", "For the getaway. Obviously.", do=scene("van", [F("fold"), M("explain", cues=to((1.35, "max_smooth"))), P("look")], zoom=1)),
    beat("fingers", "Two requests in one reply. Neither needs the other, so I run them at the same time.",
         do=panels("street", [{"who": "fingers_radio", "name": "Lisbon", "note": "19°C, light wind", "cues": to((1.5, "fingers_explain"), (3.2, "fingers_radio"))},
                              {"who": "fingers_radio", "name": "Porto", "note": "16°C, showers", "art": "porto", "cues": to((1.5, "fingers_shrug"), (3.2, "fingers_radio"))}], sfx="rain")),
    beat("fingers", "Both results go back in one message, each with its own ID. Split them up, and he learns to stop asking for two at once.",
         do=split("parallel", "fingers_explain", "One message back", "Every request gets its own result.", [4, 5], "radio", cues=to((2.0, "fingers_fold"), (3.4, "fingers_shrug"), (5.3, "fingers_fold")))),
    beat("max", "And now, release the pigeon!", do=scene("van", [F("fold"), M("smooth", cues=to((.8, "max_point"))), P("type")], zoom=1)),
    beat("fingers", "We don't have a pigeon.", hold=.6, do=scene("van", [F("fold", cues=to((.45, "fingers_shrug"), (1.5, "fingers_fold"))), M("point"), P("look")], zoom=0)),
    beat("fingers", "He asked for a tool that doesn't exist. I don't crash, and I don't ignore him. I send back a result marked as an error. Unknown tool: pigeon.",
         do=split("runtool", "fingers_explain", "No such tool", "is_error: true, and say why.", [2, 3, 4], "stamp", cues=to((1.2, "fingers_shrug"), (2.5, "fingers_fold"), (4.5, "fingers_radio"), (7.4, "fingers_shrug")))),
    beat("fingers", "Same if a tool breaks. Catch it, and tell him what went wrong. He can work with that.",
         do=split("runtool", "fingers_fold", "A tool that breaks", "The model can only react to what it's told.", [6, 8, 9], cues=to((1.1, "fingers_radio"), (3.2, "fingers_explain")))),
    beat("max", "No pigeon. Very well. We shall use the telephone.", do=scene("van", [F("fold"), M("baffled", cues=to((.8, "max_smooth"), (1.8, "max_explain"))), P("type")], zoom=1)),
    beat("penny", "The error worked. He had a sensible idea.", hold=.4, do=scene("van", [F("fold"), M("smooth"), P("look", cues=to((1.1, "penny_type"), (2.1, "penny_look")))], zoom=2)),

    # 3. Structured outputs (lesson 6)
    beat("penny", "Meanwhile, the shop has an order. Somebody has to pay for the tarts.", chapter=C3,
         do=scene("van", [F("carry"), M("smooth"), P("type", cues=to((1.9, "penny_look")))], "Meanwhile, an order", "Turn an email into data.", "tape", slam=1.6)),
    beat("fingers", "Max, there's an email from Ana. I need her name, her email, the product, and how many.",
         do=split("order", "fingers_radio", "Just the data", "Four fields, for the order book.", [2], "radio", cues=to((2.3, "fingers_explain"), (4.7, "fingers_fold")))),
    beat("max", "Ah, Ana. A woman of taste. She writes to us, at midnight, of valves. Two of them. Tubeless, like the stars.",
         do=scene("van", [F("fold"), M("smooth", cues=to((2.7, "max_explain"), (5.6, "max_smooth"), (6.7, "max_explain"), (8.0, "max_smooth"))), P("look")], zoom=1)),
    beat("penny", "Which column is midnight?", hold=.6, do=scene("van", [F("fold"), M("smooth"), P("type", cues=[cue(0, type=False), cue(.35, "penny_look")])], zoom=2)),
    beat("fingers", "Asking nicely for JSON works most of the time. So I stop asking. Output config, JSON Schema. Now he can't answer in any other shape.",
         say="Asking nicely for Jason works most of the time. So I stop asking. Output config. Jason skeema. Now he can't answer in any other shape.",
         do=split("format", "fingers_shrug", "Hand him a form", "output_config.format shapes the whole reply.", [1, 2, 3], "whoosh",
                  cues=to((3.3, "fingers_fold"), (4.3, "fingers_explain")))
         + then(6.5, split("format", "fingers_explain", "Hand him a form", "Four required fields, and nothing extra.", [7, 8, 9, 10, 12, 13],
                           cues=to((1.0, "fingers_fold"))))),
    beat("max", "Name: Ana. Email: ana@example.com. Product: 60 mm tubeless valve. Quantity: 2.",
         say="Name: Ana. Email: ana at example dot com. Product: sixty millimeter tubeless valve. Quantity: two.",
         do=scene("van", [F("fold"), M("form"), P("look")], zoom=1, sfx="cut")),
    beat("penny", "Four fields. No midnight. Leave him like that.", hold=.3,
         do=diagram("van", "The order", "Every field, the right type, nothing extra.", [["name", "Ana", "string"], ["email", "ana@", "example.com"], ["product", "Valve", "60 mm tubeless"], ["quantity", "2", "integer"]])),
    beat("max", "I feel so tidy.", hold=.5, do=scene("van", [F("fold"), M("form", cues=to((1.7, "max_baffled"))), P("type")], zoom=1)),

    # 4. Strict tools, and what to check (lesson 6)
    beat("duarte", "Casino Grande, the dining room. What day, what time, and how many?", chapter=C4,
         do=scene("dining", [F("fold", 170), D("book", cues=to((1.9, "duarte_bow"), (2.7, "duarte_book")))], "Table for three", "A tool with a very strict form.", "sting", slam=1.7)),
    beat("max", "Soonish. Nineish. A party of some intimacy.", do=scene("dining", [F("radio", 170), D("book")], sfx="radio")),
    beat("duarte", "Some intimacy is not a number.", hold=.5, do=scene("dining", [F("radio", 170, cues=to((.9, "fingers_shrug"))), D("book", cues=to((.35, "duarte_refuse")))], zoom=1)),
    beat("fingers", "So tools get a form too. Strict: true. Now his input always fits: a date, one of three times, and a whole number of people.",
         do=split("strict", "fingers_explain", "strict: true", "The tool's input always matches its schema.", [4], "whoosh", art="dining", cues=to((1.5, "fingers_fold"), (2.9, "fingers_explain")))
         + then(4.7, split("strict", "fingers_explain", "strict: true", "The tool's input always matches its schema.", [8, 9, 10], art="dining",
                           cues=to((2.6, "fingers_fold"))))),
    beat("max", "Date: December twenty-first. Time: twenty-one hundred. Party size: three.",
         do=scene("van", [M("form", 250), P("look")], zoom=0, sfx="cut")),
    beat("duarte", "Table number nine is yours.", hold=.5, do=scene("dining", [F("radio", 170, cues=to((.9, "fingers_fold"))), D("book", cues=to((.6, "duarte_bow")))], sfx="bell", sfxAt=1.7)),
    beat("penny", "One warning. A form only counts if he finishes it.", do=scene("van", [F("fold"), M("smooth"), P("look", cues=to((.8, "penny_type"), (2.4, "penny_look")))], zoom=2)),
    beat("max", "Name: Ana. Email: ana at", say="Name: Ana. Email: ana at...", hold=.9,
         do=scene("van", [F("fold"), M("form"), P("look")], zoom=1) + [{"at": "end", "art": "van", "kind": "scene", "chars": [F("fold"), M("form"), P("look")], "zoom": 1, "freeze": "max", "sfx": "cut"}]),
    beat("penny", "Max tokens, again. Half a form. Do not file it.", hold=.3,
         do=scene("van", [F("fold"), M("form"), P("type", cues=[cue(0, type=False), cue(.4, "penny_look"), cue(2.8, "penny_stamp"), cue(3.75, "penny_type", type=False), cue(4.3, "penny_look")])],
                  freeze="max", zoom=2, sfx="stamp", sfxAt=3.75)),
    beat("fingers", "So check the stop reason before you parse. And check the numbers yourself. A whole number can still be minus two.",
         do=split("check", "fingers_explain", "Finished? Then parse.", "Only end_turn means complete JSON.", [1, 2], "whoosh", cues=to((1.4, "fingers_fold")))
         + then(2.5, split("check", "fingers_radio", "Then check the values", "The schema won't enforce a minimum.", [6],
                           cues=to((.6, "fingers_explain"), (3.4, "fingers_shrug"))))),
    beat("penny", "Then Ana would be sending valves to us.", hold=.4, do=scene("van", [F("fold"), M("smooth"), P("look")], zoom=2)),
    beat("fingers", "So. Loop until he's done, with a cap. Send back every result, even the bad ones. And when you need data, hand him a form.",
         do=panels("van", [{"who": "max_point", "name": "Loop", "note": "with a turn limit", "cues": to((1.5, "max_smooth"))},
                           {"who": "fingers_carry", "name": "Report back", "note": "errors too", "art": "street", "cues": to((4.0, "fingers_shrug"))},
                           {"who": "max_form", "name": "Fill the form", "note": "then check it"}])),
    beat("max", "Everything is ready. If only we had a pigeon.", do=scene("van", [M("explain", cues=to((1.4, "max_baffled"))), P("type")], zoom=0)),
    beat("fingers", "I wrote a handler.", hold=.9, do=scene("van", [M("baffled"), P("look"), F("pigeon")], sfx="coo", sfxAt=1.2)),
    beat("fingers", "Next time: ten thousand blueprints, and one very small van window. The lessons are at dunderquest dot com slash learn slash A I.",
         do=act("outro", "van", chars=[F("pigeon", 88), M("smooth", 448, cues=to((9.6, "max_explain"), (10.5, "max_smooth"), (11.3, "max_baffled")))], heading="The Blueprint Room", detail="Embeddings and RAG: finding the page that matters.", sfx="sting")),
    beat("max", "A table for three! Marvellous. Who are the other two?"),
]

chapters = [{"at": "0:00", "title": C1}, {"at": "1:00", "title": C2}, {"at": "2:00", "title": C3}, {"at": "3:00", "title": C4}]
old = json.loads(OUT.read_text()) if OUT.exists() else {}
for c, o in zip(chapters, old.get("chapters", [])): c["at"] = o["at"]

summary = ("How an AI agent works: call the model, run the tools it asks for, send the results back, repeat. With parallel tool calls, "
           "failed tools, a turn limit, and structured outputs that always match your JSON Schema.")
desc_chapters = "\n".join(f"{c['at']} {c['title']}" for c in chapters)
SPRITES = [f"{w}_{p}" for w, ps in {"max": ("smooth", "point", "form"), "fingers": ("fold", "radio", "carry")}.items() for p in ps]
SFX = {"sting": -11, "whoosh": -17, "tape": -9, "stamp": -10, "radio": -18, "bell": -13, "cut": -11, "door": -17,
       "coo": -13, "steps": -20, "rain": -18}
TITLE = "The AI Agent Loop Explained: Parallel Tools, Errors, Turn Limits, Structured Outputs"
video = {
    "episode": 2,
    "series": "Token's Eleven",
    "title": TITLE,
    "summary": summary,
    "level": "intermediate",
    "duration": old.get("duration", "4 min"),
    "durationIso": old.get("durationIso", "PT4M0S"),
    "thumbnail": f"videos/{SLUG}.png",
    "thumbnailAlt": "Pixel art: Max, a silver-haired mastermind in a velvet suit, points from his armchair in a van full of dials, while Fingers, in a tangerine jumpsuit, stands with her arms full of custard tarts, an umbrella and a candlestick.",
    "thumb": ["THE AGENT", "LOOP", "tools · errors · JSON output"],
    "thumbArt": "van",
    "thumbCast": [["max_point", 396], ["fingers_carry", 470]],
    "url": "dunderquest.com/learn/ai",
    "fps": 30,
    "tempo": 1.07,
    "lipsync": True,
    "rig": RIG,
    "art": {**{k: f"content/videos/ai/ai-first-tool-call/art/{k}.png" for k in ("street", "van")},
            **{k: f"content/videos/ai/{SLUG}/art/{k}.png" for k in ("dining", "porto")},
            **{k: f"content/videos/ai/art/{k}.png" for k in SPRITES},
            **{f"act/{k}": f"content/videos/ai/art/act/{k}.png" for k in LAYERS}},
    "music": {"file": "content/videos/ai/music_caper.ogg", "gain_db": -9, "duck": True},
    "sfxFiles": {k: f"content/videos/ai/sfx/{k}.ogg" for k in SFX},
    "sfxGain": SFX,
    "cast": {
        "max": {"name": "Max Tokens", "voice": "ktrGUw7rURIQyMrQZqCu"},
        "fingers": {"name": "Fingers", "voice": "a1OczCXSqtrzJryFHE6V"},
        "penny": {"name": "Penny Ledger", "voice": "jVMsZEw3hfmEAe9OUUtS"},
        "duarte": {"name": "Senhor Duarte", "voice": "uKrIE6rRnTbWQegQc2T4"},
    },
    "chapters": chapters,
    "youtube": {
        "title": TITLE,
        "description": (
            f"{summary}\n\n"
            "Token's Eleven • AI engineering course, episode 2 of 5. A parody of Ocean's Eleven in which the mastermind is an AI "
            "model: Max plans everything and can't leave the van, Fingers is your code and runs his errands, and Penny says when to "
            "stop. The snippets on screen come from our checked lesson cards; they follow the Claude "
            "Messages API. Not affiliated with or endorsed by the makers of Ocean's Eleven.\n\n"
            f"Chapters\n{desc_chapters}\n\n"
            "Read the lessons and take the quick checks for free at https://dunderquest.com/learn/ai/\n\n"
            "Like and subscribe for more Dunder Quest coding lessons! #AI #AIAgents #LLM"
        ),
        "tags": ["ai agent loop", "how ai agents work", "build an ai agent", "parallel tool calls", "tool calling", "structured outputs",
                 "json schema", "strict tool use", "llm agents", "claude api", "ai engineering", "agent tutorial", "Dunder Quest"],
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
