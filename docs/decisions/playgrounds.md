# Playgrounds

Decisions made with Rob, with when they were made and what asked for them. Keep them true, and add new ones here in a PR like any other change.

## A place to try code on a topic's page, where the real thing can run

(11 December 2026; Rob asked whether to add REPLs, then for the first batch with Rust run through the Rust Playground.) A topic's page (`/learn/<topic>/`) has a **Try it** section under its games when `content/try/<topic>.json` exists: examples as buttons, drawn from the topic's game (its cast, its world, the first case's tables) and linked to the Short that teaches the same thing once that Short is public. `site/pages/try.ts` draws it, `site/static/try.ts` builds it, and `content/try/try.ts` says what a file holds.

**Never teach anything that isn't real** holds here as everywhere, so a topic has a playground only if the real engine can run it from a web page:

| Topic | What runs it |
| --- | --- |
| JavaScript | A REPL in the browser's own engine, in a worker (`site/static/worker/js.ts`). Answers are shown in Node's REPL's style (`site/static/try/inspect.ts`), but the value is the browser's. A `let`, `const` or `class` line runs as a script of its own, so the name stays for the next line. |
| Regular expressions | The browser's own `RegExp`, the one Greedy's posters are checked against: the matches marked as you type, their groups, and a replace. The same worker. |
| CSS layout | The browser lays out the HTML and CSS in a sandboxed frame (no scripts) as you type; the frame can be dragged narrower. |
| SQL | SQLite compiled to WebAssembly (`@sqlite.org/sqlite-wasm` in `site/package.json`, its `.wasm` copied to `static/vendor/` by `site/build.ts`), in a module worker (`site/static/worker/sqlite.ts`), loaded only when Run is first pressed. The tables are a case's records from Just One More JOIN's `data/cases.json`, as the game has them. |
| Rust | rustc on the Rust Playground (`play.rust-lang.org/execute`, the Rust project's free service, which allows calls from other sites), edition 2021 like Curb, its quiz and its Shorts. Run is the only thing on the site that sends what someone typed anywhere, so the section says so beside the button and `/privacy/` says so too. If the Playground is down, the section says so and links to it. Compiling rustc itself to WebAssembly has been done, but only as experimental demos with a very large download: revisit it if that matures. |

Not yet: **Python** (Pyodide, real CPython in WebAssembly, about 10 MB, so it would load only on Run: the next to add). **Git, the shell, HTTP and Docker** have no honest in-browser engine yet: isomorphic-git, for one, is a reimplementation, not git. Check again before ruling one out for good: a bash compiled to WebAssembly might do for the shell.

**Nothing the page prints is ours**: every answer is the engine's, worked out on the spot. What a file does claim (that an example throws, or that rustc rejects it with E0382) `content/try/verify.ts` holds to the real tool, and it runs every example: `node -i`, `RegExp` in Bun and Node, `CSS.supports` in headless Chrome, the page's own SQLite build through the page's own runner (`site/static/try/sql.ts`), and `rustc`. CI runs it in the deploy job. A worker that takes too long (3 s for a REPL line, 1 s for a regex, 5 s for SQL) is stopped and started again, so an endless loop can't freeze the page. Nothing typed is kept.

To add a topic's playground: write `content/try/<topic>.json` with a `kind` the page knows (`javascript`, `regex`, `css`, `sqlite`, `rust`), or add a new kind to all four files above, and run `bun content/try/verify.ts`.
