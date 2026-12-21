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

Its checks are `tests/bot.tscn` and `tests/verify_lessons.mjs`.
