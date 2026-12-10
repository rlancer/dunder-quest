# Adding a new game

Every place a new game has to be wired in, so nothing is left out. Work through it in order, in one PR or a few. `<game>` is the game's key: one lowercase word or hyphenated words, used for its folder, its address on the site and its social key alike.

## The game itself

- [ ] **Its Godot project** in `games/<game>/` (Godot 4.7), with `core/social.gd` first among its autoloads (copy the newest game's), so the social layer can save its progress.
- [ ] **Its notes**: `games/<game>/AGENTS.md` (what it is, its homage limits, what keeps it distinct, how it's held to the real thing; copy the newest game's for the shape) and `games/<game>/CLAUDE.md` containing `@AGENTS.md`. Add its row to the table in the root `AGENTS.md`, and to the folder table in `README.md`.
- [ ] **Its checks**: `games/<game>/tests/check.sh`. That's all CI needs to give it a `check (<game>)` job (`scripts/ci_checks.ts` finds it). Bots count frames, never the clock ([build and CI](../decisions/build-and-ci.md)).
- [ ] **Scene ids**: after writing a scene by hand, run `bun scripts/scene_ids.ts` and commit what it changes; CI fails on a node without one.
- [ ] **The web export**: add the key to `GAMES` in `scripts/export_web.sh`.

## The site

- [ ] **The social layer**: its entry in `GAMES` in `site/static/social/games.ts` (name, levels, best time or tries, colours), its key in the `GameKey` type, in `ORDER`, and on the end of `RELEASED`; its certificate colours in `THEMES` in `deploy/src/cards.ts`.
- [ ] **The home page**: its entry in `homeGames()` in `site/build.ts`, with a `cameo` (`{ peek: ["cast_<who>.png"] }` and portraits in `site/static/img/<game>/`). The bar's Games menu and the footers follow from `RELEASED`.
- [ ] **Its page** at `/<game>/`: a `build<Game>()` in `site/build.ts`, called where the other games' pages are written; its stylesheet `site/static/<game>.css`; its playthings `site/static/fun/<game>.ts` with a "Playthings" section at the end of its CSS ([site design](../decisions/site-design.md)); its art in `site/static/img/<game>/`. Its icon is copied by the loop of game folders near the end of `site/build.ts`.
- [ ] **The other pages' footers**: each game page's footer lists the other games by hand; add the new one to each.
- [ ] **Its play page**: a `tag<Game>Page()` in `site/build.ts` and its `--<game>` flag in the table beside the others, which `export_web.sh` runs on the export's `index.html`; it calls `tagGamePage` with the game's key.
- [ ] **Its quiz**: `site/quiz/<game>.json` (ten questions, every answer run by `site/quiz/verify.ts`), and its slug and one-word name in `QUIZ_SLUGS` and `QUIZ_NAMES` in `site/quiz/quiz.ts` ([quizzes](../decisions/quizzes.md)). The page links it with `quizLink`.

## Getting it seen

- [ ] **Its trailer**: see [making a trailer](trailer.md). Add its upload form to `UPLOADS` in `site/build.ts` and its `<GAME>_TRAILER_ID` constant (empty until it's up), then [upload it](youtube-upload.md) and fill the ID in.
- [ ] **A news post** on the blog (`site/blog/YYYY-MM-DD-<game>.md`, `kind: news`, `game: <game>`), which is also what goes to the Dunder Club ([club and blog](../decisions/club-and-blog.md)).
- [ ] **Shorts**: see [shorts/README.md](../../shorts/README.md).
