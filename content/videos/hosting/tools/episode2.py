#!/usr/bin/env python3
"""Writes content/videos/hosting/hosting-domains-and-platforms/video.json (Hosting Nightmares, episode 2: Suds, a
dog-grooming salon; lessons 4 and 5): the script, the shots and the YouTube form. A copy of episode1.py, which
explains the shots. It keeps chapter times, duration and the YouTube ID already in video.json, so after
`render.ts --stills` prints the real chapter times, put them in video.json and run this again.

Darlene borrowed Theo's code from episode 1, which is why the lesson cards on screen still say Crumb."""
import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
SLUG = "hosting-domains-and-platforms"
OUT = REPO / "content/videos/hosting" / SLUG / "video.json"
lessons = json.loads((REPO / "content/lessons/hosting.json").read_text())
cards = {c["id"]: c for l in lessons["lessons"] for c in l["cards"]}

def snip(card, title, lines=None):
    c = cards[card]
    code = c["code"] if lines is None else c["code"][lines[0] - 1 : lines[1]]
    return {"card": card, "lang": c["lang"], "title": title, "code": code}

snippets = {
    "zone": snip("zone-records", "Crumb's zone: the records you touch"),
    "apex": snip("apex-cname", "No CNAME on the bare domain"),
    "acme": snip("https-is-automatic", "The host proves it owns the name"),
    "port": snip("listen-on-port", "Listen on $PORT, on 0.0.0.0"),
    "docker": snip("dockerfile", "One Dockerfile runs anywhere"),
    "prices": snip("paas-prices", "The smallest always-on server"),
}

# Where the cast stand, in background pixels (the background is 528 wide; the camera shows 480 of it).
def V(pose, x=150, **k): return {"who": f"vera_{pose}", "x": x, **k}
def D(pose, x=370, **k): return {"who": f"darlene_{pose}", "x": x, **k}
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

C1, C2, C3, C4 = "The domain goes nowhere", "No CNAME on the bare domain", "It works on my laptop", "Always on, for a price"
OFFICE2 = [V("fold"), D("nervous")]

