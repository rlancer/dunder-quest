---
title: Prince of Versions: Git, with a dagger that turns back time
date: 2026-11-13
kind: news
summary: A palace platformer that teaches Git. Every torch, gate and bridge is a file in a real repository, and the rewind dagger only goes back to a commit.
game: prince
---

The new game teaches Git, and it's a spoof of a certain palace platformer and its time-rewinding sequel. The Vizier has the Princess, the hourglass is running, and the Prince has a dagger that turns back the sands.

The catch is where it can take him. Every torch, gate, bridge and spike field in a room is a one-line file in a Git repository, and the room is drawn from the working tree. Pull a lever and `gate` changes from `shut` to `open`. Seal the moment with the dagger and that's a commit. Fall on the spikes and the only way on is `git reset --hard`, back to a moment you sealed. Whatever you hadn't committed is gone. So the first skill is knowing when to commit.

In the second room you lower a bridge and seal it. Then Grand Vizier Rebasir walks in and makes a commit of his own:

```
git commit -am "Arm the spikes and bar the door"
```

`git log` shows his commit on top of yours, and `git reset --hard HEAD~1` takes the room back to yours: bridge down, spikes sheathed, door open.

The other games hand you code with blanks to fill. Here the room is the repository. The Prince never types. The dagger's console is buttons, and each one shows the exact command it runs and Git's own reply. The commit ids on screen are real: the game hashes blobs, trees and commits the way Git does, and on every change CI replays every room's solution against the real `git` and demands the same ids, files, conflicts and output. The exit opens only on `main`, with nothing left to commit.

Act I is five rooms: commit, reset, revert, branch and merge, and a merge conflict with the Vizier himself. Play it free at [/prince/play/](/prince/play/), and the trailer is [on YouTube](https://www.youtube.com/watch?v=BGxekAJEUNA).
