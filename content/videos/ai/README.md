# Token's Eleven

The video course for [AI engineering](../../lessons/ai.json), five episodes and a bonus. Rob picked it from three pitches on 21 December 2026 (the others were *Mementoken*, an amnesia thriller, and *I Dream of JSON*, a genie sitcom).

**Status:** episode 1 is live on YouTube (`RDx-Nm3ra1A`, 21 December 2026) and cued on lessons 1 to 4. Its script and shots are in [tools/episode1.py](tools/episode1.py). Episode 2 is live too (`cMZcgByv2sA`, 22 December 2026) and cued on lessons 5 and 6; its script and shots are in [tools/episode2.py](tools/episode2.py). Episodes 3 (`ai-embeddings-rag`, `HCLbaqTHY_I`), 4 (`ai-skills-caching`, `e5vWQz9HLrM`) and 5 (`ai-evals-safety`, `LO60zKEYLZA`) went live the same day, cued on lessons 7 to 12. The five-episode story is complete; a bonus episode follows it (below).

**The premise.** A slick casino heist, except the mastermind can't leave the van. Max is a model: he plans everything, touches nothing, and forgets the whole job between radio calls. The crew are the code around him. They want back the brass bell from their own bicycle shop, which the Casino Grande in Lisbon won't return. Nobody gets hurt, and nothing is taken that isn't theirs.

**The running joke.** There are three of them. The eleven is the budget, in dollars.

![Max, Fingers and Penny in the van](van-still.png)

## The crew

| Who | Stands for | Type | Voice (Voice Library) |
| --- | --- | --- | --- |
| **Max Tokens** | the model | Suave, silver-haired smooth talker in a sharp midnight-blue velvet suit. Certain of everything, remembers nothing. Stops dead when he hits his cap. | `ktrGUw7rURIQyMrQZqCu`: velvety, measured, British |
| **Fingers** | your code | Quick, practical safecracker in a tangerine jumpsuit. Does all the actual work. | `a1OczCXSqtrzJryFHE6V`: quick, dry, American |
| **Penny Ledger** | usage and cost | Tiny, deadpan accountant with an adding machine. Counts every token out loud. | `jVMsZEw3hfmEAe9OUUtS`: crisp, elderly, deadpan |
| **Senhor Duarte** (from episode 2) | a tool with a strict form | The casino restaurant's maître d': very tall, burgundy tailcoat, unimpressed. Takes a date, a time and a number, and nothing else. | `uKrIE6rRnTbWQegQc2T4`: deep, dignified, Portuguese |
| **Dona Graça** (episode 3) | the embedding model | Keeper of the city's blueprints: tiny, huge glasses, blueprints in her hair. Files by meaning and only ever whispers (`[whispering]` in a line's `say`). | `cyD08lEy76q03ER1jZ7y`: a clear stage whisper, Portuguese-speaking |

## The bonus episode

Episode 6, **One More Job** (`ai-skills-mcp-plugins`, 25 December 2026; Rob asked for a skills vs MCP vs plugins video), goes with lesson 13. It went live on YouTube the same day (`mQAXA_F-C8E`) and is cued on that lesson.

- **The story:** a casino in Porto has Senhor Duarte's cousin's bell, and the crew there needs everything this one knows. The props are the lesson: a skill is the folder, MCP is the telephone, and a plugin is the suitcase both travel in. Duarte answers the phone as the server: "I look things up. I do not know your rules."
- **What it's careful about:** they aren't rivals, so nobody wins. Plugins aren't only Claude Code's: Agent Plugins 1.0.0 (agent-plugins.org, August 2026) is an open format, and Claude Code documents its own manifest. That can change, so check it before reusing the line. `content/lessons/verify-plugins.ts` builds the lesson's plugin from its cards, installs it in Claude Code and checks it against the open format's schemas.
- **"About fifty tokens"** is the skill's name and description counted by the Claude models (49, December 2026), not `claude plugin details`, whose estimate changes with the network (34 online, 54 offline).
- **New poses:** `fingers_both`, `fingers_suitcase`, `fingers_open`, `duarte_phone`, `duarte_lookup`. A `thumb_cast` entry can take a scale as its third value.

## Limits

