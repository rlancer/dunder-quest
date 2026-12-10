# Docker Who trailer

An 84-second trailer for **Docker Who**: a fast run of highlights on the beat of one original music cue (a twangy baritone guitar riff, analog synths and a sequencer, a punchy kit, anvils and chains), with the game's own voices. Forty thousand and one containers, a box that's bigger inside, the Docker saying hello and Kit's *Docker who?* just before the band slams in on the name; the last of the Uptime Lords, whose long story is mostly logs, and `docker run` in the Crate; then a card at a time between the moments that teach: `docker run -d --name lamp beacon` put on the line card by card and run, Pid (process one), and a Pruner promising to prune whatever's left lying about, landing its *Prune!* on the band's last hit. In the music's dead stop the Docker regenerates: he's removed and run again from the same image, the new box is run on the same volume, and `cat` reads back *Kit is a friend.* (*I've no idea who wrote that, but it's my handwriting. Hello, Kit.*). The band comes back for Docker's own error when a container's name is already in use, a Dockerfile built twice with its cache, a Pruner who has stood down and finds it nice, and the Root, who loses her port and takes it badly. It ends on an end card and Pid's *Woof. Exit code zero.* It doesn't play the game through. Like the other games' trailers it's built entirely from the repo with no video editor in the loop, and its text is sharp: the game draws text at window resolution and is captured at 1920×1080, the trailer's own cards are drawn at that size too, and the pixel art is only ever scaled by whole numbers (1080p is the master, 4K is 2×).

Names, lines and music are the game's own: the Docker, Kit Marlow, Pid, the Pruners and the Root, the Crate (a blue shipping container), and an original cue whose brief asks for a style and instruments only and asks outright for none of the sounds a science-fiction television theme is known by. Nothing in the trailer names a show, a character, an actor or a broadcaster, quotes one, or recreates a theme. Everything on the console is the game's own Docker, which `tests/verify_docker.ts` holds to a real Docker daemon. The end card says Docker is Docker, Inc.'s trademark and that the game isn't affiliated with it.

## Rebuild

Run from `games/who/`; Python comes from mise (`mise exec -- python ...`; in a cloud session, plain `python3`).

```sh
python tools/trailer_audio.py            # music cue + SFX -> trailer/audio/ (OpenRouter and ElevenLabs, keys in the repo's .env); a new cue is new music, see below
bash trailer/capture.sh                  # the bot's six runs at 1920x1080 -> trailer/captures/ (about 2 hours in a cloud session, ~3 GB)
python tools/make_trailer.py             # -> trailer/out/, and the thumbnail to site/static/img/who/trailer.png
```

`make_trailer.py` prints the YouTube chapter times (`CHAPTER m:ss ...`) for the description (`DW_CHAPTERS` in `site/pages/who/page.ts`). Quicker checks: `--stills` (contact sheet, one frame per shot, plus the shot list and where each voice line sits), `--at 12.5 30` (frames at those times), `--thumb`, `--audio-only`, `--no-4k`.

**The captures run one at a time**, as `docs/playbooks/trailer.md` asks. Recording at 1920×1080 is slow (in a cloud session, under two frames a second), so `tests/trailer_run.gd`, the bot (`tests/bot.gd`) paced for the camera, only takes its time over what the trailer cuts to: its `PAGES` (the prologue's pages) and `WANT` (each episode's lines of talk, scenes and manual pages, and any command run wrong on purpose first; after a miss it rewinds, as a player would). Everything else it hurries through. To cut to something new, add it there and capture that run again (`bash trailer/capture.sh e3 episode=3`).

Recording needs a window. Where there's no display (a cloud session), `capture.sh` runs Godot under `xvfb-run` with the OpenGL renderer; set `GODOT` to the binary (`source scripts/godot_setup.sh` fetches it) and run `--import` on the project first. That is how this trailer was captured.

Shots look up their capture frames by name in the logs (`MARK <frame> write 1c 0 0`, `missed 2c 0 125`, `say 5 root 3.324| That was MY port...`), so a fresh capture needs no renumbering. The voices aren't in the captures at all (the bot runs muted): `voices()` in `make_trailer.py` lays the game's clips (`assets/voice/`, named the way `core/voice.gd` names them) straight into the mix, so a line can be cut to the sentence that lands (`cut`) or have its pauses closed up (`tight`). The captures' own sound is used only at the console, for the cards, RUN and Docker's answer.

