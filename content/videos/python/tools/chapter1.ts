// Chapter 1: Sir Render meets the snail. Variables, print, f-strings, lists, slices, if and else.
import { C, E, R, S, T, Vil, code, cut, look, on, prop, say, scene, to, viz, write } from "./series.ts";

const snippets = {
  value: { code: ["coins = 7", "print(coins)"], out: "7", doodle: "coins" },
  spend: { code: ["coins = 7", "coins = coins - 2", "print(coins)"], out: "5", doodle: "five" },
  quoted: { code: ["coins = 5", "print('coins')"], out: "coins" },
  fstring: { code: ["coins = 5", "print(f'Coins left: {coins}')"], out: "Coins left: 5" },
  first: { code: ["route = ['mill', 'wood', 'keep']", "print(route[1])"], out: "wood" },
  last: { code: ["route = ['mill', 'wood', 'keep']", "print(route[0])", "print(route[-1])"], out: "mill\nkeep" },
  slice: { code: ["route = ['mill', 'wood', 'keep']", "print(route[1:3])"], out: "['wood', 'keep']" },
  more: { code: ["coins = 5", "print(coins > 5)"], out: "False" },
  atleast: { code: ["coins = 5", "print(coins >= 5)"], out: "True" },
  bridge: { code: ["coins = 5", "bridge_open = True", "", "if coins >= 5 and bridge_open:", "    print('Cross')", "else:", "    print('Face the snail')"], out: "Cross" },
};
const pair = (r?: string | null, t?: string | null, rc: any[] = [], tc: any[] = []) => [R(610, r, { cues: rc }), T(1130, t, { cues: tc, flip: true })];

// 1. A snail approaches
say("errol", "Here begins the tale of the bravest knight in all the land.", scene("hills", [R(560, null, { from: "left", cues: to([2.4, "hero"]) })], { sounds: [[0, "fanfare"]] }), { chapter: "A snail approaches" });
say("render", "I fear nothing! No man! No beast! No... What is THAT?", [
  scene("hills", [R(560, null, { cues: to([0, "hero"], ["man", "declare"], ["What", "fear"]) }), S(1560, null, { flip: true, s: .42 })], { cams: [on("render", 1.5), look(900, 430, 1, "What")] })],
  { say: "[grandly] I fear NOTHING! No man! No beast! No... [horrified] What is THAT?", hold: .35 });
say("errol", "It was a snail.", scene("hills", [S(900, null, { flip: true, s: 1.5 })], { cams: [look(900, 500, 1), look(900, 560, 1.25, .3, { slow: 3 })], sounds: [[0, "choir"]] }), { hold: 1.1 });
say("render", "It has my gauntlet! That's a challenge! A duel to the DEATH! How long have I got?", scene("hills", [R(560, "fear", { cues: to(["challenge", "gasp"], ["DEATH", "trip"], ["How", "gasp"]) }), S(1540, null, { flip: true, s: .5 })], { cams: [on("snail", 2.2, 0, { dy: -20 }), on("render", 1.6, "challenge")] }), { say: "[panicking] It has my GAUNTLET! That's a challenge! A duel to the DEATH! How long have I got?" });
say("errol", "At its present speed? About four minutes.", scene("hills", [R(560, "fear"), S(1540, null, { flip: true, s: .5 })], { props: [prop("manicule", 260, 770, [], { rot: 62, s: 2.4, at: "four", front: true })], sounds: [["four", "squelch"]] }), { say: "[drily] At its present speed? About four minutes.", hold: .5 });
say("render", "Then I must cross the bridge, and hide. Summon the wizard!", scene("hills", [R(560, null, { cues: to([0, "point"], ["hide", "gasp"], ["Summon", "hero"]) })], { cams: [on("render", 1.3)] }));
say("tom", "BEHOLD! I am Tom! The Enchanter! Master of FIRE! Lord of the...", scene("hills", [R(560, "fear", { cues: to([1.6, "hips"]) }), T(1130, null, { flip: true, y: 2400, cues: [{ at: .12, y: 806, dur: .01 }, ...to([.1, "behold"], ["Enchanter", "point"], ["FIRE", "behold", { fire: true }])] })], { props: [prop("boom", 1130, 520, [], { at: 0, s: 1.5, front: true }), prop("boom", 1130, 260, [], { at: "FIRE", s: .8, front: true })], shakes: [{ at: 0 }, { at: "FIRE" }], sounds: [[0, "boom"], ["FIRE", "boom"]] }),
  { say: "[booming, theatrical] BEHOLD! I am Tom! The Enchanter! Master of FIRE! Lord of the..." });
