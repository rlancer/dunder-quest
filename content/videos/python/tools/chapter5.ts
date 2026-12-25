// Chapter 5: the duel. yield, next, a generator that reads slips and skips the bad ones, and a dictionary of votes.
import { C, R, S, T, Vil, code, look, on, prop, say, scene, to, viz, write } from "./series.ts";

const SCOUT = ["def scout():", "    yield 'It is far'", "    yield 'It is near'", "    yield 'It is here'", "", "gerald = scout()"];
const snippets = {
  ready: { code: [...SCOUT, "print(next(gerald))"], out: "It is far" },
  over: { code: ["reports = scout()", "for report in reports:", "    print(report)", "", "print(next(reports))"], uses: "ready", out: "It is far\nIt is near\nIt is here", err: "StopIteration" },
  polite: { code: ["reports = scout()", "print(len(list(reports)))", "print(next(reports, 'Gone home'))"], uses: "ready", out: "3\nGone home", doodle: "none" },
  slip: { code: ["name, cows = 'snail,3'.split(',')", "cows = int(cows)", "print(name, cows)"], out: "snail 3", doodle: "snail" },
  moo: { code: ["name, cows = 'moo'.split(',')"], err: "ValueError: not enough values to\nunpack (expected 2, got 1)", doodle: "none" },
  votes: { code: ["def votes(slips):", "    for slip in slips:", "        try:", "            name, cows = slip.split(',')", "            cows = int(cows)", "        except ValueError:", "            continue", "        yield name, cows"], out: "" },
  count: { code: ["slips = ['snail,3', 'moo', 'knight,1', 'snail,2']", "totals = {}", "for name, cows in votes(slips):", "    totals[name] = totals.get(name, 0) + cows", "print(totals)"], uses: "votes", out: "{'snail': 5, 'knight': 1}" },
};
const RT = (r?: string | null, t?: string | null) => [R(620, r), T(1120, t)];
const gerald = (x: number, pose = "idle", o: any = {}) => ({ ...Vil(3, x, pose, o), who: "villager3g" });

// 1. yield
say("errol", "Chapter the fifth. Dawn. The duel.", scene("hills", [R(420, "fear"), S(1440, null, { flip: true, s: 1.1 })], { slam: { at: .2, title: "The Duel", sub: "in which a knight yields", dur: 2.8 }, sounds: [[.2, "fanfare"]] }), { say: "[gravely] Chapter the fifth. Dawn. The duel.", chapter: "What yield does" });
say("render", "How far off is it? I can't look.", scene("hills", [R(620, "think", { face: { eye: "shut" } }), T(1180, "idle", { flip: true })], { cams: [look(890, 440, 1.15)] }), { say: "[whimpering] How far off is it? I can't look." });
say("tom", "I've sent Gerald up the tower. He's a generator.", scene("hills", [R(620, "think"), T(1180, null, { flip: true })], { cams: [look(890, 440, 1.15)] }));
say("render", "He's a Gerald.", scene("hills", [R(560, "hips"), gerald(900, "wave"), T(1240, "idle", { flip: true })], { cams: [look(890, 440, 1.15)] }), { say: "[confused] He's a Gerald.", hold: .4 });
say("tom", "It looks like a function. But where you'd write return, he says yield.", code("ready", "A generator", RT("read", null), { type: [{ at: .1, n: 4 }], focus: [{ at: "yield", lines: [2, 3, 4] }], sounds: [[.1, "quill"]] }));
say("render", "NEVER! A knight never yields!", scene("hills", [R(620, "hero"), T(1180, "idle", { flip: true })], { cams: [on("render", 1.35, 0, { dy: 30 })], sounds: [[0, "fanfare"]] }), { say: "[heroic, shouting] NEVER! A knight NEVER yields!" });
say("tom", "That's surrendering.", scene("hills", [R(620, "hero"), T(1180, "slump", { flip: true })], { cams: [on("tom", 1.45, 0, { dy: 60 })] }), { say: "[wearily] That's surrendering.", hold: .2 });
say("colin", "Return means you're finished. You go home. Yield means you stop, you hand something over, and then you get up again, and carry on from where you stopped.", scene("hills", [R(560, "think", { cues: to(["Yield", "sad"], ["get", "gasp"]) }), C(1240, null, { flip: true, cues: to(["Yield", "sly"], ["carry", "idle"]) })], { cams: [look(900, 440, 1.1), on("colin", 1.6, "Yield", { slow: 5 })] }));
say("render", "That's the most beautiful thing I've ever heard.", scene("hills", [R(560, "sad"), C(1240, "bored", { flip: true })], { cams: [on("render", 1.7)], sounds: [[.2, "choir"]] }), { say: "[tearfully, moved] That's... the most beautiful thing I've ever heard.", hold: .5 });
say("tom", "Now call him.", code("ready", "A generator", RT("idle", "point"), { type: [{ at: -9, n: 4 }, { at: 0, n: 6 }], focus: [{ at: .2, lines: 6 }], sounds: [[0, "quill"]] }));
say("render", "GERALD! ...Nothing's happened.", viz("scout", "gerald = scout()", {}, {}), { say: "[shouting] GERALD! [pause] ...Nothing's happened.", hold: .3 });
say("tom", "Calling him only gets him ready. He won't take a step until you ask for the next one.", viz("scout", "asleep, until you ask", {}, {}));

