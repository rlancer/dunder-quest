# Grid Designs trailer

An 81-second trailer for **Grid Designs**: a fast run of highlights on the beat of one original music cue (hard-strummed acoustic guitar, staccato strings, hand claps, glockenspiel and brass, in the style of a lively British factual-television building programme), with the game's own voices. The muddy field and *how hard can it be?* on the guitar alone; the name as the band comes in; Hugh Lintel, and one rule on a room (`display: flex`) that lays the post out along the wall; Big Al asking what he's for, in the cue's break, and Hugh's *Tea, mostly.*; then a card (*Write the rule. The house lays itself out.*) and the drawing board at speed: the coats jumping onto their pegs as the chip goes on, the inspector's stamp and SIGNED OFF with a star, and `space-around` signed off where the drawing wanted `space-evenly`. The band stops dead for Marcus and his Gantt chart (*There's no purple on it.*) and a chip too many: Hugh's budget box goes red, OVER BUDGET, while he stands in the rain looking worried. The band comes back for `gap: 20px` failing and `gap: 10px` passing, Hugh's piece to camera on the grid, the island spanning three columns, Julian supervising with his face, the whole floor of the glass box drawn in four chips, and Big Al, who moved the sofa. A card says it's real CSS, and the end card has the URL and Hugh's *always, always, keep a contingency*. It doesn't play the game through. Like the other games' trailers it's built entirely from the repo with no video editor in the loop, and its text is sharp: the game draws text at window resolution and is captured at 1920×1080, the trailer's own cards are drawn at that size too, and the pixel art is only ever scaled by whole numbers (1080p is the master, 4K is 2×).

Names, lines and music are the game's own: Hugh Lintel, Big Al, Fern and Nigel Pocock, Priya Mistry, Hattie and Tom Fairweather, Marcus Venn, Anouk and Julian Crane, and an original cue whose brief asks for a style and instruments only. Nothing in the trailer names a programme, its presenter or anyone in it, quotes one, or recreates a theme tune.

## Rebuild

Run from `games/grid/`; Python comes from mise (`mise exec -- python ...`; in a cloud session, plain `python3`).

```sh
python tools/trailer_audio.py            # music cue, SFX and Hugh's budget line -> trailer/audio/ (OpenRouter, key in the repo's .env); a new cue is new music, see below
bash trailer/capture.sh                  # the bot's six runs at 1920x1080 -> trailer/captures/ (~40 min, a few GB)
python tools/make_trailer.py             # -> trailer/out/, and the thumbnail to site/static/img/grid/trailer.png
```

`make_trailer.py` prints the YouTube chapter times (`CHAPTER m:ss ...`) for the description (`GD_CHAPTERS` in `site/pages/grid/page.ts`). Quicker checks: `--stills` (contact sheet, one frame per shot, plus the shot list and where each voice line sits), `--at 12.5 30` (frames at those times), `--thumb`, `--audio-only`, `--no-4k`.

**The captures run one at a time**, as `docs/playbooks/trailer.md` asks. Recording at 1920×1080 is slow (about a fifth of real time), so `tests/trailer_run.gd`, the bot (`tests/bot.gd`) paced for the camera, only takes its time over what the trailer cuts to: its `PAGES` (the prologue's pages) and `WANT` (each build's lines of talk, pieces to camera and rooms). A room's `steps` say what goes on the card, a chip at a time: a chip toggles on or off, `SIGN` signs it off (so a wrong card can be signed off first, on purpose, for the inspector's verdict), and `OVER` holds a card that's gone over budget. Everything else it hurries through. To cut to something new, add it there and capture that run again (`bash trailer/capture.sh e3 episode=3`).

Recording needs a window. Where there's no display (a cloud session), `capture.sh` runs Godot under `xvfb-run` with the OpenGL renderer; set `GODOT` to the binary (`source scripts/godot_setup.sh` fetches it) and run `--import` on the project first. That is how this trailer was captured.

Shots look up their capture frames by name in the logs (`MARK <frame> chip 1a 0 display: flex`, `sign 2d 0`, `missed 3b 0| ...`, `over 4a`, `won 5d`, `say 5 julian 4.981| I did not carry it...`), so a fresh capture needs no renumbering. The voices aren't in the captures at all (the bot runs muted): `voices()` in `make_trailer.py` lays the game's clips (`assets/voice/`, named the way `core/voice.gd` names them) straight into the mix, so a line can be cut to the sentence that lands (`cut`) or have its pauses closed up (`tight`). The one line that isn't the game's own clip is Hugh's word on the budget (*That's over budget. I'm not saying anything. I'm just standing here, in the rain, looking worried.*): the game shows it but doesn't voice it, so `trailer_audio.py hugh_budget` reads it with Hugh's voice from `tools/voice.py`. The captures' own sound is used only at the drawing board, for the chips, the stamp and the verdict.

