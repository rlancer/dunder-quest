# Prince of Versions: design

A cinematic pixel-art platformer that teaches **Git**. It's a spoof of a certain late-80s palace-run platformer and its time-rewinding sequel: a nimble prince, deadly palace rooms, a scheming vizier, a countdown, and a dagger that turns back the sands. Here the dagger is version control. Homage names only, original rooms, sprites and music, and the original series is never named in anything players see (see `AGENTS.md`).

## The one idea

**The Dagger of HEAD only takes you back to a moment you sealed.** A seal is a commit. Everything in a room that can change (torches, gates, bridges, spikes, the door) is a one-line file in a real Git repo, and the room is drawn from the working tree. Pull a lever and `gate` changes from `shut` to `open`, unstaged, until you commit it. Fall on the spikes and time stops: the only way on is the dagger, and the only places it can take you are commits.

So knowing *when* to commit is the first skill, and every later Git command is a new power of the dagger.

Three rules hold in every room, and each is real Git:

1. **Commits are the only save points.** `git reset --hard` puts the files back as they were in a commit, and the dagger puts the Prince back where he stood when he made it. Anything not committed is lost.
2. **The exit door only opens for history on `main`, committed.** The palace honours the main line and nothing else, so a level is cleared on `main` with a clean working tree (`git status` says nothing to commit).
3. **The Prince never types.** The dagger's console builds every command from buttons (phone first), but it always shows the exact command it runs (`git reset --hard 3f2a1c9`) and Git's real output. Commit messages are written from the change (`Light the first torch`).

The commit ids on screen are real. The game's Git model (`git/repo.gd`) hashes blobs, trees and commits the way Git does, with a fixed author date, so `tests/verify_git.ts` can replay every level's commands against the real `git` and demand the same ids, the same files, the same conflicts and the same output lines.

## The cast

