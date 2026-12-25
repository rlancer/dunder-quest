#!/usr/bin/env python3
"""Peep Scope, episode 2: The Fridge (lessons 5 and 6). Writes javascript-fridge/video.json; series.py says how."""
from series import *

K, PK, PF = "kitchen", "pov_kitchen", "pov_fridge"
ITEMS = (1, 5)
snippets = {
    "object": snip("object", "Values with labels"),
    "array": snip("array", "A list you can count"),
    "take": snip("destructuring", "Take out what you need"),
    "maybe": snip("optional-chaining", "Something that may not be there"),
    "map": snip("map", "One in, one out"),
    "filter": snip("filter-and-find", "Keep some, or find one"),
    "sort": snip("sort-numbers", "Sorting numbers"),
    "reduce": snip("reduce", "Who ate the cheese?"),
}
C1, C2, C3, C4 = "Objects and properties", "Arrays, destructuring and ?.", "map, filter and find", "Sorting numbers, and reduce"

beats = [
    # 1. Objects
    think("clive", "One slice. There were eight. I know there were eight, because I count the cheese.", chapter=C1,
          say="[hushed, horrified] One slice. There were EIGHT. I know there were eight, because I count the cheese.",
          do=pov("clive_horror", None, label="Inside the fridge", art=PF), hold=.4),
    think("jazz", "He's counting the cheese. Nobody wants to be the guy who gets caught by the guy who counts the cheese.",
          say="[nervously] He's counting the cheese. Nobody wants to be the guy who gets caught by the guy who counts the cheese.",
          do=pov("clive_suspect", "jazz", hands="hands_jazz_tub", show=.55, art=PK), hold=.35),
    beat("clive", "Jazz. Kitchen. I'm putting the fridge on the computer.",
         do=scene(K, [C("cheese", 92), J("tub", 412)], "Peep Scope", "Episode 2: The Fridge", sfx="slap", parody=PARODY, slam=2.6)),
    beat("jazz", "Is that because the rent book went so well?", do=scene(K, [C("cheese", 92), J("tub", 412, to(("well", "jazz_innocent")))], zoom=1)),
    beat("clive", "The cheese is an object. Curly brackets, and every value inside has a label. Its name. Its owner.",
         do=split("object", "clive_label", "An object", "Values with labels: name, owner.", [1], "type", art=K)),
    beat("clive", "Use a dot to get at one label, to read it or to add one. Cheese dot slices is eight. It was eight.",
         do=split("object", "clive_label", "A dot reaches a property", "Read it, change it, or add it.", [3, 4], art=K, cues=to(("was", "clive_cheese")))),
    beat("jazz", "And if you ask for a label that isn't there?", do=scene(K, [C("fold", 182), J("shrug", 350)], zoom=1)),
    beat("clive", "You get undefined. No error, no warning. It just shrugs at you.",
         do=split("object", "clive_fold", "A missing label", "undefined, and not a word about it.", [5], art=K)),
    think("clive", "I live with one of those.", do=pov("jazz_vacant", "clive", art=PK), hold=.45),

    # 2. Arrays, destructuring and ?.
    beat("clive", "A shelf is an array. A list, in order, in square brackets. Push puts something on the end.", chapter=C2,
         do=split("array", "clive_label", "An array is a list", "Square brackets, in order.", [1, 3], "whoosh", art=K)),
    beat("jazz", "So the milk's number one.", do=scene(K, [C("label", 182), J("haul", 350)], zoom=1)),
    beat("clive", "Number zero. Arrays start at zero. And at, minus one, is the last thing on the shelf, however long the shelf gets.",
         do=split("array", "clive_fold", "Counting starts at 0", "at(-1) counts from the end.", [4], "slap", art=K)),
    beat("clive", "Curly brackets on the left take out labels by name. Nobody's written an owner on the hummus. So it gets the default. Nobody.",
         do=split("take", "clive_label", "Destructuring", "Pick by name, with a default.", [1, 4], "type", art=K)),
    think("jazz", "Nobody? I'm right here, holding it.", say="[wounded] Nobody? I'm right HERE. I'm HOLDING it.",
          do=pov("clive_weary", "jazz", hands="hands_jazz_tub", show=.72, art=PK), hold=.35),
    beat("clive", "Right, the hummus. Where's its receipt? There isn't one. And if you ask undefined for a price, JavaScript throws an error.",
         do=scene(K, [C("sniff", 172), J("tub", 350)], "No receipt", "What happens if you ask for its price?", sfx="whoosh", slam=2)),
    beat("clive", "So, question mark, dot. If there's nothing there, stop, and give me undefined.",
         do=split("maybe", "clive_fold", "?. stops safely", "No receipt, no error.", [3, 4], "type", art=K)),
    beat("jazz", "No receipt. No crime.", do=scene(K, [C("fold", 182), J("innocent", 350)], zoom=1), hold=.4),

    # 3. map, filter and find
    beat("clive", "Now the whole fridge. An array of objects. Map runs a little function on every item, and collects what comes back. Here, just the names.", chapter=C3,
         do=split("map", "clive_label", "map: change every item", "Three in, three out.", [2, 3, 4, 7], "whoosh", art=K)),
    beat("clive", "Filter keeps the ones that pass. Owner, Clive. Two things in this fridge are mine.",
         do=split("filter", "clive_label", "filter: keep some", "You always get an array back.", [7, 11], "type", art=K)),
    beat("jazz", "What have I got?", do=scene(K, [C("label", 182), J("haul", 350)], zoom=1)),
    beat("clive", "Find gives you the first one that matches. Owner, Jazz. One tub of hummus.",
         do=split("filter", "clive_label", "find: get one", "The first match.", [8, 11], "slap", art=K)),
    beat("jazz", "Look up Tess from Accounts.", do=scene(K, [C("fold", 182), J("slouch", 350)], zoom=1), hold=.25),
    beat("clive", "Undefined. Find didn't find anything. Tess has never had anything in our fridge.",
         do=split("filter", "clive_fold", "No match? undefined", "Check before you use it.", [9, 11], art=K)),
    think("clive", "She said maybe. In March. That's not undefined. That's pending.",
          say="[wistfully] She said maybe. In March. That's not undefined. That's... pending.", do=pov("jazz_smile", "clive", art=PK), hold=.5),

    # 4. Sorting and reduce
    beat("jazz", "Something in here stinks. Sort it by age.", chapter=C4, do=scene(K, [C("fold", 182), J("haul", 350)], "Sort by age", "Youngest first.", sfx="whoosh", slam=1.7)),
    beat("clive", "Nine days old, a hundred days, and twenty-one. Sorted. And the freshest thing in the fridge is... a hundred days old.", hold=1.6,
         do=split("sort", "clive_label", "100, 21, 9?", "What's gone wrong? Take a guess.", [1, 2, 5], "type", art=K, cues=to(("freshest", "clive_sniff")))),
    beat("clive", "Sort turned them into text. One comes before two, and two comes before nine, like words in a dictionary.",
         do=split("sort", "clive_fold", "It sorted them as words", "\"100\" comes before \"21\".", [2, 5], art=K)),
    beat("clive", "So hand it a function. A minus B. Now it compares them as numbers. Nine, twenty-one, a hundred.",
         do=split("sort", "clive_label", "(a, b) => a - b", "Now it sorts numbers.", [3, 6], "slap", art=K)),
    think("jazz", "A hundred days. That's not hummus anymore. That's a flatmate.",
          say="[awestruck] A hundred days. That's not hummus anymore. That's a flatmate.", do=pov("clive_weary", "jazz", hands="hands_jazz_tub", show=.8, art=PK), hold=.45),
    beat("clive", "Which leaves the cheese. Two slices went on Monday, one on Tuesday, four on Wednesday.",
         do=split("reduce", "clive_cheese", "The evidence", "Monday, Tuesday, Wednesday.", [1], "type", art=K)),
    beat("clive", "Reduce goes down the list with a running total. Start from zero, add each one, and you get one answer. Seven.",
         do=split("reduce", "clive_label", "reduce: many in, one out", "The 0 is where the total starts.", [2, 4], "till", art=K)),
    beat("clive", "Seven slices, Jazz. Explain Wednesday.", say="[triumphant] Seven slices, Jazz. Explain WEDNESDAY.",
         do=scene(K, [C("cheese", 172), J("innocent", 385)], zoom=0, sfx="slap")),
    beat("jazz", "I was at my mum's on Wednesday.", do=scene(K, [C("cheese", 172), J("innocent", 385)], zoom=1), hold=.7),
    think("clive", "Wednesday. Four in the morning. Standing up. In the dark.",
          say="[slowly, realising with dread] Wednesday. Four in the morning. Standing up. In the dark.",
          do=pov("clive_horror", None, label="Inside the fridge", art=PF, lean=.2), hold=.6),
    beat("jazz", "Cheese on toast?", do=pov("jazz_offer", "clive", hands="hands_clive_cheese", show=.3, sfx="crunch", art=PK, lean=.14), hold=.6),
    beat("clive", "Next time: I give Jazz a copy of the rota. It turns out it isn't a copy. The lessons are at dunderquest dot com, slash learn, slash javascript.",
         say="Next time: I give Jazz a copy of the rota. It turns out it isn't a copy. The lessons are at dunder quest dot com, slash learn, slash javascript.",
         do=outro(K, [C("fold", 88), J("haul", 440)], "The Spare Key", "Copies, closures and this.")),
    think("jazz", "Four slices. In the dark. Respect.", do=None),
]

write("javascript-fridge", 2, beats, snippets,
      title="JavaScript Arrays & Objects Explained: map, filter, find, sort and reduce",
      summary="Objects, arrays and the methods you'll use every day: destructuring, optional chaining, map, filter, find, why sort puts 100 before 21, and reduce.",
      story="Eight slices of cheese went into the fridge and one is left, so Clive puts the fridge on the computer to find out who did it.",
      thumb=["WHY IS 100", "BEFORE 21?", "map · filter · sort · A parody of Peep Show"], thumb_thought="“I count the cheese.”",
      thumb_cast=[["clive_horror", 420]], thumb_art=PF,
      thumb_alt="Pixel art seen from inside a fridge: Clive, a thin office worker in a blue jumper and red tie, stares in with wide, horrified eyes.",
      tags=["javascript arrays", "javascript objects", "javascript map filter reduce", "javascript sort numbers", "array methods", "javascript destructuring", "optional chaining", "javascript find", "javascript reduce", "javascript for beginners", "learn javascript", "Dunder Quest"],
      hashtags="#JavaScript #LearnToCode #WebDevelopment", level="intermediate")
