# Topic written lessons & video courses

The specification and backfill playbook for a topic's written curriculum (`content/lessons/<topic>.json`) and paired long-form 16:9 video course (`content/videos/<topic>/<slug>/`).

**Reference implementation:** `mcp` ([content/lessons/mcp.json](../../content/lessons/mcp.json) + 5 episodes under `content/videos/mcp/`). Every other topic in `content/topics.json` can follow this exact pattern without touching site layout code.

---

## 1. The curriculum model

A complete topic curriculum pairs two formats that work together on `/learn/<topic>/` and `/learn/<topic>/<slug>/`:

1. **10–12 bite-sized written lessons** (`content/lessons/<topic>.json`): ordered strictly `beginner` → `intermediate` → `advanced`, rendered as a syllabus on `/learn/<topic>/` and one page per lesson at `/learn/<topic>/<slug>/` (`site/pages/lessons.ts`) with real verified code cards and interactive quick checks (`site/static/lesson-check.ts`).
2. **4–5 chaptered 16:9 long-form course videos** (`content/videos/<topic>/<slug>/`): published **publicly** on `@dunderquest` (not dripped), displayed in strict `Episode 1 → N` order on `/learn/<topic>/`, AND **embedded directly on every written lesson page** queued to the matching chapter timestamp (`data-yt-start`).

### Why 4–5 course videos across 12 lessons (not 12 separate videos)

- **Better YouTube discovery & watch time:** Each 2–5 minute video targets a distinct searched topic and forms a cohesive ~15–20 minute playlist without repeating intros/outros or cannibalizing closely related micro-lessons.
- **No burst throttling:** Publishing 4–5 flagship episodes avoids the impression throttling seen with large simultaneous upload bursts ([Shorts decisions](../decisions/shorts.md)).
- **Every written lesson page still has a video:** Each lesson in `content/lessons/<topic>.json` carries a `video: { slug, start, label }` pointer that cues the matching episode right to the exact chapter (`&start=<seconds>`).
- **Lean repo & voice budget:** Each episode commits ~3–6 MB of art + `.ogg` voice clips (~2,000–4,200 ElevenLabs characters). Shorts (`content/shorts/<topic>/`) stay the 1-minute single-gotcha format that funnels viewers into these course episodes.

---

## 2. Written lessons spec (`content/lessons/<topic>.json`)

Validated at load/test/build time by [`checkTopicLessons`](../../content/lessons/lessons.ts).

### Shape

```json
{
  "topic": "<topic>",
  "intro": "One-paragraph syllabus overview shown on /learn/<topic>/.",
  "specNote": "Targets <exact spec / language / runtime version>.",
  "lessons": [
    {
      "slug": "kebab-case-slug",
      "level": "beginner | intermediate | advanced",
      "title": "Short clear lesson title",
      "summary": "One-sentence takeaway for cards, search, and /teachers/.",
      "intro": "2–3 sentence framing paragraph at the top of /learn/<topic>/<slug>/.",
      "video": {
        "slug": "<topic>-<episode-slug>",
        "start": "1:09",
        "label": "Chapter heading shown above the inline player"
      },
      "cards": [
        {
          "id": "unique-anchor-slug",
          "kicker": "Wire format | SDK | Gotcha | Pattern",
          "title": "Focused concept heading",
          "lang": "JSON | TypeScript | HTTP | Shell",
          "code": ["line 1", "line 2"],
          "insight": "Plain-English explanation of why it works this way.",
          "warning": "Optional gotcha or spec security rule."
        }
      ],
      "checks": [
        {
          "prompt": "Concrete scenario question",
          "code": ["optional snippet"],
          "lang": "JSON",
          "options": ["Choice A", "Choice B", "Choice C", "Choice D"],
          "answer": 2,
          "hint": "Nudge without giving away the answer.",
          "explanation": "Why the right answer is right (and why the trap fails)."
        }
      ]
    }
  ]
}
```

### Content & quality rules

