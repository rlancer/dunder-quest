# Dunder Quest

Pixel-art games that teach programming, playable at [dunderquest.com](https://dunderquest.com).

| Folder | What it is |
| --- | --- |
| `games/dunder-quest/` | Dunder Quest, the Python platformer (Godot 4.7). Plays at `/play/`. |
| `games/flatmates/` | Flatmates.js, the JavaScript game (Godot 4.7). Plays at `/flatmates/play/`. See its [README](games/flatmates/README.md). |
| `games/curb/` | Curb Your Oxidation, the Rust game (Godot 4.7). Plays at `/curb/play/`. See its [README](games/curb/README.md). |
| `games/prince/` | Prince of Versions, the Git game (Godot 4.7). Plays at `/prince/play/`. See its [design](games/prince/GAME.md). |
| `games/lieutenant/` | Just One More JOIN, the SQL game (Godot 4.7). Plays at `/lieutenant/play/`. See its [README](games/lieutenant/README.md). |
| `games/greedy/` | The Good, the Bad and the Greedy, the regex game (Godot 4.7). Plays at `/greedy/play/`. |
| `games/shell/` | Yes, Shell!, the Unix shell game (Godot 4.7). Plays at `/shell/play/`. See its [README](games/shell/README.md). |
| `games/nothing/` | A Game About Nothing, the HTTP and REST game (Godot 4.7). Plays at `/nothing/play/`. See its [README](games/nothing/README.md). |
| `games/who/` | Docker Who, the Docker game (Godot 4.7). Plays at `/who/play/`. See its [README](games/who/README.md). |
| `games/grid/` | Grid Designs, the CSS flexbox and grid game (Godot 4.7). Plays at `/grid/play/`. See its [README](games/grid/README.md). |
| `site/` | `build.ts` (run with Bun) writes the static site, from a module per page in `site/pages/`: the home page at the root, every video at `/videos/`, each topic at `/learn/<topic>/`, Dunder Quest's page at `/dunder-quest/` with its lessons and guide, the brand kit, a page for every game (each game's page code, stylesheet and playthings together in `site/pages/<game>/`), and the blog at `/blog/` from the posts in `content/blog/` (one Markdown file each). What every page shares is in `site/lib.ts`. |
| `content/` | What the site and the channel publish, apart from the games: `blog/` (the blog's posts, one Markdown file each), `lessons/` (written topic curricula at `/learn/<topic>/<slug>/`, one JSON bank per topic with verified code cards, quick checks, and chapter-cued video embeds; `verify.ts` and `verify-hosting.ts` hold the ones that need real servers or tools to them, CI's `check (lessons)`; the hosting lessons' prices, with their sources, are in `lessons/hosting/prices.json`), `videos/` (long-form 16:9 chaptered course episodes, rendered in Chromium by `render.ts` and `voice.py` and embedded on `/learn/<topic>/`), `quiz/` (the quizzes at `/quiz/`: ten questions per topic, one JSON file each, named for the topic, every answer run through the real tool by `verify.ts`, CI's `check (quiz)`), `try/` (the playgrounds on the topic pages at `/learn/<topic>/`, a file per topic whose real engine runs in a web page, every example run by `verify.ts`) and `shorts/` (YouTube Shorts, a folder per topic: a quick lesson each, voiced by a cast and rendered frame by frame in a real browser by `render.ts` and `voice.py`; see its [README](content/shorts/README.md)). |
| `shared/` | The files every game keeps its own copy of (`godot/ui/fit.gd`, `tools/common.py`): edit them here and run `bun scripts/shared.ts` to copy them into each game. |
| `scripts/` | `export_web.sh` builds the site and the web games into `build/site`; `export_desktop.sh` builds Dunder Quest's desktop downloads; `ci_checks.ts` picks the checks a CI run needs; `scene_ids.ts` gives a hand-written scene's nodes their ids (run it after writing one). |
| `deploy/` | Cloudflare deploy of `build/site`, and the Worker behind the social layer (leaderboards, cloud saves, certificates, screenshot links). See its [README](deploy/README.md). |
| `docs/` | Decisions made about the whole site (`docs/decisions/`) and how-tos (`docs/playbooks/`: a new game, topic written lessons & video courses, trailers, YouTube, LinkedIn). Each game's own rules are in its `AGENTS.md`; the root [AGENTS.md](AGENTS.md) links them all. |
| `stats/` | The play-stats dashboard and its D1 database. See its [README](stats/README.md). |

Each game is its own Godot project: open `games/<game>/project.godot`. What the site knows about a game (its name, levels, quiz, trailer and home-page card) is in `games/<game>/game.json`, and its notes for agents are in `games/<game>/AGENTS.md`. Their art, music and trailer tools live in each game's `tools/` and run from that game's folder (`python tools/...`). Flatmates.js and Curb Your Oxidation reuse Dunder Quest's generators. The OpenRouter key for those tools goes in `.env` at the repo root (copy `.env.example`). New images should come from Google's Gemini API instead, which the existing image scripts don't call yet ([how](docs/decisions/assets-and-music.md#images-come-from-googles-gemini-api-not-openrouter)). To generate images through the Grok CLI instead, run `grok login` and set `IMAGE_PROVIDER=grok`.

CI (`.github/workflows/deploy.yml`) builds everything on every push and pull request, deploys PRs and `dev` to dev.dunderquest.com and `main` to production. Each game's `tests/check.sh` runs in a job of its own beside the build: on a pull request only for the games it touched, on a push for all of them, and a push deploys only once they've passed (`scripts/ci_checks.ts`).
