#!/usr/bin/env python3
"""Writes content/videos/hosting/hosting-big-clouds-and-pricing/video.json (Hosting Nightmares, episode 4: Flashbulb,
a wedding photographer's studio; lessons 8 and 9): the script, the shots and the YouTube form. A copy of episode3.py
(episode1.py explains the shots). It keeps chapter times, duration and the YouTube ID already in video.json, so after
`render.ts --stills` prints the real chapter times, put them in video.json and run this again.

Juno got her code from Barry (episode 3), and it started at Theo's bakery (episode 1), which is why the lesson
cards on screen still say Crumb."""
import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
SLUG = "hosting-big-clouds-and-pricing"
OUT = REPO / "content/videos/hosting" / SLUG / "video.json"
lessons = json.loads((REPO / "content/lessons/hosting.json").read_text())
cards = {c["id"]: c for l in lessons["lessons"] for c in l["cards"]}

def snip(card, title, lines=None):
    c = cards[card]
    code = c["code"] if lines is None else c["code"][lines[0] - 1 : lines[1]]
    return {"card": card, "lang": c["lang"], "title": title, "code": code}

snippets = {
    "scale": snip("scale-to-zero-bill", "Busy 8 hours a day, or not at all", (14, 17)),
    "busy": snip("busy-cpu-month", "One CPU busy all month", (14, 16)),
    "egress": snip("egress-bill", "Data sent to the internet", (2, 8)),
    "photos": snip("egress-bill", "500 GB of photos in a month", (17, 17)),
}

# Where the cast stand, in background pixels (the background is 528 wide; the camera shows 480 of it).
def V(pose, x=150, **k): return {"who": f"vera_{pose}", "x": x, **k}
def J(pose, x=370, **k): return {"who": f"juno_{pose}", "x": x, **k}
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

C1, C2, C3, C4 = "A big cloud for one", "No traffic, no bill", "Reading a pricing page", "The egress line"
OFFICE = [V("fold"), J("nervous")]

