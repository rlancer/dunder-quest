# Just One More JOIN: notes for agents

Read the root [AGENTS.md](../../AGENTS.md) first: how to finish a change (PR, auto-merge), and the rules every game keeps. This file is what's particular to Just One More JOIN, the SQL game. Change it in a PR like any other file.

| | |
| --- | --- |
| Folder | `games/lieutenant/` (its own Godot project) |
| Settings | `games/lieutenant/game.json` (name, topic, levels, trailer, home-page card, certificate) |
| Teaches | SQL |
| Page | `/lieutenant/` |
| Game | `/lieutenant/play/` |
| Checks | `bash games/lieutenant/tests/check.sh` (CI's `check (lieutenant)`) |
| Shorts | `content/shorts/sql/` (named `join-*`) |

## What it is, and its rules

**Just One More JOIN is the sixth game** (`games/lieutenant/`, its own Godot project, page at /lieutenant/, game at /lieutenant/play/; a card on the home splash). Rob asked for a SQL game in November 2026 and said to just make it. It teaches SQL and is a homage to a certain rumpled television detective and the mysteries that show the murder first: every case opens on a cold open that shows who did it and how, so the puzzle is the query that proves it. The player walks Lieutenant Colonna round a room, finds records (each becomes a table in his notebook), and spells one query per question from chips; the SQL text under the chips is all that runs, and Doris in Records reads back the rows or the database's own error. Before the last question he heads for the door and turns round.

Copy the show's format, tone and tropes (the inverted mystery, the raincoat and the cigar, the wife who is quoted and never seen, the polite rambling, the smug well-off suspect, the false exit), with the same limits as the other homages: homage names only (Lieutenant Colonna, Null the basset hound, Doris, and the suspects Voss, Bannister, Brandt, Sloane and Harrow), no verbatim catchphrases or lines (he has "one more question" or "one more join", never the show's exact phrase), no recreation of its music, and it's fine to name the show when saying what this spoofs ([Parodies](../../docs/decisions/parodies.md)), but its characters and actors aren't ours to use.

Keep it distinct from the other games: no quiz duels, no script run by someone else, no plan rehearsed in a head, no platforming.

Never teach anything that isn't real SQL: `sql/sql.gd` is a SQL engine in GDScript that answers the way SQLite does, `tests/replay.gd` runs every solution and every query the chips can spell through it, `tests/verify_sql.ts` runs the same text through the real SQLite (bun's built-in) and demands the same rows, columns and errors, `tests/bot.tscn` plays the prologue and every case, and `tests/layout.tscn` puts up every screen and fails if any text reaches past its panel, over other text, or doesn't fit (`bash tests/check.sh` runs all four; CI runs it).

Rob asked for text never to break out of its container, so draw all text through `ui/fit.gd` (`Fit.text`, inside `Fit.begin(rect, name)` ... `Fit.end()`), never with a bare `draw_string`, and wrap rather than cut: the layout test only sees text drawn that way.

The one deliberate difference from SQLite (a bare column beside an aggregate must be in `GROUP BY`, in PostgreSQL's words) is labelled on screen and verified too.

Act I (five cases: SELECT and WHERE, LIKE and ORDER BY, JOIN, GROUP BY and HAVING, LEFT JOIN and IS NULL) is built; Act II is designed only, in its README.

A first run opens with a prologue (`ui/intro.gd`, replayed by the title's Story button) that tells the story and says what a database, a table and a query are, because Rob asked for a dramatic explanatory intro like Prince of Versions'.

**Every line is voiced** (November 2026, Rob asked for it next): `tools/voice.py`, ElevenLabs' v4 through OpenRouter like the other games, one clip per line in `assets/voice/`, named for the speaker and the words, covering the prologue, the cold opens, all the talk, the questions and hints, the lesson cards, and Doris's answer and the Lieutenant's remark over every printout the pages can spell (`tools/lines.gd` runs them through the Judge). After editing a line in `data/cases.json` or `ui/intro.gd`, run it again with `--prune` and import. SQL, plates and phone numbers are said through the `say` table in `data/cases.json` (or a `say` on a prologue page or card), and a line's mood becomes a v4 direction. The voices are stock ones cast as types (a rumpled, polite rambler, a brisk clerk heard down a telephone line, smug well-off suspects), never picked or directed to sound like the show's actor or anyone real. The clips are 24 kHz Vorbis, half the other games' bitrate, because there are three times as many lines and the web build has to stay under Cloudflare's 25 MiB file cap.

Its other art and sound are made in code (`tools/paint.py`, `tools/scenery.py`, `tools/audio.py`), because it was built in a cloud session with no OpenRouter key: the rooms and the music are stand-ins that generated ones can replace.

Its trailer is cut by `tools/make_trailer.py` from six captures of the bot (see `trailer/README.md`), to a generated cue (`tools/trailer_audio.py`, through OpenRouter like the other games' trailers); its upload form is on /brand/youtube/ and the trailer is up on YouTube: its `game.json`'s `trailer.youtube` holds its video ID, so the site embeds it. It has no brand-kit page or launch posts yet.