The cue is generated, so running `trailer_audio.py` again gives different music. For this cut it made three takes (`cue_grid:3`); the trailer uses take 1, the one whose stop is closest to silence, saved as `cue_grid.wav`. **Keep `audio/` (and `out/`) safe outside the worktree**, as `docs/playbooks/trailer.md` says, and copy it back rather than regenerating. This trailer was rendered in a cloud session, whose files are gone when it ends, so the masters, the thumbnail, the cue and Hugh's budget line were sent to Rob to save into `games/grid/trailer/` in his main checkout. A new cue has to be measured again: its tempo, where the band comes in, breaks, stops, comes back and lands its last hit (`BAND`, `BREAK`, `BREAK_BACK`, `STOP`, `BACK`, `LAST_HIT`).

## How it's cut

`cue_grid` (take 1) measured at 130 BPM, a beat every 0.4615 s, with its first note 0.08 s in; the trailer and the cue start together. The guitar plays alone until the band comes in on 7.0 s, and every cut after that is on one of the cue's eighth notes counted from there (`on(k)` in `make_trailer.py`). There's a break of almost nothing at 22.0 s, with the band back on 25.92; the band stops dead on a hit at 36.06 s, and then there are eleven seconds of near silence, a plucked note now and then, before it comes back on 47.6. Its last hit is on 71.6 s, and its tail rings out under the real-CSS card. The opening's guitar comes back, quietly, under the end card.

| Time | Picture |
|---|---|
| 0–7 s | The muddy field: *Every year, somebody stands in a muddy field in the rain, looks at a drawing, and says: how hard can it be?* |
| 7–8.8 s | The name, as the band comes in |
| 8.8–14.4 s | Hugh: *I'm Hugh Lintel. For twenty years I've watched people build the house of their dreams.* |
| 14.4–19.5 s | *Write one rule on the room, display: flex, and the room takes charge.* The post lines up along the wall |
| 19.5–25.9 s | Big Al: *Hang on. Nobody carries anything? Then what am I for?* in the break; Hugh: *Tea, mostly.* |
| 25.9–28.9 s | The band's back on a card: *Write the rule. The house lays itself out.* |
| 28.9–32.2 s | `display: flex` goes on and the coats jump onto their pegs; the stamp; SIGNED OFF, one chip, a star |
| 32.2–36.1 s | `space-around` signed off where Priya's spice rack wants `space-evenly`: the inspector says no; `space-evenly` goes on |
| the stop, 36.1–47.6 s | Marcus: *I've got a Gantt chart... There's no purple on it.* Then a chip too many on the warehouse's card: the budget goes red, OVER BUDGET, and Hugh, in the near silence: *I'm just standing here, in the rain, looking worried.* |
| 47.6–54.1 s | The band's back: SIGNED OFF with a star; `gap: 20px` fails, `gap: 10px` passes |
| 54.1–59.2 s | Hugh's piece to camera on `display: grid` (*A grid draws the columns and the rows first, then puts one box in each cell.*), its room moving into the cells |
| 59.2–61.9 s | The island goes across three columns (`grid-column: span 3`) |
| 61.9–67 s | Julian: *I did not carry it. Al carried it. I supervised it with my face.* |
| 67–70.2 s | The whole floor in four chips, the stamp, SIGNED OFF |
| 70.2–71.6 s | Big Al: *I moved the sofa.* |
| 71.6–74.4 s | On the last hit: *Real CSS. Every room is laid out the way a real browser lays it out.* |
| 74.4 s → end | The end card, and Hugh: *And always, always, keep a contingency.* |

## Files

```
trailer/
  README.md               tracked
  capture.sh              tracked
  audio/*.wav, *.ogg      git-ignored; regenerate with tools/trailer_audio.py (new music each time)
  captures/               git-ignored; capture frames + logs (open, e1..e5)
  out/                    git-ignored; renders
    grid_trailer_4k.mp4         upload this one to YouTube
    grid_trailer_1080p.mp4      Steam-compatible master (H.264 + AAC, 60 fps)
    grid_thumbnail.png          1920×1080
```

## Backlog

- [ ] **Listening pass.** The cue's beats, its break, its stop and its last hit were placed by measurement, the voice lines were cut at pauses found by measurement, and the frames were checked by eye, but nobody has listened to the mix: it was made in a cloud session by an agent that can't hear. Rob to watch it. Things worth an ear: whether the cue sounds like a building programme rather than anything smoother, Hugh's generated budget line (its reading wasn't heard either), and the end card's quiet guitar under Hugh's last line.
- [x] **Upload** (December 2026, video `SMZ90m7wcv4`) to [@dunderquest](https://www.youtube.com/@dunderquest) using the upload form on [dunderquest.com/brand/youtube/](https://dunderquest.com/brand/youtube/) (the steps are in `docs/playbooks/youtube-upload.md`; it needs Rob's own Chrome), then paste its video ID into `trailer.youtube` in `games/grid/game.json`.
