# Marketing and distributing YouTube Shorts

How we read the live `@dunderquest` numbers, fix the bottlenecks keeping developers and learners from finding the videos, cross-post the 9:16 renders, and pitch developer newsletters.

**Golden rule from `AGENTS.md`:** Never publish, post, pin, submit or send anything on YouTube, LinkedIn, HN, social platforms or newsletters without Rob's explicit approval. Everything drafted here is ready-to-review copy.

---

## Next priorities checklist

From the numbers on 30 December 2026: 149 public videos, 8 subscribers, 2,958 channel views. The median Short has 4 views and the median longer video 5, so what matters is the few that travelled:

| Video | Views |
| --- | ---: |
| Programming Languages Ranked by Their Worst Footgun (the long one) | 575 |
| `shell-count-duplicates` | 332 |
| The footgun ranking's Short | 330 |
| Don't Rewrite Your Python in Rust | 129 |

A ranking gives people something to argue with, and a joke gives them a reason to stay. (The hosting tier list's Short got 17, so a tier list isn't enough by itself.) So, in order:

1. [ ] **Find out where the footgun video's 575 views came from.** YouTube Studio → that video → Analytics → Reach → Traffic source types. Our API token can't read this. Search says make more videos with that title's shape; Browse or Suggested says the thumbnail did it; External says somebody posted it, and it's worth finding out where.
2. [x] **Put out the Git ranking**: `git-disaster-tier-list` (`w_XS8DtHowo`) and its Short (`LCWjDM99oZ4`) went public on 31 December 2026. Compare them with the footgun video on 2 and 7 January before making a third.
3. [ ] **Schedule the quiz posts** in `content/daily/youtube/`. `bun content/daily/posts.ts <first day> 14` writes the next batch.
4. [ ] **Post the launch copy** in Section 5, a different place each week, with Rob's approval each time. Show HN first.
5. [ ] **Studio's by-hand jobs** on the four videos above: a pinned comment that asks for an opinion, and an end screen or Related Video pointing at the topic's video course.

Dropped: the `Yes, Shell!` trailer (it was first here on 11 December). The site stopped linking to the games on 25 December, and its Short has stopped growing. New Shorts for thin tiers can wait too: the drip is booked to 22 January.

---

## 1. Live baseline and the four bottlenecks (11 December 2026)

*Kept as a record of how the first month went. Sections 1 and 3 were written when every Short led to a game; since 25 December they lead to a topic's videos, so where one says "the game's trailer", use the topic's video course.*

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
   - *Parody note:* posts may name what a game spoofs ("a parody of ..."), with nothing implying its makers are involved ([Parodies](../decisions/parodies.md)).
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

**Review with Rob before submitting or posting anywhere.** Rewritten on 31 December 2026. The old copy sold "10 browser coding games, 6 live playgrounds, 80 Shorts", which is a list of parts, and the site doesn't lead with the games any more. What nobody else does is the rule: **if it's on screen, something ran it.** Everything below leads with that and shows one example.

Nothing personal about whoever makes it, and "we", not "I". Counts on 31 December 2026: 7 video courses, 86 written lessons, 10 quizzes, 6 playgrounds, 15 topics. Check them before posting (`bun scripts/status.ts`); better still, leave them out.

### Show HN

- **Title (75 chars):** `Show HN: Programming lessons where CI runs every command against real tools`
- **URL:** `https://dunderquest.com/learn/`
- **First comment (straight after submitting):**

