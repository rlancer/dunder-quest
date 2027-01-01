# What We Do in the Heap

Long-form videos, and three Shorts, on the [Blood programming language](https://github.com/anomalyco/blood), as a parody of *What We Do in the Shadows*: a documentary crew films a house of vampires, and the human who fixes their code. Paper puppets drawn in code, like [Sir Render](../../python/README.md) and [The Golden Ruins](../../git/README.md), in rooms painted to match.

**Status** (1 January 2027): Rob picked the series name; since it doesn't say Blood, each video's title does. All five episodes are live. Rob watched the first two before they went up, then asked for the rest to be finished and uploaded.

| | Folder | Length | YouTube |
| --- | --- | --- | --- |
| 1 | `blood-explained-by-vampires` | 5:12 | [UTogWrYVlUM](https://www.youtube.com/watch?v=UTogWrYVlUM) |
| 2 | `blood-needs-an-invitation` | 3:39 | [TBKrrGVLfQ4](https://www.youtube.com/watch?v=TBKrrGVLfQ4) |
| 3 | `blood-borrowing-the-axe` | 2:54 | [o1Dey1i2hJg](https://www.youtube.com/watch?v=o1Dey1i2hJg) |
| 4 | `blood-the-missing-spoon` | 2:53 | [jo3QSyRsGQ4](https://www.youtube.com/watch?v=jo3QSyRsGQ4) |
| 5 | `blood-dougs-day-off` | 2:52 | [UgJ8qO0aerA](https://www.youtube.com/watch?v=UgJ8qO0aerA) |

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

## Episode 3: For as long as you're looking at it

Helga says Kor can borrow the axe for as long as he's looking at it, so he refuses to blink, and she can't paint it. Look (nothing), change (`mut`), keep (`move`); lots can look or one can change, never both; a view lasts until it's last used. The bats "fix" it by cloning, which compiles and paints a copy. Warren reads the small print aloud, everybody's eyes close, and that's the last look.

## Episode 4: The case of the missing spoon

A whodunit, with Warren as the detective. Twelve spoons came to dinner and there are eleven, so nobody leaves: that's `linear`. The Baron's telling the truth, because he gives it back at the end. The soup was cold (gazpacho), and he left before the end, by the window. `defer` is how you say "I'm GOING to".

## Episode 5: Doug's day off

The finale. Four to a hearse, and the bats' own test passes, because they picked eight guests. Five turn up, and Warren is the remainder. So don't pick a number: say what has to be true and let Blood pick. It fails at 535 and shrinks to one guest. Kor fixes it himself, which is his tenth kingdom, and prints it, which he couldn't do in the first line of episode 1.

## The lessons

The twelve written lessons at `/learn/blood/` go with these episodes, each cued to its chapter, with the same cast and the same limits: [content/lessons/blood/README.md](../../../lessons/blood/README.md).

## The Shorts

(1 January 2027; Rob: "remake the three blood shorts in this style in a new session and delist the old ones".) In [content/shorts/blood/](../../../shorts/blood/), the same three lessons as the Buffer ones they replace, with new stories rather than the episodes' cut down.

- **`blood-what-is-blood`: who's in my coffin?** The sun's coming up and there's somebody in Kor's coffin. The Baron gave it back, which for once he did, and the computer gave it straight to Warren. That's really what happens: on Linux, `free(coffin)` and then a `malloc` the same size, and `puts(coffin)` prints `Warren`, every time, with no warning. In Blood the lid's locked. It ends with Warren complaining there's somebody in his coffin, which is where it starts.
- **`blood-needs-provide`: testing in production.** The door said it was night, so the Baron went out. "Six in the MORNING." The function says it `needs` the sky, so a test can `provide` a cardboard one. He's sunburnt, bright red and smoking: **never soot on his face**, which on a pale character looks like blackface. It ends with him going out again tomorrow, at six, which is where it starts.
- **`blood-vs-rust`: she left him for something stable.** Helga uses Rust. Kor uses Blood, and has changed, nearly every day. She wants to borrow the longer axe, with a form. Then the Baron tries to give it away, and for once Kor and Helga say the same thing.

They're the same puppets on an upright stage, `tall.js`, in rooms of their own (`art/tall-*.jpg`). The captions put the words that are shouted in bigger letters, not capitals, because this type's capitals are hard to read in a row.

## Limits

- The show can be named as what this spoofs. Its characters, makers, cast, places, catchphrases and theme tune aren't used: `verify.ts` refuses a list of them. The music is a band of our own, and never a song.
- **The small print, every time**: somebody says Blood is early pre-alpha and that its ownership checker has known gaps, and the description says so with the version. Don't call it simply "memory-safe", and don't repeat its speed claims: we haven't measured them.
- Everything on a screen came out of the real compiler (`tools/facts.ts`). A screen can show part of a line, never one that wasn't printed. What a freed letter prints is different every time, so that one's from a real run. `print`, `give` and `send` are small functions of ours, written in `facts.ts`.
- 0.0.29 and 0.0.30 came out while this was being made. Episode 1's Blood errors were the same in 0.0.29, but the pin stays at 0.0.28, which the Shorts show on screen.
- No burned-in captions on the long videos: the words go up as YouTube's caption track. The Shorts have them, because most people watch those with the sound off.

## How it's made

The people and things are SVG, worked out from the time alone and stepped at 12 a second. The rooms, voices, music and sound effects are generated.

| File | What it holds |
| --- | --- |
| `tools/episode1.ts` to `episode5.ts` | **The scripts.** Each line, who says it, how, and the shot it's over. They write `video.json`, so edit these, not that |
| `tools/show.ts` | The cast's voices, how loud each effect is, and the words a script is written in (`say`, `scene`, `alone`, `panel`) |
| `tools/facts.ts` | Every program, built and run for real. Run it to see what they print |
| `puppets.js`, `props.js` | The cast and their things |
| `stage.js`, `stage.css` | Poses, the camera on somebody's shoulder, the gilt frame of code, name tags, the night |
| `tall.js`, `tools/shorts.ts` | The Shorts: their stage, and their scripts, which write each `short.json`. `tools/both.py` voices the one line two people say at once |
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

The same for a Short: the commands are at the top of `tools/shorts.ts`.

The fourth measures the chapters and the fifth writes them down. `as` on a line says how to say that one; after changing only that, delete its clip, since clips are named for the words.

**What they cost to generate.** Episode 1: about 77 cents of Gemini credit. The voices were 17 cents (3,200 characters, retakes included; counted from the API's replies). The eight rooms (about 40 cents) and two tunes (about 20 cents) are at list price, and every later episode can use them. The ten sound effects came off the ElevenLabs plan, and `listen.py`'s checks aren't counted.

Episode 2: about 21 cents. 11 cents of voices (2,200 characters) and two new rooms (about 10 cents); four more sound effects off the ElevenLabs plan. Episodes 3, 4 and 5: about 50 cents together, 30 cents of voices (5,300 characters, retakes included) and four rooms (about 20 cents), with seven sound effects. So the whole series came to about $1.50.

The three Shorts: about 30 cents together. About 10 cents of voices (1,900 characters, retakes included; counted from the API's replies) and four upright rooms (about 20 cents, at list price). No new sounds or music.

The fonts are Grenze Gotisch and JetBrains Mono, under the Open Font License (`fonts/`).
