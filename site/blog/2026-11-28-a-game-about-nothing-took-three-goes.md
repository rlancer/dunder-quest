---
title: A Game About Nothing took three goes
date: 2026-11-28
kind: tried
summary: The sitcom game started out teaching the JavaScript event loop, its diner music came out as smooth jazz, and its first script was polite. What we changed each time.
game: nothing
---

A Game About Nothing went out on 26 November and was partly rewritten the next day. This is how it got there. Unlike the staged reels on this blog, all of it happened.

## Go one: the wrong subject

Rob asked for a parody of a 1990s New York sitcom. The first draft taught the JavaScript event loop. He turned it down and asked for HTTP and REST instead, under the title A Game About Nothing.

The game that shipped makes every counter in the city a little REST API. Lenny wants the menu, so you make a request slip from cards, a method and a path, and send it:

```
GET /menu
```

The counter answers with a status line, the headers that matter and the body. A scene is won by the status it wants, and every answer is checked against a real HTTP server.

## Go two: the music

The diner's music cue came out as smooth jazz. Its brief, like the restaurant's and the prologue's, had asked for relaxed, mellow, calm or lounge music. The model did as it was told.

The new diner brief asks for "upbeat, cheeky breakfast-rush music for a busy corner diner, 116 BPM", and ends: "Not smooth jazz, not lounge, not relaxed: it should make you want to order fast."

Rob's response was that we don't want to put players to sleep with soothing music, and it became a rule for every game, written into the project's notes: game music keeps players awake. A brief asks for energy and attitude: a clear groove, a melody or riff with some bite, about 100 BPM or more, and the genre's comic hits and stops. The words relaxed, easygoing, mellow, calm, gentle, smooth and lounge stay out of briefs, and where the instruments lean that way (electric piano, vibraphone, soft sax) the brief says "not smooth jazz, not lounge, not ambient". Music under narration can sit lower to leave room for the voice, but it still moves.

On the 27th the music was made again from new briefs, and the stings between scenes became short licks of solo slapped bass, a different one each time.

## Go three: the script

The first script taught well enough. Here is the brief for the first scene, as it shipped on the 26th:

> Before I order anything, I want to see the menu. Ask the counter for it.

On the 27th the script was rewritten to be funnier. Every brief now comes from a character's petty motive: Lenny's six years of tuna, his backup table, his jury summons; Dana's spite; Zelnick's three slips. The same scene now reads:

> Ask the counter for the menu. The whole menu. I'm not getting the tuna today. I'm a different man.

And most scenes end on a reaction line. The counter sends back the menu, and Lenny says:

> Coffee. Toast. Tuna on rye. Cherry pie. Too many options. I'm going to need a minute.

The next scene asks for order number 7 alone, which is `GET /orders/7` rather than the whole of `/orders`. The answer comes back tuna on rye, table 4, and Dana points out that it's Lenny's table, and that he ordered the tuna before he sat down.

Stu's stand-up sets, where each new idea is taught, became bits with a turn in them. The teaching, the hints and the data didn't change: the slips you send are the same slips. Every new line was voiced again and the trailer was re-cut from the new script.

[Play A Game About Nothing](/nothing/play/)
