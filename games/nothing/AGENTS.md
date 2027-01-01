# A Game About Nothing: notes for agents

Read the root [AGENTS.md](../../AGENTS.md) first: how to finish a change (PR, auto-merge), and the rules every game keeps. This file is what's particular to A Game About Nothing, the HTTP and REST game. Change it in a PR like any other file.

| | |
| --- | --- |
| Folder | `games/nothing/` (its own Godot project) |
| Settings | `games/nothing/game.json` (name, topic, levels, trailer, home-page card, certificate) |
| Teaches | HTTP and REST |
| Page | `/nothing/` |
| Game | `/nothing/play/` |
| Checks | `bash games/nothing/tests/check.sh` (CI's `check (nothing)`) |
| Shorts | `content/shorts/http/` (named `nothing-*`) |

## What it is, and its rules

**A Game About Nothing is the ninth game** (`games/nothing/`, its own Godot project, page at /nothing/, game at /nothing/play/; a card on the home splash; its social key is `nothing`). Rob asked for a Seinfeld parody in November 2026, turned down a first draft that taught the JavaScript event loop, and asked for HTTP and REST under the title "A Game About Nothing".

It's a spoof of the 1990s New York sitcom (the observational comic, the neurotic friend, the sardonic ex, the neighbour who never knocks, the strict vendor with the line round the block, the smug mail carrier, the network executive who never laughs, the slap-bass sting between scenes, a show about nothing), with the same limits as the other homages: homage names only (Stu Lerner, Lenny Kaplan, Dana Wexler, Zelnick, Kasimir, Vernon, Mr. Pratt; Vic's Diner, the Jade Lantern, the Rimshot), no verbatim lines or catchphrases (the title is a wink, not a quote; Kasimir says "Next!", never the show's line), no recreation of the theme (original slap bass in the same style is fine), no recreation of the show's plots, and it's fine to name the show when saying what this spoofs ([Parodies](../../docs/decisions/parodies.md)), but its characters and actors aren't ours to use.

The cast are sitcom types, never drawn or voiced to resemble the actors (Kasimir was regenerated clean-shaven for that reason). It teaches HTTP: every counter in the city is a little REST API (`http/http.gd`), and every scene is an errand. The player makes a request slip from cards (method, path, headers, body), never typing, sends it, and the counter answers with the status line, the headers that matter and the body. A scene is won by the status it wants (and, where it says so, the method, the path and the data left on the counter); every take starts from the same counter. Scored by takes (the leaderboard's "tries"), with a star for each scene done in the fewest cards possible.

Keep it distinct from the other games: no quiz duels, no script run by someone else, no plan rehearsed in a head, no platforming, no query spelled clause by clause, no line-up to catch or free, no single line of shell.

Never teach anything that isn't real HTTP: `tests/replay.gd` sends every slip every scene's cards can make and proves no shorter one wins, `tests/verify_http.ts` serves the same counters (`http/counter.ts`, written again in TypeScript, and used by `site/build.ts` for the responses on the page) from a real `Bun.serve` server, sends every request with real `fetch`, and demands the same status, reason phrase, headers, body and data left behind, and holds every answer to the RFC 9110 rules the game teaches; `tests/bot.tscn` plays the prologue and every episode, and `tests/layout.tscn` puts up every screen and fails if text leaves its panel (`bash tests/check.sh` runs all four; CI runs it).

Its one house rule (only POST, PUT and PATCH carry a body; fetch won't send a GET with one) is labelled on screen.

Draw all text through `ui/fit.gd`, as in Just One More JOIN.

Act I (five episodes: GET and POST; headers and JSON bodies; PUT, PATCH and DELETE; ETags, If-Match and 202; tokens, 401 and 403) is built; Act II is designed only, in its README.

A first run opens with a voiced prologue (`ui/intro.gd`, replayed by the title's Story button), and Stu teaches each new idea in a stand-up set.

Art (`tools/scenery.py`) is generated through Google's Gemini API.

Its music (`tools/music.py`) is ElevenLabs Music (`music_v2_5`, instrumental, loop mode), because Rob asked for the latest ElevenLabs APIs (November 2026): OpenRouter has ElevenLabs' voices but not its music, so it calls ElevenLabs directly with an ElevenLabs key, held as a network secret on the `dunder-quest` cloud environment (`ELEVENLABS_API_KEY=proxy-injected` there). The Music API needs a paid ElevenLabs plan (the free one answers 402) and runs two requests at a time; smooth the seams with `make_loops.py` afterwards, since loop mode sometimes leaves a tail. The scene-change stings are made the same way (`tools/stings.py`): Rob asked for the show's slap-bass sound in November 2026, so they copy the format (a second or two of solo slapped and popped bass, a little synthetic, mouth pops for drums, a different lick every time) and never its riff; `Sfx.play` picks a different take each time. Effects are synthesized (`tools/sfx.py`), and **every line is voiced** (`tools/voice.py`, ElevenLabs' v4 through OpenRouter, one clip per line in `assets/voice/`). After editing a line in `data/episodes.json` or `ui/intro.gd`, run it again and import.

The site's screenshots and social card come from `tools/site_art.py`; in a cloud session, run `tests/shots.tscn` under `xvfb-run`.

Its trailer is cut by `tools/make_trailer.py` from six captures of the bot (`tests/trailer_run.gd`; see `trailer/README.md`), to a generated cue (`tools/trailer_audio.py`: slap bass and finger snaps in the style of an early-1990s sitcom, never a recreation of any show's theme), with the game's own voice clips laid in by the script. `trailer/capture.sh` records under `xvfb-run` when there's no display, so the trailer can be made in a cloud session, as it was (November 2026).

Its upload form is on /brand/youtube/, and the trailer is up on YouTube: its `game.json`'s `trailer.youtube` holds its video ID, so the /nothing/ page and its splash card embed it. It has no brand-kit page or launch posts yet.