// 2. next
say("render", "Next!", code("ready", "Ask for the next one", RT("point", "idle"), { type: [{ at: -9, n: 6 }, { at: 0, n: 7 }], focus: [{ at: 0, lines: 7 }], sounds: [[0, "quill"]] }), { chapter: "next, and running out" , hold: .5 });
say("colin", "It is far.", viz("scout", "next(gerald)", { a: 0 }, { sounds: [[.3, "ding"]] }), { hold: .8 });
say("render", "Ha! Plenty of time! Next!", viz("scout", "next(gerald)", { a: -9 }, {}));
say("colin", "It is near.", viz("scout", "next(gerald)", { a: -9, b: 0 }, { sounds: [[.3, "ding"]] }), { hold: .8 });
say("render", "Next?", viz("scout", "next(gerald)", { a: -9, b: -9 }, {}), { say: "[nervously] ...Next?" });
say("colin", "It is here.", viz("scout", "next(gerald)", { a: -9, b: -9, c: 0 }, { sounds: [[.3, "thunder"]] }), { say: "[ominous, flat] It is here.", hold: .5 });
say("tom", "He carries on from where he stopped. And a for loop will ask for you, until there isn't a next.", code("over", "A for loop asks for you", RT("fear", null), { type: [{ at: -9, n: 1 }, { at: "for", n: 3 }], focus: [{ at: "loop", lines: 2 }], sounds: [["for", "quill"]] }));
say("render", "And if I ask anyway? NEXT!", code("over", "A for loop asks for you", RT("angry", "idle"), { type: [{ at: -9, n: 3 }, { at: "NEXT", n: 5 }], focus: [{ at: "NEXT", lines: 5 }], sounds: [["NEXT", "quill"]] }));
say("colin", "Stop iteration.", code("over", "A for loop asks for you", RT("gasp", "idle"), { out: 0, focus: [{ at: 0, lines: 5 }], sounds: [[0, "scroll"]] }), { say: "[flatly] Stop iteration.", hold: .2 });
say("tom", "He's run out. He's gone home for his dinner. You only get to go through him once.", viz("scout", "nobody up there", { a: -9, b: -9, c: -9, gone: "home" }, {}));
say("tom", "So give next something to say instead.", code("polite", "Once, and once only", RT("think", null), { type: [{ at: -9, n: 1 }, { at: 0, n: 3 }], focus: [{ at: "say", lines: 3 }], sounds: [[0, "quill"]] }));
say("colin", "Three reports. Gone home.", code("polite", "Once, and once only", RT("sad", "idle"), { out: 0, focus: [{ at: 0, lines: 2 }, { at: "Gone", lines: 3 }], sounds: [[0, "scroll"]] }), { hold: .3 });