say("render", "Can I afford the toll?", scene("hills", pair("think", "behold", [], [{ at: 0, fire: true }]), { cams: [on("render", 1.5)] }), { hold: .35 });
say("tom", "What? I... yes. Fine. We write it down, and the python works it out.", scene("hills", [R(610, "hips"), T(1130, "behold", { flip: true, cues: to([.35, "slump", { smoke: true }], ["We", "explain", { smoke: true }]) })], { cams: [on("tom", 1.45, 0, { dy: 60 })] }), { say: "[deflated] What? I... yes. Fine. [sighs] We write it down, and the python works it out." });
say("colin", "Afternoon. I'm Colin. I do exactly what you write. Not what you meant. People find that upsetting.", scene("hills", [R(380, "think"), T(800, "idle", { cues: [{ at: 0, smoke: true }] }), C(1340, null, { flip: true, y: 1500, cues: [{ at: 0, y: 806, dur: .4 }, ...to(["exactly", "stern"], ["meant", "bored"], ["upsetting", "sly"])] })], { cams: [look(900, 430, 1), on("colin", 1.7, "exactly")], sounds: [[0, "pop"]] }));
say("render", "Why has he got ears?", scene("hills", [R(380, "think"), T(800, "idle"), C(1340, "wide", { flip: true })]), {});
say("errol", "I have never actually seen a snake.", scene("hills", [R(380, "think"), T(800, "idle"), C(1340, "bored", { flip: true })], { cams: [on("colin", 1.8)] }), { hold: .5 });