| Name | Who | Git |
|---|---|---|
| The Prince | the hero: a nimble young man in a white tunic and red sash | you |
| Grand Vizier Rebasir | the villain, in black and purple, who rewrites history | commits sabotage into your log; later rebases and force-pushes |
| Princess Shirin | locked in the tower, she keeps the palace ledger | her commits are already in `main` (later: she's `origin`) |
| The Sultan of Main | offstage; his main line is the only history the palace honours | `main` |
| The palace guard | a hook, not a man | a real `pre-commit` hook that refuses commits straight to `main` |

The dagger is the **Dagger of HEAD**; its sand is the **Sands of HEAD**. The sand trail along the top of the screen is the commit graph, always visible: one grain per commit, branch names as banners, `HEAD` as the glint of the dagger.

## The prologue

A first run (Start with no save, or New game) opens with a short prologue, `ui/intro.gd`, before room 1; the title's Story button replays it. It tells the story and answers "what is Git?" for someone who has never used it. Nine beats, each a line of story with the Git word for it underneath:

1. The palace of the Sultan of Main, where nothing is forgotten.
2. Princess Shirin keeps the ledger and seals three moments (a commit is a snapshot of every file).
3. The sand keeps what changed, who changed it and the way back; people who write code call that ledger Git.
4. Grand Vizier Rebasir hates a history anyone can read.
5. He sends the Princess to the tower and commits two changes of his own (the log shows who).
6. Through the bars she hands the Prince the Dagger of HEAD (HEAD is the commit you are on).
7. It only goes back to a sealed moment (uncommitted work is gone).
8. The first room's lesson played once: light a torch, seal it, light another, fall on the spikes, reset, and only the sealed torch still burns.
9. The Vizier turns his hourglass.

The ledger on screen is a real `GitRepo`, so its ids and output lines are Git's own. The right arrow (or any key, or a tap) turns the page, the left arrow (or a tap on the left quarter of the screen) goes back a beat to watch it again, with both ledgers rebuilt as they stood then, Skip or Esc goes straight to the room, and left alone it plays itself. Keep the lines short: one or two sentences a beat. The bot turns every page, goes back to the start and forward again, and checks both ledgers come out the same; the trailer's run skips it.

It is read aloud, for players who'd rather listen than read: a narrator tells the story and reads each beat's Git word after it, and the Princess and the Vizier speak their own lines. The text types in step with the voice, and a beat holds until its words are said. The clips are ElevenLabs voices (George narrates, Lily is the Princess, Callum the Vizier) made by `tools/voice.py` through OpenRouter, with the same key as the art and music. It asks the game for its lines (`Intro.lines()`, via `tools/intro_lines.tscn`) and names each clip for its words, so after editing a line just run it again (`--prune` drops the old clip); the bot fails if a line has no clip. In play, a line with no clip is simply not read aloud. Under it plays `music_intro` (a quiet storybook cue, in `tools/music.py`, ducked a little under the voice), the boss theme for the Vizier's two beats, then `music_intro` again.

## Curriculum

The order follows what a newcomer needs, and what someone building with an AI needs first: save your work, undo what broke, try things safely, combine them.

| # | Git | What the player must understand |
|---|---|---|
| 1 | `git commit -am`, `git status`, `git reset --hard HEAD` | A commit is a snapshot of every file. Uncommitted changes are gone after a hard reset. |
| 2 | `git log`, `git reset --hard <commit>` | You can go back further than the last commit, and everything after it leaves the branch. |
| 3 | `git revert`, `ORIG_HEAD` | Undo one commit with a new commit, keeping the ones after it. A reset would throw away good work. |
| 4 | `git switch -c`, `git switch`, fast-forward `git merge`, protected `main` | Branches are parallel timelines. Switching swaps the files. Uncommitted changes follow you unless they'd be overwritten. Merging a branch that's ahead just moves `main` forward. |
| 5 | three-way `git merge`, conflicts, `git add`, `git merge --abort` | Git merges what it can on its own; when two timelines changed the same line, you decide, then commit the merge. Which side is "yours" depends on where you merge from. |
| 6 | `git stash`, `git stash pop` | Put a change down, switch timelines, pick it back up. |
| 7 | `git cherry-pick` | Take one commit from another timeline without the rest. |
| 8 | `git bisect` | Find which commit sprang the trap by halving the history. |
| 9 | `git reflog` | The last resort: every place HEAD has been, even after a reset deleted the branch. |
| 10 | `git rebase`, `git push --force-with-lease`, `git pull` | Rewriting history, and why you don't rewrite the shared ledger. |

`git checkout` is taught on the lesson cards as the older spelling of `git switch` and `git restore`, since tutorials and AI assistants still use it everywhere.

## Mechanics, one per concept

| Git | In the palace |
|---|---|
| working tree | the room: every torch, gate, bridge and spike field is drawn from its file |
| modified file | a mechanism you changed since the last seal glows faintly (`git status` lists it) |
| commit | sealing the moment with the dagger: a grain joins the sand trail |
| `reset --hard` | the sands run backward, the room snaps back, the Prince rewinds to where he sealed |
| death | the Prince is impaled or falls; time freezes in sepia until you reset |
| `revert` | a new grain that undoes an old one: the Vizier's bar slides off the door, the Princess's bridge stays |
| `ORIG_HEAD` | the dagger remembers where it was before the last reset or merge |
| branch | a second timeline; its banner flies on the sand trail |
| `switch` | stepping between timelines: the room and the Prince change to that branch's last seal |
| protected `main` | the palace guard (a real `pre-commit` hook) refuses seals straight onto `main` |
| fast-forward merge | `main`'s banner slides along the trail to the branch's grain |
| merge conflict | the gate flickers between both timelines and stays shut until you choose, in the conflict markers Git really writes |
| the countdown | each room has an hourglass, as the original had its hour. It runs only while you play (never while the dagger is out); if it empties, the room starts over |

## Levels

Act I is the vertical slice in this build. Act II is designed and not built.

### Act I: The Sands of HEAD

1. **The Hall of Seals** (`commit`, `reset --hard HEAD`). Three torches along a hall of spike pits, and a door that opens when all three burn. Light a torch, seal it, and a fall only costs you the way back to the last seal. The door won't open until the third torch is committed on `main`.
2. **The Vizier's Seal** (`log`, `reset --hard <commit>`). A plate lowers a bridge. On the far side the Vizier appears on a balcony and commits sabotage of his own (`Arm the spikes and bar the door`), sweeping in anything you hadn't committed. Resetting to `HEAD` changes nothing: his commit *is* `HEAD`. Reset to the one before it.
3. **The Princess's Bridge** (`revert`, `ORIG_HEAD`). The room arrives with history: the palace's first commit, then the Vizier's `Bar the door`, then the Princess's `Lower the bridge for you`. Reset past the Vizier and the Princess's bridge goes with him, over a chasm no one can jump (`git reset --hard ORIG_HEAD` brings it back). `git revert` undoes just his commit.
4. **Two Doors** (`switch -c`, `switch`, fast-forward `merge`). The palace guard refuses commits on `main`. Two drops lead to two levers you can't both reach. Try each on its own branch, see which opens the gate and which arms the spikes, then switch to `main` and merge the one that worked.
5. **The Vizier's Gate** (boss: three-way `merge`, conflicts). The tower lever opens the gate. The winch lowers the drawbridge, but its counterweight bars the gate. Each is a one-way drop. Pull each on its own branch and merge both: the bridge merges cleanly, the gate conflicts. Keep `open` (it's `HEAD`'s side or the other one's, depending on which you merged first), commit the merge and walk past the Vizier. Pick wrong and the gate stays barred; `git reset --hard ORIG_HEAD` and merge again.

