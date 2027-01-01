# Docker Who

A Dunder Quest game that teaches Docker and containers. Three in the morning at Tilbury Docks: forty thousand containers on the manifest, and forty thousand and one on the quay. The extra one is blue, it's humming, and it's bigger on the inside. The man who lives in it is the last of the Uptime Lords, and he needs a hand with his boxes.

**The dock is yours, and every command changes it.** Each scene has somebody who needs the dock a certain way (a box called `lamp`, Up, with a door on port 8080; no volume called `junk`; a network with two boxes on it that can find each other). The player puts cards on the line (a command, its flags, what it's aimed at, what to run inside: `docker run` `-d` `--name lamp` `-p 8080:80` `beacon`) and runs it. Docker answers on the console word for word as the real one does: the id of a new container, a table, a program's output, or the error and its exit code. And the dock on the left changes: boxes appear, stop, go; volumes and networks with them. The player never types; the cards are the command, and what's on the line is all that's run.

Nothing is put back between commands, as in life: run a box called `lamp` twice and the second is refused, because the name's in use. **Rewind** puts the dock back as the scene found it, and it's free. A scene is scored by commands (fewer is better; that's the leaderboard), and a scene finished in the fewest commands possible since the last rewind earns a star.

Episode 4 is the other way round: the cards are the lines of a Dockerfile, in order, and the button is Build. The console shows every step of `docker build -t decoy .` and then what a box from the image says. One scene builds twice with a file changed in between, so the cache can be seen: put the line that changes late, and everything before it is `CACHED`.

It's a spoof of the long-running British television adventures of a traveller in a box that's bigger inside: the blue box that's the wrong size, the eccentric who explains everything slightly too late, the companion who asks the sensible question, the robot dog, the robots with one word and a mission, the rival of the hero's own kind who keeps coming back, the hero who changes and is still himself. The names, the places, the lines, the art and the music are invented (see AGENTS.md for the rules).

The game plays at **dunderquest.com/who/play/**, and its page is at /who/. It's its own Godot 4.7 project, beside the other games in `games/`.

## The cast

The Docker (last of the Uptime Lords; lives in the Crate, a blue shipping container; tea in one hand), Kit Marlow (night clerk at Tilbury Docks, who counts containers for a living and reads the manifest), Pid (a robot dog, and process one: while he's up, the box is Up), the Pruners (forklift-sized, with shears; anything left lying about is to be removed; they say "PRUNE!" and take orders from a file) and the Root (the other Uptime Lord, who was removed long ago and keeps coming back; she runs everything as herself).

## The prologue

A first run opens with a prologue, `ui/intro.gd`, before episode 1; the title's Story button replays it. Twelve pages find the box on berth nine and answer "what is a container?" for someone who has never run one: a container is a box with everything a program needs and nothing it doesn't, an image is the sealed blueprint it's made from, and `docker run` brings one to life. The command on screen is run by the game's own Docker as the page is told, so what it prints is real. Any key or a tap turns the page, left goes back one, Skip or Esc goes straight on, and left alone it plays itself.

## The episodes

Act I, built:

| # | Episode | Place | Docker | Scenes |
|---|---|---|---|---|
| 1 | The Box on Berth Nine | Tilbury Docks | Containers: run, ps, stop, rm | `docker run postcard` · `docker ps -a` (a stopped box is still there) · `docker run -d --name lamp beacon` · `docker stop`, then `docker rm` |
| 2 | The Sealed Lighthouse | A lighthouse | In and out: logs, exec, -p, -e | `docker logs` · `docker exec lamp cat ...` · `-p 8080:80` (a door can't be added to a running box: remove it and run it again) · `-e SIGNAL=rocks` |
| 3 | The New Docker | Inside the Crate | Volumes: what outlives a box | a box's own files go with it · `-v notes:/notes` · a new box on the same volume remembers · `docker rm` and `docker volume rm` (and what refuses to go) |
| 4 | The Foundry | The Pruners' foundry | Images: FROM, COPY, RUN, CMD | a two-line Dockerfile · `COPY` · `RUN` happens at build, `CMD` at run · the build cache, and why order matters |
| 5 | The Fleet of the Root | The flagship | Networks: boxes that find boxes | `docker network create`, `--network` · a box finds another by its name · a port that's already taken · two boxes, a network, a volume and a published port |

Each new idea arrives as a page of the Crate's manual (`data/episodes.json`, "cards"): what it means, and a command or two run there and then by the game's Docker. The catches are taught as catches: a stopped container still exists and still holds its name, `docker rm` won't take a running one, a volume in use won't go, a port can only be published by one box, and a change to a Dockerfile's early line rebuilds everything after it.

Act II, designed and not built: `docker compose` (a whole fleet from one file), image tags and `docker pull` from a registry, multi-stage builds (the foundry gets a clean room), bind mounts (`-v $(pwd):/src`), health checks and restart policies (Pid learns to come back), and `docker system prune` (the Pruners finally get to do their job, properly).

## It's real Docker

Never teach anything that isn't real Docker. The checks hold the game to that:

- `dock/docker.gd` is the game's Docker: images (each with its files, settings and programs), containers, volumes, networks and published ports, with `run`, `ps`, `stop`, `start`, `rm`, `logs`, `exec`, `images`, `build`, `volume ls`, `volume rm`, `network create` and a `curl` at the dock's own ports. It answers the way the Docker CLI does: what's printed, the wording of an error, the exit code, and what's left on the dock. Container ids are made up (the real ones are random), so the tests compare them by shape. `dock/judge.gd` turns the cards into an argv, and holds the dock up against what a scene wants.
- `tests/replay.gd` runs every scene's solution, proves by search that no shorter run of commands (or shorter Dockerfile) can win, which is what makes par the true minimum, runs every line a card away from a solution, every Dockerfile the build scenes' cards can make, and every page of the manual, and writes them as sessions to `tests/out/plan.json`. It also writes `data/page.json`, the consoles the site's page shows, and fails if that file is out of date: after changing `data/episodes.json`, run it with `-- --write-page`.
- `tests/verify_docker.ts` starts a real Docker daemon of a pinned version in a container of its own (`docker:29.10.1-dind`, so nothing it does touches the machine's own containers), builds the game's images there from `busybox:1.37.0`, and plays every session through the real `docker`: about 800 commands and 150 builds. It fails if the game and Docker disagree on a line of output, an error's wording, an exit code, or the containers, volumes, networks and images left behind. It needs Linux and a running Docker.
- Three rules are the game's own, and say so on screen: the console can't stay attached to a program that never ends, so that box must be run with `-d` (a real terminal would just sit there); a real flag or command the game hasn't taught is turned down ("nobody's taught it on this trip"); and there is no registry, so only the images in the hold can be run. The `docker ps` table shows IMAGE, STATUS, PORTS and NAMES of its seven columns, and STATUS has no clock ("Up", not "Up 3 seconds"); `docker images` shows the one column, IMAGE.
- `tests/bot.tscn` plays the title, every page of the prologue and every episode: on each scene it runs a command that works but isn't what's wanted (the Docker must say something about it), tries a line with no command (it must cost nothing), rewinds, then runs the solution step by step. Every episode must end with a star for every scene.
- `tests/layout.tscn` puts up every screen the game has (the title and the manifest in every state, each page of the prologue, every line of talk, every page of the manual, every line and every Dockerfile the cards can make with what comes back, a dock with more on it than fits, everything the Docker can say, every banner and end card, by keys and by touch) and fails if any text reaches past the panel it's in. All text is drawn through `ui/fit.gd` (`Fit.text`, inside `Fit.begin(rect, name)` ... `Fit.end()`), never with a bare `draw_string`.

```
bash tests/check.sh        # all four; CI runs it
```

## Making things

Run from this folder; Python comes from mise (`mise exec -- python ...`).

| Tool | Makes |
|---|---|
| `tools/scenery.py` | The backdrops and the cast's portraits, generated through Google's Gemini API (the portraits are one set: look at them together) |
| `tools/music.py` | The music cues, with ElevenLabs Music (`music_v2_5`, through ElevenLabs' own API: it needs `ELEVENLABS_API_KEY` and a paid ElevenLabs plan); smooth the seams with `../dunder-quest/tools/make_loops.py` |
| `tools/voice.py` | Every spoken line, with ElevenLabs' v4 through OpenRouter. A clip is named for who says it and what they say, so after editing a line, run it again and only that clip is made. A line's `say` spells a command the way it's said and may carry directions in square brackets (`[brightly]`), which are acted, not read |
| `tools/sfx.py` | The sound effects, synthesized with numpy: the Crate's hum, Pid's woof, the Pruners' klaxon |
| `tools/trailer_audio.py`, `tools/make_trailer.py` | The trailer's cue and effects, and the trailer itself (see [trailer/README.md](trailer/README.md)) |
| `tools/site_art.py` | The site's screenshots and social card, from `tests/shots/` (`godot --path . res://tests/shots.tscn`, which needs a window; in a cloud session, under `xvfb-run`) |

Every line is voiced: the cast, the narrator, the Docker reading each page of the manual, and the brief for each scene. The voices are stock ones cast as types (a bright, quick eccentric; a dry night-shift clerk; a clipped little robot; a deep flat foghorn of a machine; a cool, amused rival), never picked or directed to sound like any actor, and the Pruners are pitched low and booming so they sound like nobody else's robots.

All the words are in `data/episodes.json` (and the prologue's in `ui/intro.gd`): the cast, the images, the episodes, each scene's brief, dock, cards, solution, goal and hint, the manual's pages, the glossary, and everything the Docker says about a miss.

The title font is Audiowide (OFL, in `assets/fonts/`). It has no brand-kit page or launch posts yet.

## The trailer

An 84-second trailer is cut from captures of the bot by `tools/make_trailer.py`, to an original cue from `tools/trailer_audio.py`, with the game's own voices laid in; `tests/trailer_run.gd` is the bot paced for the camera, and `trailer/capture.sh` records it at 1920×1080 (under `xvfb-run` where there's no display). The steps, the cut and what's left to do (a listening pass, and the upload) are in [trailer/README.md](trailer/README.md).
