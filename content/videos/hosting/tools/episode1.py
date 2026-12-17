#!/usr/bin/env python3
"""Writes content/videos/hosting/hosting-deploy-your-app/video.json (Hosting Nightmares, episode 1): the script,
the shots and the YouTube form. Copy it for a new episode. It keeps chapter times, duration and the YouTube
ID already in video.json, so after `render.ts --stills` prints the real chapter times, put them in
video.json and run this again.

Shots (each beat's "do"): scene (a background and who stands where, in background pixels of 528; optional
heading/detail for a title slam, zoom on a cast index, shake), confess (the reality-show cutaway with a
nameplate), split (a lesson card's lines beside the speaker), diagram (three columns), outro. Vera's
shouting is a [shouting] tag in "say", which only the voice hears."""
import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
SLUG = "hosting-deploy-your-app"
OUT = REPO / "content/videos/hosting" / SLUG / "video.json"
lessons = json.loads((REPO / "content/lessons/hosting.json").read_text())
cards = {c["id"]: c for l in lessons["lessons"] for c in l["cards"]}

def snip(card, title, lines=None):
    c = cards[card]
    code = c["code"] if lines is None else c["code"][lines[0] - 1 : lines[1]]
    return {"card": card, "lang": c["lang"], "title": title, "code": code}

snippets = {
    "build": snip("vite-build-is-static", "A front end builds to plain files"),
    "server": snip("server-needs-a-process", "A server has to keep running"),
    "leak": snip("vite-prefix-leaks", "VITE_ means public"),
    "worker": snip("worker-holds-the-key", "The call behind your own endpoint", (1, 12)),
    "secret": snip("secret-not-in-git", ".env stays out of git"),
    "credits": snip("netlify-credits", "Netlify's free plan, in credits"),
    "spa": snip("spa-fallback", "Send every page to index.html"),
}

# Where the cast stand, in background pixels (the background is 528 wide; the camera shows 480 of it).
def V(pose, x=150, **k): return {"who": f"vera_{pose}", "x": x, **k}
def T(pose, x=370, **k): return {"who": f"theo_{pose}", "x": x, **k}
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

C1, C2, C3, C4 = "What are you deploying?", "The key in the bundle", "Free, until it isn't", "Reopening day"
OFFICE2 = [V("fold"), T("nervous")]

