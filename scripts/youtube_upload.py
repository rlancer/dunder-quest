"""Upload a game's trailer or a YouTube Short to the @dunderquest channel
through the YouTube Data API v3, from a terminal: the video, its thumbnail
(trailers), its playlists.

    mise exec -- python scripts/youtube_upload.py who --dry-run
    mise exec -- python scripts/youtube_upload.py who
    mise exec -- python scripts/youtube_upload.py grid-center-a-div --dry-run
    mise exec -- python scripts/youtube_upload.py grid-center-a-div      # public
    mise exec -- python scripts/youtube_upload.py grid-center-a-div --private
    mise exec -- python scripts/youtube_upload.py grid-center-a-div --publish-at 2026-12-20T15:00:00Z
    mise exec -- python scripts/youtube_upload.py grid-center-a-div --publish
    mise exec -- python scripts/youtube_upload.py grid-center-a-div --update
    mise exec -- python scripts/youtube_upload.py auth-sso-explained --captions   # a Video's .srt

Run from the repo root. The name is a game's folder under games/ or a
Short's under content/shorts/<topic>/.

A trailer's title, description, tags and playlist are the ones on
/brand/youtube/: the script builds the site to a scratch folder with bun and
reads brand/youtube/uploads.json from it (or give --site with a built site).
The video and thumbnail are the game's trailer/out/ files, named in that
JSON. A Short's form is the "youtube" block of its content/shorts/<topic>/<short>/short.json
(title, description, tags, playlists), and its video is the render,
content/shorts/<topic>/<short>/out/<short>.mp4; the script checks it's vertical and three
minutes or less, so YouTube makes it a Short. A Short has no thumbnail of
its own. --video and --thumbnail point elsewhere.

A Short is held to the checklist in content/shorts/README.md before anything is
sent (the link to its game in the description, a hashtag, the Shorts
playlist...), goes up public (Rob, 10 December 2026: Shorts are public by default), or
drip-scheduled with --publish-at YYYY-MM-DDTHH:MM:SSZ (uploaded private with
status.publishAt so future Shorts go live 1-2/day instead of all at once), and
its video ID and the day it went public are written back into its short.json.
--private uploads it private instead, --publish makes one that's up public
later, and --update sends an edited title, description and tags to a video
that's already up (a trailer's too).

Credentials live outside the repo, in ~/.config/dunder-quest/ (or
$DQ_YOUTUBE_DIR):
  youtube_client.json  the "Desktop app" OAuth client from the Google Cloud
                       project "dunder-quest", with the YouTube Data API v3
                       enabled
  youtube_token.json   written after the first sign-in, which opens the
                       browser once: pick the @dunderquest channel there
Neither is ever printed.

The script checks that the signed-in channel is @dunderquest, shows the
form and asks before uploading. YouTube can lock videos uploaded through an
unaudited API project to private (it didn't for ours, December 2026); if
that happens the script says so, and the video has to be made public in
YouTube Studio.

Needs: pip install google-api-python-client google-auth-oauthlib
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG = Path(os.environ.get("DQ_YOUTUBE_DIR") or Path.home() / ".config" / "dunder-quest")
CLIENT = CONFIG / "youtube_client.json"
TOKEN = CONFIG / "youtube_token.json"
CAPTION_NAME = "English"
# youtube.force-ssl is the one captions.insert accepts; a token signed in before December 2026 lacks it.
SCOPES = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube",
          "https://www.googleapis.com/auth/youtube.force-ssl"]
CAPTIONS_SCOPE = SCOPES[2]
CHANNEL = "@dunderquest"
# UPLOAD_SETTINGS in site/pages/brand/kit.ts: Gaming, English, not made for kids,
# no altered or synthetic content.
CATEGORY_GAMING = "20"
# A Short is a lesson first: Education, so it's offered beside other
# lessons. A short.json can say otherwise with "category".
CATEGORY_EDUCATION = "27"
CATEGORIES = {CATEGORY_GAMING: "Gaming", CATEGORY_EDUCATION: "Education"}
SHORTS_PLAYLIST = "Shorts"
LANGUAGE = "en"
TRAILERS_PLAYLIST = "Trailers"
PUBLISH_AT_RE = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$")


def parse_publish_at(raw: str, now: datetime | None = None) -> str:
    """Validate a UTC ISO-8601 timestamp (YYYY-MM-DDTHH:MM:SSZ) for YouTube scheduled publishing."""
    if not PUBLISH_AT_RE.match(raw):
        sys.exit(
            f"Invalid --publish-at {raw!r}: expected UTC timestamp YYYY-MM-DDTHH:MM:SSZ "
            "(for example 2026-12-20T15:00:00Z)."
        )
    try:
        when = datetime.strptime(raw, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
    except ValueError as err:
        sys.exit(f"Invalid --publish-at {raw!r}: {err}")
    current = now or datetime.now(timezone.utc)
    if when <= current:
        sys.exit(f"--publish-at {raw!r} must be in the future (UTC).")
    return raw


def load_short(name: str) -> dict | None:
    # A Short's folder is content/shorts/<topic>/<name>/, whichever topic it's under.
    found = sorted((ROOT / "content" / "shorts").glob(f"*/{name}/short.json"))
    if not found:
        return None
    path = found[0]
    data = json.loads(path.read_text(encoding="utf-8"))
    yt = data.get("youtube")
    if not yt:
        sys.exit(f"{path} has no \"youtube\" block (title, description, tags, playlists) to upload it with.")
    for key in ("title", "description", "tags", "playlists"):
        if not yt.get(key):
            sys.exit(f"{path}: its \"youtube\" block has no {key!r}.")
    return {
        "kind": "Short", "name": name, "title": yt["title"], "description": yt["description"],
        "tags": yt["tags"], "playlists": yt["playlists"], "video": yt.get("video", ""),
        "master": f"{path.parent.relative_to(ROOT).as_posix()}/out/{name}.mp4", "thumbnail": None, "path": path,
        "category": str(yt.get("category", CATEGORY_EDUCATION)), "url": data.get("url", ""),
        "next": "add {vid} to the table in content/shorts/README.md (its short.json has it already).",
    }


def check_short(form: dict) -> list[str]:
    """The upload half of the checklist in content/shorts/README.md."""
    problems = []
    url = form["url"].removeprefix("https://").rstrip("/")
    if not url:
        problems.append('short.json has no "url" (the game\'s page, e.g. dunderquest.com/grid).')
    elif f"https://{url}" not in form["description"]:
        problems.append(f"The description doesn't link the game: put https://{url}/ in it, so a viewer can play.")
    if "\n\n" not in form["description"]:
        problems.append("The description is one paragraph: the lesson first, then a blank line and the game's link.")
    if "#" not in form["title"] + form["description"]:
        problems.append("No hashtag: put one or two (#css, #git...) in the title or the description.")
    if SHORTS_PLAYLIST not in form["playlists"] or len(form["playlists"]) < 2:
        problems.append(f"Playlists should be {SHORTS_PLAYLIST!r} and the game's own.")
    if len(form["title"]) > 70:
        problems.append(f"The title is {len(form['title'])} characters: a Short's title is cut at about 70 on a phone.")
    if any(c in form["title"] + form["description"] for c in "<>"):
        problems.append("The title or description has a < or >, which YouTube refuses (invalidDescription): write an arrow as → and leave shell redirects out.")
    if not 5 <= len(form["tags"]) <= 15:
        problems.append(f"{len(form['tags'])} tags: give 5 to 15, the words people search for the lesson.")
    if sum(len(t) + (2 if " " in t else 0) for t in form["tags"]) + len(form["tags"]) > 500:
        problems.append("The tags are over YouTube's 500 characters.")
    return problems


def load_video(name: str) -> dict | None:
    # A long-form lesson video's folder is content/videos/<topic>/<name>/.
    found = sorted((ROOT / "content" / "videos").glob(f"*/{name}/video.json"))
    if not found:
        return None
    path = found[0]
    data = json.loads(path.read_text(encoding="utf-8"))
    yt = data.get("youtube")
    if not yt:
        sys.exit(f"{path} has no \"youtube\" block (title, description, tags, playlists) to upload it with.")
    for key in ("title", "description", "tags", "playlists"):
        if not yt.get(key):
            sys.exit(f"{path}: its \"youtube\" block has no {key!r}.")
    thumb = f"site/static/img/{data['thumbnail']}" if data.get("thumbnail") else None
    return {
        "kind": "Video", "name": name, "title": yt["title"], "description": yt["description"],
        "tags": yt["tags"], "playlists": yt["playlists"], "video": yt.get("video", ""),
        "master": f"{path.parent.relative_to(ROOT).as_posix()}/out/{name}.mp4", "thumbnail": thumb, "path": path,
        "category": str(yt.get("category", CATEGORY_EDUCATION)), "url": data.get("url", "dunderquest.com"),
        "next": "commit {vid} and its published date in video.json so /learn/<topic>/ embeds it.",
    }


def check_video(form: dict) -> list[str]:
    problems = []
    if "https://dunderquest.com/" not in form["description"]:
        problems.append("The description should link https://dunderquest.com/ so viewers can follow the lessons.")
    if "0:00" not in form["description"]:
        problems.append("Include YouTube chapter timestamps starting at 0:00 in the description.")
    if any(c in form["title"] + form["description"] for c in "<>"):
        problems.append("The title or description has a < or >, which YouTube refuses (invalidDescription).")
    if not 5 <= len(form["tags"]) <= 15:
        problems.append(f"{len(form['tags'])} tags: give 5 to 15 search terms.")
    if sum(len(t) + (2 if " " in t else 0) for t in form["tags"]) + len(form["tags"]) > 500:
        problems.append("The tags are over YouTube's 500 characters.")
    if not form["thumbnail"]:
        problems.append("video.json needs a custom 1920x1080 PNG thumbnail under site/static/img/.")
    return problems


def record_video_id(form: dict, vid: str) -> None:
    text = form["path"].read_text(encoding="utf-8")
    if '"video": ""' in text:
        form["path"].write_text(text.replace('"video": ""', f'"video": "{vid}"', 1), encoding="utf-8", newline="\n")
        print(f"Wrote {vid} into {form['path'].relative_to(ROOT)}")
    else:
        print(f'Put {vid} in the "video" of {form["path"].relative_to(ROOT)} by hand.')


def record_published(form: dict) -> None:
    """Record the day a Short or long-form Video went public into its metadata JSON."""
    text = form["path"].read_text(encoding="utf-8")
    vid = form["video"]
    today = time.strftime("%Y-%m-%d")
    if '"published": ""' in text:
        form["path"].write_text(text.replace('"published": ""', f'"published": "{today}"', 1), encoding="utf-8", newline="\n")
        print(f'Wrote "published": "{today}" into {form["path"].relative_to(ROOT)}.')
        return
    if '"published"' in text:
        return
    if f'"video": "{vid}"' in text:
        text = text.replace(f'"video": "{vid}"', f'"video": "{vid}",\n    "published": "{today}"', 1)
        form["path"].write_text(text, encoding="utf-8", newline="\n")
        print(f'Wrote "published": "{today}" into {form["path"].relative_to(ROOT)}.')
    else:
        print(f'Put "published": "{today}" in the "youtube" block of {form["path"].relative_to(ROOT)} by hand.')


def load_form(game: str, site: str | None) -> dict:
    if site:
        path = Path(site) / "brand" / "youtube" / "uploads.json"
    else:
        out = Path(tempfile.mkdtemp(prefix="dq_site_"))
        print(f"Building the site into {out} ...")
        subprocess.run(["bun", "site/build.ts", str(out)], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
        path = out / "brand" / "youtube" / "uploads.json"
    forms = json.loads(path.read_text(encoding="utf-8"))
    if game not in forms:
        shorts = sorted(p.parent.name for p in (ROOT / "content" / "shorts").glob("*/*/short.json"))
        sys.exit(f"No upload form for {game!r}. Games: {', '.join(forms)}. Shorts: {', '.join(shorts)}")
    form = dict(forms[game])
    form.update(kind="trailer", playlists=[TRAILERS_PLAYLIST, form["playlist"]], category=CATEGORY_GAMING,
                next="put {vid} in the game's game.json, as trailer.youtube.")
    return form


def probe(video: Path) -> dict | None:
    if not shutil.which("ffprobe"):
        return None
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
         "stream=width,height,r_frame_rate:format=duration", "-of", "json", str(video)],
        capture_output=True, text=True, check=True).stdout
    info = json.loads(out)
    s = info["streams"][0]
    num, den = (int(x) for x in s["r_frame_rate"].split("/"))
    return {"width": s["width"], "height": s["height"], "fps": num / den,
            "duration": float(info["format"]["duration"])}


def describe(p: dict | None) -> str:
    if not p:
        return "ffprobe not found"
    return f"{p['width']}×{p['height']}, {p['fps']:g} fps, {p['duration']:.2f} s"


def credentials():
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from google_auth_oauthlib.flow import InstalledAppFlow

    creds = None
    if TOKEN.exists():
        # The token keeps the scopes it was granted (a refresh may not ask for more).
        creds = Credentials.from_authorized_user_file(str(TOKEN))
    if creds and creds.valid:
        return creds
    if creds and creds.expired and creds.refresh_token:
        try:
            creds.refresh(Request())
        except Exception:  # a revoked or week-old testing token: sign in again
            creds = None
    if not creds or not creds.valid:
        if not CLIENT.exists():
            sys.exit(f"No OAuth client at {CLIENT}. Download the Desktop app client's JSON from the "
                     "Google Cloud project 'dunder-quest' (Credentials) and save it there.")
        print(f"Opening the browser to sign in. Choose the {CHANNEL} channel, not a personal one.")
        creds = InstalledAppFlow.from_client_secrets_file(str(CLIENT), SCOPES).run_local_server(port=0)
    CONFIG.mkdir(parents=True, exist_ok=True)
    TOKEN.write_text(creds.to_json(), encoding="utf-8")
    try:
        TOKEN.chmod(0o600)
    except OSError:
        pass
    return creds


def find_playlist(yt, title: str) -> str | None:
    token = None
    while True:
        res = yt.playlists().list(part="snippet", mine=True, maxResults=50, pageToken=token).execute()
        for item in res.get("items", []):
            if item["snippet"]["title"] == title:
                return item["id"]
        token = res.get("nextPageToken")
        if not token:
            return None


def ensure_playlist(yt, title: str) -> str:
    found = find_playlist(yt, title)
    if found:
        return found
    print(f"Making the public playlist {title!r}")
    res = yt.playlists().insert(part="snippet,status", body={
        "snippet": {"title": title, "defaultLanguage": LANGUAGE},
        "status": {"privacyStatus": "public"},
    }).execute()
    return res["id"]


def add_to_playlist(yt, pid: str, vid: str, title: str) -> None:
    # Straight after a playlist is made or a video uploaded, YouTube sometimes
    # answers 409 "already exists" or 404 for an item that isn't there (it did
    # for the first Short, December 2026); the same request a little later
    # works. Try a few times, then say so rather than stop before processing.
    from googleapiclient.errors import HttpError

    for tries in range(6):
        try:
            yt.playlistItems().insert(part="snippet", body={
                "snippet": {"playlistId": pid, "resourceId": {"kind": "youtube#video", "videoId": vid}},
            }).execute()
            print(f"Added to {title!r}")
            return
        except HttpError as e:
            if e.resp.status not in (404, 409, 500, 503) or tries == 5:
                print(f"Couldn't add it to {title!r} ({e.resp.status}); add it in YouTube Studio.")
                return
            time.sleep(5 * (tries + 1))


def upload(yt, video: Path, body: dict) -> str:
    from googleapiclient.errors import HttpError
    from googleapiclient.http import MediaFileUpload

    media = MediaFileUpload(str(video), mimetype="video/mp4", chunksize=8 * 1024 * 1024, resumable=True)
    req = yt.videos().insert(part="snippet,status", body=body, media_body=media)
    response, tries = None, 0
    while response is None:
        try:
            status, response = req.next_chunk()
            if status:
                print(f"  uploaded {status.progress() * 100:.0f}%")
        except HttpError as e:
            if e.resp.status not in (500, 502, 503, 504) or tries >= 5:
                raise
            tries += 1
            print(f"  server error {e.resp.status}, retrying ({tries}/5)")
            time.sleep(2 ** tries)
    return response["id"]


def youtube():
    from googleapiclient.discovery import build

    yt = build("youtube", "v3", credentials=credentials())
    mine = yt.channels().list(part="snippet", mine=True).execute().get("items", [])
    handle = mine[0]["snippet"].get("customUrl", "") if mine else ""
    if handle.lower() != CHANNEL:
        sys.exit(f"Signed in to {handle or 'no channel'}, not {CHANNEL}. Delete {TOKEN} and sign in again, "
                 f"choosing {CHANNEL}.")
    print(f"\nSigned in to {mine[0]['snippet']['title']} ({handle}).")
    return yt


def snippet(form: dict) -> dict:
    return {
        "title": form["title"], "description": form["description"], "tags": form["tags"],
        "categoryId": form["category"], "defaultLanguage": LANGUAGE, "defaultAudioLanguage": LANGUAGE,
    }


def publicly_visible(vid: str) -> bool:
    # YouTube's oEmbed answers for public and unlisted videos only: a check
    # from outside, signed in as nobody.
    import urllib.error
    import urllib.request
    try:
        with urllib.request.urlopen(f"https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v={vid}", timeout=20) as r:
            return r.status == 200
    except urllib.error.URLError:
        return False


def set_captions(yt, vid: str, srt: Path) -> str | None:
    """Upload an .srt as the video's English caption track, replacing our earlier one.
    Returns why it couldn't, or None."""
    from googleapiclient.errors import HttpError
    from googleapiclient.http import MediaFileUpload

    media = MediaFileUpload(str(srt), mimetype="application/octet-stream")
    try:
        tracks = yt.captions().list(part="snippet", videoId=vid).execute().get("items", [])
    except HttpError as e:
        if e.resp.status == 403 and b"insufficient" in e.content.lower():
            return (f"The YouTube token can't manage captions: it needs the {CAPTIONS_SCOPE} scope. Sign in "
                     f"again with it (delete {TOKEN} and run this script, or add it to the gcloud --scopes "
                     "in docs/decisions/shorts.md and update DQ_YT_TOKEN_JSON), then run --captions.")
        raise
    ours = [t for t in tracks if t["snippet"].get("trackKind") == "standard"
            and t["snippet"].get("language") == LANGUAGE and t["snippet"].get("name") == CAPTION_NAME]
    if ours:
        yt.captions().update(part="snippet", body={"id": ours[0]["id"], "snippet": {"isDraft": False}},
                             media_body=media).execute()
        print(f"  captions: replaced the {CAPTION_NAME!r} track")
    else:
        yt.captions().insert(part="snippet", body={"snippet": {
            "videoId": vid, "language": LANGUAGE, "name": CAPTION_NAME, "isDraft": False}},
            media_body=media).execute()
        print(f"  captions: added the {CAPTION_NAME!r} track")
    return None


