# The Golden Ruins

The Git videos, as awards night at a palace: a paper theatre with the cast of [Prince of Versions](../../../games/prince/AGENTS.md). Made in December 2026 after the languages tier list turned out to be the channel's most-watched video. The ask was that everything be funny and very engaging, like the [Python remake](../python/README.md), so it's built the same way: paper puppets, a gag in every shot, and nothing that isn't true.

**Status:** both are live on YouTube (31 December 2026): `git-disaster-tier-list` (5:38, [w_XS8DtHowo](https://www.youtube.com/watch?v=w_XS8DtHowo)) and its Short, [`prince-worst-git-command`](../../shorts/git/prince-worst-git-command/) (49 s, [LCWjDM99oZ4](https://www.youtube.com/shorts/LCWjDM99oZ4)).

**The premise.** Grand Vizier Rebasir hosts the Golden Ruins, for the Git command that's ruined the most days. He's also a nominee, and has already put up a shelf. Princess Shirin judges on one rule: **can you get it back?** The Prince has brought a week of work.

**How it ends.** The winner is Dot, a sweet old lady who runs `git add .`: "I just pick things up, dear." Every other disaster is Git forgetting something. A key that's been pushed is Git remembering.

**The running jokes.** Dot is the progress bar. She's walking along the front of the stage from the first second, putting whatever she finds in her handbag, and it gets fuller. The Vizier opens every envelope sure it's him. The nominees are all very good at their jobs.

## The cast

| Who | What they're for | Voice |
| --- | --- | --- |
| **Grand Vizier Rebasir** | Hosts. `git rebase` is his namesake, and he takes it badly | `callum` |
| **Princess Shirin** | Judges. Has run all of these, and says how to get your work back | `lily` |
| **The Prince** | It's his work | `harry` |
| **Mr. Dee** | `git branch -D`. An executioner with excellent manners, who gives receipts. His brother's the little d | `xru6qZB94sJdkyqP12qN` |
| **Hard** | `git reset --hard`. Says one thing | `KTAbPR4QFlhaTpde6md8` |
| **The elephant** | `git push --force`. Means no harm. Doesn't speak | |
| **Effie Dix** | `git clean -fdx`. Loves her work | `jUPSOpRcPt8GMPsWx5fy` |
| **Dot** | `git add .` | `kkPJzQOWz2Oz9cUaEaQd` |

The first three keep their voices from the Shorts (`scripts/check_games.ts` allows it for this series).

## The ranking

| Tier | Command | Can you get it back? |
| --- | --- | --- |
| S | `git add .` | A pushed key can't be taken back: cancel it, then make a new one |
| A | `git push --force` | Only from a copy that still has it. `--force-with-lease` refuses |
| A | `git clean -fdx` | No. Not even the reflog knows. `-n` first |
| B | `git reset --hard` | Commits yes (`git reflog`), uncommitted edits no |
| C | `git stash drop` | Yes, with the ID it prints, until Git tidies up |
| D | `git rebase` | Yes: `git reset --hard ORIG_HEAD` |
| F | `git branch -D` | Yes, with the ID it prints |

## Limits

- What's on the terminal is what Git printed. `tools/disasters.ts` does every disaster for real, in throwaway repositories with fixed dates so the IDs never change; `verify.ts` does them all again before a render and compares. A shot can leave lines of the output out, never change one.
- It's a parody of awards shows, with our own cast. The limits on the cast are [the game's](../../../games/prince/AGENTS.md), and `verify.ts` refuses the names in the games and film it spoofs.
- No burned-in captions: the words go up as YouTube's caption track.

## How it's made

The pictures are SVG, worked out from the time alone and stepped at 12 a second. Nothing is painted or generated except the voices, the sound effects and the music.

**The music is upbeat, always.** The first cut used the game's title tune, which is 82 BPM and mournful, and it sat on every joke. Now a swinging big band plays the show in, and a brass band takes over when Effie Dix arrives (`tools/music.ts`). `music:` on a shot starts a tune with it, and `hush: true` stops the music dead for it, which is what lands a punchline over a cheerful tune (`content/videos/bed.ts`): "D.", "It just says... Dot.", "Did you COMMIT the roof?". Use it a handful of times, no more.

| File | What it holds |
| --- | --- |
| `tools/ruins.ts` | **The script.** Each line, who says it, how, and the shot it's over. It writes `video.json`, so edit this, not that |
| `tools/short.ts` | The Short's script. It writes that Short's `short.json` |
| `tools/show.ts` | The cast's voices, how loud each effect is, and the words a script is written in (`say`, `scene`, `term`, `board`) |
| `tools/disasters.ts` | Every disaster, in real Git. Run it to see them all |
| `puppets.js`, `props.js` | The cast and their things, jointed like paper puppets |
| `stage.js`, `stage.css` | Poses, cameras, the terminal, the tier board, the front of the house, thumbnails |
| `backs.js`, `art/` | The backdrops: `bun content/videos/git/tools/backs.ts` paints them again |
| `music/`, `tools/music.ts` | The two tunes (Lyria), and their briefs |
| `sfx/`, `tools/sound.ts` | The sound effects (ElevenLabs); the rest are borrowed from Sir Render |

To change a line, from the root:

```bash
bun content/videos/git/tools/ruins.ts
python3 content/videos/voice.py git-disaster-tier-list --prune
python3 content/videos/listen.py git-disaster-tier-list
bun content/videos/render.ts git-disaster-tier-list --at 1
bun content/videos/git/tools/ruins.ts
bun content/videos/render.ts git-disaster-tier-list
```

The third hears whether each line came out as written (the voices repeat themselves, and Effie's surname came out as something rude, so she says "Effie! F, D, X!"). The fourth measures the chapters and the fifth writes them down. To change only the music, end with `--audio-only`. Times in a script can be words: `{ at: "chop" }` is when "chop" is said.

The fonts are Limelight and JetBrains Mono, under the Open Font License (`fonts/`).
