---
name: make-short
description: End-to-end workflow for creating, verifying, rendering, previewing, and uploading a Dunder Quest YouTube Short. Activate whenever the user asks to make, build, script, render, tweak, or upload a YouTube Short or episode in a Shorts series.
---

# Making a Dunder Quest YouTube Short

Always read `games/<game>/AGENTS.md` (for homage limits and character cast), `docs/decisions/shorts.md`, and `content/shorts/README.md` ("What went wrong last time") before writing a Short. Use `content/shorts/rust/curb-rewrite-python-index/` as the canonical visual and structural reference template.

## 1. Script, Truth Check, and Metadata (`short.json` + `verify.ts`)

- **Folder:** `content/shorts/<topic>/<short>/` where `<topic>` is in `content/topics.json` and `<short>` starts with the game's `shorts` prefix from `games/<game>/game.json` (`curb-`, `dq-`, `flatmates-`, `prince-`, `join-`, `greedy-`, `shell-`, `nothing-`, `who-`, `grid-`).
- **Structure:** Hook on screen from frame 0, trap first, real fix shown working, ~45–52 s total, seamless 0.4 s loop fade back to frame 0.
- **Real, always:** Write `verify.ts` to run every snippet, error diagnostic, stdout, timing, or number through the real tool (`rustc`, `python3 -W error`, `node`, `sqlite3`, `bash`, `git`, `docker`, Chrome) and fail on any mismatch. Never guess compiler output or character counts.
- **Metadata (`short.json`):**
  - `"level"`: `"beginner"`, `"intermediate"`, or `"advanced"`.
  - `"url"`: `"dunderquest.com"`.
  - `"youtube.title"`: ≤ 70 characters including 1–2 hashtags; zero `<` or `>`.
  - `"youtube.description"`: lesson + plain-text code (zero `<` or `>`, use `→` for arrows), blank line, Like & Subscribe invite + `https://dunderquest.com/`.
  - `"youtube.tags"`: 5–15 searchable phrases + game name + `Dunder Quest`.
  - `"youtube.playlists"`: `["Shorts", "<Game Name>"]`.
  - `"youtube.video"`: `""` and `"youtube.published"`: `""` (until uploaded `--private`).
  - `"lesson"`: clean labelled code blocks for `/shorts/<topic>/`.

## 2. Visual Defaults (`page.html` + `art/`)

Follow `content/shorts/rust/curb-rewrite-python-index/page.html`:

- **Full-bleed 1080×1920 (zero dead black space):** Fill the entire frame with pre-blurred scene-synced ambient backdrops (`art/amb_*.jpg`, generated once via `ffmpeg` `gblur=sigma=18` at `540×960` — **never** live CSS `filter: blur()`, which slows software rendering).
- **Bespoke pixel-art cutaways:** Generate custom scene/gag art via `generate_image` (matching the game's pixel-art reference style, no text baked into generated images). Keep all Short art inside `<short>/art/`, never inside `games/*/assets/`.
- **Sleek floating captions (no bottom portrait/dialog box):** Float bold outlined word-by-word captions (`#subs`, Libre Franklin 900, thick black stroke) over a subtle bottom scrim on the scene strip, with a compact speaker pill (`BARRY` / `SHARON`, etc.). Give the reclaimed height to bigger artwork and larger, crisp monospace (`DejaVu Sans Mono`) code/diagnostic panels.
- **Safe zones:** Keep critical code, outputs, stamps, and captions clear of YouTube's right-hand `140 px` (`x <= 940`) and bottom mobile overlay (`y <= 1650`). Only non-essential decorative branding (`DUNDER QUEST` footer strip) sits in the bottom zone.
- **No Pixelify Sans** for headings, captions, numbers, or code (use Libre Franklin + `DejaVu Sans Mono`).
- **Generic Dunder Quest End Card + Like & Subscribe CTA:** Show **DUNDER QUEST** · *"Learn real code, free in your browser."* · **LIKE** + **SUBSCRIBE** buttons (crisp SVG icons) · **`dunderquest.com`** · *"Live playgrounds · quizzes · interactive lessons · no sign-up"*. Spoken final line: *"Like and subscribe for more one-minute coding lessons. Learn free at dunderquest.com."*

## 3. Voices, Render, Inspection, and Preview

1. **Tooling (if fresh VM):** Install `ffmpeg` (`sudo apt-get install -y ffmpeg`), Playwright Chromium (`cd content/shorts && bun install && content/shorts/node_modules/.bin/playwright install chromium`; restore `content/shorts/bun.lock` if Bun's lockfile version differs), and `pip install -q google-api-python-client google-auth-oauthlib` for uploads.
2. **Voices:** Run `python3 content/shorts/voice.py <short> --prune`. It automatically uses `OPENROUTER_API_KEY` or `ELEVEN_RAW_API_KEY` / `ELEVENLABS_API_KEY` (already saved in cloud environments, using ElevenLabs `eleven_v4` with concurrency capped at 2).
3. **Inspect stills first:** Run `bun content/shorts/render.ts <short> --stills` (and `--at <t>` for freeze frames/cutaways), then inspect the contact sheet and key full-res stills with `view_file`. Fix any clipping, overlap, ghosting, or cropping before full render.
4. **Full render:** Run `bun content/shorts/render.ts <short>` (uses parallel CDP JPEG-95 + exact DOM deduplication + single-pass `ffmpeg -preset fast`, ~2 min). Verify `out/<short>.mp4` duration, resolution (`1080×1920`), and frame count with `ffprobe`, and run `python3 scripts/youtube_upload.py <short> --dry-run`.
5. **Show Rob before uploading:** Build a self-contained `540×960` base64 HTML `<video controls loop>` preview artifact in the conversation artifact directory and embed it inline (`<agent-embed src="file://.../watch_short.html"></agent-embed>`) so Rob can watch and listen first.

## 4. Upload (`--private` for Exuvia) & Auto-Merge PR

Once Rob approves the preview:

1. **Private upload:** Stage `$DQ_YT_TOKEN_JSON` into a `0600` temp directory (`mktemp -d`, cleaned up via `trap ... EXIT`, never printed or committed) and run:
   ```sh
   DQ_YOUTUBE_DIR="$YT_DIR" python3 scripts/youtube_upload.py <short> --private --yes
   ```
   This writes `"video": "<id>"` into `short.json` while keeping `"published": ""` so Exuvia's `auto_drip_publish` publishes it on the 1–2/day drip cadence and the daily `14:15 UTC` site rebuild lists it automatically.
   *(If replacing an earlier private draft, delete the old private video ID via the YouTube API so Exuvia never sees duplicates.)*
2. **Record & check:** Add a row to `content/shorts/README.md`, then run `bun content/shorts/<topic>/<short>/verify.ts`, `bun scripts/check_games.ts`, and `bun test site`.
3. **PR & auto-merge:** Branch off `main`, commit (excluding git-ignored `out/`), push, open a PR with `gh pr create`, enable squash auto-merge (`gh pr merge <num> --auto --squash`), and watch CI to green.
