# Buffer the Vampire Slayer

The [Blood programming language](https://github.com/anomalyco/blood), as a parody of *Buffy the Vampire Slayer*: the monsters are memory bugs. It started on 31 December 2026 as a pilot of three Shorts ([content/shorts/blood/](../../shorts/blood/)). Rob asked whether to make a series on Blood; the answer was a small pilot first, because Blood is pre-alpha and breaks between releases, and a full course only if the Shorts do well and the language settles down. Shared things live here, where a course would go.

## The bar: a story, and people who move

(31 December 2026; Rob, on the first three: "the characters just shaking is not the bar we want, also there's no story".) They were cut-outs that bobbed while they took turns explaining. *What is Blood* was made again from nothing:

- **Somebody wants something, and the bug is why they can't have it.** Buffer wants her ex to stay buried, and he keeps coming back because she keeps calling his name after she's buried him. The plot is the use after free, so nobody has to stop and explain it. Write the story first, and if the lesson can be taken out of it, start again.
- **Everybody is animated.** Every shot is drawn, then brought to life with the line it says, so faces change and lips move. Nothing bobs.
- **Glossy teen drama, played straight.** Everyone is far too good-looking, wind-blown and tragic about a memory bug. They're all grown adults (Rob asked for the look the same day).
- **Buffer slays something in every Short** (Rob, the same day). No blood: they go up in dust.

The other two were made again the same way once Rob had seen it, and the cut-outs are gone. *needs and provide*: Vlad wants into Buffer's party, nobody gets in without an invitation, and he's so used to being let in that he can't tell the cardboard house from the real one. *Blood vs Rust*: Buffer needs the longer weapon now, and Ferrous needs a form filled in first.

## The jokes are true

- **The undead are freed memory** that code still reads. C compiles it.
- **A vampire can't come in unless you invite him**: a function can't touch your files unless its signature says `needs`.
- **`provide` is a fake one to practise on**: a test gets a file system in memory.
- **Two slayers, one monster**: Rust catches the same bugs, with more paperwork. Be fair to it, always.
- **The small print**: say in every Short, or its description, that Blood is early pre-alpha, and never that it's simply "memory-safe". Its [security policy](https://github.com/anomalyco/blood/blob/dev/.github/SECURITY.md) says the ownership checker still accepts some unsafe programs (that's Kevin). Don't repeat its speed claims; we haven't measured them.

## The cast

Each has a voice nobody else on the channel has. Their character sheets are in `art/cast/`, drawn from `cast.json`. How they may look: [Parodies](../../../docs/decisions/parodies.md).

| Who | What they are | Voice (ElevenLabs) |
| --- | --- | --- |
| Buffer | The slayer. Dry, quick, weak about one man | `o9B86nZP8mMLaT5FBEzP` |
| Vlad | Her ex, Count of Castle Heap. Smoulders. Won't stay buried | `4MQev7xxYPuQHlUvk604` |
| Ms. Files | The librarian, and the friend who tells you the truth | `OOk3INdXVLRmSaQoAX9D` |
| Kevin | Another ex. Finger guns | `rHWSYoq8UlV0YIBKMryp` |
| Ferrous | The Rust slayer, a Highlander. Stable since 2015, tender about paperwork | `TLS15X9bCEDl1vGoUK57` |

Our own names and lines: none of the show's characters, places or catchphrases, and nothing like its theme tune.

## Making one

1. Write `short.json`: the beats, each with the `shot` it plays over. `bun content/videos/blood/verify.ts` runs its programs.
2. Voice it (`content/shorts/voice.py`), and listen, because the lips are animated to these clips. Spell a word the way it sounds in `say` if it's misheard ("Berry" for Bury).
3. Write `film.json`: who's in each shot, the frame it opens on, and how it plays. Then `tools/film.ts <short> frames`, look at every one, and `tools/film.ts <short> shots`. The pictures come from Google's Gemini API, and the shots from OpenRouter. Eighteen shots at 1080p cost about $11 of OpenRouter credit, with the fight made on `bytedance/seedance-2.6`; the other two Shorts, at 768p, cost about $5 each, pictures and fights included. OpenRouter holds each job's highest price until it's done, so near the end of the credit it lets one or two through at a time.
4. Cut it in `short.json`: a `shot` can be a list of clips, each with its seconds, where to start in it, and how far to lift it clear of the code. Watch the last second of each: things grow and vanish there (a stake turned into a plank).
5. Render it as [the Shorts' process](../../shorts/README.md) says. `render.ts` doesn't close up the pauses in a beat with a `shot`, or the lips would drift.

| File | What it is |
| --- | --- |
| `toolchain.json` | The Blood version every Short is checked with, and its SHA-256 for each platform |
| `verify.ts` | Runs every program in every Blood Short through that compiler, rustc, or the C compiler. CI runs it in `check (lessons)`. Its first lines say how to move to a newer Blood |
| `shots.ts` | Cuts a Short's `clips/` into frames for the page |
| `stage.js`, `stage.css` | Draw a Short from its `short.json` |
| `cast.json` | What everybody looks like, and the places |
| `tools/film.ts` | The character sheets, the places, the frames and the shots |
| `tools/sound.ts` | The tune and the effects. `music/slayer.ogg` is 75 seconds of the raw take from 0.31 s |

## Next: a long-form series

(1 January 2027, Rob's request.) Long-form episodes as a parody of *What We Do in the Shadows*, in place of *Buffy*: a documentary crew follows a flat of vampires around at night. Paper puppets drawn in code, like [Sir Render](../python/README.md) and [The Golden Ruins](../git/README.md), with a few animated moments at most. The Shorts here get remade in the new style afterwards.

The line-up is `art/flat/lineup.webp`, a picture to draw the puppets from. Each is a caricature of one of the show's types, close enough to know at a glance who's being spoofed, with a name and lines of our own ([Parodies](../../../docs/decisions/parodies.md#a-parodys-cast-can-look-the-part)). Left to right:

| Who | The joke |
| --- | --- |
| **Kor the Dumped** | An ancient warlord who conquered nine kingdoms and can't work the printer. Core dumped |
| **Countess Malloca** | Takes whatever she wants. `malloc` |
| **Baron Freeman** | Her husband, who's supposed to give it back and never has. `free` |
| **Warren Inge** | Drains people by reading them their warnings |
| **Doug Bugg** | The human. Debug. The agents do the night shift; somebody has to be awake in daylight to check their work |
