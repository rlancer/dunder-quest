# Dunder Quest: notes for agents

Read the root [AGENTS.md](../../AGENTS.md) first: how to finish a change (PR, auto-merge), and the rules every game keeps. This file is what's particular to Dunder Quest, the Python game. Change it in a PR like any other file.

| | |
| --- | --- |
| Folder | `games/dunder-quest/` (its own Godot project) |
| Settings | `games/dunder-quest/game.json` (name, topic, levels, trailer, home-page card, certificate) |
| Teaches | Python |
| Page | `/dunder-quest/` |
| Game | `/play/` |
| Checks | `bash games/dunder-quest/tests/check.sh` (CI's `check (dunder-quest)`) |
| Shorts | `content/shorts/dunder-quest/` (named `dq-*`) |

## What it is, and its rules

**Dunder Quest is a Holy Grail homage.** Python is named after Monty Python. Use winking homage names (the Knight Who Says Mi, Tom the Enchanter, the Bridge of Peril), never the films' real character names, and don't quote at length in visible UI, to stay clear of Python (Monty) Pictures' IP. Hidden eggs (`common/eggs.gd`, listed at /admin/eggs) may quote short lines.
