---
title: Just One More JOIN: SQL, for a detective who already knows who did it
date: 2026-11-16
kind: news
summary: The SQL game. Every case shows you the murder first, so the puzzle is never who did it. It's the query that proves it.
game: lieutenant
---

The new game teaches SQL, and it's an homage to a certain rumpled television detective and the mysteries that showed you the murder first.

Every case opens on a cold open that shows who did it and how they covered it, before Lieutenant Colonna has even arrived. He looks like he slept in his raincoat, and he usually knows who did it inside five minutes. Knowing isn't proof. The city writes everything down, Doris in Records has typed it all into the department's new machine, and the machine only takes questions in SQL.

So you walk him round the room. Each record he finds goes into his notebook as a table. At the Hartwell gala, Sterling Voss says he's been there since eight, and the guest book agrees. The coat check has its own opinion:

```
SELECT name, checked_at
FROM coat_check
WHERE checked_at > '21:30';
```

Doris reads back two rows: Bunny Aldrich at 21:41, and Sterling Voss at 21:50. A man who arrived at five past eight checked his coat an hour and three quarters later.

You never type. Each query is spelled from chips, a clause to a line, and the SQL written out under them is exactly what runs. Records answers with the rows, or with the database's own error, word for word. The game's SQL engine answers the way SQLite does, and every query the chips can spell, about fifteen thousand of them, is checked against the real SQLite on every change.

There's no blank in someone else's code: the question is yours to write, from `SELECT` up. And before the last question, the Lieutenant says goodnight, heads for the door, and turns round.

Five cases, from `SELECT` and `WHERE` to `LEFT JOIN` and `IS NULL`. Play it free at [/lieutenant/play/](/lieutenant/play/), and the trailer is [on YouTube](https://www.youtube.com/watch?v=ojUvSRr5Uq8).
