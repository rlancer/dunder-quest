# Sir Render and the Holy Snail

The video course for [Python](../../lessons/python.json), six chapters, drawn as a medieval manuscript whose pictures move. A remake (December 2026) of *The Copper Road*, whose still paintings and captions were dull; the ask was to be creative and be funny.

**Status:** all six are live on YouTube (25 December 2026): `AQZOnV9GrJU`, `tAn2LDS6q9g`, `G7drDGwbQuw`, `UrQ3_WwK9tk`, `uDp7YDeKkaM`, `qr_sXRZQjdY`.

**The premise.** The bravest knight in all the land sees a snail. It's carrying his gauntlet, so it must be a duel to the death, and it's coming for him at the speed of a snail. He learns Python to get away.

**How it ends** (chapter 5): the snail only wanted to give the glove back. "You're very fast."

**The running jokes.** The snail along the bottom of the page is the progress bar, and it gets to him at the end. Colin does what you write, not what you meant. Tom sets fire to things nobody asked about. Everyone betrays Sir Render, even Gerald. Say his name out loud.

## The cast

| Who | What they're for | Voice (Voice Library) |
| --- | --- | --- |
| **Sir Render** | The learner. Ginger moustache, white flag on his chest, one gauntlet. Loudly brave, instantly terrified | `jcm0A25XPeyOWvAQUhFK` |
| **Tom the Enchanter** | Explains. A showman nobody claps for | `b1A9OAVD1Yu0SjoFdv4A` |
| **Colin** | The interpreter: a deadpan python who reads out exactly what the code prints, and faints on an exception. He has ears because Errol has never seen a snake | `WAixHs5LYSwPVDJxQgN7` |
| **Brother Errol** | The monk drawing all this. Narrates | `cwo4ramDmreHdb4b1Jxz` |
| **The Holy Snail** | Silent until chapter 5, then very polite | `UmQN7jS1Ee8B1czsUtQh` |
| **Gerald** | The villager in green. Doesn't speak | |

## The chapters

| | Folder | Teaches | Joke |
| --- | --- | --- | --- |
| I | `python-first-program` | variables, print, f-strings, lists, slices, if | Snails cross free |
| II | `python-loops-dictionaries` | for, range, dictionaries, counting | An army with one sword |
| III | `python-functions-comprehensions` | print and return, comprehensions, try | Hats |
| IV | `python-shared-lists` | aliasing, copies, default arguments | The bag is haunted |
| V | `python-generators-ledger` | yield, next, reading messy text | A knight never yields |
| VI | `python-before-rust` | measuring, `bytes.count`, blocks, Rust by ctypes | He's mostly rust already |

## Limits

- It's a parody of *Monty Python and the Holy Grail*, and says so in each description. None of its characters, places, lines, catchphrases or music, and nobody drawn or voiced like its cast: `verify.ts` refuses a list of them ([Parodies](../../../docs/decisions/parodies.md)). A dotty knight, a wizard and a quest are the setup; every joke is ours.
- Every snippet runs in the playground's Pyodide and Colin's scroll shows exactly what it prints. The times in chapter VI are from one real run ([its README](python-before-rust/README.md)); the 500 ms page is labelled as an example.
- No burned-in captions: the words go up as YouTube's caption track.

## How it's made

Nothing is painted or generated except the voices, the sound effects and the paper: the pictures are SVG, worked out from the time alone and stepped at 12 a second, like cut-out animation.

| File | What it holds |
| --- | --- |
| `tools/chapter1.ts` to `chapter6.ts` | **The scripts.** Each line, who says it, how, and the shot it's over. They write `video.json`, so edit these, not that |
| `tools/series.ts` | The cast's voices, how loud each effect is, and the words the scripts are written in (`say`, `scene`, `code`, `viz`) |
| `puppets.js`, `props.js` | The cast and their things, jointed like paper puppets |
| `viz.js` | The diagrams |
| `stage.js`, `stage.css` | Poses, cameras, the leaf of code, the page around it, thumbnails |
| `backs.js`, `art/` | The painted backgrounds: `bun tools/backs.ts` draws them again |
| `sfx/`, `tools/sound.ts` | The sound effects (ElevenLabs) |
| `verify.ts` | The truth check, run before every render |

To change a line, from the root (4 and its folder, say):

```bash
bun content/videos/python/tools/chapter4.ts
python3 content/videos/voice.py python-shared-lists --prune
bun content/videos/render.ts python-shared-lists --at 1
bun content/videos/python/tools/chapter4.ts
bun content/videos/render.ts python-shared-lists
```

The third measures the chapters and the fourth writes them down. If a chapter's time or name moves, its cue in `content/lessons/python.json` has to follow.

Times in a script can be words: `{ at: "sword" }` is when "sword" is said, so gestures keep their place when a line is voiced again. Listen for lines said twice: the voice model repeats very short ones, and a longer line cures it.

The fonts are Pirata One, IM Fell English and JetBrains Mono, under the Open Font License (`fonts/`).