beats = [
    # 1. A big cloud for one (lesson 8)
    beat("juno", "I'm Juno. I photograph weddings, at Flashbulb. Barry the florist does the flowers. He gave me Vera's number. He said she'd shout.",
         chapter=C1, do=confess("juno_nervous", "Juno", "Wedding photographer. Runs Flashbulb. Has heard about the shouting.")),
    beat("vera", "A wedding photographer! Let me guess. The AI told you to use a BIG cloud. For a studio of ONE!", shout=True,
         do=scene("street", [V("point", 140), J("panic", 380)], "Flashbulb is overexposed", "One photographer, one gallery app, one enormous cloud.", "slam")),
    beat("juno", "It said enterprise-grade. I'm one person with a camera. But I did like the word.",
         do=scene("office", OFFICE, zoom=1)),
    beat("vera", "AWS, Google Cloud and Azure can host ANYTHING. That's the problem! For a small app, a HANDFUL of their services matter. Here's AWS's!",
         say="A W S, Google Cloud and Azure can host ANYTHING. That's the problem! For a small app, a HANDFUL of their services matter. Here's A W S's!", shout=True,
         do=diagram("office", "Where a small app goes on AWS", "A handful of services, not hundreds.",
                    [["Static site", "S3", "And CloudFront, or Amplify"], ["One small server", "Lightsail", "A fixed price a month"],
                     ["Functions", "Lambda", "1 million requests free a month"], ["Containers", "ECS", "Express Mode"]], [V("point", 100)])),
    beat("juno", "I tried App Runner. It wouldn't let me in. Like a wedding I wasn't booked for.",
         do=scene("office", [V("fold"), J("panic")], zoom=1, sfx="sad")),
    beat("vera", "App Runner stopped taking new customers on the thirtieth of April, 2026! For containers, AWS points you at ECS Express Mode now!",
         say="App Runner stopped taking new customers on the thirtieth of April, twenty twenty-six! For containers, A W S points you at E C S Express Mode now!", shout=True,
         do=scene("office", [V("point"), J("panic")], "App Runner is closed", "No new customers since 30 April 2026.", "scratch")),
    beat("vera", "Want a fixed-price box, like Heroku? That's Lightsail. $5 a month for half a gig of memory, two vCPUs and a terabyte of transfer.",
         say="Want a fixed-price box, like Heroku? That's Lightsail. Five dollars a month for half a gig of memory, two V C P Us and a terabyte of transfer.",
         do=scene("office", [V("explain"), J("nervous")], "Lightsail: $5 a month", "0.5 GB of memory, 2 vCPUs, 1 TB of transfer.", "till")),
    beat("meter", "Reading. A new free-plan account: $100 of credits, up to $200. It closes after six months, unless you upgrade.",
         say="Reading. A new free-plan account: a hundred dollars of credits, up to two hundred. It closes after six months, unless you upgrade.",
         do=scene("office", OFFICE + [M("calm")], zoom=2, sfx="till")),
    beat("juno", "So the free cloud is a free trial with a ticking clock. Romantic.",
         do=confess("juno_nervous", "Juno", "Free cloud. Ticking clock.", "sad")),

    # 2. No traffic, no bill (lesson 8)
    beat("vera", "So what's running your gallery app right NOW?", chapter=C2, shout=True,
         do=scene("office", [V("point"), J("nervous")], "No traffic, no bill", "What runs at three in the morning?", "slam")),
    beat("juno", "A server. All night. Nobody books a wedding photographer at three in the morning. Except one man, once. It went badly.",
         do=scene("office", [V("fold"), J("nervous")], zoom=1)),
    beat("vera", "Google Cloud Run and Azure Container Apps run your Dockerfile, and with request-based billing they charge ONLY while an instance is handling requests!", shout=True,
         do=split("scale", "vera_point", "Billed only while it's busy", "Cloud Run and Container Apps, request-based.", [1], "whoosh")),
    beat("vera", "Busy eight hours a day, for a month, with three million requests? The two cost almost EXACTLY the same!", shout=True,
         do=split("scale", "vera_explain", "Two clouds, almost one price", "The same price per vCPU-second.", [2, 3])),
    beat("meter", "Reading. No requests. No bill. Zero.", do=split("scale", "meter_zen", "No traffic, no bill", "A quiet night costs nothing.", [4], "blip")),
    beat("juno", "A bill that sleeps when I sleep. Finally, something in this business with boundaries.",
         do=scene("office", [V("fold"), J("cheer")], zoom=1, sfx="blip")),
    beat("vera", "And one instance serves MANY requests at once, so an app that waits on an AI model SHARES the waiting!", shout=True,
         do=scene("office", [V("explain"), J("nervous")], "One instance, many requests", "They share the waiting.", "slam")),

    # 3. Reading a pricing page (lesson 9)
    beat("juno", "Then I opened a pricing page. It's in a language I don't speak.", chapter=C3,
         do=confess("juno_panic", "Juno", "Opened a pricing page. Closed it again.")),
    beat("vera", "SIX units, and that's all of them! Requests: one call to your app. CPU milliseconds: the time the processor actually WORKS!",
         say="SIX units, and that's all of them! Requests: one call to your app. C P U milliseconds: the time the processor actually WORKS!", shout=True,
         do=diagram("office", "The units hosts bill in", "Every pricing page uses these.",
                    [["Request", "One call", "$0.30 a million on Workers"], ["CPU-millisecond", "Real work", "$0.02 a million on Workers"]],
                    [V("point", 100)], "type")),
    beat("vera", "GB-seconds: memory held, times seconds running, WAITING INCLUDED! vCPU-seconds: a CPU set aside for you, times seconds!",
         say="G B seconds: memory held, times seconds running, WAITING INCLUDED! V C P U seconds: a C P U set aside for you, times seconds!", shout=True,
         do=diagram("office", "Seconds running, not seconds working", "GB-seconds bill the waiting.",
                    [["GB-second", "Memory × time", "Waiting included, on Lambda"], ["vCPU-second", "CPU × time", "$0.000024 on Cloud Run"]],
                    [V("explain", 100)], "whoosh")),
    beat("vera", "Egress: gigabytes sent to your visitors. And the instance-month: a box that's always on, like Render's $7 one.",
         say="Egress: gigabytes sent to your visitors. And the instance-month: a box that's always on, like Render's seven dollar one.",
         do=diagram("office", "Egress and the instance-month", "One grows with bytes; one doesn't grow, until the box is too small.",
                    [["Egress", "GB sent out", "$0.09 a GB after 100 GB, on AWS"], ["Instance-month", "Always on", "$7 on Render"]],
                    [V("point", 100)], "whoosh")),
    beat("meter", "Reading. One CPU, busy all month. Railway: least. Workers: more. Cloud Run: most. No waiting was involved.",
         do=split("busy", "meter_calm", "One CPU busy all month", "USD, checked 17 December 2026.", [1, 2, 3], "till")),
    beat("vera", "Second for second of REAL work, Workers aren't the cheapest! They win when requests mostly WAIT. Burn CPU all day, and it turns right AROUND!", shout=True,
         do=split("busy", "vera_explain", "Workers win at waiting", "A CPU-heavy job turns it around.", [1])),
    beat("juno", "So the cheapest host depends on what my app actually does all day.",
         do=scene("office", [V("fold"), J("nervous")], zoom=1)),
    beat("vera", "FINALLY! Somebody who LISTENS!", shout=True, do=scene("office", [V("point"), J("cheer")], zoom=0, shake=True, sfx="cheer")),

    # 4. The egress line (lesson 9)
    beat("vera", "Now. How big is ONE wedding gallery?", chapter=C4, shout=True,
         do=scene("street", [V("point", 140), J("nervous", 380)], "The egress line", "Where a photo-heavy app gets its surprise.", "slam")),
    beat("juno", "Eight hundred photos, full size. And every guest downloads all of them. Even the uncle who wasn't invited.",
         do=scene("street", [V("fold", 140), J("nervous", 380)], zoom=1)),
    beat("vera", "That's EGRESS! Every gigabyte you send out! AWS gives you a hundred gigs a month free, then charges $0.09 a GB!",
         say="That's EGRESS! Every gigabyte you send out! A W S gives you a hundred gigs a month free, then charges nine cents a gig!", shout=True,
         do=split("egress", "vera_point", "What a GB sent out costs", "USD, checked 17 December 2026.", [3], "type", art="shop")),
    beat("meter", "Reading. Five hundred gigabytes of photos. Cloudflare: $0. Render: the largest number on this card. Alarm.",
         say="Reading. Five hundred gigabytes of photos. Cloudflare: zero dollars. Render: the largest number on this card. Alarm.",
         do=split("photos", "meter_alarm", "500 GB of photos in a month", "The same month, five hosts.", [1], "alarm", art="shop")),
    beat("vera", "Cloudflare doesn't charge for egress AT ALL! Nor does its R2 storage. For a studio that sends photos all day, that is the WHOLE GAME!",
         say="Cloudflare doesn't charge for egress AT ALL! Nor does its R 2 storage. For a studio that sends photos all day, that is the WHOLE GAME!", shout=True,
         do=split("egress", "vera_explain", "No egress charges at all", "Cloudflare, and its R2 storage.", [2], "whoosh", art="shop")),
    beat("juno", "The galleries load, the server sleeps when I do, and the photos cost nothing to send. I'm almost smiling.",
         do=scene("shop", [V("fold", 120), J("cheer", 360)], "Flashbulb reopens", "A container that sleeps, photos with no egress bill.", "cheer")),
    beat("meter", "Reading. Idle: free. Egress: free. I am at peace.",
         do=scene("shop", [V("fold", 120), J("cheer", 360), M("zen", 470)], zoom=2, sfx="blip")),
    beat("vera", "Next time: Cloudflare's own catches, surprise bills, and launch day. The finale!",
         do=scene("shop", [V("explain", 130), J("nervous", 360)])),
    beat("juno", "Barry said she'd shout. He undersold it. Flashbulb is open.", do=confess("juno_cheer", "Juno", "Still open. Ears ringing.")),
    beat("vera", "Don't thank me. And set a SPEND LIMIT on something! The lessons are at dunderquest dot com slash learn slash hosting.", shout=True,
         do=act("outro", "shop", chars=[V("point", 130), J("cheer", 400)], heading="Next: the finale", detail="Like & subscribe for episode five.", sfx="sting")),
]