- **Monotonic progression:** Group lessons cleanly from `beginner` (2–3) → `intermediate` (4–5) → `advanced` (3–4). Never shuffle difficulties.
- **Stable slugs:** Once published, never rename a lesson `slug` (it is the public URL `/learn/<topic>/<slug>/`).
- **Cards & checks per lesson:** At least **2 cards** (3–4 is the sweet spot) and **2–3 quick checks** per lesson.
- **Balanced answer slots:** Distribute `answer` indices across `0`, `1`, `2` (and `3`); `checkTopicLessons` fails if fewer than 3 distinct slots are used across a topic bank.
- **Never teach anything that isn't real:** Pin the exact spec, standard, or runtime version in `specNote` and verify every snippet against official upstream docs or the real tool.
  - `content/lessons/lessons.ts` currently parses every `JSON` snippet with `JSON.parse` and every `TypeScript` snippet with `Bun.Transpiler`.
  - When backfilling other languages (`Python`, `JavaScript`, `Rust`, `SQL`, `CSS`, `Git`, `Shell`, `Dockerfile`, `RegExp`), add the language label to `LESSON_LANGS` in `content/lessons/lessons.ts` and add real syntax/runtime verification in `checkTopicLessons` or `site/pages/learn.test.ts` (e.g. `python3 -m py_compile`, `Bun.Transpiler` for JS, `sqlite3` / `bun:sqlite` for SQL, `new RegExp(...)` for regex, `rustc` for Rust).
- **Graceful unpublished video links:** `site/pages/lessons.ts` resolves `lesson.video.slug` via `topicVideos(key)`, which only returns videos that have both `youtube.video` and `youtube.published`. You can ship written lessons first and attach video embeds as episodes go live without broken players.

---

## 3. Long-form video course spec (`content/videos/<topic>/<slug>/`)

Validated by [`checkTopicVideo`](../../content/videos/videos.ts) and [`scripts/check_games.ts`](../../scripts/check_games.ts).

### Folder layout

```text
content/videos/<topic>/<slug>/
  video.json     # metadata, episode #, chapters, cast, snippets, beats, youtube block
  page.html      # 1920x1080 deterministic visual stage + setupThumb() thumbnail mode
  verify.ts      # truth check run automatically before every render
  art/           # 3-4 bespoke 16:9 illustrations (.jpg, ~700-950 KB each)
  voice/         # normalized -16 LUFS mono .ogg dialogue clips (committed)
  out/           # git-ignored renders (<slug>.mp4, <slug>.srt, stills.png, chapters.txt)

site/static/img/videos/<slug>.png   # custom 1920x1080 YouTube thumbnail (< 2 MB)
site/static/img/videos/<slug>.webp  # the 960x540 copy the site's pages show; --thumb writes both
```

Folder slugs must start with `<topic>-` (e.g. `mcp-complete-guide`, `sql-joins-explained`).

### Course arc & pacing

- **4–5 episodes per topic:**
  - **Episode 1 (`episode: 1`):** Flagship overview & end-to-end build (`~4–5 min`, `beginner`).
  - **Episodes 2–4 (`episode: 2..4`):** Focused deep dives grouping 2–3 related lessons each (`~2–3.5 min`, `intermediate`).
  - **Episode 5 (`episode: 5`):** Production / advanced finale covering edge cases, performance, security, or modern spec features (`~2–4 min`, `advanced`).
- **Chapters:** At least **3 chapters** per episode (`0:00` first, `M:SS` format). Chapters in `video.json` and `youtube.description` must match the exact measured timestamps printed by `render.ts --stills`!
- **Tight, conversational scripts:** 2–3 characters with distinct roles (curious junior asking real questions, calm expert teaching with concrete code, optional deadpan machine/sidekick). Target `tempo: 1.07`, ~2,000–4,200 characters per episode.

### Cast & voice uniqueness rule (mandatory)

Per [Generated art, music and sound](../decisions/assets-and-music.md):

