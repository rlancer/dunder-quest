# Peep Scope

The video course for [JavaScript](../../lessons/javascript.json), five episodes. Rob, 25 December 2026: JavaScript's theme is Flatmates.js, which is *Peep Show*, so the course is too; make many more references to the show, because people couldn't tell from looking; and give it a name that says so ("Peep Scope", he picked it: scope is a JavaScript idea as well).

**Status:** episode 1 is made and waiting for Rob's go-ahead to publish. Episodes 2 to 5 are planned below. The site shows nothing until an episode is public; then add `javascript` to `COURSE_TOPICS`, make its portrait somebody from here (`site/static/img/dates/javascript.png`, then `bun scripts/og_topics.ts javascript`), and check the profile in `site/pages/dates.ts` still fits.

**The premise.** Clive and Jazz share a very small flat in Croydon. Clive writes programs to run the household. JavaScript, like Jazz, is relaxed about it. We look out of their eyes and hear what they think, which is the point: what a value looks like and what it really is aren't the same either.

| Who | Type | Voice (the one from the Shorts) |
| --- | --- | --- |
| **Clive** | Uptight office worker, tall and thin, big ears, blue jumper, red tie. Knows the language. Worries in full sentences. | `daniel` |
| **Jazz** | Would-be rock star, broad and shaggy, headband, red hoodie. Asks what everyone's thinking. Never worries. | `callum` |

## What makes it Peep Show

- **Point of view.** The `pov` shot looks out of one of them at the other, who stares into the lens from slightly too close. Eyelids open on the cut, the view sways, and the looker's own hands come up from below. Whose head it is shows in a strip: blue for Clive, red for Jazz.
- **Inner thoughts.** `think()` lines are heard and never said: no mouth moves, and `render.ts` gives them the sound of being inside a head. Clive's are petty and precise, Jazz's are sunny and beside the point. The joke is the gap between what's thought and what's said next.
- **The show is named** on the title card, the thumbnail and in the description, always as "a parody of Peep Show".
- **Limits** ([Parodies](../../../docs/decisions/parodies.md)): our own characters and lines. None of the show's characters', actors' or places' names beyond Croydon, no catchphrases, nobody drawn or voiced to resemble an actor, none of its music or titles. `verify.ts` refuses the names.
- Videos send people to `dunderquest.com/learn/javascript`, never to the game.

## The five episodes

| Ep | Story | Lessons |
| --- | --- | --- |
| 1 · The Rent Book | Jazz has paid nothing. Clive's new program says he's paid in full. | 1–4: variables, `===`, falsy values, functions |
| 2 · The Fridge | Two shelves and a list of everything on them. Somebody's been reorganising. | 5–6: objects, arrays, `map`, `filter`, sorting |
| 3 · The Spare Key | Clive gives Jazz a copy of the rota. It isn't a copy. | 7–8: references, spread, closures, `this` |
| 4 · In a Minute | Jazz promises to do the washing-up. Clive awaits. | 9–10: the event loop, promises, `async` and `await` |
| 5 · The Inspection | The landlord wants a form filled in, and the server isn't answering. | 11–12: `fetch`, errors, a form in the page |

## Making an episode

`tools/pixel.py` (art prompts), `tools/snap.py` (the pixel grid and cutting the sprites; needs scipy), `tools/act.py` (mouths, blinks and breathing), `tools/sound.py` (the theme and sound effects), `tools/series.py` (the shots and the cast) and `tools/episode1.py` (a script; copy it for the next). `tools/times.py` copies the chapter times `render.ts` measured into `video.json`; run the episode's script again after it. The episodes share `stage.js`, `stage.css` and `verify.ts`. Every snippet on screen is an exact run of a lesson card. The rest is in the [playbook](../../../docs/playbooks/topic-lessons.md).

Listen for what a line sounds like without its punctuation: "No let the second time" was heard as "No, let the second time". Running the clips back through speech-to-text and comparing them with the script finds these.
