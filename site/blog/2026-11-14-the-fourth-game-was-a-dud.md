---
title: The fourth game was a dud
date: 2026-11-14
kind: tried
summary: Mission Silicon was going to teach how web apps are built, to people building them with AI. It was built, rebuilt and rethought for eleven days, and then removed.
---

The blooper reels on this blog are staged. This one isn't. There was a fourth game, and yesterday we deleted it.

## The idea

On 2 November we planned a game about how web apps are built, for people who build them with AI. Not a programming language this time: the parts of an app, where they run, what they cost, and how to read the plan an AI hands you. It was a homage to a startup sitcom, and the player was a founder launching an AI startup called Forkcast, which books restaurant tables. On the 3rd it got its name, Mission Silicon.

## A season of fourteen

The first version was a simulation. Each episode, something happened to Forkcast (a demo, a launch, a viral post) and the AI teammate answered with a pull request: a list of changes drawn on a whiteboard. You kept or cut each one, asked questions, merged, and then watched a live night play out against a runway of months in the bank. A prototype of Episode 8 went in on 3 November. By the end of the 4th all fourteen episodes were built, each one held by a test that its solution passes, that every decision matters, and that a seeded search finds nothing cheaper.

It was thorough. Rob's view, as the notes put it, was that the episodes didn't teach and were hard to follow. The storyboard for a rebuilt first episode opened with "Why the current Pilot doesn't teach", and listed three reasons:

- It taught a soft skill, saying clearly what you want, before the player had a map of which pieces exist.
- The options were never shown side by side against what Forkcast needed, so you couldn't learn why one beat another.
- Every mechanic arrived on the first screen: pull requests, keep and cut, asks, time and merge, before the player had done anything.

## Three reworks

On 7 November the Pilot was rebuilt teaching-first, as a web app rather than a Godot game, with every decision laid out as a board of options against requirements and the cast talking the player through each step, out loud. Rob wasn't happy with it. The next commit's word for it was corporate training.

The same day it became an interactive sitcom. The cast walked about a pixel-art set and argued each decision in character, and a wrong pick played a flash-forward of it going wrong. On the 8th every line was recorded again, after Rob compared voice models by ear and picked one. He wasn't happy with this one either: the notes call it a quiz with cutscenes.

A third, called the Lab, was tried on a branch of its own and never merged. He liked it least of the three, and said none of them was fun.

## The fourth attempt

On 10 November, something else entirely: the Human Backend. The AI built the app and forgot the backend, so you were the server. You handled each request by hand, dragging paper slips to the things on your desk, and a robot learned each job by watching you do it three times, then did it that way at speed. Four nights: where data lives, trusting the client, the API key and caching, scaling and the bottleneck.

## Removed

On 13 November the whole thing came out: the game, its page, its card, its art and its CI checks. Rob's verdict, as the project's notes record it, is that it turned out to be a dud.

One line in its design notes set it apart from the three games before it: it didn't teach one language, and the player didn't write code.

The same day it went, Prince of Versions went in. It teaches one thing, Git, from the first room to the last, and every button in it runs a real command.

[Play Prince of Versions](/prince/play/)