chapters = [{"at": "0:00", "title": C1}, {"at": "1:00", "title": C2}, {"at": "2:00", "title": C3}, {"at": "3:00", "title": C4}]
old = json.loads(OUT.read_text()) if OUT.exists() else {}
for c, o in zip(chapters, old.get("chapters", [])): c["at"] = o["at"]

summary = ("AWS, Google Cloud and Azure for a small app, and how to read any pricing page: Lightsail, containers that scale "
           "to zero on Cloud Run and Container Apps, the units hosts bill in, and the egress line that surprises photo-heavy apps.")
desc_chapters = "\n".join(f"{c['at']} {c['title']}" for c in chapters)
SPRITES = ["vera_fold", "vera_point", "vera_explain", "juno_nervous", "juno_panic", "juno_cheer", "meter_calm", "meter_alarm", "meter_zen"]
SFX = {"sting": -11, "whoosh": -15, "slam": -13, "scratch": -13, "alarm": -17, "till": -13, "sad": -11, "cheer": -14, "blip": -15, "type": -17}
TITLE = "AWS, Google Cloud and Azure for Small Apps: Scale to Zero, Billing Units and the Egress Bill"
video = {
    "episode": 4,
    "series": "Hosting Nightmares",
    "title": TITLE,
    "summary": summary,
    "level": "intermediate",
    "duration": old.get("duration", "4 min"),
    "durationIso": old.get("durationIso", "PT4M0S"),
    "thumbnail": f"videos/{SLUG}.png",
    "thumbnailAlt": "Pixel art: Vera, a hosting consultant with a tool bag, points furiously outside a photography studio while Juno the photographer clutches her cheeks.",
    "thumb": ["THE BIG CLOUDS", "& EGRESS FEES", "Cloud Run · Lightsail · $0.09 a GB"],
    "thumbArt": "street",
    "thumbCast": [["vera_point", 344], ["juno_panic", 452]],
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
        "juno": {"name": "Juno", "voice": "54Cze5LrTSyLgbO6Fhlc"},
        "meter": {"name": "The Meter", "voice": "xZOJqW4KGiIUDbmeUtiQ"},
    },
    "chapters": chapters,
    "youtube": {
        "title": TITLE,
        "description": (
            f"{summary}\n\n"
            "Hosting Nightmares • Hosting and deployment course, episode 4 of 5. Vera, a hosting consultant who has opinions about "
            "everything, rescues Flashbulb, a wedding photographer's studio whose gallery app runs on a big cloud all night and "
            "sends every guest every photo. Every snippet on screen is a lesson card whose arithmetic is checked against each "
            "provider's prices, and every price is checked against the provider's own pricing page, dated 17 December 2026.\n\n"
            f"Chapters\n{desc_chapters}\n\n"
            "Read the lessons and take the quick checks for free at https://dunderquest.com/learn/hosting/\n\n"
            "Like and subscribe for more Dunder Quest coding lessons! #AWS #CloudComputing #WebHosting"
        ),
        "tags": ["aws for beginners", "google cloud run", "azure container apps", "aws lightsail", "app runner",
                 "scale to zero", "cloud pricing explained", "egress fees", "gb-seconds", "cloudflare r2",
                 "web hosting for beginners", "Dunder Quest"],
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
