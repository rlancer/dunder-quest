#!/usr/bin/env python3
"""Writes content/videos/hosting/hosting-functions-and-data/video.json (Hosting Nightmares, episode 3: Stems, a
florist; lessons 6 and 7): the script, the shots and the YouTube form. A copy of episode2.py (episode1.py explains
the shots). It keeps chapter times, duration and the YouTube ID already in video.json, so after
`render.ts --stills` prints the real chapter times, put them in video.json and run this again.

Barry got his code from Darlene (episode 2), who got it from Theo (episode 1), which is why the lesson cards on
screen still say Crumb."""
import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
SLUG = "hosting-functions-and-data"
OUT = REPO / "content/videos/hosting" / SLUG / "video.json"
lessons = json.loads((REPO / "content/lessons/hosting.json").read_text())
cards = {c["id"]: c for l in lessons["lessons"] for c in l["cards"]}

def snip(card, title, lines=None):
    c = cards[card]
    code = c["code"] if lines is None else c["code"][lines[0] - 1 : lines[1]]
    return {"card": card, "lang": c["lang"], "title": title, "code": code}

snippets = {
    "wait": snip("wall-clock-vs-cpu", "3 million requests, 4 s waiting on the model", (20, 22)),
    "front": snip("front-page-month", "Ten times the traffic"),
    "disk": snip("container-disk-resets", "A deploy is a new disk"),
    "volume": snip("volume-keeps-it", "A volume outlives the container"),
}

# Where the cast stand, in background pixels (the background is 528 wide; the camera shows 480 of it).
def V(pose, x=150, **k): return {"who": f"vera_{pose}", "x": x, **k}
def B(pose, x=370, **k): return {"who": f"barry_{pose}", "x": x, **k}
def M(pose, x=462, **k): return {"who": f"meter_{pose}", "x": x, "lift": k.pop("lift", 16), **k}

def act(kind, art, **k):
    a = {"at": 0, "art": art, "kind": kind}
    a.update({key: v for key, v in k.items() if v is not None})
    return [a]
def scene(art, chars, heading=None, detail=None, sfx=None, zoom=None, shake=None):
    return act("scene", art, chars=chars, heading=heading, detail=detail, sfx=sfx, zoom=zoom, shake=shake)
def confess(who, heading, detail, sfx="whoosh"):
    return act("confess", "confess", chars=[{"who": who, "x": 264, "scale": 1.25, "lift": 0}], heading=heading, detail=detail, sfx=sfx)
def split(snippet, who, heading, detail, focus, sfx=None, art="office"):
    return act("split", art, snippet=snippet, chars=[{"who": who}], heading=heading, detail=detail, focus=focus, sfx=sfx)
def diagram(art, heading, detail, columns, chars=(), sfx="slam"):
    return act("diagram", art, chars=list(chars), heading=heading, detail=detail, columns=columns, sfx=sfx)

def beat(who, text, do=None, say=None, chapter=None, shout=False):
    b = {"who": who, "text": text}
    spoken = say or text
    if shout: spoken = "[shouting] " + spoken
    if spoken != text: b["say"] = spoken
    if chapter: b["chapter"] = chapter
    if do: b["do"] = do
    return b

C1, C2, C3, C4 = "Paying a function to wait", "Functions forget", "A deploy is a new disk", "Free databases, with catches"
OFFICE = [V("fold"), B("nervous")]

