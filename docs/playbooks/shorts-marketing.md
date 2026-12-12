# Marketing and distributing YouTube Shorts

How we read the live `@dunderquest` numbers, fix the bottlenecks keeping developers and learners from finding the 80 Shorts and 10 games, cross-post the 9:16 renders, and pitch developer newsletters.

**Golden rule from `AGENTS.md`:** Never publish, post, pin, submit or send anything on YouTube, LinkedIn, HN, social platforms or newsletters without Rob's explicit approval. Everything drafted here is ready-to-review copy.

---

## Next priorities checklist

Work these in order (starting from the 11 December 2026 baseline):

1. [ ] **Unblock our #1 Short (`shell-count-duplicates`, 310 views):** locate or rebuild the `Yes, Shell!` trailer (`games/shell/trailer/README.md`), upload it to `@dunderquest` with Rob's approval, and set `trailer.youtube` in `games/shell/game.json` so `shell-count-duplicates` has a Related Video target.
2. [ ] **YouTube Studio funnel pass:** paste the updated Description, Keywords and 13 Channel Links (`/learn/` as Link #1) from `/brand/youtube/` into Studio -> Customization; complete Step 10 (Related Video + pinned debate comment) on the **Top 10 Shorts** in Section 3; and record `viewedPct` and `avgSeconds` from Studio Analytics for those Top 10.
3. [ ] **Capture Day-2 numbers (from 2026-12-12):** run `mise exec -- python scripts/youtube_stats.py --write` once the Dec 10 batch hits 2 days old, add Studio `viewedPct`/`avgSeconds`, and commit via PR. Revisit the 70 burst-throttled Shorts around 2026-12-17 before deciding whether to re-drip top unseeded ones 1–2/day via `--publish-at`.
4. [ ] **Cross-posting & launch outreach (with Rob's approval):** draft 1–2/day LinkedIn native-video posts from the Top 10 `out/<short>.mp4` renders with clickable `/learn/<topic>/#try` links (`docs/playbooks/linkedin.md`); schedule the updated Show HN post (Tue–Thu ~8:30 AM US Eastern) and submit the 6 developer newsletter pitches in Section 5; verify `sitemap.xml` and `/learn/` + `/shorts/` indexing in Google Search Console.
5. [ ] **Fill thin Shorts tiers (dripped, not dumped):** target the gaps reported by `bun scripts/status.ts` — the 4 single-Short **Advanced** tiers (SQL, Regex, Docker, CSS) and the 7 two-Short **Beginner** tiers — rendering `out/<short>.srt` captions and scheduling uploads 1–2/day via `scripts/youtube_upload.py --publish-at`.

---

## 1. Live baseline and the four bottlenecks (11 December 2026)

From `mise exec -- python scripts/youtube_stats.py` against `@dunderquest`:

- **Channel:** 4 subscribers, 89 public videos (80 Shorts, 9 trailers), 949 reported channel views (`channels.list`).
- **Shorts (80 fetched):** **902 total views**, 20 likes, 1 comment (`dq-mutable-default`). Mean 11.3 views, median 1.0, range 0–310.
  - **70 / 80 Shorts (87.5%) are stuck below 10 views**, including **39 Shorts (48.8%) at 0 views**.
  - **Upload-burst effect:** 1 Short went public on 2026-12-09 (`grid-center-a-div`, 52 views) and **79 Shorts went public on 2026-12-10**. Literally the **10 Batch-1 Shorts** (1 per topic: Dec 9 + first 9 on Dec 10) received Shorts-feed seeding (37–310 views each, **839 / 902 = 93.0%** of all Short views). All 70 Shorts in Batches 2–8 sit at 0–7 views.
- **Trailers (9 fetched):** **87 total views**, 3 likes, 1 comment (`BGxekAJEUNA`, Prince of Versions, 20 views). `Yes, Shell!` has no uploaded trailer yet (`trailer.youtube: ""`), even though its `shell-count-duplicates` Short has **310 views (34.4% of all Short views)**.

Four distribution bottlenecks and what fixes each:

| Bottleneck | Effect | Fix |
| --- | --- | --- |
| Dumping dozens of Shorts in one day | 70/80 got 0–7 views with zero Shorts feed seeding | `scripts/youtube_upload.py --publish-at YYYY-MM-DDTHH:MM:SSZ` drips future Shorts 1–2/day (private until `publishAt`) |
| Non-clickable links in Shorts descriptions & comments on mobile | Viewers who watch a Short cannot tap `https://dunderquest.com/<game>/` on phones | **Step 10 in Studio**: set Related Video to the game's trailer (whose description links are clickable), pin a debate comment, and keep `/learn/` as Channel Link #1 |
| No text caption track uploaded for YouTube Search | Burned-in pixel/canvas captions aren't indexed by YouTube Search | `content/shorts/render.ts` now writes `out/<short>.srt` alongside every render for Studio subtitle upload |
| Stale channel metadata | Bio/keywords/links omitted Grid Designs (CSS), the 6 live browser playgrounds, and the 80 Shorts | Updated in `site/pages/brand/kit.ts` (`/brand/youtube/`) — paste into Studio Customization |

---

## 2. Reading the numbers: YouTube Studio + Google Search Console

### Refreshing `short.json` views automatically

Once a Short has been public for at least **2 days** (`NUMBERS_AFTER_DAYS = 2` in `scripts/status.ts` and `content/shorts/README.md` step 12):

```sh
mise exec -- python scripts/youtube_stats.py --write --dry-run   # preview what changes
mise exec -- python scripts/youtube_stats.py --write             # updates numbers.on & numbers.views only
```

- `2026-12-09` (`grid-center-a-div`) is due from `2026-12-11`; the `2026-12-10` batch of 79 becomes due on `2026-12-12`.
- `--write` preserves any existing `viewedPct` or `avgSeconds` you already typed in from YouTube Studio.

### The 3 key Shorts metrics in YouTube Studio

Open **YouTube Studio -> Analytics -> Content -> Shorts** (and individual Short -> **Engagement / Reach**), then record `viewedPct` and `avgSeconds` into `short.json`'s `numbers` object (never guess figures; omit any metric you didn't read directly).

1. **`viewedPct` ("Viewed vs. swiped away") — tests the first 1.5 seconds**
   - **What it measures:** Share of Shorts-feed viewers who stayed past the opening frames instead of swiping away.
   - **Under 50%:** Opening hook or first-frame title isn't landing fast enough on a phone (or code/text is too small in frame 0). Check the frame-0 still (`--at 0.2`) and tighten the first line.
   - **50–65%:** Healthy baseline for technical Shorts; keep the question-first title and immediate trap setup.
   - **65%+:** Strong scroll-stopper — prioritize these formats and hooks in future batches and cross-posts.
2. **`avgSeconds` (Average view duration vs. total length, 38–55 s) — tests pacing & loop**
   - **What it measures:** Whether viewers stay through the trap -> explanation -> real-tool payoff -> loop fade.
   - **Below 60% of duration (~< 28 s):** Middle explanation drags, or the payoff comes too late. Cut exposition lines and get to the trap output sooner.
   - **80–95% of duration:** Viewers watch all the way to the fix and end card.
   - **95–100%+ of duration:** The end-to-start fade (`LOOP_TAIL = 0.4` in `render.ts`) is triggering re-watches, which strongly signals YouTube's feed to widen distribution.
3. **Traffic sources (Reach tab per Short)**
   - **Shorts feed:** Driven by `viewedPct` + completion/re-watches. If `Shorts feed` impressions are near 0 after 48 hours (like the 70 Dec 10 burst Shorts), the upload wasn't seeded due to burst throttling, not necessarily because the lesson failed.
   - **YouTube search:** Driven by exact-question titles, plain-text code in `description`, and uploaded `.srt` captions. Search traffic compounds slowly over months even when feed traffic stops.
   - **External / Channel pages / Browse:** Shows clicks coming from our `/shorts/<topic>/` and `/learn/<topic>/` pages, cross-posts, and channel visitors.

### Google Search Console for the 80 `/shorts/<topic>/` and `/learn/<topic>/` pages

Open **Google Search Console** for `https://dunderquest.com/`:

1. **Sitemaps:** Confirm `https://dunderquest.com/sitemap.xml` is submitted and shows 0 fetch errors. It lists `/learn/`, all 10 `/learn/<topic>/` pages, `/shorts/`, all 10 `/shorts/<topic>/` pages, all 10 `/quiz/<topic>/` pages, all 10 game & play pages, and `/blog/`. (`robots.txt` intentionally disallows `/brand/`, `/club/confirm/`, `/club/leave/`.)
2. **Search results -> Pages filter:**
   - Compare `/learn/<topic>/` vs `/shorts/<topic>/` impressions, clicks, average position, and CTR.
   - Watch **Queries** with high impressions and low CTR (positions 5–20, e.g., `"left join where vs on"`, `"python mutable default argument"`, `"rust e0502"`, `"css 100vw scrollbar"`). Sharpen page meta descriptions or add a matching playground example / Beginner Short where learners search for those terms.
3. **Enhancements / Video indexing:**
   - Every `/shorts/<topic>/` page outputs `schema.org/VideoObject` JSON-LD with `name`, `description`, `uploadDate`, `contentUrl`, `embedUrl`, and full `transcript`.
   - Every `/learn/<topic>/` page outputs `schema.org/LearningResource` JSON-LD.
   - Use Search Console's **URL Inspection** and **Video pages** report on `/shorts/shell/`, `/shorts/git/`, `/shorts/sql/`, and `/learn/python/` to verify Google indexes the videos and structured data cleanly.

---

## 3. Prioritized Step 10 funnel fix (Related Video + Pinned Comment)

Because YouTube disables clickable links in Shorts descriptions and comments on mobile, **Related Video** is the direct mobile tap from a Short into a game's trailer (whose watch page has clickable `▶ Play free in your browser` links).

### Do these two channel-wide steps first

1. **Upload the `Yes, Shell!` trailer (`games/shell/trailer/README.md`)** and put its video ID in `games/shell/game.json` (`trailer.youtube`). Right now `shell-count-duplicates` is our #1 Short (**310 views** — 34.4% of all Short views), and `Yes, Shell!` is the only game without a trailer on the channel to link as its Related Video.
2. **Refresh `@dunderquest` channel details in YouTube Studio -> Customization** using the updated copy on `/brand/youtube/` (`site/pages/brand/kit.ts`):
   - Updated **Description** (under 1,000 chars, covering all 10 games including Grid Designs, 6 live playgrounds, and 80 Shorts).
   - Updated **Keywords** (under 500 chars, including CSS/flexbox/grid/playgrounds/Shorts).
   - Updated **Links** (Link #1 is now `Try Live Playgrounds` -> `https://dunderquest.com/learn/`, followed by `1-Minute Coding Lessons` -> `https://dunderquest.com/shorts/`, all 10 games including Grid Designs, and GitHub).

### Top 10 Shorts priority queue (live data, 2026-12-11)

Work down this list in **YouTube Studio -> Content -> Shorts** (requires Rob's approval before publishing edits/comments). For each Short: set **Related Video** to its game's trailer, **upload `out/<short>.srt`** under **Subtitles** if re-rendered locally, and **post & pin** the debate comment below.

| # | Short (live views) | Topic / Level | Related Video (Game trailer) | Ready-to-pin debate comment |
| ---: | --- | --- | --- | --- |
| 1 | [`shell-count-duplicates`](https://www.youtube.com/shorts/Dk6JRtoIeSg) (310 views, 5 likes) | Shell · Beginner | **Upload `Yes, Shell!` trailer first** (until then, temporarily link `BGxekAJEUNA` or wait for `Yes, Shell!` upload) | Do you reach for `sort \| uniq -c \| sort -rn`, or `awk '{c[$0]++}'` for huge files? Try all 5 shifts of Yes, Shell! free in your browser (search `dunderquest.com/shell`). |
| 2 | [`prince-undo-pushed-commit`](https://www.youtube.com/shorts/rWwNfnH6U-Q) (80 views, 1 like) | Git · Intermediate | `Prince of Versions` (`BGxekAJEUNA`) | Shared `main`: strict `git revert` only, or `push --force-with-lease` on a feature branch? Tap the Related Video for Prince of Versions — every torch in the palace is a real Git commit. |
| 3 | [`join-left-join-where`](https://www.youtube.com/shorts/OdbdKE-rVoI) (66 views, 2 likes) | SQL · Intermediate | `Just One More JOIN` (`ojUvSRr5Uq8`) | Which bites teams more often in code review: filtering a `LEFT JOIN` in `WHERE` instead of `ON`, or forgetting `IS NULL`? Run SQLite right in your browser at `dunderquest.com/learn/sql`. |
| 4 | [`who-docker-volume`](https://www.youtube.com/shorts/U1X-EIeqO5g) (66 views, 1 like) | Docker · Intermediate | `Docker Who` (`nv5hdjsDqvU`) | Named volumes (`-v notes:/notes`) or bind mounts (`-v ./notes:/notes`) for local dev? Tap the Related Video for Docker Who — every command runs against real Docker rules. |
| 5 | [`flatmates-double-vs-triple-equals`](https://www.youtube.com/shorts/uMvaP3IxOcQ) (64 views, 1 like) | JavaScript · Beginner | `Flatmates.js` (`EJ2w4MgKSpU`) | Always `===` everywhere, or is `x == null` (catching `null` and `undefined`) the one exception you allow? Try it live in your browser at `dunderquest.com/learn/javascript`. |
| 6 | [`dq-mutable-default`](https://www.youtube.com/shorts/vOJLiHop4yo) (58 views, 2 likes, 1 comment) | Python · Intermediate | `Dunder Quest` (`7a-I7FzQdD8`) | Should `def f(x=[]):` stay a Python feature for memoization, or be a linter error by default? Try it in CPython in your browser at `dunderquest.com/learn/python`. |
| 7 | [`greedy-lazy-regex`](https://www.youtube.com/shorts/3Z8zMAkkC3s) (55 views, 2 likes) | Regex · Intermediate | `The Good, the Bad and the Greedy` (`zsXZ5G07tcc`) | Team lazy quantifier `.*?` or negated character class `[^"]*`? Test both live at `dunderquest.com/learn/regex` or play The Good, the Bad and the Greedy via the Related Video. |
| 8 | [`grid-center-a-div`](https://www.youtube.com/shorts/vWdi4rjFjX8) (52 views, 3 likes) | CSS · Beginner | `Grid Designs` (`SMZ90m7wcv4`) | Two lines either way: `display: flex; justify-content: center; align-items: center` or `display: grid; place-items: center` — which one do you type first? Try CSS live at `dunderquest.com/learn/css`. |
| 9 | [`curb-e0502`](https://www.youtube.com/shorts/X0ufgXqC8Hs) (51 views) | Rust · Intermediate | `Curb Your Oxidation` (`QZsFLN5z7R4`) | Reorder the borrow so it finishes first, or `.to_string()` / `.clone()` and move on? All 10 scenes in Curb Your Oxidation compile with real `rustc` — test `E0502` live at `dunderquest.com/learn/rust`. |
| 10 | [`nothing-401-vs-403`](https://www.youtube.com/shorts/BNgRx9imimk) (37 views, 3 likes) | HTTP · Beginner | `A Game About Nothing` (`Vv5iIuROf7Q`) | Should an API ever return `404` instead of `403` to hide that a private resource exists? Tap the Related Video for A Game About Nothing — every counter runs real HTTP rules. |

Next 5 once Top 10 are done (`11–15`, 3–7 views each): `prince-commit-amend` (`nUd4LXXpuYI`), `grid-min-width-0` (`o4Fq1-mDrEQ`), `who-port-mapping` (`eveh3wtXstQ`), `greedy-escape-the-dot` (`-ELrLL9oAzo`), `grid-align-items-vs-align-content` (`r8boswzPAfU`).

### What to do about the 70 burst-throttled Shorts and future uploads

- **Future Shorts:** Always schedule with `scripts/youtube_upload.py <short> --publish-at YYYY-MM-DDTHH:MM:SSZ`, spaced 1–2 per day (e.g., `14:00:00Z` and `18:00:00Z` UTC so morning US Eastern and late-afternoon Europe both catch them). Remember to record `"published"` in `short.json` only after the scheduled time passes (running `scripts/youtube_upload.py <short> --publish` checks YouTube and writes `published`).
- **Existing 70 low-view Shorts from 2026-12-10:** Wait through day 7 (`2026-12-17`) and track `youtube_stats.py --write` first to see if YouTube gives delayed search/browse trickle. For any promising topics still at 0–5 views after a week, test re-dripping 1/day (re-rendered with `out/<short>.srt` captions) via `--publish-at`, deleting the unseeded 0-view duplicate in Studio only if the dripped upload gets seeded.

---

## 4. Cross-posting workflow for the exact same 9:16 MP4s

Every Short's `out/<short>.mp4` (1080×1920 vertical, 30 fps H.264/AAC, -14 LUFS, 38–55 s) is already sized for LinkedIn, TikTok, Instagram Reels, X, and Bluesky — with the bottom 330 px and right 140 px kept clear of key visuals so platform overlays don't cover code or captions.

To re-render any Short locally (generating fresh `out/<short>.mp4` and `out/<short>.srt`; Playwright is installed with Bun, see [Making one](../../content/shorts/README.md#making-one)):

```sh
bun content/shorts/render.ts <short>
```

### Cadence & routing rule

- Post **1–2 Shorts per day**, starting with the **Top 10 above** (proven topics + complete loops).
- Where a topic has a live browser playground (`python`, `javascript`, `rust`, `sql`, `regex`, `css`), **link straight to `/learn/<topic>/#try`** so readers can run the exact trap and fix in one click.
- For `git`, `shell`, `http`, and `docker`, link to **`/learn/<topic>/`** or the game's **`/<game>/play/`** page.

### Platform playbook

1. **LinkedIn (clickable links work in the post body — highest click-through to `/learn/<topic>/#try`)**
   - Follow `docs/playbooks/linkedin.md` to attach the `< 10 MB` `.mp4` natively in Rob's Chrome (intercepting `click`/`showPicker` before clicking Media) and **never click Post without Rob's approval**.
   - Type the body **after** attaching the video so the URL doesn't replace the video with a link preview card.
   - Structure: 1-line trap hook -> 2-line explanation -> debate question -> clickable `Try it live in your browser: https://dunderquest.com/learn/<topic>/#try` (or game URL) + 3 hashtags.
   - *Homage note:* For `Curb Your Oxidation` only, `games/curb/AGENTS.md` allows Rob's own personal LinkedIn posts to say "inspired by Curb Your Enthusiasm" (no network implication). All other games keep homage names only.
2. **TikTok (9:16 native, sound-on + burned-in captions)**
   - Upload `out/<short>.mp4` directly. Use the YouTube title as the first caption line + 3–4 tags (`#programming #coding #<topic> #learntocode`).
   - Put `https://dunderquest.com/learn/` in the profile bio and mention `dunderquest.com/learn/<topic>` in the first comment.
3. **Instagram Reels (same 9:16 `.mp4`)**
   - Upload `out/<short>.mp4` as a Reel (under 60 s, safe zones respected). Keep the caption to 2 lines + debate question + `Play & try live: link in bio (dunderquest.com/learn/<topic>)`.
4. **X & Bluesky (native video autoplays in feed; clickable links work)**
   - Attach `out/<short>.mp4` directly (and `out/<short>.srt` on X). Keep copy tight: X caps at 280 chars (every URL counts as 23), Bluesky caps at 300 chars.

### Ready-to-review cross-post examples

**LinkedIn draft — `join-left-join-where` (SQL + live SQLite WASM playground)**

```text
Why does your SQL LEFT JOIN silently drop rows?

Put a right-table filter in WHERE, and rows with no match fail the test — turning your LEFT JOIN back into an INNER JOIN. Move the condition into ON so it filters what joins without dropping the left row.

Which SQL footgun catches more people in code review: WHERE vs ON on a LEFT JOIN, or = NULL instead of IS NULL?

Try it live on real SQLite in your browser (or play Just One More JOIN, free with no sign-up):
https://dunderquest.com/learn/sql/#try

#sql #databases #learntocode
```

**X / Bluesky draft — `grid-center-a-div` (CSS + live browser playground)**

```text
Two lines on the parent, and the box stays centered whatever the viewport does:
display: grid; place-items: center;

Flexbox or CSS Grid for centering a div — which do you reach for first?

Try it live in your browser (no sign-up): https://dunderquest.com/learn/css/#try
```
*(148 chars on X counting URL as 23; 270 chars on Bluesky)*

**X / Bluesky draft — `shell-count-duplicates` (Unix shell)**

```text
uniq -c only counts adjacent duplicates — run it on an unsorted file and your counts lie.

sort file | uniq -c | sort -rn

Play Yes, Shell! free in your browser (checked against real bash in CI): https://dunderquest.com/shell/play/
```
*(146 chars on X; 226 chars on Bluesky)*

---

## 5. Ready-to-review launch & outreach copy

All copy below obeys `AGENTS.md`: homage names only (no real shows/actors/characters behind the 9 spoofs), exact Rob facts only (dyslexic, dad's BASIC spelling game, 100 on every test, kids 5 and 2), and exact repo counts (10 browser games, 57 levels, 6 live playgrounds, 10 quizzes, 80 one-minute Shorts). **Review with Rob before submitting or posting anywhere.**

### Updated Show HN post (the full 10-game + 6-playground + 80-lesson platform)

- **Title (79 chars):** `Show HN: Dunder Quest – 10 browser coding games, 6 live playgrounds, 80 Shorts`
- **URL:** `https://dunderquest.com/learn/`
- **First comment (post immediately after submitting):**

```text
I've been building Dunder Quest to see how far browser-based, verified coding games can go when every puzzle, quiz and micro-lesson is checked against the real language or tool.

What's live now (all free, no sign-up, runs in your browser):
- 10 Godot-in-WebAssembly games (57 levels total): Python, JavaScript, Rust, Git, SQL, regex, the Unix shell, HTTP/REST, Docker, and CSS layout. No typing on most of the newer puzzle games — you assemble commands, queries, patterns or CSS rules from chips so mobile and beginners aren't stuck on syntax typos.
- 6 live browser playgrounds (/learn/<topic>/#try): CPython compiled to WebAssembly (Pyodide), a browser JS REPL worker, browser RegExp tester, sandboxed live CSS layout, SQLite compiled to WebAssembly, and Rust via the Rust Playground API. (Git, shell, HTTP and Docker don't have playgrounds yet because we won't fake them with partial reimplementations.)
- 10 quizzes (10 questions each) and 80 one-minute trap-first video lessons (/shorts/), grouped by topic and beginner/intermediate/advanced tier.

The core rule is "never teach anything that isn't real":
- Every game embeds a real model of its subject in GDScript (Git SHA-1 commit/tree/blob hashing, a SQL subset matching SQLite, CSS flexbox/grid layout, a shell, an HTTP router, a Docker state machine, Rust borrow-checker scenarios), and CI verifies every level, wrong turn, quiz answer, playground example and Short against the real tools: python3, node, rustc, git, sqlite3, RegExp, bash, Bun.serve + fetch, Docker (DinD), and headless Chrome (to 0.1 px on CSS boxes).
- Where a game simplifies a rule for gameplay, it says so on screen as a labelled house rule.
- The games, site and code-driven trailers/Shorts were built with Claude (plus image, music and voice models for art, soundtracks and dialogue); I prompt, direct and playtest.

What surprised me most building it: keeping everything honest caught plenty of our own assumptions — for example, Playwright launches Chromium with --hide-scrollbars by default (hiding the exact 100vw scrollbar bug a CSS Short was trying to show), and Git prints stdout and stderr in a different order through a pipe than in a terminal.

Why a learning game at all: I'm dyslexic, and I used to fail spelling tests until my dad wrote me a spelling game in BASIC — after that I got 100 on every one. My kids are 5 and 2, too young for Python, but maybe some day these are theirs.

Source (MIT-licensed code): https://github.com/rlancer/dunder-quest
```

- **HN checklist:** Submit Tuesday–Thursday around 8:30 AM US Eastern, stay in the thread for 3 hours, answer skeptical/technical comments first, never solicit upvotes.

### Developer newsletter pitches

#### 1. Python Weekly (`pythonweekly.com`)

- **Subject / Hook:** Dunder Quest: a free browser platformer, Pyodide CPython REPL, and 8 one-minute trap-first lessons for Python
- **Copy:**
  > **Dunder Quest** ([https://dunderquest.com/learn/python/](https://dunderquest.com/learn/python/)) is a free, no-signup Python learning hub featuring a 6-stage pixel platformer (where slicing lists lays bridges and `range()` lifts walls in a Holy Grail homage), a live CPython WebAssembly (Pyodide) REPL, a 10-question quiz, and 8 one-minute Shorts covering classic gotchas (`def f(x=[]):`, `is` vs `==`, `[[0]*3]*3`, `round(2.5)` banker's rounding, `-7 // 2`). Every snippet is verified in CI against `python3 -W error` and Pyodide. It's part of a 10-game, 6-playground, 80-lesson open-source site ([https://github.com/rlancer/dunder-quest](https://github.com/rlancer/dunder-quest)).

#### 2. Bytes.dev (`bytes.dev`)

- **Subject / Hook:** Browser games + 6 live playgrounds + 80 one-minute gotcha Shorts (verified against Node, Chrome & RegExp)
- **Copy:**
  > **Dunder Quest** ([https://dunderquest.com/](https://dunderquest.com/)) packs 10 free browser coding games, 6 live playgrounds (JS worker REPL, sandboxed CSS, `RegExp`, Pyodide, SQLite WASM, Rust), and 80 one-minute trap-first Shorts with zero sign-up. Highlights for JS/web devs: **Flatmates.js** (a Croydon flat-share JS game), **Grid Designs** (CSS flexbox/grid checked to 0.1 px against headless Chrome), and **The Good, the Bad and the Greedy** (regex wanted posters), plus one-minute breakdowns of `==` vs `===`, `["1","2","3"].map(parseInt)`, `await` in `forEach`, `100vw` scrollbars, and `min-width: 0`. Everything is open-source in GDScript/TypeScript and verified against real engines in CI.

#### 3. Frontend Focus (`frontendfoc.us`)

- **Subject / Hook:** Grid Designs: a CSS Flexbox & Grid game checked to 0.1 px against Chrome (plus live CSS/JS/Regex playgrounds)
- **Copy:**
  > **Grid Designs** ([https://dunderquest.com/grid/](https://dunderquest.com/grid/)) teaches CSS Flexbox and Grid across 5 room-layout builds where players snap CSS declarations onto a card and watch Chrome's real layout rules position the room. Its GDScript layout engine is fuzz-tested against headless Chrome to 0.1 px on every CI run. Alongside the game, [https://dunderquest.com/learn/css/](https://dunderquest.com/learn/css/) offers a live resizable CSS playground, a 10-question quiz, and 8 one-minute CSS Shorts (`100vw` scrollbars, `min-width: 0`, `z-index` stacking contexts, `height: 100%`) — part of a larger 10-game, 6-playground, 80-lesson open-source coding site.

#### 4. This Week in Rust (`this-week-in-rust.org`)

- **Subject / Hook:** Curb Your Oxidation: a free browser game teaching the Rust borrow checker (verified with `rustc`) + live Rust playground
- **Copy:**
  > **Curb Your Oxidation** ([https://dunderquest.com/learn/rust/](https://dunderquest.com/learn/rust/)) is a free 10-scene browser puzzle game where Rust's borrow checker acts as the unwritten social contract: you plan snippets as Barry Danvers and Sharon Greene interrupts at the exact line `rustc` (edition 2021) rejects, showing the real compiler error code. The hub also pairs the game with a live playground (powered by the Rust Playground API), a 10-question quiz, and 8 one-minute Shorts walking through `E0502`, `E0382`, `E0106`, `E0499`, `E0597`, `E0507`, and `E0384`. All puzzles, quizzes and Shorts are compiled against `rustc` in CI. Part of the 10-game, 6-playground, 80-lesson Dunder Quest project ([https://github.com/rlancer/dunder-quest](https://github.com/rlancer/dunder-quest)).

#### 5. Console.dev (`console.dev`)

- **Subject / Hook:** Dunder Quest — 10 verified browser dev games (Git, Docker, SQL, Rust, HTTP, Bash) + 6 WASM playgrounds + 80 Shorts
- **Copy:**
  > **Dunder Quest** ([https://dunderquest.com/learn/](https://dunderquest.com/learn/)) is an open-source, zero-signup learning platform built with Godot 4 (WebAssembly), Bun/TypeScript, and Cloudflare Workers. It includes 10 browser games (Python, JS, Rust, Git, SQL, Regex, Unix shell, HTTP/REST, Docker, CSS), 6 live playgrounds (Pyodide CPython WASM, SQLite WASM, browser JS/Regex/CSS, Rust Playground), 10 quizzes, and 80 one-minute trap-first video lessons rendered from Playwright + ffmpeg. What sets it apart technically is CI verification: every game's internal model (including SHA-1 Git commit hashing, SQLite queries, bash pipelines, HTTP responses, and DinD Docker commands) is tested in CI against the real tools (`games/*/tests/check.sh`). MIT-licensed code: [https://github.com/rlancer/dunder-quest](https://github.com/rlancer/dunder-quest).

#### 6. TLDR (`tldr.tech`)

- **Subject / Hook:** 10 verified browser coding games, 6 live playgrounds, and 80 one-minute gotcha Shorts (no signup)
- **Copy:**
  > **Dunder Quest** ([https://dunderquest.com/](https://dunderquest.com/)) offers 10 free browser games teaching Python, JS, Rust, Git, SQL, Regex, Bash, HTTP/REST, Docker, and CSS — paired with 6 live in-browser playgrounds (Pyodide, SQLite WASM, Rust Playground, JS/Regex/CSS), 10 quizzes, and 80 one-minute trap-and-fix video lessons. Every puzzle, playground example and Short is automatically verified against the real compilers and runtimes in CI, with zero accounts required.