### Act II: The Vizier Rewrites History (designed, not built)

6. **The Pantry Ledge** (`stash`). You're carrying a lit torch (uncommitted) when you need to switch timelines, and the switch would overwrite it. Stash it, switch, come back, pop.
7. **The Borrowed Step** (`cherry-pick`). One branch built the stair you need and also flooded the cellar. Take only the stair.
8. **The Thousand Steps** (`bisect`). Twenty commits of the Vizier's renovations and one of them sprang the trap. `git bisect good`/`bad` halves the corridor until the culprit is found, then revert it.
9. **The Lost Sands** (`reflog`). The Vizier hard-resets your branch away. `git reflog` remembers every place HEAD has been; branch from the lost commit.
10. **The Ledger** (boss: `rebase`, `push`, `pull`). The Princess's ledger is `origin`. The Vizier rebases and force-pushes over it; you pull, see the rewritten history, and restore it with `--force-with-lease` lessons on why nobody rewrites a shared branch.

## How the Prince reads

Rob watched the first trailer and said the Prince looked too pixelated (November 2026). Looking at the 1989 original and its sequel for reference only (nothing traced or copied), what makes their hero read well is not resolution but:

- **A slim, long-legged silhouette**: about six heads tall, narrow in profile, no black outline, bright clothes against dark rooms.
- **Fluid, rotoscoped motion**: a run of many frames with real weight (lean, bob, a flight phase, arms against legs), and in-between poses for take-off, the top of a jump, landing and falling.
- **Enough pixels on him for a face and folds**: in the sequel, shading on cloth and skin.

Ours had none of that. He was 24×32 at the room's own density (each of his pixels one sixteenth of a tile, 4×4 screen pixels at 1080p), built from 1-pixel rectangles with a hard black outline, five heads tall, with six run frames on a clock, so his feet slid. Next to the generated backdrops, which are painted much finer, he looked blocky.

So, in `tools/paint.py`:

