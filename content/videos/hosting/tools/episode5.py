#!/usr/bin/env python3
"""Writes content/videos/hosting/hosting-cloudflare-and-launch-day/video.json (Hosting Nightmares, episode 5, the
finale: Groove, a record shop; lessons 10, 11 and 12): the script, the shots and the YouTube form. A copy of episode4.py
(episode1.py explains the shots). Theo (episode 1) and Darlene (episode 2) come back for the ending, with their own
sprites and voices. It keeps chapter times, duration and the YouTube ID already in video.json, so after
`render.ts --stills` prints the real chapter times, put them in video.json and run this again.

Walt's code started at Theo's bakery too, which is why the lesson cards on screen still say Crumb."""
import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
SLUG = "hosting-cloudflare-and-launch-day"
OUT = REPO / "content/videos/hosting" / SLUG / "video.json"
lessons = json.loads((REPO / "content/lessons/hosting.json").read_text())
cards = {c["id"]: c for l in lessons["lessons"] for c in l["cards"]}

def snip(card, title, lines=None):
    c = cards[card]
    code = c["code"] if lines is None else c["code"][lines[0] - 1 : lines[1]]
    return {"card": card, "lang": c["lang"], "title": title, "code": code}

snippets = {
    "rows": snip("rows-read", "D1 bills rows scanned, not rows returned"),
    "bill": snip("rows-read-bill", "What a missing index costs", (10, 12)),
    "railway": snip("railway-limit", "A hard limit on Railway"),
    "health": snip("health-check", "A health check the platform can ask"),
    "rollback": snip("rollback", "Undo a bad deploy"),
    "own": snip("own-server", "The cheapest small servers, a month", (2, 6)),
}

# Where the cast stand, in background pixels (the background is 528 wide; the camera shows 480 of it).
def V(pose, x=150, **k): return {"who": f"vera_{pose}", "x": x, **k}
def W(pose, x=370, **k): return {"who": f"walt_{pose}", "x": x, **k}
def T(pose, x=250, **k): return {"who": f"theo_{pose}", "x": x, **k}
def D(pose, x=330, **k): return {"who": f"darlene_{pose}", "x": x, **k}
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

C1, C2, C3, C4 = "Cheapest, until it isn't", "Who stops the spending?", "Launch day", "The bill"
OFFICE = [V("fold"), W("nervous")]