beats = [
    # 1. Paying a function to wait (lesson 6)
    beat("barry", "G'day. I'm Barry, I run Stems, the florist. Darlene from the dog salon gave me Vera's number. And Theo's code. Third-hand.",
         chapter=C1, do=confess("barry_nervous", "Barry", "Florist. Runs Stems. Code via a dog salon, via a bakery.")),
    beat("vera", "THIRD-HAND bakery code? Is every shop on this street running Crumb? Inside! Before the tulips hear this!", shout=True,
         do=scene("street", [V("point", 140), B("panic", 380)], "Stems is wilting", "A florist's order app, and a bill that grows while it waits.", "slam")),
    beat("barry", "The app's brilliant! You upload a photo of your bouquet and an AI writes a little poem about it. But the bill keeps going up, and nobody's buying more flowers!",
         do=scene("office", [V("fold"), B("panic")], sfx="whoosh")),
    beat("vera", "And where does the poem function RUN?", shout=True, do=scene("office", OFFICE, zoom=0)),
    beat("barry", "AWS Lambda. The AI said it's serverless, so there's no server to pay for.",
         say="A W S Lambda. The AI said it's serverless, so there's no server to pay for.",
         do=scene("office", [V("fold"), B("cheer")], zoom=1, sfx="blip")),
    beat("vera", "Serverless means no server to MANAGE, not nothing to PAY! Lambda bills memory for every second your function runs. Yours sits there four seconds waiting on the AI model. You are paying it to WAIT!",
         shout=True, do=split("wait", "vera_point", "Lambda bills the waiting", "Memory × every second it runs, waiting included.", [1, 2], "type")),
    beat("meter", "Reading. Three million poems a month. Four seconds of waiting each. Lambda: see card. Workers: $5. One of these numbers is larger.",
         say="Reading. Three million poems a month. Four seconds of waiting each. Lambda: see card. Workers: five dollars. One of these numbers is larger.",
         do=split("wait", "meter_calm", "Same app, two bills", "USD a month, checked 17 December 2026.", [2, 3], "till")),
    beat("vera", "Cloudflare Workers bill CPU milliseconds, and waiting on fetch ISN'T CPU time! Five milliseconds of real work a poem, and the $5 plan covers the LOT!",
         say="Cloudflare Workers bill CPU milliseconds, and waiting on fetch ISN'T CPU time! Five milliseconds of real work a poem, and the five dollar plan covers the LOT!", shout=True,
         do=split("wait", "vera_explain", "Workers bill CPU, not waiting", "Waiting on another API is free.", [3])),
    beat("barry", "So I've been paying a function to stand around. Like my nephew on Saturdays.",
         do=confess("barry_nervous", "Barry", "Paid a function to stand around.", "sad")),
    beat("vera", "And if Stems makes the front page? TEN times the traffic, and Lambda's bill gets about ten times bigger. On Workers, the plan soaks up most of it!", shout=True,
         do=split("front", "vera_point", "A front-page month", "Every request's waiting is billed on Lambda.", [2, 3], "whoosh")),
    beat("meter", "Reading. Valentine's Day. Moderate alarm.",
         do=scene("office", [V("fold", 120), B("panic", 300), M("alarm", 440)], shake=True, sfx="alarm")),

    # 2. Functions forget (lesson 6)
    beat("vera", "Now. Where does the poem function save the ORDERS?", chapter=C2, shout=True,
         do=scene("office", [V("point"), B("nervous")], "Functions forget", "So where do the orders go?", "slam")),
    beat("barry", "In a file. In slash tmp. The AI said tmp is short for temporary, which sounded fine at the time.",
         say="In a file. In slash temp. The AI said temp is short for temporary, which sounded fine at the time.",
         do=confess("barry_nervous", "Barry", "Kept the orders in /tmp.")),
    beat("vera", "TEMPORARY! A function starts for a request and may be GONE after it, and its disk goes WITH it! Lambda, not reliably. Vercel, not reliably. Workers don't even HAVE a disk!",
         shout=True, do=diagram("office", "Files kept between requests", "Instances come and go, and so does their disk.",
                                [["AWS Lambda", "Not reliably", "Anything it writes can go"],
                                 ["Vercel Functions", "Not reliably", "The same"],
                                 ["Cloudflare Workers", "No disk", "Nothing to write to"]], [V("point", 100)], "scratch")),
    beat("barry", "So the orders...", do=scene("office", [V("fold"), B("panic")], zoom=1, sfx="sad")),
    beat("meter", "Reading. Orders: evaporated. Roses: unclaimed.",
         do=scene("office", [V("fold", 120), B("panic", 300), M("calm", 440)], zoom=2, sfx="blip")),
    beat("vera", "And functions STOP! Lambda after fifteen minutes. Vercel Hobby after three hundred seconds. Workers after thirty seconds of CPU by default. Long jobs go in a QUEUE, or on a server!",
         shout=True, do=diagram("office", "And they stop", "Long jobs go in a queue, or on a server.",
                                [["AWS Lambda", "15 min", "The longest run"],
                                 ["Vercel Functions", "300 s", "On Hobby; 800 s on Pro"],
                                 ["Cloudflare Workers", "30 s CPU", "By default; 5 min at most"]], [V("explain", 100)])),
    beat("barry", "Fair enough. My longest job is de-thorning roses, and I do that by hand.",
         do=scene("office", [V("fold"), B("cheer")], zoom=1, sfx="blip")),

    # 3. A deploy is a new disk (lesson 7)
    beat("vera", "So you moved the orders somewhere SAFE. Right?", chapter=C3, shout=True,
         do=scene("street", [V("point", 140), B("nervous", 380)], "A deploy is a new disk", "So he moved the orders. Where to?", "slam")),
    beat("barry", "Yep! Into an SQLite file, right next to the code, on Render. Then I deployed a new font, and every order vanished.",
         say="Yep! Into an S Q Lite file, right next to the code, on Render. Then I deployed a new font, and every order vanished.",
         do=scene("street", [V("fold", 140), B("panic", 380)], zoom=1, sfx="scratch")),
    beat("vera", "Watch. This container writes order one to a file, next to the code. And there it is. Order one!", shout=True,
         do=split("disk", "vera_point", "Write an order in one container", "A file next to the code.", [1, 2], "type")),
    beat("vera", "Now a NEW container, from the same image. No such file! Every deploy starts FRESH from your image, and your SQLite file goes out with the old container!",
         say="Now a NEW container, from the same image. No such file! Every deploy starts FRESH from your image, and your S Q Lite file goes out with the old container!", shout=True,
         do=split("disk", "vera_explain", "The next container starts from the image", "And the image never had the orders.", [5, 6], "scratch")),
    beat("barry", "I lost forty wedding orders. For a FONT.", do=confess("barry_panic", "Barry", "Lost forty wedding orders to a font.", "sad")),
    beat("vera", "A volume is a disk that SURVIVES deploys! Fly.io and Railway charge $0.15 per GB a month, Render $0.25. Cheap!",
         say="A volume is a disk that SURVIVES deploys! Fly dot I O and Railway charge fifteen cents a gig a month, Render twenty-five cents. Cheap!", shout=True,
         do=split("volume", "vera_point", "A volume outlives the container", "Fly.io and Railway volumes, Render disks.", [2, 3], "whoosh")),
    beat("vera", "But it's bolted to ONE machine. Want two copies of your app side by side? Then the orders go in a DATABASE they can both reach!", shout=True,
         do=scene("office", [V("explain"), B("nervous")], "One volume, one machine", "Two copies of the app need a database.", "slam")),

    # 4. Free databases, with catches (lesson 7)
    beat("barry", "A database! The AI found me a free one!", chapter=C4,
         do=scene("shop", [V("fold", 130), B("cheer", 370)], "Free databases, with catches", "Read the catch before customers arrive.", "slam")),
    beat("vera", "Which one? Because EVERY free database has a catch! Render's free Postgres EXPIRES thirty days after you make it, and it's DELETED fourteen days later unless you upgrade!",
         say="Which one? Because EVERY free database has a catch! Render's free Postgres EXPIRES thirty days after you make it, and it's DELETED fourteen days later unless you upgrade!", shout=True,
         do=diagram("shop", "Every free database has a catch", "Fine for a demo. Read the catch before real orders.",
                    [["Render Postgres", "30 days", "Then deleted 14 days later"],
                     ["Supabase", "1 week", "Without activity, then paused"],
                     ["Neon", "5 min", "Idle, then it scales to zero"]], [V("point", 100)], "scratch")),
    beat("vera", "Supabase pauses a free project after a week without activity. Neon scales to zero after five idle minutes, and wakes up on the next query.",
         do=scene("shop", [V("explain", 130), B("nervous", 370)], zoom=0)),
    beat("meter", "Reading. The cheapest paid plans, a month. Heroku Postgres, $5. Render Postgres, $6. Supabase Pro, $25.",
         say="Reading. The cheapest paid plans, a month. Heroku Postgres, five dollars. Render Postgres, six dollars. Supabase Pro, twenty-five dollars.",
         do=diagram("shop", "The cheapest paid plans", "USD a month, checked 17 December 2026.",
                    [["Heroku Postgres", "$5", "Essential-0"], ["Render Postgres", "$6", "The paid plan"],
                     ["Supabase", "$25", "Pro"]], [M("calm")], "till")),
    beat("barry", "So free is fine for a demo, and real orders get a real database.",
         do=scene("shop", [V("fold", 130), B("nervous", 370)], zoom=1)),
    beat("vera", "EXACTLY! Read the catch BEFORE the customers arrive!", shout=True,
         do=scene("shop", [V("point", 130), B("cheer", 370)], zoom=0, sfx="blip")),
    beat("barry", "We're back! The poems are cheap, the orders stay put, and nobody's paying a function to stand around!",
         do=scene("shop", [V("fold", 120), B("cheer", 360)], "Stems reopens", "Poems on Workers, orders in a database.", "cheer")),
    beat("meter", "Reading. Waiting: free. Orders: kept. I am at peace.",
         do=scene("shop", [V("fold", 120), B("cheer", 360), M("zen", 470)], zoom=2, sfx="blip")),
    beat("vera", "Next, the big clouds, and how to read a pricing page without crying.",
         do=scene("shop", [V("explain", 130), B("nervous", 360)])),
    beat("barry", "She shouted at my server, my database and a tulip. Stems is open.", do=confess("barry_cheer", "Barry", "Still open. The tulips are fine.")),
    beat("vera", "Don't thank me. And somebody tell Theo to STOP SHARING HIS CODE! The lessons are at dunderquest dot com slash learn slash hosting.", shout=True,
         do=act("outro", "shop", chars=[V("point", 130), B("cheer", 400)], heading="Next: the big clouds", detail="Like & subscribe for episode four.", sfx="sting")),
]