The cue is generated, so running `trailer_audio.py` again gives different music. For this cut it made three takes from OpenRouter (`cue_who:3`, Lyria) and two from ElevenLabs Music with a timed section plan (`cue_who_el:2`; both ignored the plan's stop and ran flat, so neither was used). The trailer uses OpenRouter's take 2, the one that followed the brief: the riff alone, the band in, a dead stop at 37.5 s into stop-time hits, the band back, a last hit and a guitar tag. It's saved as `cue_who.wav`. **Keep `audio/` (and `out/`) safe outside the worktree**, as `docs/playbooks/trailer.md` says, and copy it back rather than regenerating. This trailer was rendered in a cloud session, whose files are gone when it ends, so the masters, the thumbnail and the cue were sent to Rob to save into `games/who/trailer/` in his main checkout. A new cue has to be measured again: its tempo and grid, where the band comes in, stops, comes back and lands its last hit (`CUE_START`, `BAND`, `STOP`, `BACK`, `LAST_HIT`, `FINAL`), and which phrase can be played twice to make room (`REPEAT`, `CUE_END`).

## How it's cut

`cue_who` (take 2) measured at 120 BPM exactly, a beat every 0.5 s, its beats on x.04 and x.54 s. Its first 2.04 s (a count-in and silence) are skipped, so the trailer starts on the riff's first note, and every cut is on a beat. The riff plays alone until the band slams in on 8.0 s; the band's last hit before the stop is on 35.0, and then there's stop-time (a hit every bar or so, nothing between) until a snare fill brings it back on 45.5. One four-bar phrase (cue 55.54–63.54 s, the pair of bar lines that sound most alike either side) is played twice, with a short crossfade over the jump, which puts the band's last hit on 73.0. A guitar tag follows, ending in two hits on 76.46 and 76.96; the end card comes up on the first. The opening's riff comes back, quietly, under the end card.

| Time | Picture |
|---|---|
| 0–8 s | The riff alone. *Forty thousand and one.* (berth nine); Kit: *The inside doesn't match the outside.*; the Docker: *Hello! I'm the Docker.*; Kit: *Docker who?* |
| 8–10 s | The name, as the band slams in |
| 10–16.75 s | *Just the Docker. Last of the Uptime Lords. It's a long story, and most of it is logs.* |
| 16.75–20.5 s | *Say docker run, and one comes to life. Watch.* `docker run postcard` runs in the Crate, and prints |
| 20.5–22.5 s | Two cards, a bar each: *Put the cards on the line.* *Run it. The dock changes.* |
| 22.5–26.75 s | `docker run -d --name lamp beacon`, a card at a time, run: the id comes back, and `lamp` is Up on the dock |
| 26.75–29.75 s | Pid: *Woof. I am process one in lamp.* |
| 29.75–35.75 s | A Pruner: *Stopped boxes will be pruned! Spare volumes will be pruned! Prune!*, the last word on the band's last hit |
| the stop, 35.75–44.25 s | *The Docker is dying.* The Docker: *An Uptime Lord doesn't die. He's removed, and a new one is run from the same image.* `docker rm -f diary` and `docker run ... -v notes:/notes diary`, fast, then `docker exec diary cat /notes/diary.txt`: `Kit is a friend.` |
| 44.25–48.75 s | *I've no idea who wrote that, but it's my handwriting. Hello, Kit.* (the band comes back under it) |
| 48.75–51 s | `docker run -d --name lamp -p 8080:80 beacon` while the old lamp still holds the name: Docker's own `Conflict` error, exit code 125 |
| 51–55.75 s | A Dockerfile built twice with `orders.txt` changed between, the forge `CACHED`; *What changes least goes at the top. What changes most goes at the bottom.* |
| 55.75–60.5 s | A Pruner: *Standing down. This unit has never stood down before. It is nice.* |
| 60.5–63 s | The Root: *Docker. Still asking permission?* |
| 63–69.25 s | `docker stop throne`, then a lamp of ours on port 8080, on the fleet, saying `SIGNAL=free`, a card at a time at a little faster than life |
| 69.25–73 s | The Root: *That was my port! I was using that port!* |
| 73–76.5 s | On the band's last hit, over the guitar tag: *Real Docker. Every command is checked against a real Docker daemon.* |
| 76.5 s → end | The end card, with the trademark line; Pid: *Woof. Exit code zero.* |

## Files

```
trailer/
  README.md               tracked
  capture.sh              tracked
  audio/*.wav             git-ignored; regenerate with tools/trailer_audio.py (new music each time)
  captures/               git-ignored; capture frames + logs (open, e1..e5)
  out/                    git-ignored; renders
    who_trailer_4k.mp4        upload this one to YouTube
    who_trailer_1080p.mp4     Steam-compatible master (H.264 + AAC, 60 fps)
    who_thumbnail.png         1920×1080
```

## Backlog

- [ ] **Listening pass.** The cue's beats, its stop, its repeated phrase and its last hit were placed by measurement, the voice lines were cut at pauses found by measurement, and the frames were checked by eye, but nobody has listened to the mix: it was made in a cloud session by an agent that can't hear. Rob to watch it. Things worth an ear: the jump back at 61.5 s (the repeated phrase; if it bumps, try another pair of bar lines), the stop-time hits under the Docker's regeneration lines (the music ducks under a voice, but the hits are full-band), whether the cue sounds like anybody else's theme (its brief asked for none, but nobody has heard it), and the generated whoosh.
- [x] **Upload** (December 2026, video `nv5hdjsDqvU`) to [@dunderquest](https://www.youtube.com/@dunderquest) using the upload form on [dunderquest.com/brand/youtube/](https://dunderquest.com/brand/youtube/) (the steps are in `docs/playbooks/youtube-upload.md`; it needs Rob's own Chrome), then paste its video ID into `trailer.youtube` in `games/who/game.json`.
