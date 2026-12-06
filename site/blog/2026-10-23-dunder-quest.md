---
title: Dunder Quest: a pixel platformer that teaches Python on a quest for the Grail
date: 2026-10-23
kind: news
summary: Six stages of real Python on a very silly Grail quest. Slice a list to lay a bridge, loop a lift up a cave wall, then duel the guardian at the exit.
game: dunder-quest
---

Python is named after Monty Python. So Dunder Quest, the first game on this site, is a quest for the Grail: a squire, two coconut halves, a cave with a bunny in it, and a giant foot.

It's a pixel platformer that teaches Python, six stages long, one idea a stage: lists and indexing, dictionaries and hashing, loops and `range`, booleans and conditions, functions and `return`, and list comprehensions.

The Python isn't on a worksheet beside the game. It's the way forward. In Shrubbery Wood a pit ten tiles wide is too far to jump, and a ruler numbers its cells like a list, from 0 on the near edge to 11 on the far one. Four slice blocks hang in front of it. Bump one and planks go down on the cells that slice takes:

```
bridge = planks[1:11]
```

That one holds, because a slice stops just before its second number. `planks[1:10]` stops at cell 9, and you find out about the gap the hard way.

In the Cave of the Bunny the wall is ten tiles of sheer brick and an iron lift rises one notch for every lap of a `for` loop. You need four notches. `range(10, 13)` has the biggest numbers on offer and only three laps. `range(4)` has four: 0, 1, 2, 3. Count the laps, not the size of the numbers.

At the end of every stage its guardian, from the Knight Who Says Mi to Tom the Enchanter to the Bridgekeeper, asks questions about what you just did. You answer by jumping into the right block while dodging his spells.

It's free in the browser at [/play/](/play/), with no signup, and there are desktop builds for Windows, macOS and Linux on [the game's page](/dunder-quest/). The trailer is [on YouTube](https://www.youtube.com/watch?v=7a-I7FzQdD8).