beats = [
    # 1. Cheapest, until it isn't (lesson 10)
    beat("walt", "Walt. I've sold records on this street for forty years. I don't need help. My granddaughter made me call.",
         chapter=C1, do=confess("walt_nervous", "Walt", "Runs Groove, the record shop. Doesn't need help.")),
    beat("vera", "A record shop! On Cloudflare! GOOD choice! So why does your face look like a scratched B-side?", shout=True,
         do=scene("street", [V("point", 140), W("panic", 380)], "Groove is skipping", "A record shop's app, a launch next week, and no spending limit.", "slam")),
    beat("walt", "Juno, the photographer, said Cloudflare was cheap. It said $5. Then it said a great deal more than $5.",
         say="Juno, the photographer, said Cloudflare was cheap. It said five dollars. Then it said a great deal more than five dollars.",
         do=scene("office", [V("fold"), W("panic")], sfx="whoosh")),
    beat("vera", "Cloudflare IS cheap, for the right app! Requests that wait on other APIs, lots of data sent, spiky traffic. It gets EXPENSIVE when you burn CPU, or forget your database!",
         say="Cloudflare IS cheap, for the right app! Requests that wait on other A P Is, lots of data sent, spiky traffic. It gets EXPENSIVE when you burn C P U, or forget your database!", shout=True,
         do=diagram("office", "When Cloudflare is cheapest", "The bill grows with CPU and database rows, not bytes.",
                    [["Waiting on APIs", "Cheap", "Waiting isn't CPU time"], ["Sending a lot", "Cheap", "No egress charges"],
                     ["Burning CPU", "Not cheap", "Image resizing, PDFs, heavy maths"]], [V("point", 100)])),
    beat("walt", "I don't burn anything. People search the shop for a record. That's all.",
         do=scene("office", OFFICE, zoom=1)),
    beat("vera", "Search by WHAT? Here's the same search on a thousand orders, and ONE match. D1 says rows read: one THOUSAND! It scanned every row to find one!",
         say="Search by WHAT? Here's the same search on a thousand orders, and ONE match. D 1 says rows read: one THOUSAND! It scanned every row to find one!", shout=True,
         do=split("rows", "vera_point", "No index: it reads every row", "Miniflare, Cloudflare's local runtime.", [2, 3], "type")),
    beat("vera", "Add an INDEX, and it reads TWO! D1 bills the rows it SCANS, not the rows it returns!",
         say="Add an INDEX, and it reads TWO! D 1 bills the rows it SCANS, not the rows it returns!", shout=True,
         do=split("rows", "vera_explain", "With an index: 2 rows", "Billed for rows scanned, not rows returned.", [4, 5])),
    beat("meter", "Reading. Three million lookups on a million-row table. Without an index: I would rather not say it out loud. With one: zero.",
         do=split("bill", "meter_alarm", "What a missing index costs", "D1 on Workers Paid, checked 17 December 2026.", [1, 2], "alarm")),
    beat("walt", "So every time somebody wanted jazz, I paid to read the whole shop.",
         do=confess("walt_panic", "Walt", "Paid to read the whole shop.", "sad")),
    beat("vera", "Index EVERY column you filter on! It costs one extra row written when you write that column. That's IT!", shout=True,
         do=split("bill", "vera_point", "Index what you filter on", "25 billion included rows go fast without one.", [3], "whoosh")),

    # 2. Who stops the spending? (lesson 11)
    beat("vera", "Launch is next WEEK. If a bug loops all night, who stops the spending?", chapter=C2, shout=True,
         do=scene("office", [V("point"), W("nervous")], "Who stops the spending?", "Before launch, not during a front-page day.", "slam")),
    beat("walt", "The bank, I'd imagine. Eventually.", do=scene("office", OFFICE, zoom=1)),
    beat("vera", "Free plans mostly fail CLOSED! The site goes down, and the bill DOESN'T go up!", shout=True,
         do=diagram("office", "Free plans fail closed", "The site stops. The bill doesn't grow.",
                    [["Workers Free", "Error 1027", "Past 100,000 requests a day"], ["Netlify Free", "Paused", "Once the 300 credits are gone"],
                     ["Vercel Hobby", "Paused", "Hobby can't buy more usage"]], [V("point", 100)], "slam")),
    beat("vera", "Paid plans mostly fail OPEN! The site stays up and the bill GROWS! Vercel Pro alerts you at a $200 budget, and keeps going, unless YOU turned pausing on!",
         say="Paid plans mostly fail OPEN! The site stays up and the bill GROWS! Vercel Pro alerts you at a two hundred dollar budget, and keeps going, unless YOU turned pausing on!", shout=True,
         do=diagram("office", "Paid plans fail open", "The site stays up. The bill grows.",
                    [["Vercel Pro", "$200", "Default budget: alerts, pausing is opt-in"], ["Fly.io Free", "Billed", "Past $5 of usage, the whole month"],
                     ["AWS Budgets", "Alerts", "They act only if you add actions"]], [V("explain", 100)], "alarm")),
    beat("meter", "Reading. A budget is not a brake. It is a strongly worded email.",
         do=scene("office", OFFICE + [M("calm")], zoom=2, sfx="blip")),
    beat("vera", "On Railway, set a HARD limit, $10 at the least! The soft one only emails you. The hard one takes every workload OFFLINE. Choose which you want BEFORE launch!",
         say="On Railway, set a HARD limit, ten dollars at the least! The soft one only emails you. The hard one takes every workload OFFLINE. Choose which you want BEFORE launch!", shout=True,
         do=split("railway", "vera_point", "A soft limit emails. A hard one stops.", "Railway's usage limits.", [1], "type")),
    beat("walt", "Offline's fine. I close for lunch anyway.", do=scene("office", [V("fold"), W("cheer")], zoom=1, sfx="blip")),

    # 3. Launch day (lesson 12)
    beat("vera", "LAUNCH DAY! And today, we make deploys BORING!", chapter=C3, shout=True,
         do=scene("street", [V("point", 140), W("nervous", 380)], "Launch day", "Three habits that make deploys boring.", "slam")),
    beat("walt", "Boring I can do. Ask my wife.", do=scene("street", [V("fold", 140), W("nervous", 380)], zoom=1)),
    beat("vera", "A health check! The platform asks slash healthz, and a new version gets traffic ONLY once it answers. A deploy that crashes on start never replaces the one that WORKS!",
         say="A health check! The platform asks slash health Z, and a new version gets traffic ONLY once it answers. A deploy that crashes on start never replaces the one that WORKS!", shout=True,
         do=split("health", "vera_point", "A health check the platform can ask", "Render, Railway, Fly.io and Cloud Run take a path.", [6], "type", art="shop")),
    beat("vera", "And if a bad one gets through anyway, roll it BACK. One command. Practise it once BEFORE launch, while nothing is on FIRE!", shout=True,
         do=split("rollback", "vera_explain", "Undo a bad deploy", "Practise once, while nothing's on fire.", [1, 2], "whoosh", art="shop")),
    beat("walt", "A fire drill. For records.", do=scene("shop", [V("fold", 130), W("nervous", 370)], zoom=1)),
    beat("vera", "And when you outgrow the platform? A server of your OWN. A DigitalOcean Droplet, $4 a month. Lightsail, $5. Hetzner, €5.49 before VAT. With far more transfer included!",
         say="And when you outgrow the platform? A server of your OWN. A DigitalOcean Droplet, four dollars a month. Lightsail, five. Hetzner, five euros forty-nine before VAT. With far more transfer included!",
         do=split("own", "vera_point", "The exit: a server of your own", "A month, checked 17 December 2026.", [2, 3, 4], "till", art="shop")),
    beat("vera", "But then YOU are the platform! Updates, backups, HTTPS, restarts. ALL yours! Coolify and Kamal bring back git-push deploys on a box of your own.",
         say="But then YOU are the platform! Updates, backups, H T T P S, restarts. ALL yours! Coolify and Kamal bring back git-push deploys on a box of your own.", shout=True,
         do=scene("shop", [V("explain", 130), W("panic", 370)], "You become the platform", "Updates, backups, HTTPS and restarts.", "slam")),
    beat("walt", "I'll stay on the platform. I've got records to sell.", do=scene("shop", [V("fold", 130), W("nervous", 370)], zoom=1)),

    # 4. The bill (the finale)
    beat("theo", "Did somebody say launch day?", chapter=C4,
         do=scene("shop", [V("fold", 110), T("cheer", 200), D("cheer", 290), W("nervous", 400)], "The bill", "Everybody's back for the finale.", "cheer")),
    beat("darlene", "Theo brought bread. I brought the dogs.", do=scene("shop", [V("fold", 110), T("cheer", 200), D("cheer", 290), W("panic", 400)], zoom=2, sfx="blip")),
    beat("vera", "THEO! You gave your code to the whole STREET!", shout=True,
         do=scene("shop", [V("point", 110), T("panic", 200), D("nervous", 290), W("nervous", 400)], zoom=0, shake=True, sfx="scratch")),
    beat("theo", "And it works now, doesn't it?", do=confess("theo_nervous", "Theo", "Gave his code to the whole street.", "whoosh")),
    beat("meter", "Reading. The bill. Workers Paid: $5. Rows read: indexed. Egress: free. Hard limit: set. I am at peace.",
         say="Reading. The bill. Workers Paid: five dollars. Rows read: indexed. Egress: free. Hard limit: set. I am at peace.",
         do=scene("shop", [V("fold", 110), T("cheer", 200), D("cheer", 290), M("zen", 420)], zoom=3, sfx="till")),
    beat("walt", "Groove is open. Searches are cheap, deploys are boring, and the bill stops where I say it stops.",
         do=scene("shop", [V("fold", 120), W("cheer", 360)], "Groove reopens", "Indexed, capped, health-checked.", "cheer")),
    beat("vera", "Five shops. Five apps. All still open. Don't thank me.", do=scene("shop", [V("explain", 130), W("cheer", 370)], zoom=0)),
    beat("walt", "She shouted at me for an hour. Best hour I've had all year.", do=confess("walt_cheer", "Walt", "Didn't need help. Got some anyway.")),
    beat("vera", "Now go and SHIP something! The whole course is at dunderquest dot com slash learn slash hosting.", shout=True,
         do=act("outro", "shop", chars=[V("point", 110), T("cheer", 200), D("cheer", 290), W("cheer", 400)], heading="That's the series", detail="Like & subscribe for more lessons.", sfx="sting")),
]