beats = [
    # 1. The domain goes nowhere (lesson 4)
    beat("darlene", "I'm Darlene. I run Suds, the dog-grooming salon. Theo from the bakery gave me Vera's number. And his code. All of it.",
         chapter=C1, do=confess("darlene_nervous", "Darlene", "Groomer. Runs Suds. Borrowed a bakery's code.")),
    beat("vera", "Theo is giving out my number now? With his CODE? There's a poodle in your window judging me! Inside!", shout=True,
         do=scene("street", [V("point", 140), D("panic", 380)], "Suds can't be found", "A dog salon's booking app, and a domain that goes nowhere.", "slam")),
    beat("darlene", "I bought my own domain! I typed it in! And the whole internet says this site can't be reached!",
         do=scene("office", [V("fold"), D("panic")], sfx="whoosh")),
    beat("vera", "Buying a name does NOTHING on its own! You point it at the host with DNS records. This is Crumb's zone. It works. The at sign means the domain itself!",
         say="Buying a name does NOTHING on its own! You point it at the host with D N S records. This is Crumb's zone. It works. The at sign means the domain itself!", shout=True,
         do=split("zone", "vera_point", "A name points nowhere on its own", "DNS records point it at the host.", [5, 6, 7], "type")),
    beat("vera", "An A record points a name at an IP address. A CNAME points a name at ANOTHER name. The host says point www at our address, so www gets a CNAME!",
         say="An A record points a name at an I P address. A C name points a name at ANOTHER name. The host says point double-u double-u double-u at our address, so double-u double-u double-u gets a C name!", shout=True,
         do=split("zone", "vera_explain", "A: name to IP. CNAME: name to name", "Hosts usually ask for a CNAME on www.", [5, 6])),
    beat("darlene", "Like a dog who answers to two names?", do=scene("office", OFFICE2, zoom=1)),
    beat("vera", "EXACTLY like that! And the TXT record proves you own the domain. Your DNS provider writes the SOA and NS lines. Do NOT touch them!",
         say="EXACTLY like that! And the T X T record proves you own the domain. Your D N S provider writes the S O A and N S lines. Do NOT touch them!", shout=True,
         do=split("zone", "vera_point", "TXT proves it's yours", "Your DNS provider writes SOA and NS.", [2, 3, 7], "whoosh")),
    beat("meter", "Reading. Three records. Three jobs.",
         do=diagram("office", "The records you'll actually touch", "Crumb's, and soon yours.",
                    [["A", "Name to IP address", "crumb.example to 203.0.113.10"],
                     ["CNAME", "Name to another name", "www to the host's address"],
                     ["TXT", "Proof you own it", "verify=crumb-7f3"]], [M("calm")])),
    beat("darlene", "Theo warned me about the meter.", do=scene("office", OFFICE2 + [M("calm")], zoom=1, sfx="blip")),
    beat("meter", "Theo was right to.", do=scene("office", OFFICE2 + [M("calm")], zoom=2, sfx="blip")),

    # 2. No CNAME on the bare domain (lesson 4)
    beat("vera", "So what did YOU put in?", chapter=C2, shout=True,
         do=scene("office", [V("point"), D("nervous")], "What did you put in?", "The rule that trips everyone up.", "slam")),
    beat("darlene", "The AI said use a CNAME. So I used a CNAME. On the bare domain. It sounded so professional.",
         say="The AI said use a C name. So I used a C name. On the bare domain. It sounded so professional.",
         do=confess("darlene_nervous", "Darlene", "Put a CNAME on the bare domain.")),
    beat("vera", "A CNAME on the BARE domain? Put it through the checker!",
         say="A C name on the BARE domain? Put it through the checker!", shout=True,
         do=split("apex", "vera_point", "A CNAME on the bare domain", "named-checkzone, on the zone she wrote.", [1, 2], "scratch")),
    beat("vera", "CNAME and other data! The bare domain ALWAYS has SOA and NS records, and a CNAME can't share its name with ANY other record! The whole zone won't load!",
         say="C name and other data! The bare domain ALWAYS has S O A and N S records, and a C name can't share its name with ANY other record! The whole zone won't load!", shout=True,
         do=split("apex", "vera_explain", "CNAME and other data", "A CNAME must be alone at its name.", [4, 7, 8])),
    beat("darlene", "So my salon's name is... not loaded?", do=scene("office", [V("fold"), D("panic")], zoom=1, sfx="sad")),
    beat("meter", "Reading. Zone not loaded. Dogs not booked. Moderate alarm.",
         do=scene("office", [V("fold", 120), D("panic", 300), M("alarm", 440)], shake=True, sfx="alarm")),
    beat("vera", "The bare domain gets an A record, or your DNS provider's ALIAS or CNAME flattening. www gets the CNAME. That's the WHOLE rule!",
         say="The bare domain gets an A record, or your D N S provider's alias or C name flattening. Double-u double-u double-u gets the C name. That's the WHOLE rule!", shout=True,
         do=scene("office", [V("point"), D("nervous")], "A on the bare domain", "CNAME on www, or ALIAS and flattening.", "slam")),
    beat("darlene", "And the little padlock? A man online tried to sell me a certificate.",
         do=scene("office", [V("fold"), D("nervous")])),
    beat("vera", "Do NOT buy it! Once DNS points at the host, the host gets the certificate for you, from an authority like Let's Encrypt, through ACME. It proves it controls the name by answering a request like this one!",
         say="Do NOT buy it! Once D N S points at the host, the host gets the certificate for you, from an authority like Let's Encrypt, through Acme. It proves it controls the name by answering a request like this one!", shout=True,
         do=split("acme", "vera_point", "HTTPS comes free with the host", "It gets and renews the certificate through ACME.", [1, 2], "whoosh")),
    beat("vera", "Then it RENEWS it. For you. Your whole job is to point DNS at the host and WAIT!",
         say="Then it RENEWS it. For you. Your whole job is to point D N S at the host and WAIT!", shout=True,
         do=scene("office", [V("explain"), D("nervous")], "Point DNS, then wait", "Nothing to buy, nothing to upload.", "slam")),
    beat("darlene", "Waiting I can do. I wait for poodles to dry all day.", do=scene("office", [V("fold"), D("cheer")], zoom=1, sfx="blip")),

    # 3. It works on my laptop (lesson 5)
    beat("vera", "The name works. So why does the booking page STILL not answer?", chapter=C3, shout=True,
         do=scene("street", [V("point", 140), D("nervous", 380)], "It works on my laptop", "So why can't the platform reach it?", "slam")),
    beat("darlene", "I put the server on Render. It worked on my laptop! Render said the health check failed. I said, whose health?",
         do=confess("darlene_panic", "Darlene", "Failed a health check. Felt fine.")),
    beat("vera", "And WHY does a dog salon's server say Crumb is up?", shout=True,
         do=split("port", "vera_point", "Whose server is this?", "It still says Crumb.", [5], "scratch")),
    beat("darlene", "I copied Theo's server. Then the AI changed it to localhost and port 3000. For safety, it said.",
         say="I copied Theo's server. Then the AI changed it to localhost and port three thousand. For safety, it said.",
         do=scene("office", [V("fold"), D("nervous")], zoom=1)),
    beat("vera", "Safety! These platforms tell your app which port to use in PORT, and connect over the container's network. Localhost only answers from INSIDE the container! Listen on 0.0.0.0, every interface!",
         say="Safety! These platforms tell your app which port to use in PORT, and connect over the container's network. Localhost only answers from INSIDE the container! Listen on zero dot zero dot zero dot zero, every interface!", shout=True,
         do=split("port", "vera_explain", "Listen on $PORT, on 0.0.0.0", "Localhost only answers inside the container.", [1, 3, 4], "type")),
    beat("meter", "Reading. Connection refused. Connection refused. Connection refused.",
         do=scene("office", OFFICE2 + [M("alarm")], zoom=2, sfx="alarm")),
    beat("vera", "Then add a Dockerfile. Four lines! Render, Railway, Fly.io, DigitalOcean, Cloud Run, they ALL run it as it is. The same build everywhere, and moving hosts gets EASY!",
         say="Then add a Dockerfile. Four lines! Render, Railway, Fly dot I O, DigitalOcean, Cloud Run, they ALL run it as it is. The same build everywhere, and moving hosts gets EASY!", shout=True,
         do=split("docker", "vera_point", "One Dockerfile runs anywhere", "Same build on every platform.", [1, 4], "whoosh")),
    beat("darlene", "Four lines? My poodle's full name is longer than that.", do=scene("office", [V("fold"), D("cheer")], zoom=1, sfx="blip")),

    # 4. Always on, for a price (lesson 5)
    beat("vera", "Last thing. Which Render plan?", chapter=C4,
         do=scene("street", [V("fold", 140), D("nervous", 380)], "Always on, for a price", "Free plans go to sleep.", "slam")),
    beat("darlene", "The free one.", do=scene("street", [V("fold", 140), D("nervous", 380)], zoom=1)),
    beat("vera", "The free one spins down after FIFTEEN idle minutes, and the next customer waits about a MINUTE for it to wake up!", shout=True,
         do=scene("street", [V("point", 140), D("panic", 380)], shake=True, sfx="scratch")),
    beat("darlene", "So my website sleeps more than the bulldogs.", do=confess("darlene_nervous", "Darlene", "Website sleeps more than the bulldogs.", "sad")),
    beat("meter", "Reading. The smallest servers that never sleep, a month. Fly.io, $2.19. DigitalOcean, $5. Render, $7. Heroku, $7. Railway, the $5 Hobby fee, which includes $5 of usage.",
         say="Reading. The smallest servers that never sleep, a month. Fly dot I O, two dollars nineteen. DigitalOcean, five dollars. Render, seven. Heroku, seven. Railway, the five dollar Hobby fee, which includes five dollars of usage.",
         do=split("prices", "meter_calm", "The smallest always-on server", "USD a month, checked 17 December 2026.", [3, 4, 5, 6, 7], "till", art="shop")),
    beat("vera", "Railway is the odd one! It bills what you USE: $10 per GB of memory and $20 per vCPU a month. Half a gig of memory alone is the $5 the plan includes, and the CPU is ON TOP!",
         say="Railway is the odd one! It bills what you USE: ten dollars per gig of memory and twenty dollars per V C P U a month. Half a gig of memory alone is the five dollars the plan includes, and the CPU is ON TOP!", shout=True,
         do=split("prices", "vera_explain", "Railway bills what you use", "$10 per GB of memory, $20 per vCPU, a month.", [7], art="shop")),
    beat("darlene", "We're BOOKED! The padlock's on, the name works, and the site answers the first time!",
         do=scene("shop", [V("fold", 120), D("cheer", 360)], "Suds reopens", "One A record, one CNAME, one server on $PORT.", "cheer")),
    beat("meter", "Reading. Certificate: free, and renewed for you. Server: awake. I am at peace.",
         do=scene("shop", [V("fold", 120), D("cheer", 360), M("zen", 470)], zoom=2, sfx="blip")),
    beat("vera", "Next, your bookings need a proper database, and maybe a function or two. That's next time.",
         do=scene("shop", [V("explain", 130), D("nervous", 360)])),
    beat("darlene", "Theo said she'd shout. She shouted. Suds is open.", do=confess("darlene_cheer", "Darlene", "Still open. Slightly deafened.")),
    beat("vera", "Don't thank me. And STOP COPYING BAKERIES! The lessons are at dunderquest dot com slash learn slash hosting.", shout=True,
         do=act("outro", "shop", chars=[V("point", 130), D("cheer", 400)], heading="Next: functions and data", detail="Like & subscribe for episode three.", sfx="sting")),
]

