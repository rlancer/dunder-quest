# Buffer the Vampire Slayer

The [Blood programming language](https://github.com/anomalyco/blood), as a parody of *Buffy the Vampire Slayer*: the monsters are memory bugs. It started on 31 December 2026 as a pilot of three Shorts ([content/shorts/blood/](../../shorts/blood/)). Rob asked whether to make a series on Blood; the answer was a small pilot first, because Blood is pre-alpha and breaks between releases, and a full course only if the Shorts do well and the language settles down. Shared things live here, where a course would go.

## The joke is the lesson

- **The undead are freed memory** that code still reads. Count Dangle is a dangling pointer.
- **A vampire can't come in unless you invite him**: a function can't touch your files unless its signature says `needs`.
- **`provide` is a fake one to practise on**: a test gets a file system in memory.
- **Two slayers, one monster**: Rust catches the same bugs, with more paperwork. Be fair to it, always. The comparison Short shows both refusing the same mistake.
- **The prophecy's small print**: say in every Short, or its description, that Blood is early pre-alpha, and never that it's simply "memory-safe". Its [security policy](https://github.com/anomalyco/blood/blob/dev/.github/SECURITY.md) says the ownership checker still accepts some unsafe programs. Don't repeat its speed claims; we haven't measured them.

## The cast

Each has a voice nobody else on the channel has. How they look: [Parodies](../../../docs/decisions/parodies.md).

| Who | What they are | Voice (ElevenLabs) |
| --- | --- | --- |
| Buffer | The slayer. Dry, quick, unimpressed | `o9B86nZP8mMLaT5FBEzP` |
| Ms. Files | The librarian who's read the documentation, small print included | `OOk3INdXVLRmSaQoAX9D` |
| Count Dangle | A vain, harmless vampire who only wants to be let in | `Tj9l48J9AJbry5yCP5eW` |
| Ferrous | The Rust slayer, a dwarf who loves a form | `TLS15X9bCEDl1vGoUK57` |

Our own names and lines: none of the show's characters, places or catchphrases, and nothing like its theme tune.

## The files

| File | What it is |
| --- | --- |
| `toolchain.json` | The Blood version every Short is checked with, and its SHA-256 for each platform |
| `verify.ts` | Runs every program in every Blood Short through that compiler, and rustc. CI runs it in `check (lessons)`. Its first lines say how to move to a newer Blood |
| `stage.js`, `stage.css` | Draw a Short from its `short.json`: the titles, sets, actors, code and stamps are all in there |
| `tools/art.ts`, then `tools/cut.py` | The cast and the sets, into `art/` |
| `tools/sound.ts` | The tune and the effects. `music/slayer.ogg` is 75 seconds of the raw take from 0.31 s |

A new one: copy a folder in `content/shorts/blood/`, change its `short.json`, then follow [the Shorts' process](../../shorts/README.md).
