// Chapter 2: Sir Render raises an army. for loops, running totals, range, dictionaries, get. And Gerald.
import { C, R, S, T, Vil, code, look, on, prop, say, scene, to, viz, write } from "./series.ts";

const snippets = {
  last: { code: ["total = 0", "for men in [3, 1, 4]:", "    total = men", "print(total)"], out: "4" },
  total: { code: ["total = 0", "for men in [3, 1, 4]:", "    total += men", "print(total)"], out: "8" },
  short: { code: ["for number in range(1, 8):", "    print(number, end=' ')"], out: "1 2 3 4 5 6 7 ", doodle: "gerald" },
  full: { code: ["for number in range(1, 9):", "    print(number, end=' ')"], out: "1 2 3 4 5 6 7 8 ", doodle: "gerald" },
  lookup: { code: ["armoury = {'swords': 1, 'turnips': 7}", "print(armoury['turnips'])"], out: "7", doodle: "sack" },
  missing: { code: ["armoury = {'swords': 1, 'turnips': 7}", "print(armoury['cannons'])"], err: "KeyError: 'cannons'", doodle: "sack" },
  get: { code: ["armoury = {'swords': 1, 'turnips': 7}", "print(armoury.get('cannons', 0))"], out: "0", doodle: "sack" },
  tally: { code: ["tally = {}", "for item in ['turnip', 'sword', 'turnip']:", "    tally[item] = tally.get(item, 0) + 1", "print(tally)"], out: "{'turnip': 2, 'sword': 1}", doodle: "none" },
};
const RT = (r?: string | null, t?: string | null) => [R(620, r), T(1120, t)];
const army = (pose = "idle", x0 = 560, gap = 150, o: any = {}) => [0, 1, 2, 4, 0, 1, 2, 3].map((kind, i) => ({ ...Vil(kind, x0 + i * gap, pose, { s: .78, ...o }), who: `villager${kind}${i}` }));
const drawers = (open: number[] = []) => [["'swords'", 1, open[0] ?? 0], ["'turnips'", 7, open[1] ?? 0]];

// 1. Loops
say("errol", "Chapter the second. Sir Render had a plan.", scene("camp", [R(700, "think"), T(1160, "idle", { flip: true })], { slam: { title: "The Army", sub: "in which nobody can count", dur: 2.6 }, sounds: [[0, "fanfare"]] }), { chapter: "For loops and running totals" });
say("render", "An ARMY! I've asked three villages for soldiers!", scene("camp", [R(700, "hero"), T(1160, "idle", { flip: true })], { cams: [on("render", 1.35)] }), { say: "[triumphant] An ARMY! I've asked three villages for soldiers!" });
say("errol", "They sent three, one, and four.", scene("camp", [R(250, "hips"), ...army("idle")], { cams: [look(980, 480, 1.1, 0)], roundel: "right", sounds: [["four", "cheer"]] }));
say("render", "Magnificent! Colin, count them! For each village, total equals the men!", code("last", "Counting an army", RT(null, "idle"), { back: "camp", type: [{ at: 0, n: 1 }, { at: "each", n: 4 }], focus: [{ at: "total", lines: 3 }], sounds: [["each", "quill"]] }));
say("colin", "Four.", code("last", "Counting an army", RT("gasp", "idle"), { back: "camp", out: 0, focus: [{ at: 0, lines: 4 }], sounds: [[0, "scroll"]] }), { hold: .2 });
say("render", "There are EIGHT of them! They're right THERE!", scene("camp", [R(250, "point"), ...army("wave")], { cams: [look(900, 430, 1)] }), { say: "[exasperated] There are EIGHT of them! They're right THERE!" });
say("colin", "You said total equals men. So it was three. Then it was one. Then it was four. I threw the rest away.", scene("camp", [R(250, "gasp"), ...army("idle").map((v, i) => i < 4 ? { ...v, pose: undefined, cues: [...to(["threw", "scared"]), { at: "threw", y: 806 }, { at: "rest", y: 1500, dur: .5 }] } : v)], { cams: [look(980, 480, 1.1)], roundel: "right", sounds: [["rest", "slide"]] }), { say: "[deadpan] You said total equals men. So it was three. Then it was one. Then it was four. I threw the rest away.", hold: .5 });
say("render", "You threw away my SOLDIERS?", scene("camp", [R(250, "fear"), ...army("look").slice(4)], { cams: [on("render", 1.55)] }), { say: "[horrified] You threw away my SOLDIERS?" });
say("colin", "You didn't say keep them.", scene("camp", [R(480, "gasp"), C(1200, "bored", { flip: true })], { cams: [on("colin", 1.7)] }), { hold: .4 });
say("tom", "A for loop runs the indented lines once for each thing in the list. So use plus equals, to add to what's already there.", code("total", "A running total", RT("read", null), { back: "camp", type: [{ at: -9, n: 2 }, { at: "indented", n: 4 }], focus: [{ at: "for", lines: 2 }, { at: "indented", lines: 3 }], sounds: [["indented", "quill"]] }));
say("colin", "Three. Add one, four. Add four, eight.", viz("total", "total += men", { zero: -1, a: "Three", b: "Add", c: "Add#2" }, { sounds: [["Three", "ding"], ["Add", "ding"], ["Add#2", "ding"]] }), { hold: .4 });
say("render", "And why is the zero outside the loop?", code("total", "A running total", RT("think", "idle"), { back: "camp", out: -9, focus: [{ at: 0, lines: 1 }] }));
say("tom", "Because if it's inside, you go back to zero every single time round.", code("total", "A running total", RT("think", null), { back: "camp", out: -9, focus: [{ at: 0, lines: 1 }] }));
say("colin", "I'd do it, too. I wouldn't say a word.", scene("camp", [T(480, "idle"), C(1200, "sly", { flip: true })], { cams: [on("colin", 1.7)] }), { say: "[deadpan] I'd do it, too. I wouldn't say a word.", hold: .4 });

