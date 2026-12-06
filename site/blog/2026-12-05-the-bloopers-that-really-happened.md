---
title: The bloopers that really happened
date: 2026-12-05
kind: bloopers
summary: The other reels on this blog are staged. These aren't: a fall counted twice, a hash sign YAML ate, a letter q redrawn three times in a day, and a trailer whose music can never be made again.
---

The other blooper reels on this blog are staged. Nobody staged these. Each one is in the git history or the project's notes, and most took one commit to fix.

### Every fall, counted twice

21 October. Dunder Quest's play stats had just gone in. The stage reported falls with a number it also used to keep track of respawns, and it went up once when you fell and again when you came back. So every fall was two. The fix gave falls a counter of their own. The commit is called "Count each fall once in the stage stats", which is the sort of title you only write after you've counted them twice.

### Spells before you'd read the question

21 October, the same day the wizard's quiz became a boss duel. You answered by head-bumping lettered blocks while dodging his spells. The very next commit was "Slow the wizard's spells and give more time to read". The quiet time before each question went from 2.2 seconds plus 0.7 a line, capped at 6.5, to 3.5 plus a second a line, capped at 9. On the first stage, the spells went from one every 3.4 seconds to one every 5.5.

### The tail of the letter q

23 October. The site icon is a pixel `__q__`. Three commits that day were about its tail. The first dropped the tail one row below the underscores, because it had ended level with them and the q looked like it was standing on them. The second dropped it two rows, because at favicon size one row was about a pixel and the tail read as level again. The third redrew the whole thing in the wordmark font's shape, with the underscores level with the bottom of the bowl and only the tail below.

### YAML ate the hash

23 October. The deploy step for preview builds ran a command with the message `"PR #$PR at ${HEAD_SHA::7}"`. In a plain YAML value, a space followed by `#` starts a comment, and YAML doesn't care that the shell would have seen quotes. So YAML would have cut the command off right after `PR`. The fix moved the command into a block (`run: |`), where a `#` is just a `#`.

### Trailers that wouldn't play

27 October. The home page had just become a splash of every game. Clicking Curb Your Oxidation's trailer there removed the thumbnail and then threw an error before adding the player, because the code looked for a `#trailer` section and the new home page didn't have one. Now every thumbnail builds its own player.

### The trailer whose music can't be made again

November. The Prince of Versions trailer was rendered in a worktree, and its renders and its music cue lived in folders git ignores. The worktree was removed, and they went with it. A cue can't be generated again: ask the music model twice and you get two different pieces, and the cut was timed to the first. The trailer was rebuilt to a new cue. The rule now is to copy every trailer's renders and cue into the main checkout after rendering, and a YouTube upload doesn't count as a backup: what comes back down is YouTube's re-encode.

### An image model with ideas

November. A second image model was tried for the art tools. Its backdrops came out well. Its sprites didn't. It added hair and shoes to a character the prompt said wasn't a person, and changed another character's skin tone between generations. Its sprites now get reviewed, and nobody regenerates one member of a cast on their own.

### Too many cameras

November. Several copies of a game recording themselves at 1920 by 1080 at once brought Rob's machine down. Captures are now made one at a time, and The Good, the Bad and the Greedy's script records its six in turn.

[The trailers are on YouTube](https://www.youtube.com/@dunderquest)