chapters = [{"at": "0:00", "title": C1}, {"at": "1:00", "title": C2}, {"at": "2:00", "title": C3}, {"at": "3:00", "title": C4}]
old = json.loads(OUT.read_text()) if OUT.exists() else {}
for c, o in zip(chapters, old.get("chapters", [])): c["at"] = o["at"]

summary = ("Serverless functions and where your data lives: why AWS Lambda bills the seconds your code waits on an AI model "
           "and Cloudflare Workers don't, why files vanish from functions and containers, and the catch in every free database.")
desc_chapters = "\n".join(f"{c['at']} {c['title']}" for c in chapters)
SPRITES = ["vera_fold", "vera_point", "vera_explain", "barry_nervous", "barry_panic", "barry_cheer", "meter_calm", "meter_alarm", "meter_zen"]
SFX = {"sting": -11, "whoosh": -15, "slam": -13, "scratch": -13, "alarm": -17, "till": -13, "sad": -11, "cheer": -14, "blip": -15, "type": -17}
TITLE = "Serverless Functions and Where Your Data Lives: Lambda vs Cloudflare Workers, Lost Files and Free Databases"
video = {
    "episode": 3,
    "series": "Hosting Nightmares",
    "title": TITLE,
    "summary": summary,
    "level": "intermediate",
    "duration": old.get("duration", "4 min"),
    "durationIso": old.get("durationIso", "PT4M0S"),
    "thumbnail": f"videos/{SLUG}.png",
    "thumbnailAlt": "Pixel art: Vera, a hosting consultant with a tool bag, points furiously outside a florist while Barry the florist clutches his bald head.",
    "thumb": ["PAYING TO WAIT", "& LOST ORDERS", "Lambda vs Workers · free databases"],
    "thumbArt": "street",
    "thumbCast": [["vera_point", 344], ["barry_panic", 452]],
    "url": "dunderquest.com/learn/hosting",
    "fps": 30,
    "tempo": 1.07,
    "art": {**{k: f"content/videos/hosting/{SLUG}/art/{k}.png" for k in ("street", "office", "shop", "confess")},
            **{k: f"content/videos/hosting/art/{k}.png" for k in SPRITES}},
    "music": {"file": "content/videos/hosting/music_nightmares.ogg", "gain_db": -8, "duck": True},
    "sfxFiles": {k: f"content/videos/hosting/sfx/{k}.ogg" for k in SFX},
    "sfxGain": SFX,
    "cast": {
        "vera": {"name": "Vera", "voice": "RU8huomG1ebFQW6nNko3"},
        "barry": {"name": "Barry", "voice": "xdiwAy0qLEm1dbmYpthk"},
        "meter": {"name": "The Meter", "voice": "xZOJqW4KGiIUDbmeUtiQ"},
    },
    "chapters": chapters,
    "youtube": {
        "title": TITLE,
        "description": (
            f"{summary}\n\n"
            "Hosting Nightmares • Hosting and deployment course, episode 3 of 5. Vera, a hosting consultant who has opinions about "
            "everything, rescues Stems, a florist whose AI bouquet poems run up a bill while they wait and whose orders vanish on "
            "every deploy. Every snippet on screen is a lesson card checked against the real tool (Docker, and the bill arithmetic "
            "run against each provider's prices), and every price is checked against the provider's own pricing page, dated "
            "17 December 2026.\n\n"
            f"Chapters\n{desc_chapters}\n\n"
            "Read the lessons and take the quick checks for free at https://dunderquest.com/learn/hosting/\n\n"
            "Like and subscribe for more Dunder Quest coding lessons! #Serverless #WebHosting #Databases"
        ),
        "tags": ["serverless explained", "aws lambda pricing", "cloudflare workers", "lambda vs workers", "serverless functions",
                 "where to store data", "docker volume", "sqlite on render", "free postgres", "supabase free tier",
                 "neon database", "web hosting for beginners", "Dunder Quest"],
        "playlists": ["Hosting and Deployment", "Lessons"],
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