beats = [
    # 1. What are you deploying?
    beat("theo", "I built Crumb in one weekend. The AI said ship it, so I shipped it. Then my phone went off at three in the morning. AI bill alert.",
         chapter=C1, do=confess("theo_nervous", "Theo", "Baker. Built Crumb in one weekend.")),
    beat("vera", "Your site is DOWN, your bill is UP, and you're standing in the rain staring at your phone? Inside. Show me what you built!", shout=True,
         do=scene("street", [V("point", 140), T("panic", 380)], "Crumb is down", "A bakery's pre-order app, built in a weekend.", "slam")),
    beat("theo", "It's React, I think? The AI picked it. I mostly pressed the button.",
         do=scene("office", [V("fold"), T("nervous")], sfx="whoosh")),
    beat("vera", "Run the build. There. That's Vite. It turned your whole front end into plain files: one index.html, and JavaScript with a hash in its name. Nothing has to keep running to serve them!",
         say="Run the build. There. That's veet. It turned your whole front end into plain files: one index dot html, and JavaScript with a hash in its name. Nothing has to keep running to serve them!",
         do=split("build", "vera_point", "The menu is just files", "Any static host or CDN can serve them.", [3, 5], "type")),
    beat("theo", "So my menu is just... files?", do=scene("office", OFFICE2, zoom=1)),
    beat("vera", "FILES! Any static host can serve files! But the moment code runs when a request arrives, like calling an AI model with your secret key, something has to RUN it. A server that stays up, or a function the host starts for each request.", shout=True,
         do=split("server", "vera_explain", "Code that runs needs a home", "A server that stays up, or a function per request.", [2, 5], "whoosh")),
    beat("meter", "Reading. Three pieces. Three different homes.",
         do=diagram("office", "Crumb, piece by piece", "The front end is the cheap, easy part.",
                    [["Menu and order form", "Static hosting", "React, built by Vite"],
                     ["/api/describe", "A function", "Calls an AI model with a secret key"],
                     ["Orders", "A database", "Rows that must survive a redeploy"]], [M("calm")])),
    beat("theo", "Sorry, why is there a meter in my bakery?", do=scene("office", OFFICE2 + [M("calm")], zoom=2, sfx="blip")),
    beat("vera", "EVERY app has a meter! It reads the bill out loud! It has NO opinions!", shout=True,
         do=scene("office", [V("point"), T("nervous", 330), M("calm")], shake=True, sfx="slam")),
    beat("meter", "Correction. I have one opinion.", do=scene("office", OFFICE2 + [M("calm")], zoom=2, sfx="blip")),

    # 2. The key in the bundle
    beat("vera", "Now. Your AI bill. Where. Does. The key. LIVE?", chapter=C2, shout=True,
         do=scene("office", [V("point"), T("nervous")], "Where does the key live?", "The most common surprise bill.", "slam")),
    beat("theo", "In a .env file! With VITE_ at the front. Vite is French for fast, so I figured it was a speed thing.",
         say="In a dot env file! With veet underscore at the front. Veet is French for fast, so I figured it was a speed thing.",
         do=confess("theo_nervous", "Theo", "Thought VITE_ was a speed setting.")),
    beat("vera", "It means PUBLIC! Vite copies every VITE_ variable into the JavaScript it ships! Anyone can read it with View Source! Without the prefix, it's undefined in the browser!",
         say="It means PUBLIC! Veet copies every veet underscore variable into the JavaScript it ships! Anyone can read it with View Source! Without the prefix, it's undefined in the browser!", shout=True,
         do=split("leak", "vera_point", "VITE_ means public", "Anyone can read it with View Source.", [2, 3], "scratch")),
    beat("theo", "So anyone who opened the menu could copy my key?", do=scene("office", [V("fold"), T("panic")], zoom=1, sfx="sting")),
    beat("meter", "Reading. Alarm. Alarm. Moderate alarm.", do=scene("office", [V("fold", 120), T("panic", 300), M("alarm", 440)], shake=True, sfx="alarm")),
    beat("vera", "If a key was EVER in a VITE_ variable on a live site, it is STOLEN. Revoke it. Today. Make a new one!",
         say="If a key was EVER in a veet underscore variable on a live site, it is STOLEN. Revoke it. Today. Make a new one!", shout=True,
         do=scene("office", [V("point"), T("panic")], "Treat it as stolen", "Revoke the key and make a new one.", "slam")),
    beat("vera", "Then the call moves behind YOUR endpoint. The browser asks /api/describe on your own site, and only this Worker, on Cloudflare's servers, ever sees the key.",
         say="Then the call moves behind YOUR endpoint. The browser asks slash A P I slash describe on your own site, and only this Worker, on Cloudflare's servers, ever sees the key.",
         do=split("worker", "vera_explain", "The key stays on the server", "The browser calls your endpoint, not the AI.", [4], "whoosh")),
    beat("vera", "The key arrives in env, as a secret. Not in the code. Not in the browser. NOWHERE a customer can see it!", shout=True,
         do=split("worker", "vera_point", "The key stays on the server", "Only the Worker reads env.", [2, 9])),
    beat("theo", "And the new key goes back in my .env file?", say="And the new key goes back in my dot env file?",
         do=scene("office", [V("fold"), T("nervous")])),
    beat("vera", "On your laptop, yes, and git ignores it. In production, you hand it to the host as a secret. NEVER in the repo!",
         do=split("secret", "vera_explain", "Secrets go to the host", "Never in the repo.", [4, 5], "type")),
    beat("meter", "Note. The endpoint is public. Anyone can call it and spend your credits.", do=scene("office", OFFICE2 + [M("calm")], zoom=2, sfx="blip")),
    beat("vera", "It's RIGHT. I HATE that it's right. Rate limit or sign-in, before launch!", shout=True,
         do=scene("office", [V("point"), T("nervous"), M("calm")], "Hidden key, public endpoint", "Add a rate limit or sign-in before launch.", "slam")),

    # 3. Free, until it isn't
    beat("vera", "And WHY is the site down? Where is it hosted?", chapter=C3, shout=True,
         do=scene("street", [V("point", 140), T("nervous", 380)], "Why is the site down?", "Free plans count different things.", "slam")),
    beat("theo", "Netlify's free plan. Every time the AI changed something, I deployed. Button blue, deploy. Button green again, deploy. About twenty-five times.",
         do=confess("theo_nervous", "Theo", "Deployed about 25 times this month.")),
    beat("vera", "Netlify's free plan is THREE HUNDRED credits a month, and every production deploy costs FIFTEEN! Twenty deploys and it's GONE before a single customer walks in!", shout=True,
         do=split("credits", "vera_point", "Twenty deploys: 300 credits", "Gone before a single visitor.", [2, 8], "scratch", art="street")),
    beat("vera", "When a free team runs out, every one of its sites says Site not available until the next cycle. Deploy previews cost nothing. Iterate on a branch.",
         do=split("credits", "vera_explain", "Previews are free", "Iterate on a branch, deploy less often.", [2], art="street")),
    beat("theo", "So it's not broken. It's... napping.", do=scene("street", [V("fold", 140), T("nervous", 380)], zoom=1, sfx="sad")),
    beat("vera", "NAPPING. For an app that's only files, here's what the free plans do in a busy month.", shout=True,
         do=diagram("street", "Free static hosting, side by side", "What happens when a busy month runs out.",
                    [["Cloudflare", "Unlimited", "Static asset requests free, no egress charges"],
                     ["Netlify", "300 credits", "Every site paused to the next cycle"],
                     ["Vercel Hobby", "100 GB", "Paused; Hobby can't buy more"]])),
    beat("vera", "Crumb moves to Cloudflare, Worker and all. One setting matters: React has one real HTML file, so any page that isn't a file gets index.html. Without it, refresh /cakes/42 and you get a 404!",
         say="Crumb moves to Cloudflare, Worker and all. One setting matters: React has one real HTML file, so any page that isn't a file gets index dot html. Without it, refresh slash cakes slash forty two and you get a four oh four!",
         do=split("spa", "vera_explain", "One HTML file, every page", "Pages that aren't files get index.html.", [4, 5, 6], "whoosh")),
    beat("theo", "The lemon drizzle page doesn't EXIST?", do=scene("office", [V("fold"), T("panic")], zoom=1, sfx="sting")),
    beat("vera", "Not as a FILE!", shout=True, do=scene("office", [V("point"), T("panic")], shake=True, sfx="slam")),

    # 4. Reopening day
    beat("theo", "We're OPEN! Orders are coming in, and every page loads, even after a refresh!", chapter=C4,
         do=scene("shop", [V("fold", 120), T("cheer", 360)], "Crumb reopens", "Files on Cloudflare, the key behind a Worker.", "cheer")),
    beat("meter", "Reading. Static asset requests: free and unlimited. Egress: zero. Worker requests: free, while Crumb stays under one hundred thousand a day.",
         do=diagram("shop", "The meter's reading", "Cloudflare's free plan, for Crumb.",
                    [["Static files", "$0", "Requests free and unlimited"],
                     ["Egress", "$0", "No transfer charges"],
                     ["Worker", "Free plan", "100,000 requests a day"]], [M("zen", 300)], "till")),
    beat("meter", "I have nothing to read. I am at peace. That was my opinion.", do=scene("shop", [V("fold", 120), T("cheer", 360), M("zen", 470)], zoom=2, sfx="blip")),
    beat("theo", "So hosting Crumb costs nothing?", do=scene("shop", [V("fold", 120), T("nervous", 360)])),
    beat("vera", "For files and one small Worker, Cloudflare is very hard to beat. It is NOT always the cheapest. Once your code burns real CPU or needs a big database, the sums change, and we'll do them.",
         do=scene("shop", [V("explain", 130), T("nervous", 360)])),
    beat("vera", "Crumb still needs its own domain, with HTTPS, and a proper home for those orders. That's next time.",
         do=scene("shop", [V("fold", 130), T("cheer", 360)])),
    beat("theo", "Thank you. Really. I thought I'd have to close.", do=confess("theo_cheer", "Theo", "Still open.")),
    beat("vera", "Don't thank me. REVOKE THAT OLD KEY! The lessons are at dunderquest dot com slash learn slash hosting.", shout=True,
         do=act("outro", "shop", chars=[V("point", 130), T("cheer", 400)], heading="Next: domains, DNS and HTTPS", detail="Like & subscribe for episode two.", sfx="sting")),
]

