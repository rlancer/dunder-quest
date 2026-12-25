# Adding a new game

Every place a new game has to be wired in, so nothing is left out. Work through it in order, in one PR or a few. `bun scripts/check_games.ts` (which CI runs) says what's still missing for any folder in `games/` with a `project.godot`. `<game>` is the game's key: one lowercase word or hyphenated words, used for its folder, its address on the site and its social key alike.

## The game itself

- [ ] **Its Godot project** in `games/<game>/` (Godot 4.7), with `core/social.gd` first among its autoloads (copy the newest game's), so the social layer can save its progress. Its `Main` calls `Social.entered(node, id)` after changing to a level's scene, and the level calls `Social.cleared(id, tries)` beside marking it cleared: that's what the play stats at /admin are made of.
- [ ] **Its notes**: `games/<game>/AGENTS.md` (what it is, its homage limits, what keeps it distinct, how it's held to the real thing; copy the newest game's for the shape) and `games/<game>/CLAUDE.md` containing `@AGENTS.md`. Add its row to the table in the root `AGENTS.md`, and to the folder table in `README.md`.
- [ ] **Its checks**: `games/<game>/tests/check.sh`. That's all CI needs to give it a `check (<game>)` job (`scripts/ci_checks.ts` finds it). Bots count frames, never the clock ([build and CI](../decisions/build-and-ci.md)).
- [ ] **Shared files**: copy `shared/godot/ui/fit.gd` into the game's `ui/` and `shared/tools/common.py` into its `tools/` (they're the same in every game; edit them in `shared/` and run `bun scripts/shared.ts`).
- [ ] **Scene ids**: after writing a scene by hand, run `bun scripts/scene_ids.ts` and commit what it changes; CI fails on a node without one.

## The site

- [ ] **Its settings**: `games/<game>/game.json` (copy the newest game's). It holds what the social layer knows (name, language, where it lives on the site, its levels, best time or tries, colours), what the other games' footers call it (`kind`), what it teaches (`topic`, a key of `content/topics.json`; add the topic there if it's new, with its name, one-word label, tagline, and logo at `site/static/img/topics/<topic>.svg`), which is also its quiz's address, its Shorts' prefix (`shorts`), its home-page card (`home`: the hook, the "Meet ..." link and the `cameo`, with portraits in `site/static/img/<game>/`), its trailer's upload form and video ID (`trailer`), and its certificate's colours (`certificate`). Import it in `site/static/social/games.ts` and put its key in `ORDER` and on the end of `RELEASED`. The home page, the bar's Topics menu, every footer, the quiz index and the certificates follow from those.
- [ ] **Its screens**: `site/pages/screens.ts`: its topic's painting in `SCREENS` (a 16:9 background with no text in it). And if its topic is new, its dating profile in `DATES` (`site/pages/dates.ts`), with a portrait in `site/static/img/dates/`, then `bun scripts/og_topics.ts <topic>` for its link preview. The site doesn't link to the games ([why](../decisions/site-design.md)), so its page is reached by its address only. The build stops without them.
- [ ] **Its page** at `/<game>/`, in its own folder `site/pages/<game>/` (copy the newest game's): `page.ts` with its `build<Game>()` and its trailer's facts and YouTube title, description and tags; `style.css`, served as `static/<game>.css`; and `fun.ts`, its playthings, served as `static/fun/<game>.js`, with a "Playthings" section at the end of its CSS ([site design](../decisions/site-design.md)). Its art goes in `site/static/img/<game>/`. Add the page to `GAME_PAGES` in `site/build.ts`, and its trailer's copy to `UPLOAD_COPY` in `site/pages/brand/youtube.ts`. Its icon is copied by the loop of game folders near the end of `site/build.ts`.
- [ ] **Its play page**: a `tag<Game>Page()` in its `page.ts`, given to `GAME_PAGES` with the builder; it calls `tagGamePage` with the game's key. `scripts/export_web.sh` finds the game by its `game.json` and runs `site/build.ts --<game>` on the export's `index.html`.
- [ ] **Its quiz**: `content/quiz/<topic>.json`, unless its topic has one already (ten questions, asked by its cast, every answer run by `content/quiz/verify.ts`) ([quizzes](../decisions/quizzes.md)). The page links it with `quizLink`.

## Getting it seen

- [ ] **Its trailer**: see [making a trailer](trailer.md). Its upload form comes from `trailer` in its `game.json` and `UPLOAD_COPY` in `site/pages/brand/youtube.ts`; [upload it](youtube-upload.md), then put the video ID in `trailer.youtube`.
- [ ] **A news post** on the blog (`content/blog/YYYY-MM-DD-<game>.md`, `kind: news`, `game: <game>`), which is also what goes to the Dunder Club ([club and blog](../decisions/club-and-blog.md)).
- [ ] **Its topic's playground**, if the topic is new and the real thing can run in a web page: `content/try/<topic>.json` ([playgrounds](../decisions/playgrounds.md)).
- [ ] **Shorts**: in `content/shorts/<topic>/`, each named with the `shorts` prefix in its `game.json`; see [content/shorts/README.md](../../content/shorts/README.md).
