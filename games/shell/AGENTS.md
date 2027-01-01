# Yes, Shell!: notes for agents

Read the root [AGENTS.md](../../AGENTS.md) first: how to finish a change (PR, auto-merge), and the rules every game keeps. This file is what's particular to Yes, Shell!, the the Unix shell game. Change it in a PR like any other file.

| | |
| --- | --- |
| Folder | `games/shell/` (its own Godot project) |
| Settings | `games/shell/game.json` (name, topic, levels, trailer, home-page card, certificate) |
| Teaches | the Unix shell |
| Page | `/shell/` |
| Game | `/shell/play/` |
| Checks | `bash games/shell/tests/check.sh` (CI's `check (shell)`) |
| Shorts | `content/shorts/shell/` (named `shell-*`) |

## What it is, and its rules

**Yes, Shell! is the eighth game** (`games/shell/`, its own Godot project, page at /shell/, game at /shell/play/; a card on the home splash; its social key is `shell`). Rob said "make a new game" in November 2026 and left the rest open, so the subject and the spoof were the agent's pick: say so if he'd rather it were something else. It teaches the Unix shell: every station in a kitchen is a command, and the pass is a pipe.

Every puzzle is a ticket (the lines that must reach the pass, in order) with the kitchen's files on the rail beside it; the player writes one line of shell from chips (never typing), the line runs as they build it, and they fire.

It's scored by fires (the leaderboard's "tries"), with a star for each ticket sent in the fewest chips possible.

It's a spoof of the frantic restaurant-kitchen drama (the inherited sandwich shop, the chef home from fine dining with a system, everybody calling everybody Chef, the ticket machine that won't stop, the critic at table one), with the same limits as the other homages: homage names only (Ash Bourne, Michelle "Shell" Tee, Uncle Awk, Dev Null, Regina Root; the restaurant is the Standard Inn), no verbatim lines or catchphrases from any show, no recreation of any show's music, and it's fine to name the show when saying what this spoofs ([Parodies](../../docs/decisions/parodies.md)), but its characters and actors aren't ours to use.

Keep it distinct from the other games: no quiz duels, no script run by someone else, no plan rehearsed in a head, no platforming, no query spelled clause by clause, no line-up to catch or free.

Never teach anything that isn't real shell: `sh/shell.gd` is a shell in GDScript that answers the way bash and GNU coreutils do (output, files written and the wording of errors), `tests/replay.gd` runs every solution and proves no shorter line wins, `tests/verify_shell.ts` runs the same lines through the real bash and demands the same, `tests/bot.tscn` plays the prologue and every shift, and `tests/layout.tscn` puts up every screen and fails if text leaves its panel (`bash tests/check.sh` runs all four; CI runs it, on a runner whose bash and coreutils the wording of the errors is held to).

Its three house rules (a first command with no file is "standing by", an unmodelled option is "not on the cards", a line may not read a file it writes) are labelled on screen as the game's own. A ticket's `want` and a card's demo output in `data/shifts.json` must come from bash, not from the game.

Draw all text through `ui/fit.gd`, as in Just One More JOIN.

Act I (five shifts: commands and options; grep; the pipe; sort and uniq; cut, tr, `>` and a five-command pipeline) is built; Act II is designed only, in its README.

A first run opens with a prologue (`ui/intro.gd`, replayed by the title's Story button).

Rob asked for the cast to be spoofs of that drama's characters: they are, as types (the worn-out chef in a white t-shirt and blue apron, the sharp one who runs the pass, the shouting relative out front, the deadpan fixer in the back), with invented names, and never drawn or voiced to resemble the actors.

Art (`tools/scenery.py`) is generated through Google's Gemini API and music (`tools/music.py`) through OpenRouter, effects are synthesized (`tools/sfx.py`), and **every line is voiced** (`tools/voice.py`, ElevenLabs' v4 through OpenRouter, one clip per line in `assets/voice/`, named for the speaker and the words): after editing a line in `data/shifts.json` or `ui/intro.gd`, run it again and import. A line's `say` spells a command the way it's said ("W C dash L") and may carry directions in square brackets.

Cloud sessions for this repo run in the `dunder-quest` environment, which holds the OpenRouter key as a network secret: there, a `.env` with `OPENROUTER_API_KEY=proxy-injected` is enough for the tools.

Its trailer is cut by `tools/make_trailer.py` from six captures of the bot (`tests/trailer_run.gd`; see `trailer/README.md`), to a generated cue (`tools/trailer_audio.py`), with the game's own voice clips laid in by the script; `capture.sh` runs Godot under `xvfb-run` where there's no display, so it can be captured in a cloud session.

Its upload form is on /brand/youtube/, and its `game.json`'s `trailer.youtube` waits for its video ID. It has no brand-kit page or launch posts yet.