// 2. Variables
say("errol", "Chapter the first. Variables.", scene("hills", [R(380, "idle"), T(800, "idle"), C(1340, "idle", { flip: true })], { slam: { title: "The Snail", sub: "in which a knight learns to count", dur: 2.7 }, sounds: [[0, "fanfare"]] }), { chapter: "Variables: a name for a value", hold: .5 });
say("tom", "How much money have you got?", scene("hills", pair("think", "explain"), { cams: [look(870, 430, 1.15)] }));
say("render", "Seven coins.", scene("hills", pair("declare", "idle"), { props: [prop("coins", 850, 806, [7], { at: .25, s: .7 })], cams: [look(870, 430, 1.15)], sounds: [[.25, "coins"]] }));
say("tom", "Then write: coins, equals, seven. That's a variable. A name, tied to a value.", code("value", "A name for a value", [R(620, "read"), T(1120, null)], { type: [{ at: "write", n: 1 }], focus: [{ at: "variable", lines: 1 }], sounds: [["write", "quill"]] }));
say("render", "Nothing happened.", code("value", "A name for a value", [R(620, "shrug"), T(1120)], { type: [{ at: -9, n: 1 }], focus: [{ at: 0, lines: 1 }] }), { hold: .4 });
say("colin", "You said coins is seven. So it's seven. Did you want a parade?", code("value", "A name for a value", [R(620, "hips"), T(1120)], { type: [{ at: -9, n: 1 }], focus: [{ at: 0, lines: 1 }] }), { say: "[deadpan] You said coins is seven. So it's seven. Did you want a parade?" });
say("tom", "To see it, print it.", code("value", "A name for a value", [R(620, "read"), T(1120)], { type: [{ at: "print", n: 2 }], focus: [{ at: "print", lines: 2 }], sounds: [["print", "quill"]] }));
say("colin", "Seven.", code("value", "A name for a value", [R(620, "gasp"), T(1120, "idle")], { type: [{ at: -9, n: 2 }], focus: [{ at: 0, lines: 2 }], out: 0, sounds: [[0, "scroll"]] }), { hold: .3 });
say("render", "SORCERY!", scene("hills", pair("fear", "idle"), { cams: [on("render", 1.7)], shakes: [{ at: 0 }] }), { say: "[awestruck, shouting] SORCERY!" });
say("tom", "I arrived on FIRE!", scene("hills", pair("gasp", "angry"), { cams: [on("tom", 1.5, 0, { dy: 60 })] }), { say: "[outraged] I arrived on FIRE!" });
say("render", "He knew the NUMBER, Tom.", scene("hills", pair("gasp", "slump"), { cams: [look(870, 430, 1.15)] }), { say: "[whispering, in awe] He knew the NUMBER, Tom.", hold: .5 });
say("render", "Now, a map costs two. Coins equals coins minus two? That is a LIE! Nothing equals itself minus two!", code("spend", "Spending it", [R(620, "read", { cues: to(["LIE", "angry"], ["itself", "declare"]) }), T(1120, "idle")], { type: [{ at: -9, n: 1 }, { at: "Coins", n: 2 }], focus: [{ at: "LIE", lines: 2 }], sounds: [["Coins", "quill"]] }));
say("tom", "It isn't a claim. It's an order. Do the right side first. Seven, take away two. Then tie the name to the answer.", viz("rename", "coins = coins - 2", { minus: "Seven", move: "tie" }, { sounds: [["Seven", "coins"], ["tie", "whoosh"]] }));
say("colin", "Five.", code("spend", "Spending it", [R(620, "gasp"), T(1120, "idle")], { type: [{ at: -9, n: 3 }], focus: [{ at: 0, lines: 3 }], out: 0, sounds: [[0, "scroll"]] }), { hold: .4 });

// 3. Text and f-strings
say("render", "I shall announce my fortune! Print, quote, coins!", code("quoted", "Saying it out loud", [R(620, null), T(1120, "slump")], { type: [{ at: -9, n: 1 }, { at: "Print", n: 2 }], focus: [{ at: "Print", lines: 2 }], sounds: [["Print", "quill"]] }), { chapter: "Text and f-strings" });
say("colin", "Coins.", code("quoted", "Saying it out loud", [R(620, "hero"), T(1120, "slump")], { out: 0, sounds: [[0, "scroll"]] }), { say: "[flatly] Coins." });
say("render", "Yes, but how many?", code("quoted", "Saying it out loud", [R(620, "shrug"), T(1120, "slump")], { out: -9 }));
say("colin", "Coins.", code("quoted", "Saying it out loud", [R(620, "think"), T(1120, "slump")], { out: 0, sounds: [[0, "scroll"]] }), { say: "[flatly] Coins.", hold: .2 });
say("render", "How MANY coins?", code("quoted", "Saying it out loud", [R(620, "angry"), T(1120, "slump")], { out: -9, shakes: [{ at: "MANY" }] }), { say: "[losing his temper] How MANY coins?!" });
say("colin", "You put it in quotes. Quotes means text. So I read out the text.", code("quoted", "Saying it out loud", [R(620, "hips"), T(1120, "idle")], { out: -9, focus: [{ at: 0, lines: 2 }] }));
say("tom", "Put an f before the quote, and the name in curly braces. Now he swaps in the value.", code("fstring", "An f-string", [R(620, "read"), T(1120, null)], { type: [{ at: -9, n: 1 }, { at: .2, n: 2 }], focus: [{ at: "braces", lines: 2 }], sounds: [[.2, "quill"]] }));
say("colin", "Coins left, five.", code("fstring", "An f-string", [R(620, "hero"), T(1120, "idle")], { out: 0, focus: [{ at: 0, lines: 2 }], sounds: [[0, "scroll"]] }));
say("tom", "And does the f stand for fire?", scene("hills", [T(620, "whisper"), C(1240, "idle", { flip: true })], { cams: [look(900, 470, 1.25)] }), { say: "[hopeful] And does the f stand for... fire?" });
say("colin", "Formatted.", scene("hills", [T(620, "slump"), C(1240, "bored", { flip: true })], { cams: [on("colin", 1.7)] }), { hold: .15 });
say("tom", "Oh.", scene("hills", [T(620, "slump"), C(1240, "bored", { flip: true })], { cams: [on("tom", 1.7, 0, { dy: 50 })], sounds: [[.2, "sad"]] }), { say: "[crushed] Oh.", hold: .8 });

