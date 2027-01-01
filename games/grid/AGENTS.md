# Grid Designs: notes for agents

Read the root [AGENTS.md](../../AGENTS.md) first: how to finish a change (PR, auto-merge), and the rules every game keeps. This file is what's particular to Grid Designs, the CSS layout (flexbox and grid) game. Change it in a PR like any other file.

| | |
| --- | --- |
| Folder | `games/grid/` (its own Godot project) |
| Settings | `games/grid/game.json` (name, topic, levels, trailer, home-page card, certificate) |
| Teaches | CSS layout (flexbox and grid) |
| Page | `/grid/` |
| Game | `/grid/play/` |
| Checks | `bash games/grid/tests/check.sh` (CI's `check (grid)`) |
| Shorts | `content/shorts/css/` (named `grid-*`) |

## What it is, and its rules

**Grid Designs is the eleventh game** (`games/grid/`, its own Godot project, page at /grid/, game at /grid/play/; a card on the home splash; its social key is `grid`). Rob asked "What's a good game to make next" in December 2026, was offered a CSS layout game as a spoof of a British self-build TV programme, and said "Do it". It teaches CSS layout, flexbox and grid: every room is a box and every piece of furniture a box in it.

Every puzzle is a room with a client's drawing (where each piece should end up, dashed on the plan) and a table of chips, each a real CSS declaration for the room or for one piece (`.sofa flex-grow: 1`); the player puts chips on the card (never typing), the stylesheet is written out beside the plan, the furniture moves wherever that CSS puts it, and they sign it off for the inspector. A chip for something already set takes the earlier one's place, as the later declaration wins.

It's scored by inspections (the leaderboard's "tries"), with a star for each room signed off in the fewest chips possible, shown as Hugh's budget (£25k a chip, the budget is par; he says so the moment the card goes over).

Nothing on screen says how close the card is before the inspection (no count of pieces in place, no tick on a piece that's right): the player matches the plan to the drawing by eye. That, and tables of five to seven chips with near misses where most rooms need two to four, came after Rob asked "is it fun enough" (December 2026): the first draft's live "n of 4 in place" counter and one-of-four rooms could be brute-forced without thinking. Keep new rooms that way.

It's a spoof of the self-build programme (the presenter in a linen jacket who turns up in the rain and doubts the drawing gently, the couple with a napkin sketch, the first-timer with a spreadsheet, the budget, the glass late from abroad, the reveal), with the same limits as the other homages: homage names only (Hugh Lintel, Big Al, Fern and Nigel Pocock, Priya Mistry, Hattie and Tom Fairweather, Marcus Venn, Anouk and Julian Crane), no verbatim lines or catchphrases, no recreation of any programme's music, and it's fine to name the programme when saying what this spoofs ([Parodies](../../docs/decisions/parodies.md)), but its characters and actors aren't ours to use. Hugh is a presenter type, never drawn or voiced to resemble the real one.

Keep it distinct from the other games: no quiz duels, no script run by someone else, no plan rehearsed in a head, no platforming, no query spelled clause by clause, no line-up to catch or free, no single line of shell, no request slip, no dock changed by a line of cards.

Never teach anything that isn't real CSS: `css/css.gd` is a layout engine in GDScript (block flow, flexbox as the spec's algorithm has it, grid with explicit and implicit tracks, `px`, `fr`, `auto`, spans and auto-placement), `tests/replay.gd` lays out every card every room's chips can make and proves no shorter card wins, `tests/fuzz.gd` adds thousands of random flex and grid rooms, and `tests/verify_css.ts` opens every one in a real headless Chrome and demands the same box for every piece to a tenth of a pixel; what the engine doesn't model (a grid line before the first, a sized item spanning auto tracks) is flagged in `Css.unsupported`, and replay fails if the game ever asks for it. `tests/bot.tscn` plays the prologue and every build, and `tests/layout.tscn` puts up every screen and fails if text leaves its panel (`bash tests/check.sh` runs them all; CI runs it on a runner with Chrome).

Draw all text through `ui/fit.gd`, as in Just One More JOIN.

The /grid/ page shows every piece to camera's room as real CSS on real `div`s, so the visitor's own browser lays them out (`gdLive` in `site/pages/grid/page.ts`, with a switch to take the rule off); keep the page's own CSS off those boxes' size (no border, padding or margin on them).

Act I (five builds: `display: flex` and its direction and `order`; `justify-content`; `align-items`, `gap` and `align-self`; `flex-grow`, `flex` and `flex-wrap`; grid columns, rows, `fr` and spans) is built; Act II is designed only, in its README.

A first run opens with a voiced prologue (`ui/intro.gd`, its pages in `core/prologue.gd`, replayed by the title's Story button).

Art (`tools/scenery.py`) is generated through Google's Gemini API, the music (`tools/music.py`) with ElevenLabs Music like A Game About Nothing's, effects are synthesized (`tools/sfx.py`), and **every line is voiced** (`tools/voice.py`, ElevenLabs' v4 through OpenRouter, one clip per line in `assets/voice/`): after editing a line in `data/episodes.json` or `core/prologue.gd`, run it again and import. A line's `say` spells CSS the way it's said ("flex direction", "one F R", "thirty pixels").

The site's screenshots and social card come from `tools/site_art.py` (run `tests/shots.tscn` under `xvfb-run` in a cloud session).

Its trailer (December 2026) is cut by `tools/make_trailer.py` from six captures of the bot (`tests/trailer_run.gd`, recorded one at a time by `trailer/capture.sh`, under `xvfb-run` where there's no display; see `trailer/README.md`), to a generated cue (`tools/trailer_audio.py`: strummed acoustic guitar, staccato strings, claps and brass in the style of a lively British factual-TV building programme, never a recreation of any programme's theme), with the game's own voice clips laid in by the script, plus Hugh's over-budget line, which the game shows but doesn't voice, read for the trailer by the same voice. It was rendered in a cloud session, so its masters, thumbnail and cue were sent to Rob as files to save in `games/grid/trailer/`.

Its upload form is on /brand/youtube/, and the trailer is up on YouTube (December 2026, uploaded in pieces as below): its `game.json`'s `trailer.youtube` holds its video ID, so the /grid/ page and its splash card embed it. It has no brand-kit page or launch posts yet.
