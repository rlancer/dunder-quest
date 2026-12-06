---
title: Grid Designs: learn CSS flexbox and grid on a self-build
date: 2026-12-02
kind: news
summary: Our eleventh game teaches CSS layout. Every room is a box, every piece of furniture is a box in it, and nobody carries the furniture.
game: grid
---

*Grid Designs* is our eleventh game, out the same day as [Docker Who](/blog/docker-who/), and it teaches CSS layout: flexbox and grid.

Every room is a box, and every piece of furniture is a box in it. Nobody carries anything. The client's drawing is dashed on the plan, and each chip on the table is a real CSS declaration for the room or for one piece. You put chips on the card, never typing, and the furniture moves wherever that CSS puts it. When you think it matches, you sign it off for the inspector.

In Bristol, Marcus Venn, who has a spreadsheet, wants a sofa that fills the wall from lamp to lamp. Two chips do it:

```
.sofa flex-grow: 1
align-items: flex-end
```

`flex-grow: 1` on the sofa hands it all the spare space in the row, and `align-items: flex-end` sits it on the floor. The same table offers `.lamp flex-grow: 1`, which grows the wrong thing, and `justify-content: space-between`, which spreads the spare space out without growing anything. Nothing on screen says how close you are: you match the plan to the drawing by eye.

Every chip costs £25k, and the budget is what the fewest chips would cost: £50k here. Hugh Lintel, the presenter in the linen jacket, notices the moment you go over.

The layout engine is written in GDScript, and every card the chips can make, plus thousands of random flex and grid rooms, is also laid out in a real headless Chrome, which has to put every piece in the same place to a tenth of a pixel. Five builds and twenty rooms run from `display: flex` in a long hall to a whole floor in grid.

[Play it in your browser](/grid/play/), or see [what each build teaches](/grid/).