// 4. Lists
say("errol", "Meanwhile, the snail.", scene("road", [S(820, null, { flip: true, s: 1.2, cues: [{ at: 0, x: 790, speed: .02 }] })], { cams: [look(860, 560, 1.15)], sounds: [[0, "choir"]] }), { chapter: "Lists start at zero", hold: 1.3 });
say("render", "My map! The mill, the wood, the keep.", code("first", "A list", [R(620, "read"), T(1120, "idle")], { back: "road", type: [{ at: .2, n: 1 }], sounds: [[.2, "quill"]] }));
say("tom", "Things in order. That's a list. Square brackets, commas between.", code("first", "A list", [R(620, "read"), T(1120, null)], { back: "road", type: [{ at: -9, n: 1 }], focus: [{ at: "list", lines: 1 }] }));
say("render", "Then take me to the first stop! Stop number ONE!", code("first", "A list", [R(620, null, { cues: to([0, "point"], ["ONE", "hero"]) }), T(1120, "idle")], { back: "road", type: [{ at: -9, n: 1 }, { at: "Stop", n: 2 }], focus: [{ at: "ONE", lines: 2 }], sounds: [["Stop", "quill"]] }));
say("colin", "Wood.", code("first", "A list", [R(620, "hero"), T(1120, "idle")], { back: "road", out: 0, focus: [{ at: 0, lines: 2 }], sounds: [[0, "scroll"]] }), { hold: .2 });
say("render", "The first stop is the MILL!", code("first", "A list", [R(620, "angry"), T(1120, "idle")], { back: "road", out: -9 }));
say("colin", "Mill's number zero.", viz("route", "Counting from zero", { zero: "zero" }, { sounds: [["zero", "ding"]] }));
say("render", "Who starts counting at ZERO?", scene("road", [R(560, "angry"), C(1200, "idle", { flip: true })], { cams: [on("render", 1.5)] }), { say: "[incredulous] Who starts counting at ZERO?!" });
say("colin", "I've got no fingers, mate. Where would you start?", scene("road", [R(560, "think"), C(1200, "stern", { flip: true })], { cams: [on("colin", 1.6), look(900, 450, 1.05, "Where")] }), { hold: .8 });
say("tom", "The number is how many steps you take from the start. No steps, and you're at the mill. And minus one is always the last.", viz("route", "Steps from the start", { zero: -9, last: "minus" }, { sounds: [["minus", "ding"]] }));
say("colin", "Mill. And keep.", code("last", "First and last", [R(620, "gasp"), T(1120, "idle")], { back: "road", type: [{ at: -9, n: 3 }], focus: [{ at: 0, lines: 2 }, { at: "keep", lines: 3 }], out: 0, sounds: [[0, "scroll"]] }), {});