chapters = [{"at": "0:00", "title": C1}, {"at": "0:58", "title": C2}, {"at": "2:09", "title": C3}, {"at": "3:03", "title": C4}]
old = json.loads(OUT.read_text()) if OUT.exists() else {}
for c, o in zip(chapters, old.get("chapters", [])): c["at"] = o["at"]

summary = ("What a vibe-coded app is made of, why a VITE_ key is public and how to move it behind a Worker, "
           "and why free static hosting pauses your site: Netlify credits against Cloudflare's free plan.")
desc_chapters = "\n".join(f"{c['at']} {c['title']}" for c in chapters)
SPRITES = ["vera_fold", "vera_point", "vera_explain", "theo_nervous", "theo_panic", "theo_cheer", "meter_calm", "meter_alarm", "meter_zen"]
SFX = {"sting": -11, "whoosh": -15, "slam": -13, "scratch": -13, "alarm": -17, "till": -13, "sad": -11, "cheer": -14, "blip": -15, "type": -17}
video = {
    "episode": 1,
    "series": "Hosting Nightmares",
    "title": "How to Deploy Your Vibe-Coded App: Static Files, Leaked API Keys and Free Hosting Limits",
    "summary": summary,
    "level": "beginner",
    "duration": old.get("duration", "4 min"),
    "durationIso": old.get("durationIso", "PT4M0S"),
    "thumbnail": f"videos/{SLUG}.png",
    "thumbnailAlt": "Pixel art: Vera, a hosting consultant with a tool bag, points furiously outside a rainy bakery while Theo the baker clutches his hair.",
    "thumb": ["DEPLOY YOUR", "VIBE-CODED APP", "leaked keys · free plans · $0 static hosting"],
    "thumbArt": "street",
    "thumbCast": [["vera_point", 344], ["theo_panic", 452]],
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
        "theo": {"name": "Theo", "voice": "Z750C5Od5qXCE2K3aYgR"},
        "meter": {"name": "The Meter", "voice": "xZOJqW4KGiIUDbmeUtiQ"},
    },
    "chapters": chapters,
    "youtube": {
        "title": "How to Deploy Your Vibe-Coded App: Static Files, Leaked API Keys and Free Hosting Limits",
        "description": (
            f"{summary}\n\n"
            "Hosting Nightmares • Hosting and deployment course, episode 1 of 5. Vera, a hosting consultant who has opinions about "
            "everything, rescues Crumb, a bakery's pre-order app that's down and leaking its AI key. Every snippet on screen is a lesson "
            "card run in the real tool (Vite, Miniflare, git), and every price is checked against the provider's own pricing page, "
            "dated 17 December 2026.\n\n"
            f"Chapters\n{desc_chapters}\n\n"
            "Read the lessons and take the quick checks for free at https://dunderquest.com/learn/hosting/\n\n"
            "Like and subscribe for more Dunder Quest coding lessons! #VibeCoding #WebHosting #Cloudflare"
        ),
        "tags": ["deploy vibe coded app", "vibe coding", "how to deploy a react app", "vite", "vite env variables",
                 "api key leak", "cloudflare workers", "netlify free plan", "free static hosting", "web hosting for beginners",
                 "Dunder Quest"],
        "playlists": ["Hosting and Deployment", "Lessons"],
        "video": old.get("youtube", {}).get("video", ""),
        "published": old.get("youtube", {}).get("published", ""),
    },
    "snippets": snippets,
    "beats": beats,
}
if not video["youtube"]["published"]:
    del video["youtube"]["published"]
OUT.write_text(json.dumps(video, indent=2, ensure_ascii=False) + "\n")
print(OUT, sum(len(b["text"]) for b in beats), "characters")
