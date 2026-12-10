# YouTube Shorts

Short, vertical lessons that bring people to the games. Each one teaches one thing a programmer can use the same day, in under a minute, with the games' own characters, art, voices and sound, and ends on the game that teaches the rest. The first is **How to center a div** (`grid-center-a-div/`), for Grid Designs. It started in December 2026, when Rob asked to explore Shorts as a marketing strategy, with the hope that some go viral. A lesson doesn't have to come from the game, but this one does: centring a box is Build 3's first room, and Hugh already says in the game that it takes two lines.

## The process, from idea to public

Every Short goes through these steps, in this order. Rob asked for a process in December 2026, after the first one went up: the aim is Shorts that get picked up as mini lessons, so each is a fun way to learn one thing, and each leads to the game that teaches the rest. The upload script enforces the half of this list it can check.

1. **Pick the lesson by what people search for.** One idea, the question people actually type ("how to center a div", "undo a git commit", "sql left join not working"), from or next to a game's curriculum. The ideas below are a queue.
2. **Write `short.json`**: the trap first, then the fix, shown working; the hook on screen from the first frame; the game's own characters, art and music, within that game's homage limits (AGENTS.md); an end card that names the game. A Short for another game copies `page.html` and draws its own room (see "Making one").
3. **Write the `youtube` block at the same time**, because the title is part of the lesson:
   - `title`: the searched question, plus one or two hashtags, 70 characters at most (a phone cuts the rest).
   - `description`: the lesson in a sentence or two, with the code in plain text (YouTube's search reads it); a blank line; then the game, linked as `https://dunderquest.com/<game>/`.
   - `tags`: 5 to 15 phrases people search for the lesson, then the game's name and Dunder Quest.
   - `playlists`: `["Shorts", "<the game's playlist>"]`.
   - `category` is left out: a Short is Education (`27`), a trailer is Gaming.
   - `video`: `""`, which the upload fills in, and `published`, the date it went public, which a public upload (or `--publish`) fills in.
   - Beside the `youtube` block, a `lesson`: the code the Short teaches, as it should appear on [/shorts/](https://dunderquest.com/shorts/), in one or more labelled blocks (`{"label": "With flexbox", "code": [lines]}`). For a CSS Short, the site's build fails if a declaration in it never goes on in the Short's beats.
4. **Voices**, then **stills**, then **render** (the commands are under "Making one"). The renderer fails if a stamp on screen isn't what the browser did: fix the Short, never the check.
5. **Send Rob the render** (`out/<short>.mp4`) as a file, since agents can't hear: he listens when he can, and a fix goes up as a new upload. It's no longer a gate: Rob decided on 10 December 2026 that Shorts go straight up public.
6. **Dry run**: `scripts/youtube_upload.py <short> --dry-run` checks the render is vertical and three minutes or less and holds the `youtube` block to step 3 (link, hashtag, playlists, title length, tags). Fix whatever it lists.
7. **Upload**: `scripts/youtube_upload.py <short>`. A Short goes up **public** by default, into its playlists; the script checks from outside that it's public, and writes its video ID and the day into `short.json` (`video` and `published`). `--private` uploads it private instead, and `--publish` makes it public later (that's how the first ten went up).
8. **Watch it on a phone**, in the YouTube app: the captions and code clear of YouTube's buttons, the sound, the loop back to the start. If something's wrong, fix it and upload again, and delete the old one in Studio.
9. (Was: publish with `--publish` once Rob had listened. Since 10 December 2026 the upload is public, so there's nothing to do here.)
10. **In YouTube Studio, by hand** (the API can't do these): set the Short's **related video** to the game's trailer, so a viewer is one tap from the game; and **pin a comment** that asks the question the Short sets up ("Flex or grid?"), which is where the argument goes.
11. **Record it**: a row in "Shorts so far" below, in a PR with `short.json`. The site's page of Shorts, /shorts/, updates by itself from `short.json` (`buildShorts` in `site/build.ts`): every Short with a `video` and a `published` date is on it, newest first, with its lesson, the code, every line that's said and a link to its game, and the game's own page links to it (Grid Designs' does through `gameShortLinks`; add that call to another game's page builder with its first Short).
12. **Two days later, note the numbers** in its row: views, how many viewed rather than swiped away, and the average view duration (YouTube Studio, Analytics). What works goes into "The strategy".

To change a title, description or tags after it's up, edit `short.json` and run `scripts/youtube_upload.py <short> --update`.

## The strategy

These are the bets. None of them is measured yet: the first Shorts are how we find out.

- **Teach the thing people already search for.** Centring a div is the oldest joke in web development, so the title is the hook, and people who've fought it will watch to see whether this one works. Pick each Short's lesson the same way: the question everybody has asked, or the mistake everybody has made (`git reset --hard`, `rm` with a stray space, a `SELECT` without a `WHERE`, a greedy `.*`, `docker run` without `-d`).
- **The wrong way first, then the right way, shown working.** Al carries the rug to the middle by measuring it, the room gets wider, and it's wrong; two lines on the room and it stays in the middle whatever the room does. Showing the trap is what makes the lesson stick, and it's what people share.
- **The hook is on screen from the first frame**, in big type, and the first line of talk starts a quarter of a second in. Nothing slow at the top.
- **It loops.** The last moments fade back to the first frame, so a Short that's watched to the end starts again cleanly.
- **Captions word by word**, because most Shorts are watched with the sound off, and big code, because the code is the lesson.
- **Real, always.** Every Short is held to its game's promise: the CSS is laid out by a real browser, and the renderer fails if a stamp on screen says something the browser doesn't agree with (it caught a wrong step in this one's grid section while it was being made). A lesson that's wrong in a Short does more harm than no Short.
- **Bait the comments honestly.** Flex or grid? Al's mate says grid; Hugh says both are two lines. That argument is the comment section.
- **One channel**, [@dunderquest](https://www.youtube.com/@dunderquest), with each Short's description linking the game's page.
- **Make them in batches and watch the numbers.** A Short's reach decides itself in the first day or two; what to make more of should come from the analytics (viewed vs swiped away, and average view duration), not from guesses. Once a few are up, write what worked here.

The first queue (one per game) was all made on 10 December 2026; see "Shorts so far". Ideas for the next ones, each the trap and then the fix: Prince of Versions (`git stash` before a pull; committed to the wrong branch, and `cherry-pick` to move it), Just One More JOIN (`COUNT(*)` vs `COUNT(column)` with NULLs; `= NULL` that never matches), The Good, the Bad and the Greedy (`^` and `$` without the `m` flag; validating an email, and why not to), Yes, Shell! (`rm` with a stray space, and `rm -i`; `find -exec` vs `xargs`), A Game About Nothing (PUT vs PATCH; 200 vs 201 vs 204), Docker Who (`docker run` without `-d`; `localhost` inside a container), Curb Your Oxidation (E0382, use after move; `String` vs `&str`), Flatmates.js (`await` in `forEach`; `this` lost in a callback), Dunder Quest (`is` vs `==`; a list copied with `=`), Grid Designs (`flex: 1` and the item that won't shrink, `min-width: 0`; `fr` vs `%`).

## Making one

Run from the repo root. Python is plain `python3` in a cloud session (or `mise exec -- python`); the renderer runs on Bun with Playwright's Chromium, which a cloud session has installed globally (hence `NODE_PATH`).

```sh
python3 shorts/voice.py grid-center-a-div                                       # the voices -> shorts/<short>/voice/ (OpenRouter, key in .env)
NODE_PATH=$(npm root -g) bun shorts/render.ts grid-center-a-div --stills        # check: a contact sheet, a frame at the end of every line
NODE_PATH=$(npm root -g) bun shorts/render.ts grid-center-a-div                 # -> shorts/<short>/out/<short>.mp4 (about two minutes)
```

`--at 3.2 11.9` renders just those frames; `--audio-only` mixes the sound again onto the last render's picture.

A Short is a folder:

- `short.json` is the script: the cast (each with the game's sprite and the voice the game's `tools/voice.py` casts them with), the room and the item, and the **beats**. A beat is one line (`text` on screen, `say` read aloud, with v4 directions in square brackets), what happens during it (`do`: a declaration added, dropped or swapped, the room resized, a stamp, the end card), and a `hold` after it. An action's `at` is seconds into the beat, or `end`, `end+0.5`, `end-0.3` from the end of its line. A stamp with `"holds": true` must stay true on every frame until the end card.
- `page.html` draws one frame (`render(t)`) at 1080×1920. Everything is timed by `render.ts` from the voice clips, so editing a line and running `voice.py` again re-times the whole Short. Keep the bottom 330 px and the right-hand 140 px clear of anything that matters: that's where YouTube puts the title, the channel and the buttons.
- `verify.ts` (optional, and every Short since the first has one) runs everything the Short shows through the real thing (git, SQLite, bash and coreutils, Node, rustc, a real `Bun.serve` and `fetch`, Docker, Python, JavaScript's `RegExp`) and fails unless the output is what `short.json` shows. `render.ts` runs it first, so a Short can't render with an answer the real tool wouldn't give. A stamp's `check` names the boolean the page's `render(t)` returns for what the stamp claims.
- `voice/` holds the clips, named for the speaker and the words as the games name theirs. They're kept in git, since regenerating gives a different reading.
- `out/` is git-ignored: the render, its picture, the timeline and stills.

The sound is the game's own: its music for that place, low under the voices, and its effects on the actions (a chip, the eraser, the stamp, the applause, the buzzer, the sting), mixed to YouTube's -14 LUFS. The voices are sped up by the Short's `tempo` (1.08 here) and their long pauses closed up, because a Short moves faster than a game.

A Short for another game can copy `page.html` and change what it draws: `render.ts` only needs the page to have `setup(timeline)` and `render(t)`, and `render(t)` to return `centred` where the Short's stamps make that claim (change the check to whatever the game's stamps claim).

## What went wrong last time

The nine Shorts made on 10 December 2026 (one agent a game, all at once) hit these. Put them in the brief of every agent that makes a Short, and check for them in the stills.

- **Letters joined up.** Pixelify Sans and VT323 draw "fi" and "fl" as one glyph that reads as "A": "first" came out "Arst" and "flatmates" "Aatmates". `render.ts` now turns ligatures off on every page itself.
- **Measured before the font loaded.** Greedy's highlight bands came out too wide and ran out of their panel, because the page measured a character's width in the fallback font. Wait for `document.fonts.load(...)` before measuring text.
- **Text out of its panel.** A witness line was cut off at the panel's edge. Have `render(t)` throw if any text or highlight passes its panel's inner edge or x = 940 (YouTube's buttons), so the render stops instead.
- **Glyphs that misread.** A heading font made "JAVASCRIPT" read "JAVASORIPT", and VT323's `>` reads as `)` at console size. Look at every big word and every symbol in the stills.
- **Stale stills.** An agent judged its Short by a contact sheet from an earlier pass. Make the stills again after every change, and look at frames during the stamps too (`--stills` now takes one just after each stamp).
- **`<` and `>` in the YouTube form.** YouTube refuses them in a title or description (`invalidDescription`), which turned two uploads down: write an arrow as → and leave shell redirects and HTML tags out. The dry run flags them now.
- **A tool the check needs isn't running.** Docker Who's `verify.ts` needs the Docker daemon: start `dockerd` first in a cloud session.
- **Voices.** Games without a `tools/voice.py` have stock voices chosen for their Shorts; reuse them so a character sounds the same from Short to Short: Flatmates.js' Clive `daniel` and Jazz `callum`, Curb's Barry `eric` and Sharon `jessica`, Dunder Quest's squire `will` and Tom the Enchanter `callum`, and Prince of Versions' Prince `harry`. Doris (Just One More JOIN) is heard down a phone line: her clips are made by `join-left-join-where/phone.py`.
- **Uploading from a cloud session** works with Rob's sign-in in the environment variable `DQ_YT_TOKEN_JSON` (AGENTS.md, the Shorts decision, says how it was made); if a network secret on `youtube.googleapis.com` ever overwrites the token (a 401 just after a token refresh that worked), reach the API at `www.googleapis.com` instead.

## Uploading

A Short's upload form is the `youtube` block of its `short.json` (step 3 above). YouTube makes a vertical video of three minutes or less a Short by itself; there's no flag for it, and a Short has no custom thumbnail.

`scripts/youtube_upload.py` (Python from mise, run from the repo root; the credentials are on Rob's machine, or a cloud session's `DQ_YT_TOKEN_JSON` as AGENTS.md describes) does steps 6, 7 and 9, and sets the rest of `UPLOAD_SETTINGS` (English, not made for kids, no altered or synthetic content), with Education as the category:

```sh
mise exec -- python scripts/youtube_upload.py grid-center-a-div --dry-run   # check, sign in to nothing
mise exec -- python scripts/youtube_upload.py grid-center-a-div             # upload, public
mise exec -- python scripts/youtube_upload.py grid-center-a-div --private   # upload, private
mise exec -- python scripts/youtube_upload.py grid-center-a-div --publish   # make a private one public
mise exec -- python scripts/youtube_upload.py grid-center-a-div --update    # send an edited form
```

Each one that changes something asks first (`--yes` doesn't). The first Short went up this way and was made public through the API on 9 December 2026, with no audit needed (see AGENTS.md). If the script can't be run, upload in Rob's Chrome the way AGENTS.md describes for trailers (a Short is under 10 MB, so it goes up in one piece), typing the same form.

Not done yet: the brand kit's YouTube page (/brand/youtube/) lists a "Vertical Short" as coming, but doesn't have a form for Shorts (the form lives in `short.json` instead). A caption track uploaded with each Short would give YouTube's search the words as well as the burned-in captions, but it needs the `youtube.force-ssl` scope, so a new sign-in. The site lists the public Shorts at /shorts/ (step 11).

## Shorts so far

| Short | Game | Length | Status |
|---|---|---|---|
| `grid-center-a-div`: How to center a div | Grid Designs | 46 s | Rendered in a cloud session (December 2026), rendered again on Rob's Windows machine and uploaded with `scripts/youtube_upload.py` on 9 December 2026 as private, then made **public** the same day at Rob's word ([vWdi4rjFjX8](https://www.youtube.com/shorts/vWdi4rjFjX8)), in the Shorts and Grid Designs playlists; its category was moved to Education with `--update`. Related video and pinned comment (step 10): not done yet. Numbers (step 12): due 11 December 2026. |
| `prince-undo-pushed-commit`: How to undo a pushed commit in Git (revert, not reset) | Prince of Versions | 54 s | Made in a cloud session on 10 December 2026, one agent a game, with a `verify.ts` against the real tool. Uploaded from that cloud session with `scripts/youtube_upload.py` and made **public** the same day at Rob's word ([rWwNfnH6U-Q](https://www.youtube.com/shorts/rWwNfnH6U-Q)), in the Shorts and game playlists. Related video and pinned comment (step 10): not done yet. Numbers (step 12): due 12 December 2026. |
| `join-left-join-where`: SQL LEFT JOIN not returning all rows? | Just One More JOIN | 55 s | Made in a cloud session on 10 December 2026, one agent a game, with a `verify.ts` against the real tool. Uploaded from that cloud session with `scripts/youtube_upload.py` and made **public** the same day at Rob's word ([OdbdKE-rVoI](https://www.youtube.com/shorts/OdbdKE-rVoI)), in the Shorts and game playlists. Related video and pinned comment (step 10): not done yet. Numbers (step 12): due 12 December 2026. |
| `greedy-lazy-regex`: Regex matching too much? Greedy `.*` vs lazy `.*?` | The Good, the Bad and the Greedy | 47 s | Made in a cloud session on 10 December 2026, one agent a game, with a `verify.ts` against the real tool. Uploaded from that cloud session with `scripts/youtube_upload.py` and made **public** the same day at Rob's word ([3Z8zMAkkC3s](https://www.youtube.com/shorts/3Z8zMAkkC3s)), in the Shorts and game playlists. Related video and pinned comment (step 10): not done yet. Numbers (step 12): due 12 December 2026. |
| `shell-count-duplicates`: How to count duplicate lines in Linux (`sort \| uniq -c`) | Yes, Shell! | 49 s | Made in a cloud session on 10 December 2026, one agent a game, with a `verify.ts` against the real tool. Uploaded from that cloud session with `scripts/youtube_upload.py` and made **public** the same day at Rob's word ([Dk6JRtoIeSg](https://www.youtube.com/shorts/Dk6JRtoIeSg)), in the Shorts and game playlists. Related video and pinned comment (step 10): not done yet. Numbers (step 12): due 12 December 2026. |
| `nothing-401-vs-403`: 401 vs 403: what's the difference? | A Game About Nothing | 50 s | Made in a cloud session on 10 December 2026, one agent a game, with a `verify.ts` against the real tool. Uploaded from that cloud session with `scripts/youtube_upload.py` and made **public** the same day at Rob's word ([BNgRx9imimk](https://www.youtube.com/shorts/BNgRx9imimk)), in the Shorts and game playlists. Related video and pinned comment (step 10): not done yet. Numbers (step 12): due 12 December 2026. |
| `who-docker-volume`: Docker container data lost after rm? Keep it in a volume | Docker Who | 51 s | Made in a cloud session on 10 December 2026, one agent a game, with a `verify.ts` against the real tool. Uploaded from that cloud session with `scripts/youtube_upload.py` and made **public** the same day at Rob's word ([U1X-EIeqO5g](https://www.youtube.com/shorts/U1X-EIeqO5g)), in the Shorts and game playlists. Related video and pinned comment (step 10): not done yet. Numbers (step 12): due 12 December 2026. |
| `curb-e0502`: Rust E0502: cannot borrow as mutable, also borrowed as immutable | Curb Your Oxidation | 53 s | Made in a cloud session on 10 December 2026, one agent a game, with a `verify.ts` against the real tool. Uploaded from that cloud session with `scripts/youtube_upload.py` and made **public** the same day at Rob's word ([X0ufgXqC8Hs](https://www.youtube.com/shorts/X0ufgXqC8Hs)), in the Shorts and game playlists. Related video and pinned comment (step 10): not done yet. Numbers (step 12): due 12 December 2026. |
| `flatmates-double-vs-triple-equals`: `==` vs `===` in JavaScript: why `"" == 0` is true | Flatmates.js | 53 s | Made in a cloud session on 10 December 2026, one agent a game, with a `verify.ts` against the real tool. Uploaded from that cloud session with `scripts/youtube_upload.py` and made **public** the same day at Rob's word ([uMvaP3IxOcQ](https://www.youtube.com/shorts/uMvaP3IxOcQ)), in the Shorts and game playlists. Related video and pinned comment (step 10): not done yet. Numbers (step 12): due 12 December 2026. |
| `dq-mutable-default`: Python mutable default argument: why your list keeps old items | Dunder Quest | 53 s | Made in a cloud session on 10 December 2026, one agent a game, with a `verify.ts` against the real tool. Uploaded from that cloud session with `scripts/youtube_upload.py` and made **public** the same day at Rob's word ([vOJLiHop4yo](https://www.youtube.com/shorts/vOJLiHop4yo)), in the Shorts and game playlists. Related video and pinned comment (step 10): not done yet. Numbers (step 12): due 12 December 2026. |