// 5. Slices
say("render", "I've passed the mill. I only need the rest.", scene("road", [R(700, "point"), T(1180, "idle", { flip: true })], { cams: [look(940, 440, 1.12)] }), { chapter: "Slices" });
say("tom", "Then we cut a slice.", scene("road", [R(700, "idle"), T(1180, "whisper", { flip: true })], { cams: [on("tom", 1.4, 0, { dy: 60 })] }));
say("render", "A SWORD! At LAST!", scene("road", [R(700, "hero"), T(1180, "shrug", { flip: true })], { cams: [on("render", 1.35, 0, { dy: 30 })], sounds: [[0, "fanfare"]] }), { say: "[overjoyed, shouting] A SWORD! At LAST!" });
say("tom", "Start at one. Stop before three.", viz("slice", "route[1:3]", { one: "one", three: "three" }, { sounds: [["one", "chop"], ["three", "chop"]] }), { hold: .5 });
say("colin", "Wood. Keep.", code("slice", "A slice", [R(620, "sword"), T(1120, "idle")], { back: "road", type: [{ at: -9, n: 2 }], out: 0, focus: [{ at: 0, lines: 2 }], sounds: [[0, "scroll"]] }));
say("render", "Why BEFORE three?", code("slice", "A slice", [R(620, "think"), T(1120, "idle")], { back: "road", out: -9, focus: [{ at: 0, lines: 2 }] }));
say("tom", "The numbers are the gaps, where the blade comes down. Cut at one, cut at three, keep what's in between.", viz("slice", "The numbers are the cuts", { one: "one", three: "three" }, { sounds: [["one", "chop"], ["three", "chop"]] }));

