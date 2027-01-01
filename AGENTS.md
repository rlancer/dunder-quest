# Working in this repo

## Always open a PR

Finish every change by opening a pull request, without being asked: branch off `main`, commit, push, and `gh pr create`. CI deploys every PR to dev.dunderquest.com, which is where changes get reviewed, so a change that's only committed locally can't be seen yet. Never push straight to `main`: it deploys to production.

- **Don't ask first.** Committing, pushing and opening the PR are part of finishing the task, not a separate decision: when a change is ready, open the PR (or push to the task's open PR) without stopping to ask "commit?", "push?" or "open a PR?". A task is not done while its changes sit uncommitted or on a branch with no PR.
- **Turn on auto-merge.** Right after opening the PR, turn on squash auto-merge (`gh pr merge <number> --auto --squash`; where only `gh api` works, the PR's `ccr/auto_merge` endpoint with `merge_method=squash`), so the PR merges by itself once CI is green. Don't ask first, and don't merge by hand before the checks pass. The `main` ruleset requires the **CI passed** job in `.github/workflows/deploy.yml`, which passes only once the build, the dev deploy and every game check the PR needs have passed; that's what auto-merge waits on. A merge to `main` deploys to production. If GitHub says "Auto merge is not allowed for this repository", leave the PR open and say so. (Rule copied from exuvia's AGENTS.md, December 2026, at Rob's request.)
- **Fix red CI.** After opening the PR, watch its checks. If one fails, read the log, fix it on the same branch and push; auto-merge picks the PR up once it is green. Fix what the failure points at, nothing more. Stop after 3 failed attempts and report which check fails and why.

End with the PR link, whether auto-merge is on, whether CI is green, what you tested and what you didn't, and a reminder that the preview will be on dev.dunderquest.com once CI finishes (and that the PR goes to production by itself once CI is green).

## Notes go here, not in hidden memory

Anything worth remembering between sessions (decisions, preferences, context) goes in this file or the files it links to below, in a PR like any other change, so it can be seen and edited. Don't save it to an agent's private memory store. Put a note where the next person working on that thing will look: a game's own rules in `games/<game>/AGENTS.md`, a decision about the whole site in `docs/decisions/`, a how-to in `docs/playbooks/`. Keep this file short: it's read in full at the start of every session.

## Browse in Rob's Chrome

For anything done in a browser (LinkedIn, YouTube Studio, checking the site), use Rob's own Chrome through the Claude extension (the **Claude in Chrome** tools, `mcp__claude-in-chrome__*`), not the Claude desktop app's built-in browser. Rob asked for this in November 2026: his Chrome is where he's already signed in. Never publish, post or send anything there without his approval.

## Where things are

See [README.md](README.md) for the folders. The site is built by `site/build.ts`, from a module per page in `site/pages/` (each game's page, stylesheet and playthings together in `site/pages/<game>/`) and what they share in `site/lib.ts`. Each game is its own Godot project in `games/<game>/`, with its own art and trailer tools under `tools/`, run from that game's folder, and its settings for the site in `games/<game>/game.json` (its topic, levels, trailer ID, page copy and certificate; `site/static/social/games.ts` imports them all). What's published besides the games is in `content/`: the blog's posts, the quizzes (a file per topic) and the Shorts (a folder per topic), and the topics they teach (`content/topics.json`). `bun scripts/check_games.ts` says if any game or Short is missing a piece, and `bun scripts/status.ts` says where every game and Short stands.

**Before working on a game** (its folder, its page, its quiz, its Shorts or its trailer), read its own `AGENTS.md`. Claude Code loads it by itself when you work inside the game's folder (through the `CLAUDE.md` beside it), but not when you edit the game's page in `site/`, so open it then.

| Game | Teaches | Key and folder | Its notes |
| --- | --- | --- | --- |
| Dunder Quest | Python | `dunder-quest` | [games/dunder-quest/AGENTS.md](games/dunder-quest/AGENTS.md) |
| Flatmates.js | JavaScript | `flatmates` | [games/flatmates/AGENTS.md](games/flatmates/AGENTS.md) |
| Curb Your Oxidation | Rust | `curb` | [games/curb/AGENTS.md](games/curb/AGENTS.md) |
| Prince of Versions | Git | `prince` | [games/prince/AGENTS.md](games/prince/AGENTS.md) |
| Just One More JOIN | SQL | `lieutenant` | [games/lieutenant/AGENTS.md](games/lieutenant/AGENTS.md) |
| The Good, the Bad and the Greedy | regular expressions | `greedy` | [games/greedy/AGENTS.md](games/greedy/AGENTS.md) |
| Yes, Shell! | the Unix shell | `shell` | [games/shell/AGENTS.md](games/shell/AGENTS.md) |
| A Game About Nothing | HTTP and REST | `nothing` | [games/nothing/AGENTS.md](games/nothing/AGENTS.md) |
| Docker Who | Docker | `who` | [games/who/AGENTS.md](games/who/AGENTS.md) |
| Grid Designs | CSS layout | `grid` | [games/grid/AGENTS.md](games/grid/AGENTS.md) |

## What every game keeps to

Each game's own notes say these in its own terms, with its own names; this is what they have in common, so a new game starts from it.

- **Homage, not copy.** Every game is a homage: Dunder Quest to a film, the rest spoofs of a show, a film genre or a game. Say plainly what's being spoofed: naming the show, film or game is fine anywhere, as "a parody of X", never as if X's makers were involved ([Parodies](docs/decisions/parodies.md)). The cast keep homage names, never the real characters' or actors'; no verbatim lines or catchphrases; no recreation of the theme or music (original music in the same style is fine); the cast's voices never imitate an actor or anyone real. Dunder Quest's limits differ a little (its hidden eggs may quote short lines), and Curb's notes have the one exception for Rob's own posts: each game's notes are the word on its own limits.
- **Never teach anything that isn't real.** Each game's `tests/check.sh`, which CI runs, holds what it teaches to the real thing where it can: from Prince of Versions on, a model of the subject in GDScript is checked against the real tool (git, SQLite, `RegExp`, bash, `Bun.serve` and `fetch`, Docker, Chrome); Flatmates.js runs its snippets in Node and Curb compiles its plans with rustc. Where a game differs from the real tool on purpose, it's a house rule, labelled on screen and verified too. The quizzes, the Shorts and the game pages' playthings keep the same promise.
- **Keep each game distinct** from the others: each game's notes list what it mustn't borrow.
- **Draw all text through `ui/fit.gd`** in the games that have it (Just One More JOIN and every game after), so the layout test sees it, and wrap rather than cut: text never breaks out of its container. Every game's `fit.gd` is the same file: edit `shared/godot/ui/fit.gd` and run `bun scripts/shared.ts` (the same for `tools/common.py`).
- **Every line is voiced** in Just One More JOIN and every game after (Prince of Versions voices its prologue), one clip per line in `assets/voice/`: after editing a line, run that game's `tools/voice.py` again and import.

## Decisions about the whole site

Each file is a list of decisions made with Rob, with when and why. Read the one that covers what you're changing.

- [Building, CI and exports](docs/decisions/build-and-ci.md): Bun and TypeScript, not Python, and no Node or npm as tooling; a build and a check per game, side by side; files every game shares are copied from `shared/`; bots count frames, never the clock; every scene node keeps a `unique_id` (run `bun scripts/scene_ids.ts` after writing a scene by hand).
- [Generated art, music and sound](docs/decisions/assets-and-music.md): generating assets is pre-approved; new images come from Google's Gemini API, not OpenRouter, and video voices from ElevenLabs or Google; what a video may cost; music keeps players awake; Grok as an optional image source.
- [Parodies people can follow](docs/decisions/parodies.md): name what's being spoofed, lean on the familiar setups and looks; still no voices imitating actors, copied lines or original music.
- [The site's design](docs/decisions/site-design.md): videos first and no links to the games; the speed-dating night (its colours, type, jokes and what to avoid), the home page, cameos, arcade things, each game page's playthings.
- [The social layer](docs/decisions/social-layer.md): no sign-up, ever; the three places with fixed names; feedback to a private inbox.
- [The blog](docs/decisions/blog.md): everything on it is true, no blooper reels; the Dunder Club, its email list, closed in December 2026.
- [Quizzes](docs/decisions/quizzes.md): one per topic at /quiz/, every answer run in the real tool.
- [Playgrounds](docs/decisions/playgrounds.md): a place to try code on a topic's page, only where the real engine runs (the browser, Python and SQLite in WebAssembly, the Rust Playground).
- [YouTube Shorts](docs/decisions/shorts.md): quick lessons that market the games, public by default; the steps are in [content/shorts/README.md](content/shorts/README.md).
- [Trailers and the YouTube channel](docs/decisions/youtube.md): YouTube-first, one channel.
- [Licence](docs/decisions/licence.md): the code is MIT, the games' content isn't.
- [Content by topic](docs/decisions/content-by-topic.md): content is grouped by the subject it teaches (`content/topics.json`), not by game.
- [Games that were dropped](docs/decisions/dropped-games.md): Mission Silicon.

## Playbooks

- [Adding a new game](docs/playbooks/new-game.md): every place a game has to be wired in.
- [Topic written lessons & video courses](docs/playbooks/topic-lessons.md): the spec and backfill workflow for `content/lessons/<topic>.json` (10–12 lessons) and `content/videos/<topic>/` (4–5 chaptered 1080p episodes cued onto every lesson page, with unique voices).
- [Making a trailer, and keeping it](docs/playbooks/trailer.md): the masters and the cue are git-ignored and can't be made again, so copy them out.
- [Uploading a trailer to YouTube](docs/playbooks/youtube-upload.md): through the YouTube Data API, or in Rob's Chrome.
- [Drafting a LinkedIn post with a video](docs/playbooks/linkedin.md): never press Post without Rob.
- [Making a Short](content/shorts/README.md).
- [Launching on Hacker News and Reddit](docs/playbooks/launch.md): `/daily/` is the Show HN, where to post and where not to, and why there's no comment to paste.
- [Marketing and distributing Shorts](docs/playbooks/shorts-marketing.md): live analytics, Step 10 funnel fixes, cross-posting and launch pitches.

## Nothing personal about Rob

(25 December 2026, Rob's rule.) Nothing about him goes on the site, in a game, a video, a mockup or launch copy: not his name, and nothing about his life or family. A link to the project's GitHub is fine. The site speaks as "we", or just says what it does. Don't write personal details in this repo's notes either: it's public. The story and the facts that used to be here were taken out for this, so don't bring them back from the history.