// 3. The duel, and a slip
say("errol", "And so they faced each other, upon the hill.", scene("hills", [R(420, "sword"), S(1400, null, { flip: true, s: 1.15 })], { cams: [look(900, 430, 1)], sounds: [[0, "choir"]] }), { chapter: "Reading one slip", hold: 1 });
say("render", "Any last words, beast?", scene("hills", [R(420, "sword"), S(1400, null, { flip: true, s: 1.15 })], { cams: [on("render", 1.6)] }), { say: "[trembling, trying to sound brave] Any last words, beast?", hold: .3 });
say("errol", "It had not, as yet, had any first ones.", scene("hills", [S(1000, null, { flip: true, s: 1.4 })], { cams: [look(980, 560, 1.3)] }), { say: "[drily] It had not, as yet, had any first ones.", hold: .7 });
say("tom", "STOP! There'll be no fighting. The village has had a vote.", scene("hills", [R(420, "gasp"), T(900, "angry", { from: "left", speed: 2.2 }), S(1480, null, { flip: true, s: 1.1 })], { cams: [look(900, 430, 1)] }), { say: "[shouting, out of breath] STOP! There'll be no fighting! The village has had a vote." });
say("render", "Me, or a SNAIL? Ha! Read them out!", scene("hills", [R(560, "both", { cues: to(["Ha", "hero"]) }), T(1160, "idle", { flip: true })], { cams: [on("render", 1.45, 0, { dy: 20 })] }));
say("tom", "Each slip's a name, a comma, and how many cows they've got. A vote for every cow.", code("slip", "One slip", RT("read", null), { type: [{ at: .2, n: 1 }], focus: [{ at: "comma", lines: 1 }], sounds: [[.2, "quill"]] }));
say("tom", "Split it at the comma, and you've two bits of text. Int turns the cows into a number.", code("slip", "One slip", RT("read", null), { type: [{ at: -9, n: 1 }, { at: "Int", n: 3 }], focus: [{ at: 0, lines: 1 }, { at: "Int", lines: 2 }], sounds: [["Int", "quill"]] }));
say("colin", "Snail. Three.", code("slip", "One slip", RT("gasp", "idle"), { out: 0, focus: [{ at: 0, lines: 3 }], sounds: [[0, "scroll"]] }));
say("render", "One rogue. One rogue, with cows. Next! This one says... moo.", scene("hills", [R(560, "declare", { cues: to(["Next", "read"], ["moo", "think"]) }), T(1160, "idle", { flip: true })], { props: [prop("item", 860, 400, ["slip", 2.6], { at: "This", front: true }), prop("words", 860, 430, ["moo", 110], { at: "This", front: true, plain: true })], cams: [look(850, 430, 1.2)] }), { say: "[dismissive] One rogue. One rogue, with cows. Next! This one says... [baffled] moo." });
say("colin", "Value error. I wanted two things. I got moo.", code("moo", "moo", RT("shrug", "idle"), { type: [{ at: -9, n: 1 }], out: 0, sounds: [[0, "scroll"]] }), { say: "[deadpan] Value error. I wanted two things. I got moo.", hold: .3 });
say("tom", "I said a vote for every cow. Some of the cows misunderstood.", scene("hills", [R(560, "hips"), T(1160, "shrug", { flip: true })], { cams: [on("tom", 1.45, 0, { dy: 60 })] }), { say: "[embarrassed] I said, a vote FOR every cow. Some of the cows... misunderstood.", hold: .7 });

// 4. The generator that skips
say("tom", "So put it all in one generator. Try to read the slip. If it's a moo, continue. If it's good, yield it.", code("votes", "Skip the moos", RT("read", null), { type: [{ at: 0, n: 2 }, { at: "Try", n: 5 }, { at: "moo", n: 7 }, { at: "good", n: 8 }], focus: [{ at: "Try", lines: [3, 4, 5] }, { at: "moo", lines: [6, 7] }, { at: "good", lines: 8 }], sounds: [["Try", "quill"], ["moo", "quill"], ["good", "quill"]] }), { chapter: "A generator that skips the bad ones" });
say("render", "One at a time? There could be MILLIONS!", scene("hills", [R(560, "both"), C(1240, "idle", { flip: true })], { cams: [on("render", 1.5)] }));
say("colin", "That's why. I only ever hold one. I haven't got hands.", viz("stream", "one at a time, however many there are", { go: .1 }, { sounds: [[.1, "whoosh"], [1.2, "whoosh"], [2.3, "whoosh"]] }), { say: "[matter-of-fact] That's why. I only ever hold one. [pause] I haven't got hands.", hold: 1.4 });