- It's a parody of *Ocean's Eleven*, says so in the description, and leans on the genre's familiar setups ([Parodies](../../../docs/decisions/parodies.md)): Max is a suave, silver-haired smooth talker in a sharp suit (Rob, 21 December 2026, asked to loosen the first draft's limits, which had him bald with a ginger moustache). He's still an original character: nobody is drawn or voiced to resemble an actor, and none of the film's characters', actors' or casino's names, lines or music appear, and `verify.ts` refuses the names. Set in Lisbon.
- Keep it apart from Just One More JOIN (no police, no detective) and Hosting Nightmares (nobody shouts; Penny is a person, not a meter).
- The tricks are never real: no lock-picking, no hacking, no security bypass shown as a how-to.
- Every snippet on screen is an exact run of a card in `content/lessons/ai.json`. Prices spoken aloud say their month. The $11 budget is the crew's own, not a price.
- The look: 16-bit pixel art like the rest of the site, in midnight blue, tangerine and casino gold.

## The five jobs

| Ep | Story | Lessons |
| --- | --- | --- |
| 1 · The Man in the Van | Max has a plan and no legs. Fingers makes the first call. | 1–4: API calls, tokens, JSON Schema, tool use |
| 2 · The Walkthrough | One errand becomes a loop, and somebody has to say stop. | 5–6: agent loop, structured outputs |
| 3 · The Blueprint Room | Ten thousand blueprints, and only a few fit through the van window. | 7–8: embeddings, RAG |
| 4 · The Playbook | Folders of know-how, and the same briefing every call. | 9–10: Agent Skills, prompt caching |
| 5 · The Inside Note | Rehearsals in a mock vault, then a forged note on the real night. | 11–12: evals, prompt injection, approvals |

**How it ends.** The bell leaves the dining room on the dessert trolley, by the kitchen door (episode 3). Fingers gets in as a waiter (4). Senhor Duarte forged the note and takes the bell back on a receipt, on day 29 of the shop's own 30-day returns policy, the one on lesson 8's citation card (5). The job cost $10.94, under the eleven.

## Making an episode

`tools/pixel.py` (art prompts), `tools/snap.py` (the pixel grid and sprite cutting), `tools/sound.py` (the theme and sound effects) and `tools/episode5.py` (an episode's script, shots and YouTube form; from episode 3 they share `tools/series.py`, so copy the latest for the next one). `tools/times.py` copies the chapter times `render.ts` measured into `video.json`. Then follow the [playbook](../../../docs/playbooks/topic-lessons.md) from its verify step. The episodes share `stage.js`, `stage.css` and `verify.ts`, which grew out of Hosting Nightmares'. New here: the split-screen `panels` shot, and `freeze`, which drains Max of colour when he hits `max_tokens`. No burned-in captions; the CC track carries them.

New in episode 2, for any scene: `turns` (a turn counter that goes orange at `cap`), `lookAt` (zoom on a spot in the background, given its x) and `speed` on a walking cue. A walk to the left faces left.

A cue can name a word instead of a time: `to(("tart", "fingers_shrug"))` shrugs as "tart" is said, and `then("rule", split(...))` cuts on a word. `render.ts` works out the seconds, so gestures keep their place when a line is voiced again.

New poses are drawn from the committed sprites: `pixel.py` puts the sheets in its `SPRITES` list back together as the reference picture, since the raw sheets are git-ignored. A pose that comes back with other proportions is better built from one we have, as the pigeon was (`snap.py`). Something on top of a character's head needs a wide shot, as a close-up puts it behind the top bar.

Max only ever appears inside the van. Outside it, he's a voice on Fingers' radio.

### How the cast move

No bouncing: Rob found it weird (21 December 2026). Nobody's whole picture moves unless they walk. `tools/act.py` cuts each pose into layers (`art/act/`: bodies, heads with three mouths and shut eyes, Penny's paper tape) and writes `rig.json`; run it after `tools/snap.py` whenever a pose changes. `act()` in `stage.js` puts them together: the mouth follows how loud the voice is (`"lipsync": true` makes `render.ts` measure it), heads nod and tilt, everyone blinks, Fingers breathes and Penny types. `cues` on a character in `episode1.py` time the gestures to the words: a pose, a walk to a new `x`, or Max's finger wag. `to((1.2, "fingers_shrug"), …)` is the short way to write a run of poses, and split cards and panels take cues too. A gesture under a title slam can't be seen, so shorten the slam (`slam=1.5`) or start the gesture after it. To try a change on a few seconds, `bun content/videos/render.ts ai-first-tool-call --clip 76 96.6` writes `out/clip.mp4`, with the sound of the last full render.

The art is drawn at two pixels for every art pixel the stage counts in, and a zoom is exactly 1.5, so a pixel is 2 screen pixels in a wide shot and 3 in a close-up. It was twice as coarse at first, and close-ups went blocky (Rob, 21 December 2026).