def captions_file(form: dict) -> Path:
    # render.ts writes <name>.srt beside the render, from the same timeline (--stills writes it too).
    return ROOT / form["master"].replace(".mp4", ".srt")


def change_existing(form: dict, args) -> None:
    vid = form["video"]
    yt = youtube()
    items = yt.videos().list(part="snippet,status", id=vid).execute().get("items", [])
    if not items:
        sys.exit(f"{vid} isn't on the channel (deleted?).")
    current = items[0]
    if args.update:
        print(f"Update {vid}:\n  {current['snippet']['title']}\n  -> {form['title']}")
        if not args.yes and input("Send the form's title, description, tags and category? Type yes: ").strip().lower() != "yes":
            sys.exit("Nothing changed.")
        yt.videos().update(part="snippet", body={"id": vid, "snippet": snippet(form)}).execute()
        print("Updated.")
        return
    status = current["status"]
    if status.get("privacyStatus") == "public":
        print(f"{vid} is already public.")
    else:
        print(f"Publish {vid} ({status.get('privacyStatus')}): {current['snippet']['title']}")
        if not args.yes and input("Make it public? Type yes: ").strip().lower() != "yes":
            sys.exit("Nothing changed.")
        keep = {k: status[k] for k in ("embeddable", "license", "publicStatsViewable",
                                       "selfDeclaredMadeForKids", "containsSyntheticMedia") if k in status}
        yt.videos().update(part="status", body={"id": vid, "status": {**keep, "privacyStatus": "public"}}).execute()
    time.sleep(3)
    after = yt.videos().list(part="status", id=vid).execute()["items"][0]["status"].get("privacyStatus")
    print(f"  visibility: {after}; seen from outside: {'yes' if publicly_visible(vid) else 'not yet'}")
    if after != "public":
        print("YouTube kept it private: switch it in YouTube Studio (Content → Visibility).")
    elif form["kind"] in ("Short", "Video"):
        record_published(form)
    print(f"Watch: https://www.youtube.com/{'shorts/' if form['kind'] == 'Short' else 'watch?v='}{vid}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("name", help="a game's folder under games/ (its trailer), e.g. who, "
                    "a Short under content/shorts/<topic>/, or a Video under content/videos/<topic>/")
    ap.add_argument("--site", help="a site already built with bun site/build.ts")
    ap.add_argument("--video", help="the video file (default: a trailer's 4K master named on "
                    "/brand/youtube/, a Short's or Video's render in its out/)")
    ap.add_argument("--thumbnail", help="the thumbnail PNG (default: a trailer's or Video's PNG; "
                    "a Short has none)")
    ap.add_argument("--privacy", choices=["public", "unlisted", "private"],
                    help="the upload's visibility (default: public)")
    ap.add_argument("--private", action="store_true",
                    help="upload private, to make public later with --publish (same as --privacy private)")
    ap.add_argument("--publish-at", metavar="YYYY-MM-DDTHH:MM:SSZ",
                    help="schedule upload to go public at this UTC time (uploads private with status.publishAt)")
    ap.add_argument("--dry-run", action="store_true", help="show the form and check the files; upload nothing")
    ap.add_argument("--publish", action="store_true", help="make the video that's already up public; upload nothing")
    ap.add_argument("--update", action="store_true",
                    help="send the form's title, description, tags and category to the video that's already up")
    ap.add_argument("--captions", action="store_true",
                    help="upload a long-form Video's .srt (from render.ts) as the English caption track of the "
                         "video that's already up, replacing ours if it's there; new uploads get it anyway")
    ap.add_argument("--yes", action="store_true", help="don't ask before changing anything on YouTube")
    args = ap.parse_args()

    form = load_short(args.name) or load_video(args.name) or load_form(args.name, args.site)
    short = form["kind"] == "Short"
    long_video = form["kind"] == "Video"
    privacy = "private" if args.private else (args.privacy or "public")
    publish_at = parse_publish_at(args.publish_at) if args.publish_at else None
    if publish_at:
        if args.publish:
            sys.exit("--publish and --publish-at cannot be used together (--publish makes an existing video public right away).")
        if args.update:
            sys.exit("--update only updates title, description, tags and category; drop --publish-at.")
        if args.privacy and args.privacy != "private":
            sys.exit("--publish-at requires private visibility (YouTube publishes from private at publishAt); omit --privacy or pass --private.")
        privacy = "private"
    if short:
        problems = check_short(form)
        if problems:
            sys.exit("The Short isn't ready (content/shorts/README.md has the checklist):\n  - " + "\n  - ".join(problems))
    if long_video:
        problems = check_video(form)
        if problems:
            sys.exit("The Video isn't ready:\n  - " + "\n  - ".join(problems))
    if args.captions:
        if not long_video:
            sys.exit("--captions is for long-form Videos (a Short's captions are drawn in the picture).")
        if not form["video"]:
            sys.exit(f"{form['name']} has no video ID yet: upload it first (a new upload gets its captions).")
        srt = captions_file(form)
        if not srt.is_file():
            sys.exit(f"Missing {srt} (make it: bun content/videos/render.ts {args.name} --stills)")
        if args.dry_run:
            print(f"Would upload {srt.relative_to(ROOT)} as the {CAPTION_NAME!r} captions of {form['video']}")
            return
        yt = youtube()
        if not args.yes and input(f"Upload {srt.name} as the captions of {form['video']}? Type yes: ").strip().lower() != "yes":
            sys.exit("Nothing changed.")
        problem = set_captions(yt, form["video"], srt)
        if problem:
            sys.exit(problem)
        return
    if args.publish or args.update:
        if not form["video"]:
            sys.exit(f"{form['name']} has no video ID yet: upload it first.")
        if args.dry_run:
            print(f"Would {'publish' if args.publish else 'update'} {form['video']}: {form['title']}")
            return
        change_existing(form, args)
        return
    video = Path(args.video) if args.video else ROOT / form["master"]
    thumb = Path(args.thumbnail) if args.thumbnail else (ROOT / form["thumbnail"] if form["thumbnail"] else None)
    for f in (video, thumb):
        if f and not f.is_file():
            if short and f == video:
                hint = f" (render it: bun content/shorts/render.ts {args.name})"
            elif long_video and f == video:
                hint = f" (render it: bun content/videos/render.ts {args.name})"
            elif long_video and f == thumb:
                hint = f" (render it: bun content/videos/render.ts {args.name} --thumb)"
            else:
                hint = ""
            sys.exit(f"Missing {f}{hint}")
    if thumb and thumb.stat().st_size > 2 * 1024 * 1024:
        sys.exit(f"{thumb} is over YouTube's 2 MB thumbnail limit")
    info = probe(video)
    if short:
        if not info:
            sys.exit("ffprobe is needed to check a Short is vertical and three minutes or less.")
        if info["height"] <= info["width"]:
            sys.exit(f"{video} is {describe(info)}: a Short must be vertical (or square) for YouTube to make it one.")
        if info["duration"] > 180:
            sys.exit(f"{video} is {info['duration']:.0f} s: YouTube makes a video a Short only if it's three minutes or less.")
    if long_video:
        if not info:
            sys.exit("ffprobe is needed to check a long-form video is landscape.")
        if info["width"] <= info["height"]:
            sys.exit(f"{video} is {describe(info)}: a long-form video lesson must be landscape (16:9).")
    if len(form["title"]) > 100:
        sys.exit(f"The title is {len(form['title'])} characters; YouTube allows 100.")
    if len(form["description"].encode("utf-8")) > 5000:
        sys.exit("The description is over YouTube's 5,000 bytes.")

    print(f"\n{form['name']} {form['kind']}")
    print(f"  Title:       {form['title']}")
    print(f"  Description: {len(form['description'])} characters, first line: {form['description'].splitlines()[0][:80]}...")
    print(f"  Tags:        {', '.join(form['tags'])}")
    print(f"  Video:       {video} ({video.stat().st_size / 1e6:.1f} MB; {describe(info)})")
    print(f"  Thumbnail:   {thumb or 'none (YouTube picks a frame)'}")
    print(f"  Playlists:   {', '.join(form['playlists'])}")
    vis_label = f"{privacy} (scheduled for {publish_at})" if publish_at else privacy
    print(f"  Visibility:  {vis_label}; {CATEGORIES.get(form['category'], form['category'])}; English; "
          "not made for kids; no altered or synthetic content")
    if form["video"]:
        print(f"\nNote: it already has a video ID: {form['video']}. Uploading again makes a second copy.")
    if args.dry_run:
        return

    yt = youtube()
    confirm_vis = f"private, scheduled for {publish_at}" if publish_at else privacy
    if not args.yes and input(f"Upload it to {CHANNEL} as {confirm_vis}? Type yes: ").strip().lower() != "yes":
        sys.exit("Nothing uploaded.")

    status_body: dict = {
        "privacyStatus": privacy, "selfDeclaredMadeForKids": False, "containsSyntheticMedia": False,
    }
    if publish_at:
        status_body["publishAt"] = publish_at
    body = {
        "snippet": snippet(form),
        "status": status_body,
    }
    print("Uploading the video")
    vid = upload(yt, video, body)
    print(f"  video ID {vid}")
    if short or long_video:
        record_video_id(form, vid)

    if thumb:
        from googleapiclient.http import MediaFileUpload
        print("Setting the thumbnail")
        yt.thumbnails().set(videoId=vid, media_body=MediaFileUpload(str(thumb), mimetype="image/png")).execute()

    if long_video and captions_file(form).is_file():
        print("Adding the captions")
        problem = set_captions(yt, vid, captions_file(form))
        if problem:
            print(f"  captions skipped: {problem}")

    for title in form["playlists"]:
        add_to_playlist(yt, ensure_playlist(yt, title), vid, title)

    print("Waiting for YouTube to process it", end="", flush=True)
    item = {}
    for _ in range(90):
        items = yt.videos().list(part="snippet,status,processingDetails", id=vid).execute().get("items", [])
        item = items[0] if items else {}
        state = item.get("processingDetails", {}).get("processingStatus")
        if state in ("succeeded", "failed", "terminated"):
            break
        print(".", end="", flush=True)
        time.sleep(10)
    print()
    status = item.get("status", {})
    print(f"  title:      {item.get('snippet', {}).get('title')}")
    print(f"  processing: {item.get('processingDetails', {}).get('processingStatus', 'unknown')}")
    print(f"  upload:     {status.get('uploadStatus')}")
    print(f"  visibility: {status.get('privacyStatus')}")
    if status.get("publishAt"):
        print(f"  scheduled:  {status['publishAt']}")
    if privacy != "private" and status.get("privacyStatus") == "private":
        print("\nYouTube locked it to private: the API project hasn't passed YouTube's audit, so videos it "
              "uploads stay private. Switch it to Public in YouTube Studio (Content → Visibility), or have "
              "the project audited.")
    if (short or long_video) and status.get("privacyStatus") == "public":
        form["video"] = vid
        seen = False
        for _ in range(6):  # oEmbed can take a moment to see a new video
            seen = publicly_visible(vid)
            if seen:
                break
            time.sleep(10)
        print(f"  seen from outside: {'yes' if seen else 'not yet'}")
        record_published(form)
    print(f"\nWatch: https://www.youtube.com/{'shorts/' + vid if short else 'watch?v=' + vid}")
    print(f"Next: {form['next'].format(vid=vid)}")
    if publish_at:
        target = form["path"].relative_to(ROOT) if form.get("path") else f"games/{form['name']}/game.json"
        print(f"Scheduled to go public at {publish_at}. Once it is live on YouTube, record \"published\": \"{publish_at[:10]}\" "
              f"in {target} (or run scripts/youtube_upload.py {form['name']} --publish).")
    elif short and privacy == "private":
        print(f"Then watch it on a phone, and make it public: scripts/youtube_upload.py {form['name']} --publish")


if __name__ == "__main__":
    main()
