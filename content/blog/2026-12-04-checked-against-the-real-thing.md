---
title: Checked against the real thing
date: 2026-12-04
kind: notes
topics: rust, git, sql, regex, shell, http, docker, css
summary: Eight of the games run their own small model of Rust, Git, SQL, regex, the shell, HTTP, Docker or CSS. Each is checked against the real tool on every change, and says where it differs.
---

A game that teaches something false is worse than no game.

So the games don't trust themselves. From Curb Your Oxidation on, each one runs its own model of the thing it teaches, written in GDScript, inside the game. And on every change, before anything reaches the site, CI runs that model and the real tool side by side and fails if they disagree. Here is what each one is held to.

## The real tools

- **Curb Your Oxidation** compiles every plan with the real `rustc`, in every combination of its blanks, so the error code Sharon quotes is the one the compiler gives.
- **Prince of Versions** models a Git repository and hashes commits the way Git does, so the ids on screen are real. Every room's solution, and a set of wrong turns, is replayed through the real `git`, which must give the same commit ids, files, conflicts and output.
- **Just One More JOIN** has a SQL engine that answers the way SQLite does. Every solution, and every query the chips can spell, is run through real SQLite, and the rows, columns and errors must match.
- **The Good, the Bad and the Greedy** runs every poster's solution, and every pattern shorter than it, through JavaScript's `RegExp`, which must give the same matches and groups.
- **Yes, Shell!** sends every ticket's solution, and every shorter line, through real bash and GNU coreutils, which must give the same output, the same files and the same wording of errors.
- **A Game About Nothing** sends every request the cards can make to a real HTTP server, with real `fetch`, and demands the same status, reason phrase, headers, body and data left behind.
- **Docker Who** plays about 800 commands and 150 builds through a real Docker daemon of a pinned version. Output, error wording, exit codes and what's left on the dock must all match.
- **Grid Designs** lays out every card each room's chips can make, plus thousands of random flex and grid rooms, and opens every one in a real headless Chrome. Every piece must land in the same box, to a tenth of a pixel.

The checks also do the search. Most of these games give a star for the shortest answer, and the same test runs prove that no shorter one wins, so par is a fact, not a guess.

## Where they differ, on purpose

A model is smaller than the thing it models, and a few rules are the game's own. They're labelled on screen as the game's, and they're verified too. Three of them:

- In Just One More JOIN, a bare column beside an aggregate must be in `GROUP BY`. SQLite would let it through; the game says no, in PostgreSQL's words.
- In The Good, the Bad and the Greedy, `\1` before its group is closed is refused. JavaScript quietly matches nothing there.
- In A Game About Nothing, only POST, PUT and PATCH carry a body, because `fetch` won't send a GET with one.

Docker Who has three, the first being that a program that never ends must be run with `-d`, because the console can't stay attached.

## The text stays in its box

One more check isn't about the subject at all. Rob asked for text never to break out of its container, so the newer games draw every piece of text through one helper, and a layout test puts up every screen they have and fails if any text reaches past its panel, runs over other text, or doesn't fit. In Just One More JOIN, where it started, that was 2,026 states of its screens, and it found a query cut off with two dots, a hint running off the foot of the page, and a CLOSED stamp sitting on a case's title.

[See every game](/#games)
