# Peep Scope

The video course for [JavaScript](../../lessons/javascript.json), five episodes. Rob, 25 December 2026: JavaScript's theme is Flatmates.js, which is *Peep Show*, so the course is too; make many more references to the show, because people couldn't tell from looking; and give it a name that says so ("Peep Scope", he picked it: scope is a JavaScript idea as well).

**Status:** the series is complete: all five episodes are live on YouTube since 25 December 2026 (`boH6UXekkmg`, `uNz1XNghYXo`, `_UCdQg_dJ0g`, `6PBVXlH4IzA`, `TLVwCILDnaQ`), and every lesson is cued to its chapter. Jazz is JavaScript's portrait on the site.

**The premise.** Clive and Jazz share a very small flat in Croydon. Clive writes programs to run the household. JavaScript, like Jazz, is relaxed about it. We look out of their eyes and hear what they think, which is the point: what a value looks like and what it really is aren't the same either.

| Who | Type | Voice (the one from the Shorts) |
| --- | --- | --- |
| **Clive** | Uptight office worker, tall and thin, big ears, blue jumper, red tie. Knows the language. Worries in full sentences. | `daniel` |
| **Jazz** | Would-be rock star, broad and shaggy, headband, red hoodie. Asks what everyone's thinking. Never worries. | `callum` |

## What makes it Peep Show

- **Point of view.** The `pov` shot looks out of one of them at the other, who stares into the lens from slightly too close. Eyelids open on the cut, the view sways, and the looker's own hands come up from below. Whose head it is shows in a strip: blue for Clive, red for Jazz.
- **Inner thoughts.** `think()` lines are heard and never said: no mouth moves, and `render.ts` gives them the sound of being inside a head. Clive's are petty and precise, Jazz's are sunny and beside the point. The joke is the gap between what's thought and what's said next.
- **A shot from inside something** (`pov(..., label="Inside the fridge")`): whoever opens it looks straight in at us. Episode 2 opens and turns on it.
- **The show is named** on the title card, the thumbnail and in the description, always as "a parody of Peep Show".
- **Limits** ([Parodies](../../../docs/decisions/parodies.md)): our own characters and lines. None of the show's characters', actors' or places' names beyond Croydon, no catchphrases, nobody drawn or voiced to resemble an actor, none of its music or titles. `verify.ts` refuses the names.
- Videos send people to `dunderquest.com/learn/javascript`, never to the game.

## The five episodes

| Ep | Story | Lessons |
| --- | --- | --- |
| 1 · The Rent Book | Jazz has paid nothing. Clive's new program says he's paid in full. | 1–4: variables, `===`, falsy values, functions |
| 2 · The Fridge | Eight slices of cheese, one left. Clive puts the fridge on the computer to find out who did it. He did it. | 5–6: objects, arrays, `map`, `filter`, sorting |
| 3 · The Spare Key | Clive gives Jazz a copy of the rota. It isn't a copy. The spare key has been counting, and Jazz is in Clive's jumper. | 7–8: references, spread, closures, `this` |
| 4 · In a Minute | Jazz promises to do the washing-up. Clive awaits, on a chair, with cobwebs. It resolves as paper plates. | 9–10: the event loop, promises, `async` and `await` |
| 5 · The Inspection | The landlady wants the rent on a website, and Clive's own line is still undefined, as it was in episode 1. Jazz pays it, by selling Clive's jumpers. | 11–12: `fetch`, errors, a form in the page |

## Making an episode

`tools/pixel.py` (art prompts), `tools/snap.py` (the pixel grid and cutting the sprites; needs scipy), `tools/act.py` (mouths, blinks and breathing), `tools/sound.py` (the theme and sound effects), `tools/series.py` (the shots and the cast) and `tools/episode5.py` (a script; copy the latest for the next). `tools/times.py` copies the chapter times `render.ts` measured into `video.json`; run the episode's script again after it. The episodes share `stage.js`, `stage.css` and `verify.ts`. Every snippet on screen is an exact run of a lesson card, so write the lesson's cards around the episode's story, with lines of 62 characters at most: longer ones wrap on screen. The rest is in the [playbook](../../../docs/playbooks/topic-lessons.md).

Listen for what a line sounds like without its punctuation: "No let the second time" was heard as "No, let the second time". Running the clips back through speech-to-text and comparing them with the script finds these.
