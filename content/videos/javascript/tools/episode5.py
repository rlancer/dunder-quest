#!/usr/bin/env python3
"""Peep Scope, episode 5, the finale: The Inspection (lessons 11 and 12). Writes javascript-inspection/video.json."""
from series import *

F, PF, L, PL, E = "flat", "pov_flat", "landing", "pov_landing", "empty"
snippets = {
    "get": snip("get-json", "Ask, then read"),
    "ok": snip("check-ok", "Check response.ok"),
    "post": snip("post-json", "Send some JSON"),
    "time": snip("timeout", "Don't wait for ever"),
    "html": snip("form-html", "The page"),
    "submit": snip("submit", "Answer the form yourself"),
    "text": snip("text-not-html", "Show text as text"),
}
C1, C2, C3, C4 = "fetch and JSON", "404s, POST and timeouts", "A form in the page", "textContent, not innerHTML"

beats = [
    # 1. fetch
    think("clive", "It's the landlady. She's a day early, and she's brought a clipboard. Nobody ever brought a clipboard to say well done.", chapter=C1,
          say="[terrified whisper] It's the landlady. She's a day early, and she's brought a CLIPBOARD. Nobody ever brought a clipboard to say well done.",
          do=pov(None, "clive", art="peephole", lean=.1), hold=.35),
    think("jazz", "If we stay completely still, legally, we're not in.", say="[whispering] If we stay completely still... legally, we're not in.",
          do=pov("clive_horror", "jazz", art=PF), hold=.35),
    beat("clive", "Jazz. She wants the rent records on a website. Now.", do=scene(F, [C("hide", 92), J("cushion", 412)], "Peep Scope", "Episode 5: The Inspection", sfx="slap", parody=PARODY, slam=2.6)),
    beat("clive", "So, fetch. It asks a server for something. The first await is for the answer to start arriving. The second is for all of it, read as JSON.",
         say="So, fetch. It asks a server for something. The first await is for the answer to start arriving. The second is for all of it, read as Jason.",
         do=split("get", "clive_laptop", "fetch asks a server", "Two waits: the answer, then its body.", [1, 2], "type", art=F)),
    beat("clive", "Name, Jazz. Paid, zero.", do=split("get", "clive_laptop", "One flatmate, as an object", "Jazz 0.", [4], "slap", art=F)),
    beat("jazz", "It's weird hearing it from a server.", do=scene(F, [C("laptop", 172), J("slouch", 352)], zoom=1), hold=.3),

    # 2. HTTP errors, POST and timeouts
    beat("jazz", "Look up Tess, then.", chapter=C2, do=scene(F, [C("laptop", 172), J("bag", 372)], zoom=1), hold=.2),
    beat("clive", "Four oh four. Not found. And fetch thinks that went well. It asked, and it got an answer. The answer was no.",
         do=split("ok", "clive_laptop", "404: Not Found", "fetch doesn't call that an error.", [8, 10], "slap", art=F)),
    beat("clive", "So check response dot okay yourself, and throw if it isn't.", do=split("ok", "clive_laptop", "Check response.ok", "True for 200 to 299.", [3], art=F)),
    think("clive", "She's not undefined. She's not pending. She's not found.", say="[bleakly] She's not undefined. She's not pending. She's... not found.",
          do=pov("jazz_guilty", "clive", hands="hands_clive_laptop", show=.55, art=PF), hold=.5),
    beat("jazz", "Put me down for twenty. I've got twenty.", do=scene(F, [C("laptop", 172), J("laptop", 352)], zoom=1)),
    beat("clive", "That's a POST. Say that it's JSON, and turn the object into text with JSON dot stringify. Two oh one. Created.",
         say="That's a post. Say that it's Jason, and turn the object into text with Jason dot stringify. Two oh one. Created.",
         do=split("post", "clive_laptop", "POST sends something", "201 means it was created.", [2, 3, 4, 7], "till", art=F)),
    beat("jazz", "While she's here, did we ever hear back about the boiler?", do=scene(F, [C("moved", 172), J("shrug", 352)], zoom=1)),
    beat("clive", "Not since 2019. Fetch will wait a very long time as well, unless you give it a limit. AbortSignal dot timeout.",
         say="Not since twenty nineteen. Fetch will wait a very long time as well, unless you give it a limit. Abort signal dot timeout.",
         do=split("time", "clive_laptop", "Give up in good time", "Here, after 50 milliseconds.", [2, 4], "type", art=F)),

    # 3. The form
    beat("clive", "Now her form. Every box gets a name. A button. And an empty line, for the answer.", chapter=C3,
         do=split("html", "clive_laptop", "The page", "Names are how the script finds each box.", [2, 3, 4, 6], "whoosh", art=F)),
    beat("clive", "Listen for submit, on the form. And preventDefault first, or the browser loads a new page and your answer's gone.",
         say="Listen for submit, on the form. And prevent default first, or the browser loads a new page and your answer's gone.",
         do=split("submit", "clive_laptop", "Handle submit yourself", "Pressing Enter works too.", [4, 5], "type", art=F)),
    beat("clive", "Read the boxes by name. They're always text, so, Number. Then write the answer on the page. Jazz owes four hundred and thirty pounds.",
         do=split("submit", "clive_laptop", "Read it, work it out, show it", "Text in, a sum, text out.", [6, 7, 8], "slap", art=F)),
    think("jazz", "I've watched him make a whole website, and all it does is know what I did.", do=pov("clive_suspect", "jazz", art=PF), hold=.45),

    # 4. innerHTML, and the end
    beat("jazz", "I've typed my name in bold. With the pointy brackets.", chapter=C4, do=scene(F, [C("laptop", 172), J("laptop", 352)], zoom=1)),
    beat("clive", "textContent shows exactly what he typed. Pointy brackets and all.", say="Text content shows exactly what he typed. Pointy brackets and all.",
         do=split("text", "clive_laptop", "textContent is safe", "It's only ever text.", [3, 4], "type", art=F)),
    beat("clive", "innerHTML would build it. And if a stranger types HTML, it could run their code in your page. So never use it for what people type.",
         say="Inner H T M L would build it. And if a stranger types H T M L, it could run their code in your page. So never use it for what people type.",
         do=split("text", "clive_hide", "innerHTML builds what it's given", "That's cross-site scripting: XSS.", [5, 6], "slap", art=F)),
    beat("clive", "Right. She's got the page. And it says that somebody hasn't paid at all.", do=scene(L, [C("laptop", 250)], "The inspection", "The rent, for everybody.", zoom=0, sfx="whoosh", slam=1.7), hold=.3),
    think("clive", "It's me. It's undefined. I never did put myself in the book.", say="[horrified] It's me. It's UNDEFINED. I never did put myself in the book.",
          do=pov(None, "clive", art="peephole", lean=.2), hold=.5),
    beat("jazz", "It's all right. I paid it. Yours and mine.", say="[gently] It's all right. I paid it. Yours and mine.", do=pov("jazz_cash", "clive", art=PF), hold=.4),
    beat("clive", "Jazz. That's nine hundred pounds.", say="[moved] Jazz. That's nine hundred POUNDS.", do=scene(F, [C("moved", 172), J("money", 352)], zoom=0), hold=.3),
    think("clive", "Don't ask where he got it. Let it be a nice thing. Don't ask.", say="[to himself, urgently] Don't ask where he got it. Let it be a nice thing. Don't ask.",
          do=pov("jazz_cagey", "clive", art=PF), hold=.35),
    beat("clive", "Where did you get it?", do=scene(F, [C("fold", 172), J("shifty", 352)], zoom=0), hold=.4),
    beat("jazz", "I sold some jumpers.", do=scene(E, [C("hanger", 372)], lookAt=450, sfx="twang"), hold=1.1),
    beat("clive", "That's the course. Twelve lessons, one form, and no jumpers. It's all at dunderquest dot com, slash learn, slash javascript.",
         say="That's the course. Twelve lessons, one form, and no jumpers. It's all at dunder quest dot com, slash learn, slash javascript.",
         do=outro(F, [C("hanger", 88), J("bag", 440)], "Now build something", "Twelve free lessons, a quiz and a playground.", "THAT'S THE SERIES")),
    think("jazz", "He hasn't noticed the iron.", do=None),
]

write("javascript-inspection", 5, beats, snippets,
      title="JavaScript fetch, HTTP Errors & Forms: Build a Working Page, Safely",
      summary="Get JSON with fetch, handle a 404 that fetch thinks went fine, send a POST, give up on a slow server, and build a form in the page without letting strangers run code in it.",
      story="In the finale, the landlady arrives a day early and wants the rent on a website, and the book from episode 1 has one more surprise in it.",
      thumb=["404 ISN'T", "AN ERROR?", "fetch · forms · A parody of Peep Show"], thumb_thought="“She’s brought a clipboard.”",
      thumb_cast=[], thumb_art="peephole", thumb_pan=112,
      thumb_alt="Pixel art through a front door's peephole: a stern landlady with a grey perm, a plum raincoat and a clipboard glares into the lens on a wet Croydon walkway.",
      tags=["javascript fetch", "fetch api tutorial", "javascript 404 error", "response.ok", "javascript post request", "javascript form submit", "preventDefault", "innerHTML vs textContent", "xss javascript", "abortsignal timeout", "learn javascript", "Dunder Quest"],
      hashtags="#JavaScript #WebDevelopment #LearnToCode", level="advanced")
