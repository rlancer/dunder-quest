# Prince of Versions: notes for agents

Read the root [AGENTS.md](../../AGENTS.md) first: how to finish a change (PR, auto-merge), and the rules every game keeps. This file is what's particular to Prince of Versions, the Git game. Change it in a PR like any other file.

| | |
| --- | --- |
| Folder | `games/prince/` (its own Godot project) |
| Settings | `games/prince/game.json` (name, topic, levels, trailer, home-page card, certificate) |
| Teaches | Git |
| Page | `/prince/` |
| Game | `/prince/play/` |
| Checks | `bash games/prince/tests/check.sh` (CI's `check (prince)`) |
| Shorts | `content/shorts/git/` (named `prince-*`) |

## What it is, and its rules

**Prince of Versions is the fifth game** (`games/prince/`, its own Godot project, page at /prince/, game at /prince/play/; a card on the home splash). It teaches Git and is a spoof of a certain palace-run platformer and its time-rewinding sequel: the dagger that turns back the sands is version control, and it only goes back to a commit. Every torch, gate and bridge in a room is a one-line file in a Git repo modelled in GDScript (`git/repo.gd`), which hashes commits the way Git does, so the ids on screen are real. The player never types: the dagger's console is buttons, each showing the exact command it runs and Git's own output. The exit opens only on `main` with a clean tree. Design, curriculum and level list are in `games/prince/GAME.md`; Act I (five rooms: commit, reset, revert, branch and merge, a merge-conflict boss) is built, Act II (stash, cherry-pick, bisect, reflog, rebase) is designed only.

A first run opens with a prologue (`ui/intro.gd`, replayed by the title's Story button) that tells the story and says what Git is, with Princess Shirin sealing commits into a real ledger; its beats are listed in `GAME.md`.

Never teach anything that isn't real Git: `tests/replay.gd` runs every room's solution and a set of probes through the model, `tests/verify_git.ts` repeats them with the real git and demands the same ids, files, conflicts and output, `tests/bot.tscn` plays every room, and `tests/jitter.tscn` mashes the controls in every room and fails if the Prince shifts when he shouldn't (`bash tests/check.sh` runs all four; CI runs it).

Rob reported the Prince shifting around in December 2026: his body dropped as he jumped, a run shuddered, and a gate could shut on him; what was wrong and how it's held is in `GAME.md`, "How the Prince holds still".

Its brand kit is /brand/prince/ (`buildBrandPrince`), its trailer is cut by `tools/make_trailer.py` (see `trailer/README.md`), and its launch posts (`PRINCE_LAUNCH`) were written without naming the original game, which is now allowed; the YouTube embed reads `trailer.youtube` in its `game.json`.

Same limits as the other homages: homage names only (the Prince, Grand Vizier Rebasir, Princess Shirin), no copied sprites, rooms, levels or music, and it's fine to name the original when saying what this spoofs ([Parodies](../../docs/decisions/parodies.md)), but its characters and actors aren't ours to use. Art: `tools/paint.py` (sprites, tiles), `tools/scenery.py` and `tools/music.py` (generated), `tools/sfx.py` (synthesized), `tools/site_art.py` (the page's screenshots and social card). The prologue's voice-over is `tools/voice.py` (ElevenLabs voices through OpenRouter, the same key as the music; Rob asked for it that way, so there is no separate ElevenLabs key).
