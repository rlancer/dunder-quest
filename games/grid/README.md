# Grid Designs

A Dunder Quest game that teaches CSS layout: flexbox and grid. A presenter in a linen jacket, a site foreman called Big Al, five self-builders with a drawing and a deadline, and the rain. Every room is a box, every piece of furniture is a box in it, and nobody carries anything: you write the rule, and the house lays itself out.

**Every room is a box, and every rule moves the furniture.** Each room has a client with a drawing (where every piece should end up, in dashed pencil on the plan) and a table of chips: CSS declarations, for the room (`display: flex`, `justify-content: space-between`, `grid-template-columns: 50px 1fr 2fr`) or for one piece in it (`.sofa flex-grow: 1`, `.deck grid-column: span 2`). The player puts chips on the card, the stylesheet is written out as real CSS beside the plan, and the furniture moves to wherever that CSS puts it, the moment a chip goes on or comes off. Then they sign it off, and the inspector checks every piece against the drawing. Nothing on screen says how close the card is until then: the player holds the plan up to the drawing by eye, and the tables are laid with near misses (`space-around` beside `space-evenly`, `gap: 20px` beside `gap: 10px`, `flex: 1` beside `flex-grow: 1`, `row-reverse` that gets to the right end backwards). The player never types; the chips are the stylesheet, and what's on the card is all that's laid out.

