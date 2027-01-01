# The Day Shift: the Blood lessons

Twelve lessons at `/learn/blood/`, going with [What We Do in the Heap](../../videos/blood/heap/README.md). (1 January 2027. Rob: "write the blood lessons too in a new session and maybe we could have a repl, try something creative for the courses lets mix it up a bit".)

**The idea** is the series' joke about agents. The bats write code all night and are always completely sure it's right, and somebody has to be awake in daylight to check it. Here that's you. Every lesson opens with a program on your desk and a cheerful note from the bats. You **stamp it** (will `blood check` let it in?), see what the compiler really said, and then **put it right** by changing the pieces with a dashed edge, or moving lines. After that it's a lesson like any other: the video, the cards and the quick checks.

What makes it worth doing is that **being let in isn't being right**. Five of the twelve compile as the bats left them, and are wrong: a pot painted on a clone, a test changed until it passed, a network nobody needed. Most have a false fix in them too, such as taking `linear` off.

| File | What it holds |
| --- | --- |
| `../blood.json` | The lessons: cards and quick checks, in the usual format |
| `jobs.ts` | The programs on the desk, what can be changed in each, and who says what about it |
| `versions.ts` | Lists every version of a program. The page uses it too, so they're numbered alike |
| `results.json` | What the real compiler did with every version. Written by `--write`, never by hand |
| `cards.ts` | How each card is run, and what it has to do. Also checks things the lessons only say in words |
| `hearses.blood`, `hearses.wasm` | The last lesson's sums, which run in the page as WebAssembly |

`site/pages/shift.ts` draws it and `site/static/shift.ts` makes it work.

## Changing something

```bash
bun content/lessons/verify-blood.ts --write   # after changing a program; needs clang and wasm-ld
bun content/lessons/verify-blood.ts           # checks everything, in about 20 seconds
bun test content/lessons/blood.test.ts        # quick, and needs no compiler
```

CI runs the second in `check (lessons)` and the third in the deploy job. To move to a new Blood, change `content/videos/blood/toolchain.json`, run the first, and read what's different: the lines in `jobs.ts` are about what the compiler did, so they may not fit any more.

## Keep to

- **Nothing on a screen is ours.** It came out of the compiler named on the page. A stack trace is cut to a `…`, and the page says so.
- **Don't call it a REPL or a playground.** [Why there isn't one](../../../docs/decisions/playgrounds.md).
- **The first slot is what the bats wrote**, and the first thing said has to work whichever stamp was pressed.
- **Plain calls to a `move` parameter are still moves.** `keep(pot)` compiles in 0.0.28, and `pot` is gone. The videos say you write `move`; the lessons say to write it, and that Blood doesn't insist.
- The cast's limits are the series': no catchphrases, and Blood is never "built for agents". The small print is on every lesson page (`specNote`).
