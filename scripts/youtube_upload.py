"""Upload a game's trailer to the @dunderquest channel through the YouTube
Data API v3, from a terminal: the video, its thumbnail, its playlists.

    mise exec -- python scripts/youtube_upload.py who --dry-run
    mise exec -- python scripts/youtube_upload.py who

Run from the repo root. The title, description, tags and playlist are the
ones on /brand/youtube/: the script builds the site to a scratch folder with
bun and reads brand/youtube/uploads.json from it (or give --site with a
built site). The video and thumbnail are the game's trailer/out/ files,
named in that JSON; --video and --thumbnail point elsewhere.

Credentials live outside the repo, in ~/.config/dunder-quest/ (or
$DQ_YOUTUBE_DIR):
  youtube_client.json  the "Desktop app" OAuth client from the Google Cloud
                       project "dunder-quest", with the YouTube Data API v3
                       enabled
  youtube_token.json   written after the first sign-in, which opens the
                       browser once: pick the @dunderquest channel there
Neither is ever printed.

The script checks that the signed-in channel is @dunderquest, shows the
form and asks before uploading. YouTube locks videos uploaded through an
unaudited API project to private; if that happens the script says so, and
the video has to be made public in YouTube Studio.

Needs: pip install google-api-python-client google-auth-oauthlib
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG = Path(os.environ.get("DQ_YOUTUBE_DIR") or Path.home() / ".config" / "dunder-quest")
CLIENT = CONFIG / "youtube_client.json"
TOKEN = CONFIG / "youtube_token.json"
SCOPES = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube"]
CHANNEL = "@dunderquest"
# UPLOAD_SETTINGS in site/build.ts: Gaming, English, not made for kids,
# no altered or synthetic content.
CATEGORY_GAMING = "20"
LANGUAGE = "en"
TRAILERS_PLAYLIST = "Trailers"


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
        sys.exit(f"No upload form for {game!r}. Games: {', '.join(forms)}")
    return forms[game]


def probe(video: Path) -> str:
    if not shutil.which("ffprobe"):
        return "(ffprobe not found)"
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
         "stream=width,height,r_frame_rate:format=duration", "-of", "json", str(video)],
        capture_output=True, text=True, check=True).stdout
    info = json.loads(out)
    s = info["streams"][0]
    num, den = (int(x) for x in s["r_frame_rate"].split("/"))
    return f"{s['width']}×{s['height']}, {num / den:g} fps, {float(info['format']['duration']):.2f} s"


def credentials():
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from google_auth_oauthlib.flow import InstalledAppFlow

    creds = None
    if TOKEN.exists():
        creds = Credentials.from_authorized_user_file(str(TOKEN), SCOPES)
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


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("game", help="the game's folder under games/, e.g. who")
    ap.add_argument("--site", help="a site already built with bun site/build.ts")
    ap.add_argument("--video", help="the video file (default: the 4K master named on /brand/youtube/)")
    ap.add_argument("--thumbnail", help="the thumbnail PNG (default: the one beside the master)")
    ap.add_argument("--privacy", default="public", choices=["public", "unlisted", "private"])
    ap.add_argument("--dry-run", action="store_true", help="show the form and check the files; upload nothing")
    ap.add_argument("--yes", action="store_true", help="don't ask before uploading")
    args = ap.parse_args()

    form = load_form(args.game, args.site)
    video = Path(args.video) if args.video else ROOT / form["master"]
    thumb = Path(args.thumbnail) if args.thumbnail else ROOT / form["thumbnail"]
    for f in (video, thumb):
        if not f.is_file():
            sys.exit(f"Missing {f}")
    if thumb.stat().st_size > 2 * 1024 * 1024:
        sys.exit(f"{thumb} is over YouTube's 2 MB thumbnail limit")

    print(f"\n{form['name']} trailer")
    print(f"  Title:       {form['title']}")
    print(f"  Description: {len(form['description'])} characters, first line: {form['description'].splitlines()[0][:80]}...")
    print(f"  Tags:        {', '.join(form['tags'])}")
    print(f"  Video:       {video} ({video.stat().st_size / 1e6:.1f} MB; {probe(video)})")
    print(f"  Thumbnail:   {thumb}")
    print(f"  Playlists:   {TRAILERS_PLAYLIST}, {form['playlist']}")
    print(f"  Visibility:  {args.privacy}; Gaming; English; not made for kids; no altered or synthetic content")
    if form["video"]:
        print(f"\nNote: site/build.ts already has a video ID for it: {form['video']}. Uploading again makes a second copy.")
    if args.dry_run:
        return

    from googleapiclient.discovery import build

    yt = build("youtube", "v3", credentials=credentials())
    mine = yt.channels().list(part="snippet", mine=True).execute().get("items", [])
    handle = mine[0]["snippet"].get("customUrl", "") if mine else ""
    if handle.lower() != CHANNEL:
        sys.exit(f"Signed in to {handle or 'no channel'}, not {CHANNEL}. Delete {TOKEN} and sign in again, "
                 f"choosing {CHANNEL}.")
    print(f"\nSigned in to {mine[0]['snippet']['title']} ({handle}).")
    if not args.yes and input(f"Upload it to {CHANNEL} as {args.privacy}? Type yes: ").strip().lower() != "yes":
        sys.exit("Nothing uploaded.")

    body = {
        "snippet": {
            "title": form["title"], "description": form["description"], "tags": form["tags"],
            "categoryId": CATEGORY_GAMING, "defaultLanguage": LANGUAGE, "defaultAudioLanguage": LANGUAGE,
        },
        "status": {
            "privacyStatus": args.privacy, "selfDeclaredMadeForKids": False, "containsSyntheticMedia": False,
        },
    }
    print("Uploading the video")
    vid = upload(yt, video, body)
    print(f"  video ID {vid}")

    from googleapiclient.http import MediaFileUpload
    print("Setting the thumbnail")
    yt.thumbnails().set(videoId=vid, media_body=MediaFileUpload(str(thumb), mimetype="image/png")).execute()

    for title in (TRAILERS_PLAYLIST, form["playlist"]):
        pid = ensure_playlist(yt, title)
        yt.playlistItems().insert(part="snippet", body={
            "snippet": {"playlistId": pid, "resourceId": {"kind": "youtube#video", "videoId": vid}},
        }).execute()
        print(f"Added to {title!r}")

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
    if args.privacy != "private" and status.get("privacyStatus") == "private":
        print("\nYouTube locked it to private: the API project hasn't passed YouTube's audit, so videos it "
              "uploads stay private. Switch it to Public in YouTube Studio (Content → Visibility), or have "
              "the project audited.")
    print(f"\nWatch: https://www.youtube.com/watch?v={vid}")
    print(f"Next: put {vid} in the game's ..._TRAILER_ID in site/build.ts.")


if __name__ == "__main__":
    main()