// 2. range
say("render", "Now, everyone gets a number! One to eight! Range, one, eight!", code("short", "Numbers in order", RT(null, "idle"), { back: "camp", type: [{ at: "Range", n: 2 }], focus: [{ at: "eight#2", lines: 1 }], sounds: [["Range", "quill"]] }), { chapter: "Numbers with range" });
say("colin", "One, two, three, four, five, six, seven.", scene("camp", [R(250, "hips"), ...army("idle")], { cams: [look(980, 480, 1.1)], roundel: "right", props: ["One", "two", "three", "four", "five", "six", "seven"].map((w, i) => prop("mono", 560 + i * 150, 390, [i + 1, 84, { fill: "#fffaf0", halo: "#2a1710", haloWidth: 16 }], { at: w, front: true, plain: true })), sounds: ["One", "two", "three", "four", "five", "six", "seven"].map((w) => [w, "pop"]) }), { hold: .5 });
say("render", "Who's been left out?", scene("camp", [R(250, "point"), ...army("idle").slice(0, 7), { ...Vil(3, 1610, "sad", { s: .78 }), who: "villager3x" }], { cams: [look(1450, 560, 1.5)] }));
say("errol", "Gerald. It's always Gerald.", scene("camp", [...army("idle").slice(5, 7), { ...Vil(3, 1610, "sad", { s: .78 }), who: "villager3x" }], { cams: [look(1500, 580, 2)], roundel: "left", sounds: [["always", "sad"]] }), { say: "[wearily] Gerald. It's always Gerald.", hold: .6 });
say("tom", "Range stops before the end, just like a slice. To get to eight, ask for one, nine.", code("full", "Numbers in order", RT("read", null), { back: "camp", type: [{ at: -9, n: 2 }], focus: [{ at: 0, lines: 1 }] }));
say("colin", "Eight.", scene("camp", [...army("cheer").slice(5, 7), { ...Vil(3, 1610, "cheer", { s: .78 }), who: "villager3x" }], { cams: [look(1500, 560, 1.8)], roundel: "left", props: [prop("mono", 1610, 390, [8, 84, { fill: "#f4d675", halo: "#2a1710", haloWidth: 16 }], { at: 0, front: true, plain: true })], sounds: [[0, "cheer"]] }), { hold: .8 });
say("tom", "Leave out the start, and range counts from zero. Range eight gives you zero to seven. Still eight numbers.", viz("ranges", "range(8)", { row: "zero", last: "seven" }, { sounds: [["zero", "ding"]] }));

