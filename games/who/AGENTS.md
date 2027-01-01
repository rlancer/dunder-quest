# Docker Who: notes for agents

Read the root [AGENTS.md](../../AGENTS.md) first: how to finish a change (PR, auto-merge), and the rules every game keeps. This file is what's particular to Docker Who, the Docker and containers game. Change it in a PR like any other file.

| | |
| --- | --- |
| Folder | `games/who/` (its own Godot project) |
| Settings | `games/who/game.json` (name, topic, levels, trailer, home-page card, certificate) |
| Teaches | Docker and containers |
| Page | `/who/` |
| Game | `/who/play/` |
| Checks | `bash games/who/tests/check.sh` (CI's `check (who)`) |
| Shorts | `content/shorts/docker/` (named `who-*`) |

## What it is, and its rules

**Docker Who is the tenth game** (`games/who/`, its own Godot project, page at /who/, game at /who/play/; a card on the home splash; its social key is `who`). Rob asked "what game is next" in December 2026, the agent suggested Docker as a spoof of the time-travelling-police-box show, and he said "make it"; the title has Docker's name in it, which is a trademark (the page says so and claims no affiliation), so say so if he'd rather it were called something else. It teaches Docker and containers.

It's a spoof of the long-running British television adventures of a traveller in a box that's bigger inside (the blue box that's the wrong size, the eccentric who explains everything slightly too late, the companion who asks the sensible question, the robot dog, the robots with one word and a mission, the rival of the hero's own kind who keeps coming back, the hero who changes and is still himself), with the same limits as the other homages: homage names only (the Docker, last of the Uptime Lords; Kit Marlow, night clerk at Tilbury Docks; Pid, the robot dog who is process one; the Pruners, who say "PRUNE!"; the Root, the other Uptime Lord, who is "she"; the ship is the Crate, a blue shipping container, never a police box), no verbatim lines or catchphrases (Kit asks "Docker who?" once, as the title's wink; nobody says the Pruners' word the show's way), no recreation of the show's theme or sounds, and it's fine to name the show when saying what this spoofs ([Parodies](../../docs/decisions/parodies.md)), but its characters and actors aren't ours to use.

The cast are types, never drawn or voiced to resemble any actor, and the Pruners are forklift-and-shears machines voiced deep and booming so they're nobody else's robots.

**The dock is persistent**: every scene has a dock (containers, volumes, networks, published ports) and somebody who needs it a certain way; the player puts cards on the line (a command, flags, a target, a command to run inside), never typing, and runs it; Docker answers on the console and the dock changes, and stays changed. Rewind puts the dock back as the scene found it, free. Scored by commands (the leaderboard's "tries"), with a star for each scene done in the fewest commands since the last rewind.

Episode 4 is built from Dockerfile-line cards instead (Build, then the image is run; one scene builds twice to show the cache), with a star for the fewest lines.

Keep it distinct from the other games: no quiz duels, no script run by someone else, no plan rehearsed in a head, no platforming, no query spelled clause by clause, no line-up to catch or free, no single line of shell, no request slip.

Never teach anything that isn't real Docker: `dock/docker.gd` is a model of Docker in GDScript that answers the way the CLI does (output, error wording, exit codes, what's left on the dock), `tests/replay.gd` runs every solution, proves by search that nothing shorter wins, and runs every line a card away from a solution, every Dockerfile the cards can make and every manual page; `tests/verify_docker.ts` plays all of it (about 800 commands and 150 builds) through a real Docker daemon of a pinned version, started in a container of its own (`docker:29.10.1-dind`, images built from `busybox:1.37.0`), and demands the same; `tests/bot.tscn` plays the prologue and every episode, and `tests/layout.tscn` puts up every screen and fails if text leaves its panel (`bash tests/check.sh` runs all four; CI runs it, and its runner must have Docker).

Its three house rules are labelled on screen as the game's own (a program that never ends must be run with `-d`, because the console can't stay attached; a real flag the game hasn't taught is turned down; there's no registry, so only the images in the hold run), and `docker ps` shows four of its seven columns, without the clock.

The consoles on its site page come from `data/page.json`, which `tests/replay.gd` writes (`-- --write-page`) and fails on if it's stale, so the page never shows output the game's Docker didn't print.

Draw all text through `ui/fit.gd`, as in Just One More JOIN.

Act I (five episodes: run, ps, stop and rm; logs, exec, `-p` and `-e`; volumes; a Dockerfile and the build cache; networks) is built; Act II is designed only, in its README.

A first run opens with a voiced prologue (`ui/intro.gd`, replayed by the title's Story button), and each new idea arrives as a page of the Crate's manual with commands run there and then.

Art (`tools/scenery.py`) is generated through Google's Gemini API, music (`tools/music.py`) is ElevenLabs Music as in A Game About Nothing (then `make_loops.py`), effects are synthesized (`tools/sfx.py`), and **every line is voiced** (`tools/voice.py`, ElevenLabs' v4 through OpenRouter, one clip per line in `assets/voice/`): after editing a line in `data/episodes.json` or `ui/intro.gd`, run it again and import.

Its title font is Audiowide (OFL).

The site's screenshots and social card come from `tools/site_art.py`; in a cloud session, run `tests/shots.tscn` under `xvfb-run`.

To run `verify_docker.ts` in a cloud session, start the daemon first (`dockerd > /tmp/dockerd.log 2>&1 &`).

Its trailer is cut by `tools/make_trailer.py` from six captures of the bot (`tests/trailer_run.gd`; see `trailer/README.md`), to a generated cue (`tools/trailer_audio.py`: a baritone guitar riff, analog synths, anvils and chains, whose brief asks for none of the sounds a science-fiction television theme is known by), with the game's own voice clips laid in by the script; it was made in a cloud session (December 2026), and its masters, thumbnail and cue were sent to Rob as files to save.

Its upload form is on /brand/youtube/, and the trailer is up on YouTube: its `game.json`'s `trailer.youtube` holds its video ID, so the /who/ page and its splash card embed it. It has no brand-kit page or launch posts yet.
