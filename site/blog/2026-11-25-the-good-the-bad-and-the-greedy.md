---
title: The Good, the Bad and the Greedy: learn regular expressions in a comic western
date: 2026-11-25
kind: news
summary: Our seventh game teaches regular expressions. You're the new sheriff of Backslash Ridge, and a wanted poster is a pattern.
game: greedy
---

Backslash Ridge is a frontier town where everybody is named Hobson and nobody shoots anybody. The law is a wanted poster, and a wanted poster is a pattern. *The Good, the Bad and the Greedy* is our seventh game, and it teaches regular expressions.

You're Sheriff Reg Exley. Every poster comes with a line-up of text, each line marked CATCH or FREE. You write the poster from chips, never typing, and the lines light up as you build it. Then you draw. A poster catches what you wrote, not who you meant.

In the fourth job, in the saloon, the Lazy Kid wants everything the witnesses said, from the first quote mark to the last:

```
".*"
```

On `she said "reach" and "skyward"` that takes `"reach" and "skyward"`, the whole stretch. On `nobody said a thing` it finds nothing, so that line goes free. Then he wants only the first thing each of them said, and you hang a `?` after the star:

```
".*?"
```

Now the same line gives up `"reach"` and stops. That's greedy and lazy: `.*` takes as much of the line as it can and still match, `.*?` takes as little.

Five jobs and nineteen posters end on Big Backtrack and catastrophic backtracking, the mistake that has taken real websites down. Every line is voiced, and a poster written in the fewest chips earns a star. A real engine (PCRE2) reads every poster, and JavaScript's `RegExp` has to agree with it on every match and every group.

[Play it in your browser](/greedy/play/), see [what each job teaches](/greedy/), or watch [the trailer](https://www.youtube.com/watch?v=zsXZ5G07tcc).
