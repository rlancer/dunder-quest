---
title: Flatmates.js: JavaScript in a very small Croydon flat
date: 2026-10-25
kind: news
summary: The second game teaches JavaScript. Two flatmates, two points of view, and one of them runs your script while you play the other.
game: flatmates
---

The second game teaches JavaScript, and it's about two men who share a flat in Croydon.

Clive works in credit at Croydon Credit and jumps like a man carrying a briefcase. Jazz is a would-be rock god between bands, who jumps high and does very little else. Neither can get across Croydon alone. You play one of them, and you write the other one's to-do list in real JavaScript.

Laptops around each stage open his script with blanks to fill. Run it and you swap heads: he does what you wrote while you play his flatmate, in JavaScript's own order, his lines first, then timers, listeners and awaits. Leave him without a script and he drifts back to the sofa.

In the cellar bar the band's stage is five tiles up, and every strum lifts the speaker stack one notch:

```
for (let i = 0; i < 4; i++) {
  jazz.strum();
}
```

`i` goes 0, 1, 2, 3: four strums, four notches, and Clive climbs off. Put `<=` in the blank and you get five strums, the fifth is too loud, and the landlord pulls the plug.

That's the difference from Dunder Quest. There are no quiz duels here. The test is whether your script gets the other flatmate where he needs to be, while you're busy being someone else.

Six stops along the tram line, from calling a method at Flat 5B to `async` and `await` at a wedding Jazz really shouldn't be playing: methods, template literals, loops, events and callbacks, timers and the event loop, and promises. Every snippet in the game is checked against Node.

It's free in the browser at [/flatmates/play/](/flatmates/play/), no signup, and the trailer is [on YouTube](https://www.youtube.com/watch?v=EJ2w4MgKSpU).
