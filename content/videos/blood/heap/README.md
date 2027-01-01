# What We Do in the Heap

Long-form videos on the [Blood programming language](https://github.com/anomalyco/blood), as a parody of *What We Do in the Shadows*: a documentary crew films a house of vampires, and the human who fixes their code. Paper puppets drawn in code, like [Sir Render](../../python/README.md) and [The Golden Ruins](../../git/README.md), in rooms painted to match.

**Status** (1 January 2027): Rob picked the series name; since it doesn't say Blood, each video's title does. Rob sees each episode before it's uploaded.

| | Folder | Length | YouTube |
| --- | --- | --- | --- |
| 1 | `blood-explained-by-vampires` | 5:12 | [UTogWrYVlUM](https://www.youtube.com/watch?v=UTogWrYVlUM) |
| 2 | `blood-needs-an-invitation` | 3:39 | [TBKrrGVLfQ4](https://www.youtube.com/watch?v=TBKrrGVLfQ4) |

## The cast

Drawn from `../art/flat/lineup.webp`. Each is a caricature of one of the show's types, close enough to know at a glance who's being spoofed, with names and lines of our own ([Parodies](../../../../docs/decisions/parodies.md#a-parodys-cast-can-look-the-part)).

| Who | The joke | Voice (Google) |
| --- | --- | --- |
| **Kor the Dumped** | Conquered nine kingdoms. Cannot print. Takes "core dumped" personally | `Algenib` |
| **Countess Malloca** | `malloc`. Takes whatever she wants | `Gacrux` |
| **Baron Freeman** | `free`. Is GOING to give it back | `Algieba` |
| **Warren Inge** | Warning. So dull that the sound man falls asleep, and always right | `Schedar` |
| **Doug Bugg** | Debug. The human | `Achird` |
| **Helga** | Left Kor four hundred years ago and is doing very well. Makes pots | `Sulafat` |
| **The bats** | The coding agents. Headsets, tiny laptops, hang from the ceiling typing all night. Don't speak | |

How each one talks is beside the voice in `tools/show.ts`.

**What runs through it.** Interviews to the camera, with name tags that keep changing their minds. The microphone that sinks into the picture when Warren talks. "I'm GOING to." The night along the bottom is the progress bar: the moon crosses the rooftops, a window lights at each chapter, and when it ends the sun's up and everyone but Doug has to run.

**The joke about agents**: they do the night shift, but somebody has to be awake in daylight to check their work. An agent checking its own work is a vampire checking his own hair. Don't say Blood is "built for agents": its makers call it a general-purpose language "for building anything". What's true is that its README has a prompt to paste into a coding agent, and that it comes with a skill for agents to read.

## Episode 1: Blood, explained by vampires

Kor wants to post one letter before sunrise, asking Helga for his axe back. In C, the Baron helpfully frees it before it's printed, then fixes that by freeing it again. In Blood, neither will compile. Warren had a warning each time and nobody let him read it, including the one about the axe, which has been on the parlour wall behind them all along. Use after free, `-Wall`, double free, one owner, `move`, `clone`, `blood lint`.

## Episode 2: Nobody gets in without an invitation

Kor goes to say sorry to Helga, and a vampire can't come in uninvited. `needs` is the invitation: a function that opens a file has to say so, so you can see what a bat's code touches before reading it. `provide` is the cardboard house he practises on, with the Baron in a mop as Helga. The Countess turns up with a net, and what she needs has to be on Kor's list too. Warren needs nothing, so he's a pure function, and can't be kept out. The axe has Helga's name on it: Warren had a note. Kor was only ever borrowing it, which is the way in to episode 3.

`"wall": "hooks"` in an episode takes the axe down from the parlour wall.

## What could come next (suggestions; nothing's agreed)

Each was tried in 0.0.28, or was already in a Short:

- **Borrowing** (episode 2 ends by promising it): views and `mut`. Kor owes Helga four hundred years of axe; `live_view` is the error for burying something that's still lent out.
- **Giving it back**: `linear` values, which Blood refuses to let you forget (`linear_not_consumed`). The Baron's worst day.
- **Daylight**: tests, and checking what the bats wrote.

## Limits

- The show can be named as what this spoofs. Its characters, makers, cast, places, catchphrases and theme tune aren't used: `verify.ts` refuses a list of them. The music is a band of our own, and never a song.
- **The small print, every time**: somebody says Blood is early pre-alpha and that its ownership checker has known gaps, and the description says so with the version. Don't call it simply "memory-safe", and don't repeat its speed claims: we haven't measured them.
- Everything on a screen came out of the real compiler (`tools/facts.ts`). A screen can show part of a line, never one that wasn't printed. What a freed letter prints is different every time, so that one's from a real run. `print`, `give` and `send` are small functions of ours, written in `facts.ts`.
- 0.0.29 came out while this was being made. Episode 1's Blood errors were the same in both, but the pin stays at 0.0.28, which the Shorts show on screen.
- No burned-in captions: the words go up as YouTube's caption track.

## How it's made

The people and things are SVG, worked out from the time alone and stepped at 12 a second. The rooms, voices, music and sound effects are generated.

| File | What it holds |
| --- | --- |
| `tools/episode1.ts`, `episode2.ts` | **The scripts.** Each line, who says it, how, and the shot it's over. They write `video.json`, so edit these, not that |
| `tools/show.ts` | The cast's voices, how loud each effect is, and the words a script is written in (`say`, `scene`, `alone`, `panel`) |
| `tools/facts.ts` | Every program, built and run for real. Run it to see what they print |
| `puppets.js`, `props.js` | The cast and their things |
| `stage.js`, `stage.css` | Poses, the camera on somebody's shoulder, the gilt frame of code, name tags, the night |
| `art/`, `tools/backs.py` | The rooms (Gemini, from the line-up picture). `grain.jpg` is the paper grain laid over everything |
| `music/`, `tools/music.ts` | A polka, and a faster one for the end (Lyria) |
| `sfx/`, `tools/sound.ts` | Our sound effects (ElevenLabs); the rest are borrowed from other series |
| `verify.ts` | The truth check, run before every render. CI runs `facts.ts` through `../verify.ts` |

To change a line, from the root (episode 1, say):

```bash
bun content/videos/blood/heap/tools/episode1.ts
python3 content/videos/voice.py blood-explained-by-vampires --prune
python3 content/videos/listen.py blood-explained-by-vampires
bun content/videos/render.ts blood-explained-by-vampires --at 1
bun content/videos/blood/heap/tools/episode1.ts
bun content/videos/render.ts blood-explained-by-vampires
```

The fourth measures the chapters and the fifth writes them down. `as` on a line says how to say that one; after changing only that, delete its clip, since clips are named for the words.

**What episode 1 cost to generate:** about 77 cents of Gemini credit. The voices were 17 cents (3,200 characters, retakes included; counted from the API's replies). The eight rooms (about 40 cents) and two tunes (about 20 cents) are at list price, and every later episode can use them. The ten sound effects came off the ElevenLabs plan, and `listen.py`'s checks aren't counted.

**Episode 2:** about 21 cents. 11 cents of voices (2,200 characters) and two new rooms (about 10 cents); four more sound effects off the ElevenLabs plan.

The fonts are Grenze Gotisch and JetBrains Mono, under the Open Font License (`fonts/`).