chapters = [{"at": "0:00", "title": C1}, {"at": "1:00", "title": C2}, {"at": "2:00", "title": C3}, {"at": "3:00", "title": C4}]
old = json.loads(OUT.read_text()) if OUT.exists() else {}
for c, o in zip(chapters, old.get("chapters", [])): c["at"] = o["at"]

summary = ("When Cloudflare is cheapest and when it isn't, why a missing D1 index costs you, which hosts stop the spending "
           "and which keep billing, and launch day: health checks, rollbacks and a small server of your own.")
desc_chapters = "\n".join(f"{c['at']} {c['title']}" for c in chapters)
SPRITES = ["vera_fold", "vera_point", "vera_explain", "walt_nervous", "walt_panic", "walt_cheer", "theo_nervous", "theo_panic", "theo_cheer",
           "darlene_nervous", "darlene_cheer", "meter_calm", "meter_alarm", "meter_zen"]
SFX = {"sting": -11, "whoosh": -15, "slam": -13, "scratch": -13, "alarm": -17, "till": -13, "sad": -11, "cheer": -14, "blip": -15, "type": -17}
TITLE = "Launch Day Without a Surprise Bill: Cloudflare's Catches, Spend Caps, Health Checks and Rollbacks"
video = {
    "episode": 5,
    "series": "Hosting Nightmares",
    "title": TITLE,
    "summary": summary,
    "level": "advanced",
    "duration": old.get("duration", "4 min"),
    "durationIso": old.get("durationIso", "PT4M0S"),
    "thumbnail": f"videos/{SLUG}.png",
    "thumbnailAlt": "Pixel art: Vera, a hosting consultant with a tool bag, points furiously outside a record shop while Walt, its owner, throws his arms wide.",
    "thumb": ["LAUNCH DAY", "& BILL SHOCK", "Spend caps · rollbacks · $4 servers"],
    "thumbArt": "street",
    "thumbCast": [["vera_point", 344], ["walt_panic", 452]],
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
        "walt": {"name": "Walt", "voice": "MKlLqCItoCkvdhrxgtLv"},
        "theo": {"name": "Theo", "voice": "Z750C5Od5qXCE2K3aYgR"},
        "darlene": {"name": "Darlene", "voice": "03vEurziQfq3V8WZhQvn"},
        "meter": {"name": "The Meter", "voice": "xZOJqW4KGiIUDbmeUtiQ"},
    },
    "chapters": chapters,
    "youtube": {
        "title": TITLE,
        "description": (
            f"{summary}\n\n"
            "Hosting Nightmares • Hosting and deployment course, episode 5 of 5, the finale. Vera, a hosting consultant who has "
            "opinions about everything, rescues Groove, a record shop on Cloudflare whose search reads the whole database and whose "
            "launch has no spending limit, and the whole street turns up for the bill. Every snippet on screen is a lesson card "
            "checked against the real tool (Miniflare with D1, Bun, the Railway CLI), and every price is checked against the "
            "provider's own pricing page, dated 17 December 2026.\n\n"
            f"Chapters\n{desc_chapters}\n\n"
            "Read the lessons and take the quick checks for free at https://dunderquest.com/learn/hosting/\n\n"
            "Like and subscribe for more Dunder Quest coding lessons! #Cloudflare #WebHosting #DevOps"
        ),
        "tags": ["cloudflare workers pricing", "cloudflare d1", "database index", "spend cap", "surprise cloud bill",
                 "vercel spend management", "railway usage limit", "health check", "rollback deploy", "vps hosting",
                 "launch day checklist", "web hosting for beginners", "Dunder Quest"],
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
