# YouTube Shorts

Short, vertical lessons that bring people to the games. Each one teaches one thing a programmer can use the same day, in under a minute, with the games' own characters, art, voices and sound, and ends on the game that teaches the rest. The first is **How to center a div** (`grid-center-a-div/`), for Grid Designs. It started in December 2026, when Rob asked to explore Shorts as a marketing strategy, with the hope that some go viral. A lesson doesn't have to come from the game, but this one does: centring a box is Build 3's first room, and Hugh already says in the game that it takes two lines.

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

Ideas for the next ones, one per game, each the trap and then the fix: Prince of Versions (undoing a commit you pushed: `revert`, not `reset`), Just One More JOIN (the `LEFT JOIN` whose `WHERE` turns it back into an inner join), The Good, the Bad and the Greedy (`.*` eating the whole line; `.*?`), Yes, Shell! (`sort | uniq -c | sort -rn`, the most useful line in the shell), A Game About Nothing (401 vs 403), Docker Who (the data that goes when the container does, and the volume that keeps it), Curb Your Oxidation (the borrow checker's E0502 in ten seconds), Flatmates.js (`==` vs `===`), Dunder Quest (Python's mutable default argument).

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
- `voice/` holds the clips, named for the speaker and the words as the games name theirs. They're kept in git, since regenerating gives a different reading.
- `out/` is git-ignored: the render, its picture, the timeline and stills.

The sound is the game's own: its music for that place, low under the voices, and its effects on the actions (a chip, the eraser, the stamp, the applause, the buzzer, the sting), mixed to YouTube's -14 LUFS. The voices are sped up by the Short's `tempo` (1.08 here) and their long pauses closed up, because a Short moves faster than a game.

A Short for another game can copy `page.html` and change what it draws: `render.ts` only needs the page to have `setup(timeline)` and `render(t)`, and `render(t)` to return `centred` where the Short's stamps make that claim (change the check to whatever the game's stamps claim).

## Uploading

A Short's upload form is the `youtube` block of its `short.json`: `title`, `description`, `tags`, `playlists` (Shorts and the game's), and `video`, its ID once it's up. YouTube makes a vertical video of three minutes or less a Short by itself; there's no flag for it, and a Short has no custom thumbnail.

**From a terminal:** `scripts/youtube_upload.py <short>` (Python from mise) uploads the render in `out/` with that form and the rest of `UPLOAD_SETTINGS`, adds it to its playlists (making either, public, if it's missing) and prints its link. It refuses a render that isn't vertical or is over three minutes. `--dry-run` shows the form and checks the render without signing in. Until YouTube's audit of the API project passes (submitted 9 December 2026, see AGENTS.md), what it uploads stays private and has to be made public in Studio.

```sh
mise exec -- python scripts/youtube_upload.py grid-center-a-div --dry-run
mise exec -- python scripts/youtube_upload.py grid-center-a-div
```

**Or in Rob's Chrome**, the way AGENTS.md describes for trailers (a Short is under 10 MB, so it goes up in one piece), typing the same form.

Then put the video's ID in the `youtube` block's `video` and in the table below.

Not done yet: the brand kit's YouTube page (/brand/youtube/) lists a "Vertical Short" as coming, but doesn't have a form for Shorts. Add one there once the first is up and its form has been tried.

## Shorts so far

| Short | Game | Length | Status |
|---|---|---|---|
| `grid-center-a-div`: How to center a div | Grid Designs | 46 s | Rendered in a cloud session (December 2026), rendered again on Rob's Windows machine and uploaded with `scripts/youtube_upload.py` on 9 December 2026 as **private** ([vWdi4rjFjX8](https://www.youtube.com/shorts/vWdi4rjFjX8)), in the Shorts and Grid Designs playlists. Nobody has listened to it yet: it was made by an agent that can't hear, so the mix and the readings want an ear before it's made public in Studio. |