// 5. The count
say("tom", "And now, the count. For every vote, get the total so far, or zero, and add the cows.", code("count", "The count", RT("think", null), { type: [{ at: 0, n: 2 }, { at: "every", n: 5 }], focus: [{ at: "every", lines: 3 }, { at: "get", lines: 4 }], sounds: [[0, "quill"], ["every", "quill"]] }), { chapter: "Counting the votes" });
say("colin", "Snail, five. Knight, one.", code("count", "The count", RT("gasp", "idle"), { out: 0, focus: [{ at: 0, lines: 5 }], sounds: [[0, "scroll"], ["Knight", "sad"]] }), { hold: .5 });
say("render", "ONE? Who voted for me?", scene("hills", [R(560, "gasp"), T(1160, "idle", { flip: true })], { cams: [on("render", 1.6)] }), { say: "[wounded] ONE? [small voice] Who voted for me?" });
say("tom", "It's a secret ballot.", scene("hills", [R(560, "sad"), T(1160, "cross", { flip: true })], { cams: [on("tom", 1.45, 0, { dy: 60 })] }), { say: "[solemnly] It's a secret ballot.", hold: .3 });
say("colin", "It was Gerald.", scene("hills", [R(420, "gasp"), gerald(860, "wave"), C(1300, "bored", { flip: true })], { cams: [look(880, 440, 1.12)] }), { hold: .4 });
say("errol", "It was his only cow.", scene("hills", [R(480, "sad"), gerald(900, "wave")], { cams: [look(800, 470, 1.25), on("villager3g", 1.7, .1, { slow: 2.4 })], roundel: "right" }), { say: "[softly, touched] It was his only cow.", hold: .9 });
say("errol", "So Sir Render did what no knight had ever done.", scene("hills", [R(520, "sad", { cues: [{ at: "did", x: 720, speed: .4 }] }), S(1300, null, { flip: true, s: 1.2 })], { cams: [look(940, 450, 1.12)] }), { say: "[hushed] So Sir Render did what no knight had ever done." });
say("render", "I yield.", scene("hills", [R(720, "kneel", { cues: [{ at: .1, y: 930, dur: .35 }] }), S(1300, null, { flip: true, s: 1.2 })], { cams: [look(940, 470, 1.12)], sounds: [[.35, "thud"]] }), { say: "[quietly, voice breaking] I... I yield.", hold: 1.3 });
say("snail", "Excuse me. You dropped this.", scene("hills", [R(720, "kneel", { y: 930, cues: to([.4, "gasp"]) }), S(1240, null, { flip: true, s: 1.2 })], { cams: [look(1010, 540, 1.45)], sounds: [[0, "choir"]] }), { say: "[gently, politely] Excuse me. [pause] You dropped this.", hold: 1.2 });
say("render", "What?", scene("hills", [R(720, "gasp", { y: 930 })], { cams: [look(740, 560, 1.8)] }), { say: "[stunned] What?" });
say("snail", "Your glove. I've been trying to give it back. You're very fast.", scene("hills", [R(720, "gasp", { y: 930, cues: to(["fast", "sad"]) }), S(1240, null, { flip: true, s: 1.2 })], { cams: [look(1180, 600, 1.7), look(1000, 520, 1.3, "fast")] }), { say: "[kindly] Your glove. I've been trying to give it back. [admiringly] You're very fast.", hold: .8 });
say("render", "Nobody has EVER said that to me.", scene("hills", [R(720, "sad", { y: 930, props: { gloved: true } }), S(1240, null, { flip: true, s: 1.2, props: { glove: false } })], { cams: [look(840, 560, 1.7)] }), { say: "[sobbing with joy] Nobody has EVER said that to me!", hold: .4 });
say("errol", "And Sir Render, having yielded, got up again, and carried on, from where he had stopped.", scene("hills", [R(720, "sad", { y: 930, props: { gloved: true }, cues: [{ at: "got", y: 806, dur: .5, pose: "idle" }, { at: "carried", pose: "hips", x: 1500, speed: .5 }] }), S(1240, null, { flip: true, s: 1.2, props: { glove: false } })], { cams: [look(960, 440, 1.05)], sounds: [["got", "fanfare"]] }), { hold: .5 });
say("colin", "See? Generator.", scene("hills", [C(900, "sly")], { cams: [on("colin", 1.6)] }), { hold: .3 });
say("tom", "Run Gerald yourself, for free, at dunderquest dot com slash learn slash python.", { ...scene("hills", [T(240, "explain"), S(1440, null, { flip: true, s: .9, props: { glove: false } })]), kind: "outro" });
say("errol", "Next time, a man in the market has opinions about Rust.", { ...scene("hills", [T(240, "idle"), S(1440, null, { flip: true, s: .9, props: { glove: false } })]), kind: "outro" });
say("colin", "Like and subscribe. Next.", { ...scene("hills", [T(240, "idle"), C(1500, null, { flip: true })]), kind: "outro" });

write("python-generators-ledger", {
  episode: 5, level: "advanced", snippets, music: "games/dunder-quest/assets/audio/music_gorge.ogg",
  title: "Python yield Explained by a Knight Who Refuses to Yield (Generators, next)",
  summary: "What yield really does, why calling a generator runs nothing, next and StopIteration, and a real generator that reads messy text one line at a time, skips the bad ones and feeds a dictionary of totals.",
  story: "Sir Render finally duels the snail, and it goes to a vote.",
  thumb: { back: "hills", lines: [["I NEVER", 70, 350, 230, "#fffaf0"], ["YIELD", 66, 620, 310, "#f4d675"], ["yield 'It is here'", 78, 770, 100]], chars: [R(940, "sword", { flip: false, s: 1, y: 860 }), S(1580, null, { flip: true, s: 1.15, y: 860 })] },
  thumbAlt: "A medieval manuscript painting: a knight with a ginger moustache points his sword at a calm, haloed snail that's holding a gauntlet.",
  tags: ["python yield", "python generators", "python yield vs return", "python next", "python StopIteration", "python generator function", "python parse text", "advanced python", "python tutorial", "coding comedy", "Dunder Quest"],
  hashtags: "#Python #LearnPython #Coding",
});
