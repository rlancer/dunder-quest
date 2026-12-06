---
title: Before it was a Grail quest
date: 2026-10-27
kind: tried
summary: Dunder Quest's first week: a platformer called Ember Trail, a wizard with a multiple-choice quiz, and the commit that said the lessons sat on top of the game.
game: dunder-quest
---

Dunder Quest has been a Grail quest for four days. For the four days before that it was something else, and the git history keeps every step. This is the real one, not one of the staged reels.

## Day one: a platformer with a quiz bolted on

The first commit, on 19 October, added a stage called Amber Hollow: tiles, a stomping enemy, bump and break blocks, pickups and a waygate. By the end of the day there were three stages (Amber Hollow, Cinder Span, Kiln Mouth), a world map, and a title screen that said Ember Trail.

Then came the Python. A dark wizard stood on a flat stretch of each stage, with a shimmering barrier behind him. Walk into his zone and the game froze, the clock stopped, and a panel asked "what does this print?" with four options. A right answer banished him in a puff. A wrong one zapped you and asked another. Every snippet was run by a real Python and checked against the marked answer.

On the 20th each stage became a lesson: lists and indexing, then dictionaries, then loops and `range`. On the 21st came three more stages (Smelter's Fork, Bellows Bridge, Crucible Crown) and wizards who had to be answered several times.

## The commit that admitted it

Later on the 21st, this:

> The Python lessons used to sit on top of the platforming: a modal card here and there, and a frozen multiple-choice wall at every exit. Now the code is the game.

That was the problem. The platforming and the Python took turns, and neither needed the other. So every puzzle became the way forward. In Amber Hollow a pit ten tiles wide is crossed by bumping the right slice block: `planks[1:11]` lays a bridge over cells 1 to 10, and every other slice crumbles. In Kiln Mouth a lift rises one notch per lap of a `for` loop, and only `range(4)` makes the four laps. The wizard stopped being a wall and became a boss duel, answered by head-bumping lettered blocks while dodging his spells.

The same day, his spells were slowed down and the player was given more time to read.

## The name, twice

On the 22nd the game became Dunder Quest and moved to dunderquest.com. The first logo was `__Dunder Quest__`, which has a space and capitals in it and so isn't a valid Python name. A few hours later it was `__dunder_quest__`.

## The Grail

On the 23rd: "Turn the game into a Holy Grail quest." Python is named after Monty Python, so the trail became a homage. Amber Hollow became Shrubbery Wood, Cinder Span the Cheese Shoppe, Kiln Mouth the Cave of the Bunny, and so on up to Castle Aargh. The wizards became guardians: the Knight Who Says Mi, the Cheesemonger, Tom the Enchanter. A giant foot comes down on every stage clear, and the seeds you collected became tins of spam.

The puzzles kept their workings. The vault's rune keys became brie and edam, and the slice bridge is still the slice bridge; it's just in a wood now.

## What's left of the old names

Not much, and only where nobody looks. The site's stage screenshots are still `tour_amber_slice.png` and `tour_kiln_forge.png`, and the Cloudflare Workers that serve the site are still called `ember-trail`.

What carried over is the rule from the 21st: the lesson is the way through, not a toll on it. Every game since has been built that way round.

[Play Dunder Quest](/play/)