A room is scored by inspections (fewer is better; that's the leaderboard), and each one signed off with the fewest chips possible earns a star. That's the show's budget: every chip costs £25k, the room's budget is what the fewest chips cost, and the moment the card goes over it Hugh says so. Most rooms need two to four chips from a table of five to seven, and mix the new idea with the ones before it (2c needs `order` as well as `space-between`; 5c has to redraw the columns before the island can span them).

It's a spoof of the British self-build television programme: the presenter who turns up in the rain, looks at the drawing and doubts it in the gentlest possible way, the couple who've never built anything and have a spreadsheet, the budget, the glass that arrives late from Germany, the reveal. The names, the houses, the lines, the art and the music are invented (see AGENTS.md for the rules).

The game plays at **dunderquest.com/grid/play/**, and its page is at /grid/. It's its own Godot 4.7 project, beside the other games in `games/`.

## The cast

Hugh Lintel (the presenter: linen jacket, scarf, raised eyebrow, teaches every new rule in a piece to camera), Big Al (site foreman, would have just put the fridge where it fitted), and the clients: Fern and Nigel Pocock (Hastings, a long thin hall), Priya Mistry (Leeds, a galley kitchen laid out to the pixel), Hattie and Tom Fairweather (Devon, a barn and two dogs), Marcus Venn (Bristol, a warehouse and a spreadsheet) and Anouk and Julian Crane (Cornwall, a glass box on a cliff).

## The prologue

A first run opens with a prologue (`ui/intro.gd`, its pages in `core/prologue.gd`), before build 1; the title's Story button replays it. Ten pages meet Hugh and Big Al and answer "what is CSS?" for someone who has never looked under a web page: every page is boxes inside boxes, left alone they stack, and one rule on the room (`display: flex`) makes it lay them out. Its little rooms are laid out by the game's own CSS, so they move the way a browser would move them. Any key or a tap turns the page, left goes back one, Skip or Esc goes straight on, and left alone it plays itself.

## The builds

Act I, built:

| # | Build | CSS | Rooms |
|---|---|---|---|
| 1 | Hastings: The Long Hall | `display: flex` and its direction | `display: flex` · `flex-direction: column-reverse` · `row-reverse` · `order` |
| 2 | Leeds: The Galley Kitchen | `justify-content` | `flex-end` · `center` · `space-between` · a column with `space-evenly` |
| 3 | Devon: The Barn | `align-items`, `gap` and `align-self` | centred both ways · `flex-end` with `gap` · `stretch` overriding a given rule · `align-self` |
| 4 | Bristol: The Warehouse | `flex-grow`, `flex` and `flex-wrap` | `flex-grow: 1` · `flex: 2` and `flex: 1` (and why `flex-grow` isn't the same) · `wrap` · `wrap`, `gap` and grow |
| 5 | Cornwall: The Glass Box | CSS grid | `grid-template-columns: 1fr 1fr` · `50px 1fr 2fr` with a gap · `grid-column: span 3` · the whole floor: columns, rows and spans |

Each new idea arrives in one of Hugh's pieces to camera (`data/episodes.json`, "cards"): what it means, read aloud, and a little room that moves from where it stood without the rule to where the rule puts it. The catches are taught as catches: `flex-direction: column-reverse` puts the first box at the foot, `space-around` gives the ends half a gap, `align-items` starts out as `stretch`, the later of two rules wins, `flex: 1` isn't `flex-grow: 1`.

Act II, designed and not built: `flex-shrink` and `min-width` (the sofa that won't go round the corner), `align-content` (two shelves in a tall room), `grid-template-areas` (a floor plan drawn in words), `minmax()` and `auto-fill` (a terrace of identical houses), and `position: absolute` (the one thing on the wall that ignores everyone else: the boiler).

## It's real CSS

Never teach anything that isn't real CSS. The checks hold the game to that:

- `css/css.gd` is the game's layout engine: block flow, flexbox as the spec's flex layout algorithm has it (hypothetical sizes, line breaking, resolving flexible lengths with freezing, `justify-content` and its fallbacks when there's too little room, the cross axis, `align-content: normal` stretching the lines, `align-self`, `order`), and grid (explicit and implicit tracks, `px`, `fr`, `auto` and `repeat()`, line numbers and spans, auto-placement, intrinsic track sizes from sized items, `fr` sizing). `css/judge.gd` holds the furniture up against the drawing to half a pixel and says which piece is out, and how.
- `tests/replay.gd` lays out every card every room's chips can make (none with fewer chips than the solution may match the drawing, which is what makes par the true minimum), every piece to camera's room and every prologue page's, and writes them, each with its stylesheet as the game writes it, to `tests/out/layouts.json`. `tests/fuzz.gd` writes thousands of random flex and grid rooms the same way (`SEED=n` picks a different set).
- `tests/verify_css.ts` opens every one of those layouts in a real headless Chrome (`google-chrome`, `chromium`, or `$CHROME`), each as a real stylesheet on real `div`s, reads back where Chrome put every box (`getBoundingClientRect`), and demands the same to a tenth of a pixel.
- Where the engine doesn't model something (a grid line before the first, an item with a size spanning several auto tracks), it says so (`Css.unsupported`), the fuzz skips it, and replay fails if the game ever asks for it.
- `tests/bot.tscn` plays the title, every page of the prologue and every build: in each room it signs off a card that doesn't match the drawing (Hugh must say something about it), tries an empty card (it must cost nothing), then puts the solution's chips on and signs it off. Every build must end with a star for every room.
- `tests/layout.tscn` puts up every screen the game has (the title and the series board in every state, each page of the prologue, every line of talk, every piece to camera, every card every room's chips can make and the plan it lays out, everything Hugh can say, every banner and reveal, by keys and by touch) and fails if any text reaches past the panel it's in. All text is drawn through `ui/fit.gd` (`Fit.text`, inside `Fit.begin(rect, name)` ... `Fit.end()`), never with a bare `draw_string`.

```
bash tests/check.sh        # all of them; CI runs it
```

## Making things

Run from this folder; Python comes from mise (`mise exec -- python ...`).

| Tool | Makes |
|---|---|
| `tools/scenery.py` | The backdrops and the cast's portraits, generated through Google's Gemini API (the portraits are one set: look at them together) |
| `tools/music.py` | The music cues, with ElevenLabs Music (`music_v2_5`, through ElevenLabs' own API: it needs `ELEVENLABS_API_KEY` and a paid ElevenLabs plan); smooth the seams with `../dunder-quest/tools/make_loops.py` |
| `tools/voice.py` | Every spoken line, with ElevenLabs' v4 through OpenRouter. A clip is named for who says it and what they say, so after editing a line, run it again and only that clip is made. A line's `say` spells CSS the way it's said and may carry directions in square brackets (`[cheerfully]`), which are acted, not read |
| `tools/sfx.py` | The sound effects, synthesized with numpy: chips, the eraser, the inspector's stamp, a tape measure snapping back, a hammer and a drill between rooms, rain |
| `tools/trailer_audio.py`, `tools/make_trailer.py` | The trailer's cue and effects, and the trailer itself, cut from `trailer/capture.sh`'s captures (see `trailer/README.md`) |
| `tools/site_art.py` | The site's screenshots and social card, from `tests/shots/` (`godot --path . res://tests/shots.tscn`, which needs a window; in a cloud session, under `xvfb-run`) |

Every line is voiced: the cast, the narrator, Hugh reading each of his pieces to camera, and the brief for each room. The cast are programme types with invented names, never drawn or voiced to be any real presenter or actor.

All the words are in `data/episodes.json` (and the prologue's in `core/prologue.gd`): the cast, the builds, each room's brief, size, furniture, chips, solution and hint, Hugh's pieces to camera, the glossary, and everything Hugh says about an inspection.

The trailer is cut from captures of the bot, to a generated cue, with the game's own voices: see [trailer/README.md](trailer/README.md). It has no brand-kit page or launch posts yet.