- **Never reuse a voice across different characters.** `scripts/check_games.ts` checks every `content/videos/` cast against all `games/*/tools/voice.py`, `content/shorts/*/*/short.json`, and other `content/videos/` series.
- **Same character across episodes of one series is allowed** (tracked by `${video.series}:${who}`, e.g. `The Switchboard:toby` keeps `charlie` across Episodes 1–5).
- **Voice catalog note:** All 21 ElevenLabs premade voices are now claimed (18 in existing games/Shorts + `charlie`, `bella`, `river` for MCP's *The Switchboard*). Any **new character** for a new series must use a distinct voice from the **ElevenLabs Voice Library** (pass its `voice_id` in `video.json` — `content/videos/voice.py` resolves both names and raw `voice_id`s directly).
- **Backfilling an existing game's topic:** Either create a fresh course cast with new Voice Library voices, or — if reusing that game's own cast — update `scripts/check_games.ts` to allow matching the same character (`${game}:${who}`) while still blocking cross-character reuse, and follow `games/<game>/AGENTS.md` homage limits.

### Visual stage & thumbnail standards (`page.html`)

- **Resolution & frame rate:** `1920×1080`, `30 fps`, H.264 (`yuv420p`) + AAC 192k normalized to `-14 LUFS`.
- **Deterministic DOM for fast renders:** Do **not** use `<canvas>`, CSS `transition:`, or `@keyframes` in `page.html`. That enables `render.ts`'s identical-DOM frame deduplication (~90–92% of frames hardlinked), rendering a 2–4 minute 1080p MP4 in ~45–110 seconds.
- **4 clean stage modes:**
  1. `hero` — full-bleed 16:9 artwork + lower-left chapter intro card.
  2. `split` — left framed artwork monitor + key takeaway / warning badge; right syntax-highlighted code/wire inspector with highlighted focus lines (compact font automatically when > 16–18 lines so nothing clips).
  3. `diagram` — full-width 2- or 3-column comparison / architecture board over dimmed backdrop.
  4. `outro` — topic URL (`dunderquest.com/learn/<topic>`), lesson pills, and explicit **Like & Subscribe** CTA.
- **HUD & captions:** Top HUD bar (`Series · Ep N | Chapter` + segmented progress bar) and bottom floating word-by-word captions (color-coded speaker pill + bold outlined words over a subtle dark scrim, zero bulky dialog box).
- **Music you can hear:** a music bed at `gain_db` -26 is inaudible under -16 LUFS dialogue. Set `"duck": true` in `music` and a `gain_db` around -8, and `render.ts` keys a sidechain compressor off the voices, so the music carries the gaps and drops under every line.
- **Fonts:** Reference local repo fonts (`../../../../games/greedy/assets/fonts/PixelifySans.ttf` and `../../../../games/curb/assets/fonts/LibreFranklin.ttf`); `render.ts` injects `font-variant-ligatures: none` automatically.
- **Thumbnails (`setupThumb` + `--thumb`):** Left-aligned dark gradient scrim over hero art, cyan course pill top-left (`<TOPIC> COURSE · EPISODE N`), huge 2-line Pixelify Sans title, amber keyword sub-line, single-line `DUNDER QUEST` footer bar (`white-space: nowrap`), and character art unobstructed on the right. Must be PNG `< 2 MB` (`render.ts --thumb` enforces this). The site puts its yellow play mark on the bottom-left corner, so keep nothing there but the footer bar. A topic's first video also needs its key in `COURSE_TOPICS` (`site/static/social/bar.ts`); the build stops without it.

### Truth verification (`verify.ts`)

Every episode folder must include `verify.ts` (run automatically by `render.ts`). It must verify:
1. Cast voices match the series' assigned unique voices.
2. Every JSON / wire snippet parses cleanly and obeys protocol/format invariants.
3. Every code snippet compiles, transpiles, or executes against the real tool.
4. Every beat references valid `cast`, `art`, and `snippets` keys.

---

## 4. End-to-end production workflow

**Cloud-session gotchas** (December 2026):
- `render.ts` imports Playwright from `content/shorts/node_modules`, so run `cd content/shorts && bun install --frozen-lockfile` first. If that Playwright wants a newer headless shell than the container has (`Executable doesn't exist at /opt/pw-browsers/chromium_headless_shell-NNNN`), link the installed one under that name, for example `ln -s /opt/pw-browsers/chromium_headless_shell-1243 /opt/pw-browsers/chromium_headless_shell-1259`.
- `scripts/youtube_upload.py` needs `pip install google-api-python-client google-auth-oauthlib`.
- **YouTube quota:** the API allows 10,000 units a day, reset at midnight Pacific. An upload costs 1,600, and the thumbnail, captions, playlists and a delete cost 50 to 400 each, so on paper a day holds only a few uploads. In practice all five *Token's Eleven* episodes went up with their extras within about two hours on 21 December 2026 (Pacific), so it's worth trying more than one. Check the remaining quota before a re-upload. If it runs out mid-upload, the video is already up: record its ID by hand and finish the rest after the reset. A video's file can't be replaced; a new cut is a new upload, and the old one is deleted after the new one is live.


1. **Plan the topic arc:** Outline 10–12 written lessons (`beginner` → `intermediate` → `advanced`) and group them into 4–5 video episodes. Verify every technical claim against official docs or the real tool.
2. **Write the written lessons:** Create `content/lessons/<topic>.json` (copy `content/lessons/mcp.json` for structure). If adding new code languages, extend `LESSON_LANGS` + validation in `content/lessons/lessons.ts`.
3. **Generate episode artwork:** Create 3–4 cohesive 16:9 illustrations per episode (matching the topic's visual world, no baked-in text) and place them in `content/videos/<topic>/<slug>/art/`.
4. **Author each episode:** Write `video.json` (with `"episode": 1..N`), `page.html`, and `verify.ts`.
5. **Verify & inspect thumbnails:**
   ```bash
   bun content/videos/<topic>/<slug>/verify.ts
   bun content/videos/render.ts <slug> --thumb
   ```
   Open `site/static/img/videos/<slug>.png` and verify zero text wrapping, clean contrast, and unobstructed artwork.
6. **Synthesize voices** (uses `ELEVEN_RAW_API_KEY` / `ELEVENLABS_API_KEY` or `OPENROUTER_API_KEY`):
   ```bash
   python3 content/videos/voice.py <slug>
   python3 content/videos/listen.py <slug>   # hears whether each clip says what's written, and only once
   ```
7. **Generate contact sheet & lock exact chapters:**
   ```bash
   bun content/videos/render.ts <slug> --stills
   ```
   Inspect `content/videos/<topic>/<slug>/out/stills.png` for any code clipping or caption overlap. Copy the exact printed `duration`, `durationIso`, and `Chapters:` timestamps back into `video.json` and `youtube.description`.
8. **Render the 1080p MP4:**
   ```bash
   bun content/videos/render.ts <slug>
   ```
9. **Publish publicly to YouTube (no drip):**
   ```bash
   python3 scripts/youtube_upload.py <slug> --dry-run
   python3 scripts/youtube_upload.py <slug> --yes
   ```
   Uploads public to `@dunderquest` (Education category), sets the custom 1080p PNG thumbnail, uploads `out/<slug>.srt` (from Step 7) as the English caption track, adds the video to `["<Topic Playlist>", "Lessons"]`, verifies public visibility via oEmbed, and writes `youtube.video` and `youtube.published` directly into `video.json`.
   The captions are drawn into the picture already, but the caption track is what YouTube indexes for search and shows in the transcript panel, and its auto-captions garble terms like PKCE or kvno (Rob, 15 December 2026). For a video that's already up: `python3 scripts/youtube_upload.py <slug> --captions`. It needs the `youtube.force-ssl` scope on the YouTube token (see [Shorts](../decisions/shorts.md) for signing in).
10. **Wire chapter cues into written lessons:** Add `video: { slug, start, label }` to every lesson in `content/lessons/<topic>.json` using the exact chapter timestamps from Step 7.
11. **Add tests & run checks:** Update `site/pages/learn.test.ts` to assert episode count/ordering, `VideoObject` JSON-LD, search anchors, and lesson `data-yt-start` cues, then run:
    ```bash
    bun scripts/check_games.ts
    bun scripts/shared.ts --check
    bun scripts/scene_ids.ts --check
    bun test scripts site/pages
    ```
12. **Ship via PR:** Branch off `main`, commit, push, `gh pr create`, enable squash auto-merge (`gh pr merge <num> --auto --squash`), and watch CI to green.

---

## 5. Site backfill tracker

| Topic | Key | Written lessons (`content/lessons/`) | Video course (`content/videos/`) | Notes for backfill |
| --- | --- | --- | --- | --- |
| Model Context Protocol | `mcp` | **12 lessons** (12/12 cued) | **5 episodes** (live on YouTube) | Reference implementation (*The Switchboard*: `charlie`, `bella`, `river`) |
| AI engineering | `ai` | **13 lessons** (13/13 cued) | **5 episodes and a bonus** (live on YouTube; the bonus, `ai-skills-mcp-plugins`, is `mQAXA_F-C8E`, the five are: `RDx-Nm3ra1A`, `cMZcgByv2sA`, `HCLbaqTHY_I`, `e5vWQz9HLrM`, `LO60zKEYLZA`) | *Token's Eleven*, a comic casino heist set in Lisbon: the cast, limits, five-episode arc and how it's made are in [content/videos/ai/README.md](../../content/videos/ai/README.md). Tool use, agents, structured outputs, embeddings and RAG, Agent Skills, caching, evals and agent safety. `content/lessons/ai.test.ts` runs every TypeScript card and checks its stated results, holds every Messages API body to the wire rules it teaches, and validates every JSON Schema with Python's `jsonschema`. `content/lessons/verify-plugins.ts` (CI's `check (lessons)`) installs lesson 13's plugin in Claude Code. |
| enterprise auth and SSO | `auth` | **12 lessons** (12/12 cued) | **5 episodes** (live on YouTube), being replaced | **The replacement is *Deny***, a full-on parody of *Dune* (31 December 2026; Rob: "the auth series is a dune spoof but it came out really bad, we should really spoof dune hard"): the premise, cast, limits, outlines and how to put it live are in [content/videos/auth/README.md](../../content/videos/auth/README.md). Until all five parts are uploaded and approved, the live pages keep the old series. *The Glass Sea*: Wren (curious courier, Voice Library `ZF6FPAbjXT4488VcRRnw`), Sealmaster Hale (calm expert, `G17SuINrv2H9FC6nvetn`) and the Augur (deadpan voice of the Spire, the identity provider, `bAq8AI9QURijOtmeFFqT`). A homage to Dune, an original cold desert-planet epic: a great house behind a black basalt wall, a sand sea, house seals as token signatures, the Spire as the identity provider. Limits: Dune itself may be named as what this spoofs ([Parodies](../decisions/parodies.md)), but none of its characters', places' or invented terms anywhere viewers see (no Arrakis, Atreides, Harkonnen, Fremen, spice and so on; `content/videos/auth/verify.ts` refuses them), no quoted or paraphrased lines, no one drawn like the films' actors, none of the films' designs or music; cold sci-fi desert and brutalist stone, never palaces or carpets (Prince of Versions owns that). The episodes share `content/videos/auth/stage.js`, `stage.css` and `verify.ts`; every snippet on screen names its lesson card and must be an exact run of its lines, and `verify.ts` runs `content/lessons/auth.test.ts`, so a video only shows what the lessons' checks against Keycloak, Kerberos, OpenLDAP and SPNEGO already hold. `content/lessons/auth.test.ts` runs every TypeScript card; `content/lessons/verify.ts` (CI's `check (lessons)`) checks the cards against Keycloak 26.8.3, an MIT Kerberos KDC, OpenLDAP and `curl --negotiate`. |
| hosting and deployment | `hosting` | **12 lessons** (12/12 cued) | **5 of 5 episodes** (live on YouTube: episode 3 `AtcZ4INjEZA`, episode 4 `9z9V8Skeww0`, episode 5 `Jj7VRkpEgmo`) | *Hosting Nightmares*: Vera (the fixer, a hosting consultant with a tool bag; Voice Library `RU8huomG1ebFQW6nNko3`, a Manchester voice Rob picked from six British ones; episode 1 was re-voiced with it and re-uploaded as `HAcSRmJY1ms`, and its first upload, `kMjdigT6rFc`, was deleted the same day), the owner of the week (episode 1: Theo the baker, `Z750C5Od5qXCE2K3aYgR`; episode 2: Darlene the dog groomer, who runs Suds and borrowed Theo's code, which is why the cards on screen still say Crumb, `03vEurziQfq3V8WZhQvn`; episode 3: Barry the florist, who runs Stems, `xdiwAy0qLEm1dbmYpthk`; episode 4: Juno the wedding photographer, who runs Flashbulb, `54Cze5LrTSyLgbO6Fhlc`; episode 5: Walt, who runs Groove, a record shop, `MKlLqCItoCkvdhrxgtLv`, with Theo and Darlene back for the finale; each owner got the code from the one before, so the cards' Crumb is a running joke) and the Meter (deadpan billing meter that reads every bill out loud, `xZOJqW4KGiIUDbmeUtiQ`); a new owner each episode gets a new voice. Theme music is original, `content/videos/hosting/music_nightmares.ogg`. The look is pixel art, with motion (Rob, 17 December 2026: the first cut's painted art didn't match, titles sat still too long, the music couldn't be heard, and it needed to be funnier). Backgrounds are 528×297 per episode; the cast are sprites cut from pose sheets in `content/videos/hosting/art/`, shared by every episode. Both show at 4× with a panning camera; the cast walk between spots, lean into their lines, flinch at a shout and breathe; title slams shrink to a corner chip; code types in; diagram columns pop; there are confessional cutaways, zooms and shakes. It's all computed from `t` in `stage.js`. Headings are Bebas Neue, not Pixelify Sans. It has no burned-in captions (Rob: the CC track is good enough), so the art keeps the whole frame; `render.ts` still writes the `.srt` that the upload adds as CC. The generators are in `content/videos/hosting/tools/`: `pixel.py` (art prompts), `snap.py` (pixel grid and sprite cutting), `sfx.py`, and `episode1.py` to `episode5.py` (each episode's script and shots; copy the latest for the next). A shot's `zoom` is the index in its `chars` of the one to zoom on, so point it at the speaker. The lessons' Markdown tables run 110 to 135 characters wide, too wide to read in a split, so from episode 3 on a comparison is a `diagram` of the card's cells (still held to `prices.json`), and splits show only the code cards. Sound effects are in `content/videos/hosting/sfx/` (ElevenLabs sound effects); the theme plays louder with `music.duck`, which `render.ts` pulls down under the dialogue. A homage to the restaurant-rescue reality show: a blunt, impatient fixer who is kind underneath turns up at a small business whose vibe-coded app is failing, walks through the deploy, finds the mess (a key in a `VITE_` variable, SQLite on a wiped disk, a $400 bill), rebuilds it, and the episode ends on the bill reveal. Episode 1 is Crumb, the bakery from the lessons (lessons 1–3); episode 2 is Suds, a dog-grooming salon, on domains and platforms (4–5); then Stems, a florist, on functions and data (6–7); Flashbulb, a wedding photographer's studio, on the big clouds and pricing (8–9); and Groove, a record shop, on Cloudflare, surprise bills and launch day (10–12). Cast: the fixer, the owner of the week, and a deadpan billing meter; every voice is new from the Voice Library. Limits: the show may be named as what this spoofs ([Parodies](../decisions/parodies.md)), its chef never (`verify.ts` refuses `Ramsay` and `Gordon`); the fixer is a hosting consultant, never a chef. Rob, 17 December 2026: she screams about everything (loud, theatrical outrage at the config, not at the person; `[shouting]` tags in a beat's `say`). Rob, 17 December 2026, after episode 2's first cut: give her a British accent, as a nod to the show ("we'll see how she sounds"). Her voice is a British businesswoman's, not an impression of the show's host, and she's still a type: no chef's whites, no chef, no imitation of his voice or delivery, no bleeped swearing, none of his lines or catchphrases; no restaurants beyond the small businesses whose apps they are; none of the show's music, titles or look. Grid Designs owns the building-and-property show, so no house renovations. Every snippet on screen must be a run of its lesson card, and every price on screen comes from `content/lessons/hosting/prices.json`. The episodes share `content/videos/hosting/stage.js`, `stage.css` and `verify.ts`, which holds both rules: snippets must be exact runs of a card's lines, and every $ or € amount anyone sees or hears (spoken lines included) must be a number in `prices.json`. It also refuses the show's and its host's names and runs `content/lessons/hosting.test.ts`. `content/lessons/hosting.test.ts` holds the lessons to their dated prices and their own arithmetic; `content/lessons/verify-hosting.ts` (CI's `check (lessons)`) runs the rest in Docker, Vite, Miniflare with D1, git, `named-checkzone` and the Railway CLI. |
| Python | `python` | **13 lessons** (13/13 cued) | **6 episodes** (live on YouTube) | *Sir Render and the Holy Snail*, a medieval manuscript drawn in code that parodies *Monty Python and the Holy Grail*: the cast, limits and how it's made are in [content/videos/python/README.md](../../content/videos/python/README.md). It replaced *The Copper Road* in December 2026. Both video and lesson snippets run in the playground’s Pyodide. The six game stages remain at `/lessons/`. |
| JavaScript | `javascript` | **12 lessons** (12/12 cued) | **5 episodes** (live on YouTube: `boH6UXekkmg`, `uNz1XNghYXo`, `_UCdQg_dJ0g`, `6PBVXlH4IzA`, `TLVwCILDnaQ`) | *Peep Scope*, a parody of *Peep Show* with Clive and Jazz from the JavaScript Shorts: the arc, look and how it's made are in [content/videos/javascript/README.md](../../content/videos/javascript/README.md). `content/lessons/javascript.test.ts` runs every card and check in Node and Chrome and holds it to the output it claims. |
| Rust | `rust` | Backfill (`rust.json`) | 4–5 episodes | Verify Rust snippets via `rustc --edition 2024` |
| Git | `git` | Backfill (`git.json`) | 4–5 episodes, on the stage `git-disaster-tier-list` made ([The Golden Ruins](../../content/videos/git/README.md)); that one's a one-off, not a lesson's episode | Verify Git flows in temp repos with real `git` |
| SQL | `sql` | Backfill (`sql.json`) | 4–5 episodes | Verify SQL queries against real SQLite (`bun:sqlite`) |
| regular expressions | `regex` | Backfill (`regex.json`) | 4–5 episodes | Verify patterns against real JS `RegExp` |
| the Unix shell | `shell` | Backfill (`shell.json`) | 4–5 episodes | Verify commands with real `bash` |
| HTTP and REST | `http` | Backfill (`http.json`) | 4–5 episodes | Verify requests/statuses against `Bun.serve` + `fetch` |
| Docker | `docker` | Backfill (`docker.json`) | 4–5 episodes | Verify Dockerfiles / CLI syntax against real Docker |
| CSS layout | `css` | Backfill (`css.json`) | 4–5 episodes | Verify computed layout geometry in headless Chromium |
