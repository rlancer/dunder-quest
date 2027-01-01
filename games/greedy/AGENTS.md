# The Good, the Bad and the Greedy: notes for agents

Read the root [AGENTS.md](../../AGENTS.md) first: how to finish a change (PR, auto-merge), and the rules every game keeps. This file is what's particular to The Good, the Bad and the Greedy, the regular expressions game. Change it in a PR like any other file.

| | |
| --- | --- |
| Folder | `games/greedy/` (its own Godot project) |
| Settings | `games/greedy/game.json` (name, topic, levels, trailer, home-page card, certificate) |
| Teaches | regular expressions |
| Page | `/greedy/` |
| Game | `/greedy/play/` |
| Checks | `bash games/greedy/tests/check.sh` (CI's `check (greedy)`) |
| Shorts | `content/shorts/regex/` (named `greedy-*`) |

## What it is, and its rules

**The Good, the Bad and the Greedy is the seventh game** (`games/greedy/`, its own Godot project, page at /greedy/, game at /greedy/play/; a card on the home splash; its social key is `greedy`). Rob asked for it in November 2026: he asked what to make next, took the suggestion of a regex game as a comic western, and said to just make the whole thing, playful, with voiced dialogue and a voiced intro that teaches. It teaches regular expressions: a wanted poster is a pattern.

Every puzzle is a line-up of text marked CATCH or FREE; the player writes the poster from chips (never typing), the lines light up live, and they draw.

It's scored by draws (the leaderboard's "tries"), with a star for each poster written in the fewest chips possible.

It's a spoof of the spaghetti western and of the western comedies that send the genre up (the band playing the score out in the desert, the campfire and the beans, the toll gate standing alone in open country, the decoy town of painted fronts, the frontier gibberish, the town where everybody has one surname, the sheriff the welcome party wasn't expecting).

Rob asked for nods to one 1974 western comedy in particular: keep them as tropes like those, with the same limits as the other homages: homage names only (Sheriff Reg Exley, the Lazy Kid, Dot Starr, Mayor Hobson, Gibber Hobson, Big Backtrack; the town is Backslash Ridge and its people are all Hobsons), no verbatim lines or catchphrases, no recreation of any film's music, and it's fine to name the films when saying what this spoofs ([Parodies](../../docs/decisions/parodies.md)), but its characters and actors aren't ours to use.

Keep it distinct from the other games: no quiz duels, no script run by someone else, no plan rehearsed in a head, no platforming, no query spelled clause by clause.

Never teach anything that isn't real regex: `regex/rx.gd` checks the chips against a grammar as strict as JavaScript's and runs them with Godot's `RegEx` (PCRE2), `tests/replay.gd` runs every solution and proves no shorter pattern wins, `tests/verify_regex.ts` runs the same patterns through JavaScript's `RegExp` (bun's) and demands the same matches and groups, `tests/bot.tscn` plays the prologue and every job, and `tests/layout.tscn` puts up every screen and fails if text leaves its panel (`bash tests/check.sh` runs all four; CI runs it).

The one house rule (`\1` before its group is closed is refused, where JavaScript quietly matches nothing) is verified too.

Draw all text through `ui/fit.gd`, as in Just One More JOIN.

**Every line is voiced**, because Rob asked for audio dialogue made with the best ElevenLabs model through OpenRouter: `tools/voice.py` uses `elevenlabs/eleven-v4` at OpenRouter's `/audio/speech` (the same key as the music) with ElevenLabs' stock voices, one clip per line in `assets/voice/`, named for the speaker and the words, so after editing a line in `data/jobs.json` or `ui/intro.gd`, run it again and import. A line's `say` gives the words to read where the text is regex, and may carry directions in square brackets (`[whispering]`), which v4 acts and doesn't read.

Art (`tools/scenery.py`) is generated through Google's Gemini API and music (`tools/music.py`) through OpenRouter, effects are synthesized (`tools/sfx.py`), and the site's screenshots and social card come from `tools/site_art.py`.

Act I (five jobs: literals, the dot, sets and `\d`; anchors and `\b`; quantifiers; greedy and lazy, groups and `|`; a backreference and catastrophic backtracking) is built; Act II is designed only, in its README.

A first run opens with a voiced prologue (`ui/intro.gd`, replayed by the title's Story button).

Its trailer is cut by `tools/make_trailer.py` from six captures of the bot (`tests/trailer_run.gd`; see `trailer/README.md`), to a generated cue (`tools/trailer_audio.py`), with the game's own voice clips laid in by the script, so a line can be trimmed to the sentence that lands.

Its upload form is on /brand/youtube/, and the trailer is up on YouTube: its `game.json`'s `trailer.youtube` holds its video ID, so the site embeds it. It has no brand-kit page or launch posts yet.