// 3. Dictionaries
say("render", "To the armoury! What have we got?", scene("hall", [R(520, null, { from: "left" }), T(1500, "idle", { flip: true })], { props: [prop("chest", 1060, 800, [drawers()])] }), { chapter: "Dictionaries: look it up by name" });
say("tom", "It's a dictionary. Each drawer has a name on the front, called the key, and something inside it, the value.", scene("hall", [R(420, "think"), T(1500, null, { flip: true })], { props: [prop("chest", 1060, 800, [drawers()], { until: "inside" }), prop("chest", 1060, 800, [drawers([.1, 1])], { at: "inside", pop: false })], cams: [look(1100, 520, 1.3)], sounds: [["inside", "squeak"]] }));
say("render", "Curly braces. Swords, one. Turnips, SEVEN?", code("lookup", "The armoury", RT("read", "idle"), { back: "hall", type: [{ at: 0, n: 1 }], focus: [{ at: "SEVEN", lines: 1 }], sounds: [[0, "quill"]] }), { say: "Curly braces. Swords, one. Turnips... [appalled] SEVEN?" });
say("errol", "It was a turnip sort of village.", scene("hall", [{ ...Vil(0, 620, "hold", { held: "turnip" }), who: "villager0a" }, { ...Vil(1, 880, "hold", { held: "turnip" }), who: "villager1a" }, { ...Vil(3, 1140, "hold", { held: "turnip" }), who: "villager3a" }], { cams: [look(880, 480, 1.25)], roundel: "right" }), { hold: .6 });
say("tom", "To look inside, put the key in square brackets.", code("lookup", "The armoury", RT("sad", null), { back: "hall", type: [{ at: -9, n: 1 }, { at: "put", n: 2 }], focus: [{ at: "square", lines: 2 }], sounds: [["put", "quill"]] }));
say("render", "And how many CANNONS?", code("missing", "The armoury", RT("hero", "idle"), { back: "hall", type: [{ at: -9, n: 1 }, { at: 0, n: 2 }], focus: [{ at: "CANNONS", lines: 2 }], sounds: [[0, "quill"]] }), { say: "[hopefully] And how many CANNONS?" });
say("colin", "Key error. Cannons.", code("missing", "The armoury", RT("fear", "idle"), { back: "hall", out: 0, faint: "Cannons", focus: [{ at: 0, lines: 2 }], sounds: [[0, "scroll"], ["Cannons", "thud"]], shakes: [{ at: "Cannons" }] }), { say: "[alarmed] Key error! [groaning] Cannons...", hold: .7 });
say("render", "I've BROKEN him!", scene("hall", [R(560, "fear"), T(1050, "idle", { flip: true })], { cams: [on("render", 1.6)] }), { say: "[panicking] I've BROKEN him!" });
say("tom", "There's no such drawer, so he stops. If a key might be missing, use get, and tell him what you'd like instead.", code("get", "Ask politely", RT("think", null), { back: "hall", type: [{ at: -9, n: 1 }, { at: "use", n: 2 }], focus: [{ at: "tell", lines: 2 }], sounds: [["use", "quill"]] }));
say("colin", "Zero. See? Civilised.", code("get", "Ask politely", RT("hips", "idle"), { back: "hall", out: 0, focus: [{ at: 0, lines: 2 }], sounds: [[0, "scroll"]] }), { hold: .4 });

