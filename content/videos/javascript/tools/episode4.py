#!/usr/bin/env python3
"""Peep Scope, episode 4: In a Minute (lessons 9 and 10). Writes javascript-in-a-minute/video.json; series.py says how."""
from series import *

K, PS, BA, H, PH = "sink", "pov_sink", "bathroom", "hall", "pov_hall"
snippets = {
    "later": snip("later", "Later means after this"),
    "block": snip("blocking", "A busy loop holds everybody up"),
    "micro": snip("microtasks", "Promises go before timers"),
    "async": snip("async-await", "Wait for the answer"),
    "reject": snip("rejected", "A broken promise"),
    "all": snip("promise-all", "Start them all, then wait"),
    "settled": snip("all-settled", "Hear from everybody"),
}
C1, C2, C3, C4 = "setTimeout and the event loop", "Blocking, and what runs first", "Promises, async and await", "Promise.all and allSettled"

beats = [
    # 1. Timers
    think("clive", "I asked him to do the washing-up. He said, in a minute. That was Tuesday.", chapter=C1,
          say="[weary] I asked him to do the washing-up. He said, in a minute. That was TUESDAY.", do=pov("jazz_vacant", "clive", art=PS), hold=.35),
    think("jazz", "In a minute isn't a time. It's more of a feeling.", do=pov("clive_weary", "jazz", art=PS), hold=.35),
    beat("clive", "Jazz. The washing-up.", do=scene(K, [C("apron", 92), J("slouch", 412)], "Peep Scope", "Episode 4: In a Minute", sfx="slap", parody=PARODY, slam=2.2), hold=.7),
    beat("jazz", "I'm literally just about to.", do=scene(K, [C("apron", 175), J("shrug", 352)], zoom=1)),
    beat("clive", "This is you in JavaScript. setTimeout means, do this later. And look how much later. Zero milliseconds.",
         say="This is you in JavaScript. Set timeout means, do this later. And look how much later. Zero milliseconds.",
         do=split("later", "clive_apron", "Do this later", "After 0 milliseconds.", [2], "type", art=K)),
    beat("clive", "But zero still means, once everything that's running now has finished. So I ask, I wait, and only then does Jazz get up.",
         do=split("later", "clive_fold", "Later means after this", "The timer goes in a queue.", [4, 5, 6], art=K)),
    beat("jazz", "But I do get up.", do=scene(K, [C("fold", 175), J("gloves", 352)], zoom=1), hold=.3),

    # 2. Blocking
    beat("clive", "Because JavaScript does one thing at a time. It's a flat with one bathroom.", chapter=C2,
         do=scene(H, [C("queue", 205)], "One bathroom", "JavaScript does one thing at a time.", sfx="whoosh", slam=2)),
    think("jazz", "He's been out there forty minutes. But you can't rush volume.", say="[blissful] He's been out there forty minutes. But you can't RUSH volume.",
          do=act("scene", BA, chars=[J("dryer", 290, flip=False)], head="jazz", zoom=0, sfx="blink"), hold=.35),
    beat("clive", "My timer was due in ten milliseconds. But this loop hogs the bathroom for two hundred. So the timer has to wait.",
         do=split("block", "clive_queue", "A loop blocks everything", "The timer can't interrupt it.", [3, 5, 7], "type", art=H)),
    beat("clive", "On a web page, clicks and typing wait too. That's what a frozen page is.", do=split("block", "clive_queue", "That's a frozen page", "Clicks wait in the same queue.", [7], "slap", art=H)),
    beat("jazz", "So who gets the bathroom next?", do=scene(H, [C("queue", 175), J("shrug", 352)], zoom=1)),
    beat("clive", "Promises get to push in. First the code that's running. Then promises. Then timers.",
         do=split("micro", "clive_fold", "Promises jump the queue", "now, promise, timer.", [4, 5, 6], "type", art=H)),

    # 3. Promises
    beat("jazz", "All right. I promise I'll do it tonight.", chapter=C3, say="[solemnly] All right. I PROMISE I'll do it tonight.", do=pov("jazz_promise", "clive", art=PS), hold=.3),
    beat("clive", "An async function gives you a promise straight away. That isn't clean plates. It's a promise of clean plates.",
         do=split("async", "clive_apron", "You get a promise first", "Not the value. Not yet.", [3, 8], "type", art=K)),
    beat("jazz", "So it's the thought that counts.", do=scene(K, [C("apron", 175), J("slouch", 352)], zoom=1), hold=.25),
    beat("clive", "No. Await waits for it to settle, and then hands you the value. While you're waiting, other code can get on with things.",
         do=split("async", "clive_fold", "await gets the value", "Inside async, or at a module's top level.", [4, 5, 9], art=K)),
    think("clive", "So I'm awaiting. I've brought a chair.", say="[very still] So I'm awaiting. I've brought a chair.",
          do=scene(K, [C("wait", 250)], "Four hours later", "Status: pending.", sfx="whoosh", zoom=0, slam=1.6, head="clive"), hold=.6),
    beat("jazz", "Bad news. There's no sponge.", do=scene(K, [C("wait", 175), J("gloves", 352)], zoom=1, sfx="blink"), hold=.3),
    beat("clive", "And that's a rejected promise. Await throws the error right where you're waiting, so you can catch it.",
         do=split("reject", "clive_wait", "A broken promise", "try and catch work as usual.", [2, 6, 8], "slap", art=K)),

    # 4. Several at once
    beat("clive", "There are three jobs. Await them one by one, and the times add up. Start them all, await Promise dot all, and it's only as long as the slowest.", chapter=C4,
         do=split("all", "clive_apron", "Start them together", "Three waits of 200 ms, in about 200 ms.", [4, 5], "whoosh", art=K)),
    beat("jazz", "What if one of them goes wrong?", do=scene(K, [C("apron", 175), J("shifty", 352)], zoom=1)),
    beat("clive", "Then Promise dot all rejects. If you want to hear how every one of them went, use allSettled.",
         say="Then Promise dot all rejects. If you want to hear how every one of them went, use all settled.",
         do=split("settled", "clive_fold", "allSettled reports on all", "Each one has a status.", [6, 7], "type", art=K)),
    beat("clive", "Bins, fulfilled. Dishes, rejected. Reason: fell asleep.", do=split("settled", "clive_apron", "Fulfilled, or rejected", "With a value, or a reason.", [2, 3, 8], "slap", art=K)),
    think("jazz", "I wasn't asleep. I was pending.", do=act("pov", PS, chars=[{"who": "clive_suspect"}], head="jazz", sfx="blink"), hold=.4),
    think("clive", "It's Tess. She said maybe, in March. And now it's settled. Rejected. But she did give a reason.",
          say="[softly] It's Tess. She said maybe, in March. And now... it's settled. [bleakly] Rejected. But she did give a reason.",
          do=pov("jazz_asleep", "clive", hands="hands_clive_phone", show=.62, art=PS), hold=.6),
    beat("jazz", "Cheer up. The washing-up's done.", do=scene(K, [C("moved", 175), J("gloves", 352)], zoom=1), hold=.2),
    beat("clive", "Done? Really done?", say="[hopeful, disbelieving] Done? REALLY done?", do=scene(K, [C("moved", 175), J("gloves", 352)], zoom=0), hold=.25),
    beat("jazz", "Paper plates.", say="[proudly] Paper plates.", do=pov("jazz_plates", "clive", art=PS, sfx="till", lean=.14), hold=.7),
    beat("clive", "Next time: the landlady's coming, and she wants everything on a website. The lessons are at dunderquest dot com, slash learn, slash javascript.",
         say="Next time: the landlady's coming, and she wants everything on a website. The lessons are at dunder quest dot com, slash learn, slash javascript.",
         do=outro(K, [C("apron", 88), J("paper", 440)], "The Inspection", "fetch, errors, and a form of your own.")),
    think("jazz", "There's a fork in that sink from before I moved in.", do=None),
]

write("javascript-in-a-minute", 4, beats, snippets,
      title="JavaScript Async Explained: Event Loop, Promises, async/await & Promise.all",
      summary="Why setTimeout with 0 still waits, what freezes a page, why promises run before timers, and how to use async and await, catch a rejection, and wait for several things at once.",
      story="Jazz promises to do the washing-up in a minute, and Clive awaits.",
      thumb=["0 MS IS", "NOT NOW", "async · await · A parody of Peep Show"], thumb_thought="“He said, in a minute. That was Tuesday.”",
      thumb_cast=[["jazz_plates", 405]], thumb_art=PS,
      thumb_alt="Pixel art seen through Clive's eyes: Jazz, a shaggy blond would-be rock star, proudly holds up a stack of paper plates between two towering heaps of dirty dishes.",
      tags=["javascript async await", "javascript promises", "javascript event loop", "settimeout 0", "promise.all", "promise.allsettled", "microtasks", "async javascript tutorial", "javascript try catch", "javascript tutorial", "learn javascript", "Dunder Quest"],
      hashtags="#JavaScript #AsyncAwait #WebDevelopment", level="advanced")
