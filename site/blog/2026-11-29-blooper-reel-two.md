---
title: Blooper reel: the dagger, the detective, the sheriff, the chef and nothing
date: 2026-11-29
kind: bloopers
summary: Outtakes from five sets: a perfect jump nobody committed, an empty chair that equals nothing, a poster that catches the band, and a stand-up set with No Content.
---

Five games came out this month, so five sets' worth of outtakes. Every fluff is something the game's subject really does.

### Prince of Versions, the first room, take 6

*The Prince lights the first torch and seals it. He lights the second and lands the hardest jump in the palace. He takes a bow, one step back, onto the spikes.*

*Time freezes in sepia.*

**PRINCESS SHIRIN:** Did you seal the jump?

**THE PRINCE:** Everybody saw it.

**PRINCESS SHIRIN:** The sand didn't.

```
$ git reset --hard HEAD
```

*The second torch goes out. The Prince is back by the first one, where he last sealed.*

**THE PRINCE:** Then find it in the reflog.

**PRINCESS SHIRIN:** The reflog keeps every commit HEAD has stood on. Your jump was never one.

### Prince of Versions, the Vizier's balcony, take 3

*This time the Prince seals every step. Grand Vizier Rebasir is meant to send him back one commit. He sends three.*

```
$ git reset --hard HEAD~3
```

**REBASIR:** History is what I say it was.

**DIRECTOR (off):** It's one, Vizier. It says one.

*The three commits have gone from the log. They have not gone from the reflog, which wrote down where HEAD was before the reset.*

```
$ git reset --hard HEAD@{1}
```

*The Prince is back on the far ledge with every torch burning. Rebasir asks if he can do it again, but meaner.*

### Just One More JOIN, the Harrow Grand, take 12

*The Lieutenant thanks Mrs. Harrow, finds his cigar, walks to the door and goes through it. The door closes.*

*Nobody moves. Mrs. Harrow holds her smile for forty seconds, then lets it drop.*

**DIRECTOR (off):** ...Lieutenant?

*Outside, faintly, a car starts.*

### Just One More JOIN, the gala, take 5

*The seating chart and the ticket stubs, joined on the chair number. Doris is on the telephone.*

```sql
SELECT seats.chair, tickets.name
FROM seats LEFT JOIN tickets ON tickets.chair = seats.chair;
```

**DORIS:** Chair twelve. Name: null.

*Null the basset hound, asleep on the evidence, opens one eye.*

**DORIS:** Not you.

**THE LIEUTENANT:** Just the empty chairs, ma'am, if it's no trouble. `WHERE tickets.name = NULL`.

**DORIS:** No rows, Lieutenant.

**THE LIEUTENANT:** There's an empty chair right in front of me, ma'am.

**DORIS:** Nothing equals null. Not even null. You want `IS NULL`.

### The Good, the Bad and the Greedy, the line-up, take 3

*Sheriff Reg Exley pins up his poster.*

```
.*
```

*Every line on the board lights up CATCH. So does the band, out in the desert playing the score. So does the boom operator. So does the empty line at the bottom, since any character, as many as it likes, includes none.*

**DOT STARR:** Now that's my kind of poster.

### The Good, the Bad and the Greedy, the saloon, take 1

*Big Backtrack is given his poster and a line to try it on.*

```
^(a+)+$
aaaaaaaaaaaaaaaaaaaaaaaaaaab
```

**BIG BACKTRACK:** Backtrack try this way. Backtrack try other way.

*There are millions of ways to share those letters between the two pluses, and the `b` on the end means none of them matches. Lunch is called and eaten. Big Backtrack is still on take one.*

### Yes, Shell!, the Standard Inn, take 4

*Ash sends the props down to the dish pit.*

```
$ cat props.txt > /dev/null
```

**ASH:** Dev, I'll want those back for the next scene.

**DEV NULL:** Back?

*Uncle Awk has tidied the script.*

```
$ sort script.txt > script.txt
```

*The script is in perfect order, and empty: the shell opened `script.txt` for writing, which cleared it, before `sort` read a line.*

**DIRECTOR (off):** Right. Chef, from your mark, please.

*Everybody in the kitchen goes again from their mark. They are all called Chef.*

### A Game About Nothing, the Rimshot, take 9

*Stu's stand-up set. Kasimir has wandered in from his counter. Stu draws breath.*

**KASIMIR:** Next!

**STU:** Nobody's asked you anything. The counter speaks second.

*Kasimir is led out. Mr. Pratt from the network sits in the front row, as for every take, with the face of a man reading a parking fine.*

**STU:** I sent DELETE for my sandwich. Two oh four, No Content. Same review Dana gave my apartment.

*Mr. Pratt laughs. Out loud. He puts a hand over his mouth, too late.*

**DIRECTOR (off):** We can't use that. He never laughs.

**MR. PRATT:** I didn't.

---

*These outtakes were staged. The cast are sprites and do as they're told, eventually.*
