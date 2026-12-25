#!/usr/bin/env python3
"""Peep Scope, episode 3: The Spare Key (lessons 7 and 8). Writes javascript-spare-key/video.json; series.py says how."""
from series import *

H, PH, B = "hall", "pov_hall", "bedroom"
snippets = {
    "same": snip("same-object", "Two names, one object"),
    "const": snip("const-object", "const locks the name"),
    "spread": snip("spread", "Copy with a change"),
    "shallow": snip("shallow-copy", "Spread copies one layer"),
    "block": snip("block-scope", "Names stay in their block"),
    "closure": snip("closure", "A key that counts"),
    "loop": snip("loop-variable", "Three keys, made in a loop"),
    "this": snip("this", "What's before the dot?", (2, 11)),
}
C1, C2, C3, C4 = "Copying objects: = and spread", "Shallow copy or structuredClone", "Scope and closures", "Loops, and what this means"

beats = [
    # 1. Copying objects
    think("clive", "I gave him his own copy of the chores rota. He took it the way you'd take a parking ticket.", chapter=C1,
          do=pov("jazz_smile", "clive", art=PH), hold=.35),
    think("jazz", "My name's on here six times. And there's a pen in my other hand. Those are just two facts.",
          say="[innocently, scheming] My name's on here SIX times. And there's a pen in my other hand. Those are just... two facts.",
          do=pov("clive_weary", "jazz", hands=f"hands_jazz_rota", show=.62, art=PH), hold=.35),
    beat("clive", "Jazz. Why does my rota say that I'm doing the bins?", say="[suspicious] Jazz. Why does MY rota say that I'm doing the bins?",
         do=scene(H, [C("rota", 92), J("rota", 412)], "Peep Scope", "Episode 3: The Spare Key", sfx="slap", parody=PARODY, slam=2.4)),
    beat("jazz", "No idea. I only wrote on my copy.", do=scene(H, [C("rota", 178), J("rota", 352, to(("copy", "jazz_shifty")))], zoom=1)),
    beat("clive", "Copy equals rota. That's what I wrote. But equals doesn't copy an object. It gives the same one a second name.",
         do=split("same", "clive_rota", "= doesn't copy", "Two names, one object.", [1, 2], "type", art=H)),
    beat("clive", "So you put my name on yours, and it went on mine. They were never two things.",
         do=split("same", "clive_rota", "Change one, change both", "=== says it's the same object.", [4, 5, 6], art=H)),
    beat("jazz", "So I fixed them both. You're welcome.", do=scene(H, [C("fold", 178), J("shrug", 352)], zoom=1), hold=.3),
    beat("clive", "And const won't save you. Const means the name can't be moved to another object. The object itself can still change.",
         do=split("const", "clive_fold", "const locks the name", "What's inside can still change.", [1, 3], "slap", art=H)),
    think("jazz", "He looks fine on the outside. But you can tell the object's changed.", do=pov("clive_horror", "jazz", art=PH), hold=.35),
    beat("clive", "What I wanted was this. Three dots. Spread. A new object, with everything from the old one, and then your changes on top.",
         do=split("spread", "clive_rota", "Spread makes a new object", "Later properties win.", [2], "type", art=H)),
    beat("clive", "Now yours says Clive, and mine still says Jazz.", do=split("spread", "clive_rota", "Two rotas at last", "The original hasn't changed.", [4], "slap", art=H)),

    # 2. Shallow copies
    beat("jazz", "Then why's my copy one job shorter? I only crossed it off yours.", chapter=C2,
         do=scene(H, [C("rota", 150), J("rota", 365)], "One layer down", "A copy with something shared.", sfx="whoosh", slam=1.8)),
    beat("clive", "Because spread only copies one layer. Your jobs are in an array, and both copies point at the same array. It's called a shallow copy.",
         do=split("shallow", "clive_fold", "A shallow copy", "The jazz array is still shared.", [1, 2, 5, 6], "type", art=H)),
    beat("clive", "structuredClone goes all the way down. New object, new array. So that one still has both your jobs.",
         say="Structured clone goes all the way down. New object, new array. So that one still has both your jobs.",
         do=split("shallow", "clive_rota", "structuredClone copies it all", "Every layer is new.", [3, 7], "slap", art=H)),
    think("clive", "I've lived with him for nine years. I keep waiting for the second layer.", do=pov("jazz_vacant", "clive", art=PH), hold=.5),

    # 3. Scope and closures
    beat("clive", "Which brings us to the spare key to my room. It's for emergencies.", chapter=C3,
         do=scene(H, [C("key", 150), J("slouch", 365)], "The spare key", "For emergencies.", sfx="whoosh", slam=1.8)),
    beat("clive", "First, curly brackets are walls. In here, mood is furious. Out here, mood is fine. Same name, two different variables.",
         do=split("block", "clive_fold", "Names stay in their block", "let and const live inside { }.", [1, 4, 5, 7], "type", art=H)),
    think("clive", "I'm fine. I'm outside the brackets, and I am fine.", say="[tightly] I'm fine. I'm outside the brackets, and I am FINE.",
          do=pov("jazz_smile", "clive", hands="hands_clive_key", show=.55, art=PH), hold=.35),
    beat("clive", "Now, the key. makeKey returns a function. That function keeps hold of uses, even after makeKey has finished. That's a closure.",
         say="Now, the key. Make key returns a function. That function keeps hold of uses, even after make key has finished. That's a closure.",
         do=split("closure", "clive_key", "A closure", "The inner function remembers uses.", [1, 2, 3], "type", art=H)),
    beat("clive", "Each key has its own count. And the only way to get at the number is to turn the key.",
         do=split("closure", "clive_key", "Each call makes a new one", "Two keys, two separate counts.", [6, 7], art=H)),
    think("jazz", "The key's been counting. This whole time, the key's been counting.", say="[dawning horror] The key's been counting. This whole time... the KEY'S been counting.",
          do=pov("clive_suspect", "jazz", art=PH, lean=.12), hold=.45),

    # 4. Loops and this
    beat("jazz", "Which one's mine? You had three cut.", chapter=C4, do=scene(H, [C("key", 178), J("key", 352)], zoom=1)),
    beat("clive", "In a loop. If I'd used var, all three keys would share one i, and they'd all say three. With let, each lap gets its own. Zero, one, two.",
         do=split("loop", "clive_key", "var shares, let doesn't", "Use let in a loop.", [3, 4, 6, 7], "type", art=H, )),
    beat("clive", "Yours has been used three times.", do=split("closure", "clive_key", "Jazz's key: 3 uses", "Clive's: 1.", [9, 10, 11], "slap", art=H)),
    beat("jazz", "They were emergencies.", do=scene(H, [C("key", 178), J("shifty", 352)], zoom=1), hold=.3),
    beat("clive", "Then why have I got an empty hanger?", do=scene(B, [C("hanger", 372)], lookAt=450, sfx="whoosh"), hold=.6),
    think("clive", "That's my jumper. He's in my jumper. He's in my tie.",
          say="[appalled whisper] That's my jumper. He's in my JUMPER. He's in my TIE.",
          do=pov("jazz_proud", "clive", sfx="twang", art=PH, lean=.14), hold=.35),
    beat("clive", "Is this mine?", do=scene(H, [C("fold", 178), J("dressed", 352)], zoom=0), hold=.15),
    beat("jazz", "Depends. This what?", do=scene(H, [C("fold", 178), J("dressed", 352, to((.5, "jazz_caught")))], zoom=1), hold=.35),
    beat("clive", "Annoyingly, he's right. In a method, this is whatever's before the dot when you call it. jazz dot shout. So this is Jazz.",
         do=split("this", "clive_fold", "this comes from the call", "Look at what's before the dot.", [3, 4, 9], "type", art=H)),
    beat("clive", "Take the function off on its own, and there's nothing before the dot. So this is undefined, and nobody knows whose it is.",
         do=split("this", "clive_hanger", "No dot, no this", "In modules and classes, it's undefined.", [7, 10], "slap", art=H)),
    think("jazz", "It's so soft. He irons it. Nobody's ever ironed me.", say="[blissful] It's so SOFT. He irons it. Nobody's ever ironed me.",
          do=pov("clive_horror", "jazz", art=PH), hold=.5),
    beat("jazz", "I'll wash it. I promise.", do=pov("jazz_bliss", "clive", art=PH, lean=.12), hold=.5),
    beat("clive", "Next time: what a promise actually is, and how long you can wait for one. The lessons are at dunderquest dot com, slash learn, slash javascript.",
         say="Next time: what a promise actually is, and how long you can wait for one. The lessons are at dunder quest dot com, slash learn, slash javascript.",
         do=outro(H, [C("hanger", 88), J("stroke", 440)], "In a Minute", "Timers, promises, async and await.")),
    think("clive", "It looks better on him.", say="[quietly devastated] It looks better on him.", do=None),
]

write("javascript-spare-key", 3, beats, snippets,
      title="JavaScript Copies, Closures & this Explained: Spread, structuredClone, Scope",
      summary="Why changing a copy changes the original, what spread doesn't copy, when to use structuredClone, how closures remember, var and let in loops, and what this points to.",
      story="Clive gives Jazz a copy of the chores rota and a spare key to his room, and neither turns out to be what he thought.",
      thumb=["NOT A", "COPY", "closures · this · A parody of Peep Show"], thumb_thought="“He’s in my jumper.”",
      thumb_cast=[["jazz_proud", 400]], thumb_art=PH,
      thumb_alt="Pixel art seen through Clive's eyes: Jazz, a shaggy blond would-be rock star, beams into the lens wearing Clive's blue jumper and red tie, both too small for him.",
      tags=["javascript closures", "javascript this keyword", "shallow copy vs deep copy", "structuredClone", "javascript spread operator", "javascript scope", "var vs let", "javascript objects", "copy object javascript", "javascript tutorial", "learn javascript", "Dunder Quest"],
      hashtags="#JavaScript #LearnToCode #WebDevelopment", level="intermediate")