// 4. Counting with a dictionary
say("render", "Soldiers! Choose your weapons!", scene("camp", [R(330, "declare"), ...army("idle", 700).slice(0, 3).map((v, i) => ({ ...v, x: 820 + i * 320, s: 1 }))], { cams: [look(900, 430, 1)] }), { chapter: "Counting with a dictionary" });
say("errol", "Turnip. Sword. Turnip.", scene("camp", [R(330, "gasp"), ...[["turnip", 0, "Turnip"], ["sword", 3, "Sword"], ["turnip", 2, "Turnip#2"]].map(([held, kind, w], i) => ({ ...Vil(kind as number, 820 + i * 320, "idle"), who: `villager${kind}w`, cues: [{ at: w, pose: "hold", props: undefined }] })), ], { props: [["turnip", 880, "Turnip"], ["sword", 1200, "Sword"], ["turnip", 1520, "Turnip#2"]].map(([k, x, w]) => prop("item", x as number, 560, [k, 1.1], { at: w, front: true })), roundel: "right", sounds: [["Turnip", "pop"], ["Sword", "pop"], ["Turnip#2", "pop"]] }), { hold: .4 });
say("tom", "Count them as they come. Start with an empty dictionary. For each one, get the count so far, or zero if it's new. Add one, and put it back.", code("tally", "Keeping a tally", RT("read", null), { back: "camp", type: [{ at: "empty", n: 1 }, { at: "each", n: 3 }], focus: [{ at: "empty", lines: 1 }, { at: "get", lines: 3 }], sounds: [["empty", "quill"], ["each", "quill"]] }));
say("tom", "First turnip: zero, plus one. Then a sword. Then the next turnip finds one already there, and makes it two.", viz("tally", "tally[item] = tally.get(item, 0) + 1", { a: "First", b: "sword", c: "next" }, { sounds: [["First", "pop"], ["sword", "pop"], ["next", "ding"]] }));
say("colin", "Turnip, two. Sword, one.", code("tally", "Keeping a tally", RT("gasp", "idle"), { back: "camp", type: [{ at: -9, n: 4 }], focus: [{ at: 0, lines: 4 }], out: 0, sounds: [[0, "scroll"]] }));
say("render", "My entire army has ONE sword?", scene("camp", [R(620, "sad"), { ...Vil(3, 1150, "wave"), who: "villager3s" }], { props: [prop("item", 1080, 520, ["sword", 1.2], { front: true })], cams: [look(880, 440, 1.25)] }), { hold: .3 });
say("errol", "And so, at dusk, they met the enemy.", scene("night", [R(260, "hero"), ...army("hold", 480, 115, { s: .7 }), S(1580, null, { flip: true, s: .95 })], { props: [0, 1, 2, 3, 4, 5, 6].map((i) => prop("item", 528 + i * 115, 640, [i === 6 ? "sword" : "turnip", .62], { front: true })), sounds: [["enemy", "choir"]] }), { hold: .8 });
say("render", "CHARGE!", scene("night", [R(260, "sword"), ...army("hold", 480, 115, { s: .7 })], { cams: [on("render", 1.7)], sounds: [[0, "fanfare"]] }), { say: "[screaming] CHAAARGE!", hold: .6 });
say("errol", "They thought it was lovely.", scene("night", [R(260, "gasp"), ...army("pet", 640, 130, { s: .8 }).slice(0, 4), S(1290, "shut", { flip: true, s: 1.1 }), ...army("pet", 1440, 130, { s: .8, flip: true }).slice(5, 8).map((v, i) => ({ ...v, x: 1480 + i * 130 }))], { cams: [look(1000, 430, 1.12)], roundel: "right", sounds: [[.3, "cheer"]] }), { say: "[drily] They thought it was lovely.", hold: .9 });
say("render", "TRAITORS! Even GERALD?", scene("night", [R(420, "angry"), { ...Vil(3, 1050, "wave", { flip: true }), who: "villager3s" }, S(1400, "shut", { flip: true, s: 1.1 })], { cams: [on("render", 1.4), look(1200, 480, 1.35, "GERALD")] }), { say: "[betrayed] TRAITORS! Even... GERALD?", hold: .4 });
say("tom", "Practise your loops, for free, at dunderquest dot com slash learn slash python.", { ...scene("night", [T(240, "explain"), S(1440, null, { flip: true, s: .9 })]), kind: "outro" });
say("errol", "Next time, Sir Render goes shopping.", { ...scene("night", [T(240, "idle"), S(1440, null, { flip: true, s: .9 })]), kind: "outro" });
say("colin", "Like and subscribe. Once for each of you.", { ...scene("night", [T(240, "idle"), C(1500, null, { flip: true })]), kind: "outro" });

write("python-loops-dictionaries", {
  episode: 2, level: "beginner", snippets, music: "games/dunder-quest/assets/audio/music_shoppe.ogg",
  title: "Python Loops and Dictionaries, Taught by the Worst Army in England",
  summary: "For loops, running totals with +=, why range stops early, dictionaries, KeyError and get, and counting things with a dictionary, taught while a knight fails to count to eight.",
  story: "Sir Render raises an army against the snail. It's mostly turnips.",
  thumb: { back: "camp", lines: [["LOOPS &", 70, 330, 210, "#f4d675"], ["DICTIONARIES", 70, 510, 176, "#f4d675"], ["who forgot Gerald?", 78, 660, 116]], chars: [{ ...R(1080, "gasp", { flip: false, s: .98, y: 850 }) }, { ...Vil(3, 1560, "sad", { s: 1.75, y: 850, flip: true }), who: "villager3s" }] },
  thumbAlt: "A medieval manuscript painting: a shocked knight with a ginger moustache beside Gerald, a sad villager in a green tunic whom nobody counted.",
  tags: ["python loops", "python for loop", "python dictionary", "python range", "python dictionary get", "KeyError python", "python tutorial", "learn python", "python for beginners", "python count items", "coding comedy", "Dunder Quest"],
  hashtags: "#Python #LearnPython #Coding",
});
