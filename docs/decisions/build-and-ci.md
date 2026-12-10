# Building, CI and exports

Decisions made with Rob, most with when they were made and what asked for them. Keep them true, and add new ones here (or a new file in this folder, linked from the root `AGENTS.md`) in a PR like any other change.

## The site build and CI run on Bun, not Python

`site/build.ts`, `scripts/fit_pages_limit.ts`, Curb's `tests/verify_rust.ts`, Prince's `tests/verify_git.ts` and the Lieutenant's `tests/verify_sql.ts` are TypeScript run with `bun`, so CI needs no Python. Python stays only for the offline asset tools (`games/*/tools/*.py`, `site/curb_art.py`), which lean on Pillow and numpy and never run in CI. Flatmates.js's `verify_lessons.mjs` stays on `node`, since its page says every snippet is checked against Node.

## CI is a build and a check per game, side by side

(December 2026; Rob asked why CI was so slow, a run took 13 minutes, and said to optimize it). In `.github/workflows/deploy.yml`, `deploy` builds the site and every game and puts a pull request on dev.dunderquest.com straight away, without waiting for the games' checks. Each game's `tests/check.sh` runs in a `check (<game>)` job of its own: on a pull request only for the games it touched, on a push to `main` for all of them (`scripts/ci_checks.ts` picks; a change to `.github/` or `scripts/` runs everything too), and a push deploys only once they've all passed (the deploy job waits on them, `ci_checks.ts --wait`). **A new game needs only its `games/<game>/tests/check.sh`** to get a check job. Most of the 13 minutes was the bots and layout tests playing in real time, so `check.sh` runs them with `--fixed-fps 60`: every frame is a sixtieth of a second of game time however long it took, and a bot finishes in a second or two. **So a bot counts frames, never the clock**, and where a game itself times something by the clock (Just One More JOIN's notebook ignores a press for 200 ms after it shuts) the bot waits on that same thing, not on a number of frames. `scripts/export_web.sh` exports the games several at once, and in CI doesn't export a game again if nothing under `games/<game>/` changed (it keeps Godot's output under the game's git tree, `EXPORT_CACHE`). Don't put the checks back in the deploy job, or in front of the dev deploy. Dunder Quest and Flatmates.js got a `check.sh` in the same change (their bots existed and CI had never run them).

## Every node in a scene has a stored `unique_id`, so a game exports to the same bytes every time

(December 2026, the same piece of work). A `.tscn` written by hand has no ids, Godot 4.7 then makes them up at random on every export, and those few bytes changed every game's `.pck`: every deploy sent every game to Cloudflare again, and every player downloaded it again. **After writing or adding to a scene by hand, run `bun scripts/scene_ids.ts` and commit what it changes**; CI fails on a node without one (`--check`). Scenes saved from the Godot editor already have them.

## The site's browser code is TypeScript too

(November 2026; Rob asked why the repo had both .js and .ts and said everything should be Bun and TypeScript). `site/static/social/*.ts` and the page scripts in `site/static/*.ts` are compiled by `site/build.ts` with `Bun.build` into the built site's `static/` at the same paths with `.js` (pages and game exports still load `/static/social/play.js?game=...`); everything else in `site/static/` is copied as it is. The social layer is one ES-module build with code splitting (every file an entry, shared code in `social/chunk-*.js`), the page scripts are IIFEs. `games.ts`, `avatar.ts` and `share.ts` are shared with the Worker and the stats app. CI type-checks the browser code with `bun run typecheck` in `site/` (its own `tsconfig.json`, with the DOM libs). Write new browser code as `.ts` there; don't add `.js`.

## CI tries GitHub's API again before failing on it

(December 2026, after a `502 Bad Gateway` from GitHub's GraphQL endpoint failed the dev-link comment on PR #164 after its deploy had already worked, so **CI passed** failed and auto-merge waited for a re-run by hand). A call to GitHub's API in CI is tried again after 5, 15 and 45 seconds before the job fails: `scripts/ci_checks.ts` does it for 5xx answers in `github()` (`RETRY_SECONDS`), and the deploy job's "Link the dev deploy on the PR" step loops over `gh pr comment`. Not `continue-on-error`: a step that fails every try should still fail, so it's seen.
