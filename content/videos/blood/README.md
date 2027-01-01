# Blood

Everything about the [Blood programming language](https://github.com/anomalyco/blood), which is all one parody: **[What We Do in the Heap](heap/README.md)**, five long videos and three Shorts ([content/shorts/blood/](../../shorts/blood/)), with the same cast. That README has the cast, the jokes, the limits and how both are made. This page has what holds for anything about Blood.

## The bar: a story, and people who move

(31 December 2026; Rob, on the very first Blood Shorts: "the characters just shaking is not the bar we want, also there's no story".) They were cut-outs that bobbed while they took turns explaining.

- **Somebody wants something, and the bug is why they can't have it.** The plot is the bug, so nobody has to stop and explain it. Write the story first, and if the lesson can be taken out of it, start again.
- **Everybody acts.** Poses, looks, lips that move to the voice, things that change hands. Nothing just bobs.

## What may be said about Blood

- **The small print**: say in every video that Blood is early pre-alpha, and never that it's simply "memory-safe". Its [security policy](https://github.com/anomalyco/blood/blob/dev/.github/SECURITY.md) says the ownership checker still accepts some unsafe programs. Don't repeat its speed claims; we haven't measured them.
- **Be fair to Rust, always.** It catches the same bugs, with more paperwork, and it's stable.

| File | What it is |
| --- | --- |
| `toolchain.json` | The Blood version everything is checked with, and its SHA-256 for each platform |
| `verify.ts` | Runs every program in every Blood Short through that compiler, rustc, or gcc, and the long videos' too. CI runs it in `check (lessons)`. Its first lines say how to move to a newer Blood |
| `sfx/` | Sound effects the series borrows |

## Before this: Buffer the Vampire Slayer

The pilot, on 31 December 2026, was three Shorts as a parody of *Buffy the Vampire Slayer*, animated by a video model for $5 to $11 each. Nobody had watched them when Rob asked for them to be made again in the long videos' style and delisted (1 January 2027). The old videos (`UKZk8PZJkPY`, `tPwoRiFGwpw`, `NmUVr5mg9bk`) are **unlisted, and have to stay that way**: the drip publisher makes private Shorts public. Their scripts, clips and voices are in the history before the pull request that replaced them.

Left from it here: `stage.js`, `stage.css`, `shots.ts`, `cast.json`, `tools/`, `music/` and all of `art/` except `art/flat/lineup.webp`, which nothing uses any more. (On the site, Kor has Blood's seat at the speed dating and the parlour is its painting, where Vlad and the graveyard were.)