// 6. The bridge
const toll = prop("sign", 330, 800, [["TOLL", "5 coins"]], { s: 1.05 });
say("render", "The bridge! The toll is five. I have five. Is five more than five?", scene("bridge", [R(720, null, { from: "left" }), T(1240, "idle", { flip: true })], { props: [toll], cams: [look(900, 430, 1), on("render", 1.4, "have")] }), { chapter: "If, else, and a bridge" });
say("colin", "False.", code("more", "Is it more?", [R(620, "gasp"), T(1120, "idle")], { back: "bridge", type: [{ at: -9, n: 2 }], out: 0, focus: [{ at: 0, lines: 2 }], sounds: [[0, "scroll"]] }), {});
say("render", "DOOMED!", scene("bridge", [R(720, "fear"), T(1240, "idle", { flip: true })], { props: [toll], cams: [on("render", 1.6)], shakes: [{ at: 0 }], sounds: [[0, "thunder"]] }), { say: "[wailing] DOOMED!" });
say("tom", "Greater than, or EQUAL to.", code("atleast", "Or exactly that?", [R(620, "sad"), T(1120, "point")], { back: "bridge", type: [{ at: -9, n: 1 }, { at: 0, n: 2 }], focus: [{ at: "EQUAL", lines: 2 }], sounds: [[0, "quill"]] }), { say: "[patiently] Greater than, or EQUAL to." });
say("colin", "True.", code("atleast", "Or exactly that?", [R(620, "gasp"), T(1120, "idle")], { back: "bridge", out: 0, focus: [{ at: 0, lines: 2 }], sounds: [[0, "scroll"]] }));
say("render", "SAVED! What a day I'm having.", scene("bridge", [R(720, "hero"), T(1240, "slump", { flip: true })], { props: [toll], cams: [on("render", 1.5)] }));
say("tom", "The bridge has to be open, too. So join them with and. Both must be true.", code("bridge", "The decision", [R(620, "read"), T(1120, null)], { back: "bridge", type: [{ at: -9, n: 1 }, { at: .2, n: 2 }, { at: "join", n: 4 }], focus: [{ at: "Both", lines: 4 }], sounds: [[.2, "quill"], ["join", "quill"]] }));
say("tom", "If the answer's true, he runs the lines under it, four spaces in. Else is for when it isn't.", code("bridge", "The decision", [R(620, "read"), T(1120, null)], { back: "bridge", type: [{ at: -9, n: 4 }, { at: "lines", n: 5 }, { at: "Else", n: 7 }], focus: [{ at: "four", lines: 5 }, { at: "Else", lines: [6, 7] }], sounds: [["lines", "quill"], ["Else", "quill"]] }));
say("colin", "The spaces aren't decoration. They're how I know.", code("bridge", "The decision", [R(620, "think"), T(1120, "idle")], { back: "bridge", focus: [{ at: 0, lines: [5, 7] }] }));
say("errol", "The snail was upon them.", scene("bridge", [R(1050, "fear"), S(330, null, { s: 1.05, cues: [{ at: 0, x: 380, speed: .04 }] })], { cams: [look(620, 520, 1.25)], sounds: [[0, "choir"]] }), { hold: .5 });
say("render", "RUN it, Colin!", scene("bridge", [R(1050, "trip"), S(380, null, { s: 1.05 })], { cams: [on("render", 1.7)] }), { say: "[screaming] RUN it, Colin!" });
say("colin", "Cross.", code("bridge", "The decision", [R(620, "fear"), T(1120, "idle")], { back: "bridge", out: 0, focus: [{ at: 0, lines: 5 }], sounds: [[0, "scroll"]] }));
say("render", "HA! Farewell, foul beast! You have no COINS!", scene("bridge", [R(760, "hero", { cues: [{ at: .1, x: 1330, speed: 1.7 }, ...to(["Farewell", "point", { flip: true }], ["COINS", "hero", { flip: true }])] }), S(300, null, { s: 1.05 })], { props: [toll] }), { say: "[gleeful, triumphant] HA! Farewell, foul beast! You have no COINS!" });
say("errol", "Snails cross free.", scene("bridge", [R(1330, "fear", { flip: true, cues: to([0, "hips"], ["free", "trip"]) }), S(300, null, { s: 1.05, cues: [{ at: 0, x: 420, speed: .06 }] })], { props: [{ ...toll, until: "Snails" }, prop("sign", 330, 800, [["SNAILS", "FREE"]], { s: 1.05, at: "Snails", pop: false })], cams: [look(420, 560, 1.6), look(900, 430, 1, "free")], sounds: [[0, "choir"]] }), { say: "[drily] Snails... cross free.", hold: .9 });
say("tom", "Change coins to four, and run it again. It's all free to try, at dunderquest dot com slash learn slash python.", { ...scene("bridge", [R(1500, "trip", { flip: true, cues: [{ at: .4, x: 2100, speed: 1.6 }] }), S(560, null, { s: .9 }), T(240, "explain")]), kind: "outro" });
say("errol", "Next time, Sir Render raises an army. It goes badly.", { ...scene("bridge", [S(620, null, { s: .9 }), T(240, "idle"), C(1500, "idle", { flip: true })]), kind: "outro" });
say("colin", "Like and subscribe. Exactly as written.", { ...scene("bridge", [S(640, null, { s: .9 }), T(240, "idle"), C(1500, null, { flip: true })]), kind: "outro" });

write("python-first-program", {
  episode: 1, level: "beginner", snippets, music: "games/dunder-quest/assets/audio/music_march.ogg",
  title: "Learn Python Before the Snail Arrives (Beginner Tutorial: Variables, Lists, If)",
  summary: "Your first Python program, against the clock: variables, print, f-strings, lists that start at zero, slices, and if and else, written by a cowardly knight with four minutes to get across a bridge.",
  story: "Sir Render has been challenged to a duel by a snail, and it's getting closer.",
  thumb: { back: "hills", lines: [["LEARN PYTHON", 70, 400, 218, "#f4d675"], ["before the", 78, 560, 150], ["snail arrives", 78, 700, 150]], chars: [R(1090, "fear", { flip: false, s: 1.02, y: 850 }), S(1590, null, { flip: true, s: 1.7, y: 850 })] },
  thumbAlt: "A medieval manuscript painting: a knight with a big ginger moustache throws up his hands in terror at an enormous snail with a halo.",
  tags: ["learn python", "python tutorial", "python for beginners", "python variables", "python f strings", "python lists", "python slicing", "python if else", "why does python start at 0", "coding comedy", "Dunder Quest"],
  hashtags: "#Python #LearnPython #Coding",
});