- **Twice the density, same size.** A frame is 64×64 texels drawn into 32×32 room pixels, so his collision box and every room are untouched but his pixels are half as big. The tiles, the door, the Vizier and the Princess are repainted at the same density (Rob asked that nothing be coarser than the Prince), so no sprite sits next to one with bigger pixels. The backdrops stay at the room's density; they were already painted fine.
- **A jointed figure, not rectangles.** Hips, knees, ankles, shoulders and elbows are posed by angle, and each limb is a tapered shape drawn four times larger and averaged down, so edges are smooth without being blurry. Each part is lit from the upper front in three tones, and he gets a thin dark rim (tinted by what it borders) instead of an ink outline.
- **Eighteen frames**: two of idle breathing, a ten-frame run cycle (smooth curves through heel strike, push, toe-off, knee drive and reach, with the far arm and leg half a stride behind), take-off, apex, fall, a landing crouch, dead and the raised dagger. The run is paced by distance (`STRIDE` in `world/prince.gd`), so his feet keep up with the floor.
- **Sharp at every window scale.** At 1080p a texel is exactly 2×2 screen pixels; at the default 3× window it would be 1.5 and come out as uneven stripes. `world/sharp_pixels.gdshader` (on the room and the Prince) keeps every texel a crisp square and blends only the seam between two texels across one screen pixel. It filters by hand with `texelFetch`, so nothing else goes soft, and it is exactly nearest at 2× and 4×. Each tile has a texel of its own edge repeated round it on the sheet, so tiles never bleed into their neighbours.

## How the Prince holds still

Rob played it and said the player shifts around in a bunch of glitches (December 2026). There were five, and `tests/jitter.gd` now fails on each of them:

- **His body dropped when he jumped and sprang back up as he fell.** Every frame of the sheet stood him on his lower foot, so the frames with his legs folded up (take-off, the top of the jump) drew his whole body five room pixels lower, and the next frame put it back. In the air he now hangs by his hips, at the height they are when he stands (`air=True` in `tools/paint.py`), and his legs do the moving. The landing crouch sinks him about three room pixels, where it was nearly seven.
- **Walking off a ledge tucked his legs up** for a few frames, as if he'd jumped. The tucked frames are now for a jump he made; off a ledge he goes straight to the falling frame.
- **A run shuddered.** He was drawn at the nearest whole room pixel, and at 1.6 room pixels a step that's steps of two, one, two. He's now drawn at the nearest screen pixel. And play steps sixty times a second whatever the screen does, so on a 144 Hz screen (or a browser dropping frames) some frames showed two steps and some none: he's now drawn between his last two places by how far the frame is into the step (`_process` in `world/prince.gd`). Keep moving him in `step`; don't set `position` anywhere else.
- **He slid on a few pixels after the dagger was put away**, if he was running when it was drawn. He now stops to draw it.
- **A gate could shut on him** (a revert of the commit that opened it, a merge that bars it) while he stood in its gateway, and a jump then knocked him down into the floor. A gate now shoulders him out to its nearer side.

## Controls

- **Keyboard:** arrows or A/D to run, Space/W/Up to jump, E or Down to pull a lever or read a scroll, Q or Tab to draw the dagger. In the dagger, arrows and Enter (or the mouse) pick a command.
- **Touch:** left and right on the left thumb; JUMP and DAGGER on the right. The dagger is all big buttons. Landscape, like the other games.
- **Gamepad:** d-pad or stick, A to jump, X to use, Y to draw the dagger.

## Checks

- `tests/replay.gd` runs every level's history, triggers and solution through the in-game Git model and writes what it did (each command, its exit code, output lines, commit ids, branch tips, files) to `tests/out/replay.json`.
- `tests/verify_git.ts` runs the same commands with the real `git` (fixed author dates, the level's real `pre-commit` hook) and demands the same commit ids, branches, files, conflicts, exit codes and output lines, and that each solution leaves `main` clean with the exit open.
- `tests/bot.tscn` plays every level with the real input actions and the real dagger buttons, making the level's mistake first (dying uncommitted, resetting to `HEAD` when the Vizier's commit *is* `HEAD`, committing on guarded `main`, picking the wrong side of the conflict), and checks each level clears.
- `tests/jitter.tscn` mashes the controls and the dagger at random in every room and fails if the Prince ever shifts when he shouldn't (see "How the Prince holds still").
