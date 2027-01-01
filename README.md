# Dunder Quest

Free videos, lessons, quizzes and playgrounds that teach programming, at **[dunderquest.com](https://dunderquest.com)**. Nothing to sign up for.

The quickest thing to try is the [daily code review](https://dunderquest.com/daily/): a few lines of code that may or may not work, and three questions about them.

## How the checks work

The one rule here is never to teach anything that isn't real. So the code on the site is run in the real tool, and CI fails if what came back isn't what we say. [What's checked for each topic, and what isn't](https://dunderquest.com/about/#checks), is on the site. These are the scripts:

| What | Script | Runs |
| --- | --- | --- |
| Daily code reviews | `bun test site/pages/daily.test.ts` | every version of the code, right and wrong, in Bun, Python and SQLite |
| Quizzes | `bun content/quiz/verify.ts` | every answer, and fails if a "wrong" one is what the tool printed |
| Shorts and course videos | `bun content/verify.ts` | each one's own `verify.ts`, and the database lessons' SQL in DuckDB |
| Playgrounds | `bun content/try/verify.ts` | every example |
| Python and JavaScript lessons | `bun test site/pages/learn.test.ts content/lessons/javascript.test.ts` | every card and quick check, in CPython (Pyodide), Node and Chrome |
| Auth lessons | `bun content/lessons/verify.ts` | Keycloak, an MIT Kerberos KDC and OpenLDAP |
| Hosting lessons | `bun content/lessons/verify-hosting.ts` | Vite, Miniflare, Docker, `named-checkzone` and the Railway CLI |
| Blood lessons and videos | `bun content/lessons/verify-blood.ts`, `bun content/videos/blood/verify.ts` | the Blood compiler, at a pinned version |
| Games | `bash games/<game>/tests/check.sh` | the game's own model of its subject beside the real tool |

They need [Bun](https://bun.sh) and whichever tools they check against; [the workflow](.github/workflows/deploy.yml) shows how CI installs them. If you find something on the site that isn't true, please [open an issue](https://github.com/rlancer/dunder-quest/issues).

A lot of this is made with AI models: code and scripts, and most of the art, music and voices. The checks are there partly because of that. The code is MIT-licensed and the content isn't: see [LICENSE](LICENSE).

## What's where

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
| `content/` | What the site and the channel publish, apart from the games: `blog/` (the blog's posts, one Markdown file each), `lessons/` (written topic curricula at `/learn/<topic>/<slug>/`, one JSON bank per topic with verified code cards, quick checks, and chapter-cued video embeds; `verify.ts` and `verify-hosting.ts` hold the ones that need real servers or tools to them, CI's `check (lessons)`; the hosting lessons' prices, with their sources, are in `lessons/hosting/prices.json`), `verify.ts` (runs every Short's and video's check again, CI's `check (videos)`), `videos/` (long-form 16:9 chaptered course episodes, rendered in Chromium by `render.ts` and `voice.py` and embedded on `/learn/<topic>/`), `quiz/` (the quizzes at `/quiz/`: ten questions per topic, one JSON file each, named for the topic, every answer run through the real tool by `verify.ts`, CI's `check (quiz)`), `try/` (the playgrounds on the topic pages at `/learn/<topic>/`, a file per topic whose real engine runs in a web page, every example run by `verify.ts`) and `shorts/` (YouTube Shorts, a folder per topic: a quick lesson each, voiced by a cast and rendered frame by frame in a real browser by `render.ts` and `voice.py`; see its [README](content/shorts/README.md)). |
| `shared/` | The files every game keeps its own copy of (`godot/ui/fit.gd`, `tools/common.py`): edit them here and run `bun scripts/shared.ts` to copy them into each game. |
| `scripts/` | `export_web.sh` builds the site and the web games into `build/site`; `export_desktop.sh` builds Dunder Quest's desktop downloads; `ci_checks.ts` picks the checks a CI run needs; `scene_ids.ts` gives a hand-written scene's nodes their ids (run it after writing one). |
| `deploy/` | Cloudflare deploy of `build/site`, and the Worker behind the social layer (leaderboards, cloud saves, certificates, screenshot links). See its [README](deploy/README.md). |
| `docs/` | Decisions made about the whole site (`docs/decisions/`) and how-tos (`docs/playbooks/`: a new game, topic written lessons & video courses, trailers, YouTube, LinkedIn). Each game's own rules are in its `AGENTS.md`; the root [AGENTS.md](AGENTS.md) links them all. |
| `stats/` | The play-stats dashboard and its D1 database. See its [README](stats/README.md). |

Each game is its own Godot project: open `games/<game>/project.godot`. What the site knows about a game (its name, levels, quiz, trailer and home-page card) is in `games/<game>/game.json`, and its notes for agents are in `games/<game>/AGENTS.md`. Their art, music and trailer tools live in each game's `tools/` and run from that game's folder (`python tools/...`). Flatmates.js and Curb Your Oxidation reuse Dunder Quest's generators. Those tools' keys go in `.env` at the repo root (copy `.env.example`): Google's Gemini API makes the images ([more](docs/decisions/assets-and-music.md#images-come-from-googles-gemini-api-not-openrouter)), and OpenRouter the voices, music and effects. To generate images through the Grok CLI instead, run `grok login` and set `IMAGE_PROVIDER=grok`.

CI (`.github/workflows/deploy.yml`) builds everything on every push and pull request, deploys PRs and `dev` to dev.dunderquest.com and `main` to production. Each game's `tests/check.sh` runs in a job of its own beside the build: on a pull request only for the games it touched, on a push for all of them, and a push deploys only once they've passed (`scripts/ci_checks.ts`).