chapters = [{"at": "0:00", "title": C1}, {"at": "1:00", "title": C2}, {"at": "2:00", "title": C3}, {"at": "3:00", "title": C4}]
old = json.loads(OUT.read_text()) if OUT.exists() else {}
for c, o in zip(chapters, old.get("chapters", [])): c["at"] = o["at"]

summary = ("How to put your app on your own domain: A, CNAME and TXT records, why the bare domain can't have a CNAME, "
           "free HTTPS through ACME, and the platforms that run your server, as long as it listens on $PORT.")
desc_chapters = "\n".join(f"{c['at']} {c['title']}" for c in chapters)
SPRITES = ["vera_fold", "vera_point", "vera_explain", "darlene_nervous", "darlene_panic", "darlene_cheer", "meter_calm", "meter_alarm", "meter_zen"]
SFX = {"sting": -11, "whoosh": -15, "slam": -13, "scratch": -13, "alarm": -17, "till": -13, "sad": -11, "cheer": -14, "blip": -15, "type": -17}
TITLE = "How to Put Your App on Your Own Domain: DNS Records, Free HTTPS and Platforms That Run Your Server"
video = {
    "episode": 2,
    "series": "Hosting Nightmares",
    "title": TITLE,
    "summary": summary,
    "level": "beginner",
    "duration": old.get("duration", "4 min"),
    "durationIso": old.get("durationIso", "PT4M0S"),
    "thumbnail": f"videos/{SLUG}.png",
    "thumbnailAlt": "Pixel art: Vera, a hosting consultant with a tool bag, points furiously outside a dog-grooming salon while Darlene the groomer clutches her cheeks.",
    "thumb": ["YOUR OWN DOMAIN", "& A SERVER", "DNS records · free HTTPS · $2.19 to $7 a month"],
    "thumbArt": "street",
    "thumbCast": [["vera_point", 344], ["darlene_panic", 452]],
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
        "darlene": {"name": "Darlene", "voice": "03vEurziQfq3V8WZhQvn"},
        "meter": {"name": "The Meter", "voice": "xZOJqW4KGiIUDbmeUtiQ"},
    },
    "chapters": chapters,
    "youtube": {
        "title": TITLE,
        "description": (
            f"{summary}\n\n"
            "Hosting Nightmares • Hosting and deployment course, episode 2 of 5. Vera, a hosting consultant who has opinions about "
            "everything, rescues Suds, a dog-grooming salon whose new domain goes nowhere and whose booking server can't be reached. "
            "Every snippet on screen is a lesson card checked against the real tool (named-checkzone, Docker, Bun), and every price "
            "is checked against the provider's own pricing page, dated 17 December 2026.\n\n"
            f"Chapters\n{desc_chapters}\n\n"
            "Read the lessons and take the quick checks for free at https://dunderquest.com/learn/hosting/\n\n"
            "Like and subscribe for more Dunder Quest coding lessons! #DNS #WebHosting #Docker"
        ),
        "tags": ["custom domain", "dns records explained", "a record vs cname", "cname on root domain", "free https",
                 "lets encrypt", "render free tier", "railway pricing", "fly.io", "deploy a server", "dockerfile",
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