```text
We make short, silly programming videos and written lessons, and there's one rule: never teach anything that isn't real. A tutorial's output is usually typed in by whoever wrote it, and it goes stale without anybody noticing. So here, if a command, a query or an error message is on screen, a script ran it, and the build fails when the real tool disagrees.

What that turned into:

- The Python snippets run in CPython (Pyodide). The Rust ones go through rustc, and the SQL through SQLite.
- The CSS lessons are measured in headless Chrome.
- The single sign-on lessons run against a real Keycloak, an MIT Kerberos KDC and OpenLDAP, started in CI.
- The hosting lessons' prices have dates on them, and CI starts failing once they're 90 days old.
- Every quiz answer is run, and the build fails if a "wrong" choice turns out to be what the tool printed.

It catches us all the time. Playwright starts Chromium with --hide-scrollbars, which hid the exact 100vw scrollbar bug a CSS lesson was about. Docker's "port is already allocated" error names 0.0.0.0 on some runs and :::8080 on others. Git prints things in a different order through a pipe than it does in a terminal.

The videos are drawn and animated from code. We use Claude to write a lot of it, and image, music and voice models for some of the art, the soundtracks and the voices. The checks are there partly because of that.

Free, no sign-up. If you only try one thing, the daily code review takes a minute: here's a bit of AI-written code, what does it get wrong? https://dunderquest.com/daily/

Source (the code is MIT): https://github.com/rlancer/dunder-quest

If you find something on the site that isn't true, that's the bug report we want most.
```

- **How to post it:** Tuesday to Thursday, about 8:30 AM US Eastern, with three hours free afterwards. Answer the sceptics first. Say it in your own words if any of this doesn't sound like you: HN can tell, and its rules ask for comments written by people. Never ask anyone for votes.

### Newsletters

Each one gets the single thing its readers would click, not the whole site. One link each.

#### 1. Python Weekly (`pythonweekly.com`)

- **Subject:** Don't rewrite your Python in Rust until you've seen this snail
- **Copy:**
  > A three-and-a-half-minute cartoon about performance. A knight's page is slow, so a stone oracle tells him to rewrite it in Rust. One line of Python turns out to be 52 times faster than his loop, Rust loses by twenty times and then wins, and none of it was why the page was slow. The benchmark is in the description, to run yourself. It's the last of six free episodes that teach Python from the first variable, and every snippet in them really runs. https://www.youtube.com/watch?v=qr_sXRZQjdY

#### 2. Bytes (`bytes.dev`)

- **Subject:** Does this AI's JavaScript work? (A new one every day)
- **Copy:**
  > `["3", "4", "10"].map(parseInt)` and other things an AI will hand you with total confidence. One small piece of code a day in JavaScript, Python or SQL, and three questions: which case does it get wrong, which fix works, and what does the fix return next? Some days it's fine, which is the hard part. Free, no sign-up, takes a minute. https://dunderquest.com/daily/

#### 3. Frontend Focus (`frontendfoc.us`)

- **Subject:** CSS gotchas in under a minute each, measured in Chrome
- **Copy:**
  > Why `100vw` gives you a sideways scrollbar, why a flex item won't shrink until you say `min-width: 0`, why `height: 100%` does nothing, and why your `z-index: 9999` is losing to a 2. Each is a one-minute video with the broken version first, laid out by a real browser, and there's a page to try them in. https://dunderquest.com/learn/css/

#### 4. This Week in Rust (`this-week-in-rust.org`)

Send it as a pull request to their repository, under "Rust Walkthroughs". One line is the house style.

- **Copy:**
  > \[video\] Programming languages ranked by their worst footgun, in which Rust starts in S tier and gets demoted for what `255u8 + 1` does in a release build. https://www.youtube.com/watch?v=9gzEiZhRaBM

#### 5. Console (`console.dev`)

Console reviews tools, and this isn't one. Don't pitch the lessons. If anything, pitch the checker, once it can be used on somebody else's lessons.

#### 6. TLDR (`tldr.tech`)

- **Subject:** The most dangerous Git command isn't the one you think
- **Copy:**
  > Seven Git commands, ranked by one question: can you get it back? `branch -D` prints you a receipt. `reset --hard` is mostly undoable. `clean -fdx` isn't, and the one at the top is the one you ran this morning. A five-minute cartoon, with every disaster done in real Git and how to undo each in the description. https://www.youtube.com/watch?v=w_XS8DtHowo
