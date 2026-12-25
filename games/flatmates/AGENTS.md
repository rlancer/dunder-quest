# Flatmates.js: notes for agents

Read the root [AGENTS.md](../../AGENTS.md) first: how to finish a change (PR, auto-merge), and the rules every game keeps. This file is what's particular to Flatmates.js, the JavaScript game. Change it in a PR like any other file.

| | |
| --- | --- |
| Folder | `games/flatmates/` (its own Godot project) |
| Settings | `games/flatmates/game.json` (name, topic, levels, trailer, home-page card, certificate) |
| Teaches | JavaScript |
| Page | `/flatmates/` |
| Game | `/flatmates/play/` |
| Checks | `bash games/flatmates/tests/check.sh` (CI's `check (flatmates)`) |
| Shorts | `content/shorts/javascript/` (named `flatmates-*`) |

## What it is, and its rules

**Flatmates.js is the second game** (`games/flatmates/`, its own Godot project, page at /flatmates/, game at /flatmates/play/). It teaches JavaScript and is a homage to a Croydon flat-share sitcom.

Keep it distinct from Dunder Quest: no quiz duels; the puzzles are scripts that the flatmate you aren't playing runs, and left alone he drifts back to his comfort spot. Use homage names only (Clive, Jazz, Big Ron, Tess from Accounts), never the show's names or lines, and it's fine to name the show when saying what this spoofs ([Parodies](../../docs/decisions/parodies.md)), but its characters and actors aren't ours to use.

**The video course is *Peep Scope*** ([content/videos/javascript/README.md](../../content/videos/javascript/README.md)), with the same Clive and Jazz and the same voices. Rob, 25 December 2026: you couldn't tell by looking that this spoofs *Peep Show*, so make more of it (point-of-view shots, inner thoughts, the show named on screen); the video series has a name that says so, and the older JavaScript content can be remade to match. The game keeps its name and address, since videos already out point at it.

Its checks are `tests/bot.tscn` and `tests/verify_lessons.mjs`.
