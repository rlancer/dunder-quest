---
title: Is it fun enough
date: 2026-12-03
kind: tried
summary: Grid Designs' first draft told you how close you were and gave you four chips to try. Rob asked if it was fun enough. It wasn't, and this is what changed.
game: grid
---

Grid Designs teaches CSS layout. Every room is a box and every piece of furniture a box in it. You put chips on a card, each one a real CSS declaration, the furniture moves wherever that CSS puts it, and when it matches the client's drawing you sign it off for the inspector.

The first draft worked. It also played itself.

## What was wrong

Two things, working together. A live counter said how many pieces were in place: "n of 4 in place". And the rooms were one guess from four chips. Put a chip on, watch the counter, take it off if the number went down. A room could be brute-forced without thinking about the CSS at all.

Rob asked one question: is it fun enough. A puzzle you can solve by watching a number isn't, so the draft changed before it shipped.

## What changed

**Nothing on screen says how close you are.** No counter, and no tick on a piece that's right until the room is signed off. You compare the plan to the drawing by eye, which is what laying out a real page is like: the browser never tells you it's nearly what the designer meant.

**More chips, and the wrong ones look right.** Rooms now offer five to seven chips, and most need two to four, mixing the new idea with earlier ones. The extras are near misses: `space-around` beside `space-evenly`, `gap: 20px` beside `gap: 10px`, `flex: 1` beside `flex-grow: 1`, `row-reverse` reaching the right-hand end of a row backwards.

**Hugh's budget is par.** Each chip costs £25k and the budget is the fewest chips that can do the room. Go over and Hugh Lintel says so at once ("That's over budget. I'm not saying anything. I'm just standing here, in the rain, looking worried.") and the star is gone. Every par is proved: a test lays out every card each room's chips can make and checks that nothing shorter wins.

## A room, as it plays now

Marcus wants his office done. The room is 200 pixels wide and already `display: flex`. The desk is 50 wide, the bookshelf 30. His brief: the desk is exactly twice the width of the bookshelf. Exactly. It's in his spreadsheet.

The table offers six chips, and the obvious pair is a near miss:

```
.desk  { flex-grow: 2; }
.shelf { flex-grow: 1; }
```

`flex-grow` shares out only the space left over. Here that's 200 minus 80, so 120 pixels: the desk gets 80 more and the shelf 40 more. The desk ends up 130 wide and the shelf 70. Close to two to one, and not two to one. Now you have to look at the drawing, see the desk is a little short, and work out why.

The pair that does it:

```
.desk  { flex: 2; }
.shelf { flex: 1; }
```

`flex: 2` is shorthand for `flex: 2 1 0%`: grow by 2, shrink by 1, and start from a basis of nothing. With both pieces starting from zero, the whole 200 pixels is spare and is shared two to one, about 133 and 67. Two chips, inside the budget, and the star.

The room also offers `.shelf flex: 2`, for anyone who has the right idea the wrong way round, and `justify-content: space-between`, for anyone still thinking about where things go rather than how big they are.

All twenty rooms are built that way now, and new ones will be too: no live score, a table with near misses, and a budget.

[Play Grid Designs](/grid/play/)
