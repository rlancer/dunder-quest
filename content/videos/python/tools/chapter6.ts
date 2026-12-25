// Chapter 6: a man in the market says to rewrite it in Rust. Measuring first, bytes.count, reading in blocks, and Rust
// by ctypes. Every time shown is from python-before-rust/bench.py's run (its README has the table); 500 ms is an example.
import { C, R, S, T, code, cut, look, on, prop, say, scene, to, viz, write } from "./series.ts";

const LOOP = ["def rotten(turnips):", "    total = 0", "    for turnip in turnips:", "        if turnip == 0:", "            total += 1", "    return total"];
const snippets = {
  loop: { code: [...LOOP, "", "print(rotten(bytes([1, 0, 0, 2])))"], out: "2" },
  cellar: { code: ["import sqlite3", "cellar = sqlite3.connect(':memory:')", "cellar.execute('CREATE TABLE turnips (state INT)')", "cellar.execute('INSERT INTO turnips VALUES (1), (0), (0), (2)')"], out: "" }, // the cellar the next one asks
  sql: { code: ["rotten = cellar.execute('''", "    SELECT COUNT(*)", "    FROM turnips", "    WHERE state = 0", "''').fetchone()[0]", "print(rotten)"], uses: "cellar", out: "2" },
  builtin: { code: ["turnips = bytes([1, 0, 0, 2])", "print(turnips.count(0))"], out: "2", doodle: "none" },
  same: { code: ["turnips = bytes([1, 0, 0, 2])", "assert turnips.count(0) == rotten(turnips)", "print('Same answer')"], uses: "loop", out: "Same answer", doodle: "hen" },
  blocks: { code: ["from io import BytesIO", "", "cellar = BytesIO(bytes([1, 0, 0, 2]))", "total = 0", "while load := cellar.read(2):", "    total += load.count(0)", "print(total)"], out: "2" },
  // From bench.py, which python-before-rust/verify.ts holds these lines to.
  single: { lang: "bench", code: ["sum(rejected(bytes([s]), 1) for s in data)"], doodle: "snail" },
  batch: { lang: "bench", code: ["rejected.argtypes = [ct.c_char_p, ct.c_size_t]", "rejected.restype = ct.c_size_t", "", "rejected(data, len(data))"], doodle: "none" },
};
const RT = (r?: string | null, t?: string | null) => [R(620, r, G), T(1120, t)];
const G = { props: { gloved: true } }, NG = { props: { glove: false } }; // he has both gauntlets now
const oracle = (s?: string, o: any = {}) => prop("oracle", 1250, 806, [s ?? "GREAT QUESTION!"], { s: .82, ...o });

// 1. The rider
say("errol", "Chapter the sixth, and last. A rider came out of the east, shouting.", scene("road", [R(-300, null, { ...G, cues: [{ at: "shouting", pose: "trip", x: 2100, speed: 1.4 }] })], { slam: { at: 0, title: "Rewrite Me in Rust", sub: "in which a boot is polished", dur: 2.7, size: 140 }, sounds: [[0, "fanfare"]] }), { chapter: "Rewrite it in Rust?" });
say("render", "TOM! My code's too slow! I must rewrite it ALL, in RUST!", scene("market", [R(620, "fear", { ...G, from: "left", speed: 2, cues: to([1.2, "both"], ["RUST", "hero"]) }), T(1200, "idle", { flip: true })], { cams: [look(890, 430, 1.08)], shakes: [{ at: "RUST" }] }), { say: "[panting, frantic] TOM! My code's too slow! I must rewrite it ALL, in RUST!" });
say("tom", "You're a knight. You're mostly rust already.", scene("market", [R(620, "hero", { ...G, cues: to(["rust", "think"]) }), T(1200, null, { flip: true })], { cams: [on("tom", 1.45, 0, { dy: 60 }), look(890, 430, 1.1, "rust")], sounds: [["end-0.1", "squeak"]] }), { say: "[drily] You're a knight. You're mostly rust already.", hold: .9 });
say("render", "But I asked the Oracle! It was very sure!", scene("night", [R(520, "declare", G)], { props: [oracle()], cams: [look(900, 430, 1)], sounds: [["Oracle", "choir"]] }));
say("tom", "It's ALWAYS sure.", scene("night", [], { props: [oracle("ABSOLUTELY!", { pop: false })], cams: [look(1250, 340, 1.3)] }), { say: "[flatly] It's ALWAYS sure." });
say("colin", "It told me I've got legs.", scene("market", [R(520, "think", G), C(1240, "stern", { flip: true })], { cams: [on("colin", 1.65)] }), { say: "[deadpan] It told me I've got legs.", hold: .6 });

// 2. Where the time goes
say("tom", "What's slow, exactly?", scene("market", [R(620, "think", G), T(1200, null, { flip: true })], { cams: [look(890, 430, 1.12)] }), { chapter: "Find where the time goes" });
say("render", "My royal turnip page. It counts the rotten ones, in a million. It takes half a second!", code("loop", "Rotten turnips", RT(null, "idle"), { back: "market", type: [{ at: 0, n: 6 }], focus: [{ at: "rotten", lines: 4 }], sounds: [[0, "quill"]] }));
say("tom", "Then find out where the half a second goes. Fetching the turnips: four hundred and twenty. Counting them: forty-six. Drawing the page: thirty-four.", viz("budget", "one slow page (an example)", { fetch: "Fetching", count: "Counting", draw: "Drawing" }, { sounds: [["Fetching", "slide"], ["Counting", "pop"], ["Drawing", "pop"]] }));
say("render", "So if I rewrote the counting, and it took no time at all...", viz("budget", "one slow page (an example)", { fetch: -9, count: -9, draw: -9, cut: "no" }, { sounds: [["no", "chop"]] }));
say("tom", "You'd have a page that takes four hundred and fifty-four.", viz("budget", "still slow", { fetch: -9, count: -9, draw: -9, cut: -9 }, {}), { hold: .2 });
say("render", "I have been polishing the wrong boot.", scene("market", [R(700, "sad", G), T(1240, "idle", { flip: true })], { cams: [on("render", 1.6)], sounds: [[.2, "sad"]] }), { say: "[devastated] I have been polishing... the wrong boot.", hold: .4 });
say("snail", "The fetching's me. Sorry.", scene("road", [S(1130, null, { flip: true, s: 1.1, ...NG, cues: [{ at: 0, x: 1090, speed: .03 }] })], { props: [prop("cart", 1480, 806, [1], { s: .8, flip: true })], cams: [look(1180, 520, 1.25)], sounds: [[0, "choir"]] }), { say: "[apologetic, very polite] The fetching's me. Sorry.", hold: .5 });
say("render", "You bring them ONE at a TIME?", scene("road", [R(560, "gasp", G), S(1130, null, { flip: true, s: 1.1, ...NG })], { props: [prop("cart", 1480, 806, [1], { s: .8, flip: true })], cams: [look(860, 440, 1.08)] }), { say: "[aghast] You bring them ONE... at a TIME?" });
say("snail", "You only ever asked for one.", scene("road", [R(560, "sad", G), S(1130, null, { flip: true, s: 1.1, ...NG })], { props: [prop("cart", 1480, 806, [1], { s: .8, flip: true })], cams: [look(1180, 540, 1.4)] }), { say: "[mildly] You only ever asked for one.", hold: .7 });
say("tom", "So ask for the lot, in one go. Or better, have the cellar count them, and only send up the number.", code("sql", "Let the cellar count", RT("think", null), { back: "road", type: [{ at: "better", n: 6 }], focus: [{ at: "count", lines: 2 }], sounds: [["better", "quill"]] }));

// 3. One line
say("render", "But the counting IS slow! Forty-six milliseconds!", code("loop", "Rotten turnips", RT("angry", "idle"), { back: "market", type: [{ at: -9, n: 6 }], focus: [{ at: 0, lines: [3, 4, 5] }] }), { chapter: "The one-line fix" });
say("colin", "I'm not slow. I'm looking at every turnip. Personally.", scene("market", [R(520, "hips", G), C(1240, "stern", { flip: true })], { cams: [on("colin", 1.6)] }), { say: "[offended] I'm not slow. I'm looking at every turnip. [pause] Personally." });
say("colin", "You know I can just count them?", code("builtin", "Just count them", RT("think", "idle"), { back: "market", type: [{ at: .1, n: 2 }], focus: [{ at: "count", lines: 2 }], sounds: [[.1, "quill"]] }), { hold: .3 });
say("render", "And how long does that take?", scene("market", [R(520, "think", G), C(1240, "bored", { flip: true })], { cams: [look(880, 440, 1.12)] }));
say("colin", "Under one.", viz("race", "counting a million turnips", { a: -9, b: "Under" }, { args: { rows: [["the loop", "46.105", "a", "#c23a22", 760], ["turnips.count(0)", "0.882", "b", "#e0a92e", 14.5]] }, sounds: [["Under", "ding"]] }), { hold: .5 });
say("tom", "Fifty-two times faster. One line. No Rust.", viz("race", "52 times faster", { a: -9, b: -9 }, { args: { rows: [["the loop", "46.105", "a", "#c23a22", 760], ["turnips.count(0)", "0.882", "b", "#e0a92e", 14.5]] } }));
say("render", "Why didn't you SAY?", scene("market", [R(520, "angry", G), C(1240, "idle", { flip: true })], { cams: [on("render", 1.55)] }), { say: "[outraged] Why didn't you SAY?" });
say("colin", "You never asked me. You asked him.", [scene("market", [R(520, "gasp", G), C(1240, "stern", { flip: true })], { cams: [on("colin", 1.6)] }), cut("asked#2", scene("night", [], { props: [oracle("GREAT QUESTION!", { x: 900 })], cams: [look(900, 380, 1.15)], sounds: [[0, "choir"]] }))], { hold: 1 });
say("tom", "Before you swap it, check that the new way gives the same answer as the old. A quick wrong answer is only wrong sooner.", code("same", "Same answer?", RT("read", null), { back: "market", type: [{ at: 0, n: 1 }, { at: "check", n: 3 }], focus: [{ at: "same", lines: 2 }], sounds: [["check", "quill"]] }));
say("colin", "Same answer.", code("same", "Same answer?", RT("hero", "idle"), { back: "market", out: 0, focus: [{ at: 0, lines: 3 }], sounds: [[0, "scroll"]] }));

// 4. Blocks, and a walrus
say("tom", "And if there are too many to hold at once, read them a cartload at a time, and add up the counts.", code("blocks", "A cartload at a time", RT("read", null), { back: "road", type: [{ at: 0, n: 4 }, { at: "cartload", n: 7 }], focus: [{ at: "cartload", lines: 5 }, { at: "add", lines: 6 }], sounds: [[0, "quill"], ["cartload", "quill"]] }), { chapter: "A cartload at a time" });
say("render", "What's that thing? The colon, and the equals?", code("blocks", "A cartload at a time", RT("think", "idle"), { back: "road", focus: [{ at: 0, lines: 5 }] }));
say("colin", "That's the walrus.", scene("road", [R(560, "gasp", G), C(1240, "idle", { flip: true })], { cams: [on("colin", 1.6)] }), { hold: .3 });
say("errol", "I have never seen a walrus. I've done my best.", scene("scriptorium", [], { props: [prop("walrus", 860, 790, [], { at: 0, s: 1.15 })], cams: [look(900, 430, 1), look(960, 400, 1.2, .5, { slow: 3 })], sounds: [[0, "choir"]], roundel: "left" }), { say: "[humbly] I have never seen a walrus. [quietly proud] I've done my best.", hold: 1.3 });
say("tom", "It names the cartload, and checks it, in one go. An empty cart is false, so the loop stops.", code("blocks", "A cartload at a time", RT("read", null), { back: "road", focus: [{ at: 0, lines: 5 }] }));
say("colin", "Two.", code("blocks", "A cartload at a time", RT("hips", "idle"), { back: "road", out: 0, focus: [{ at: 0, lines: 7 }], sounds: [[0, "scroll"]] }));

// 5. Rust
say("render", "So I can NEVER have Rust?", scene("market", [R(620, "sad", G), T(1200, "idle", { flip: true })], { cams: [on("render", 1.6)] }), { say: "[pitifully] So I can NEVER have Rust?", chapter: "When Rust does win" });
say("tom", "You can. We gave Rust the very same turnips. One at a time.", viz("carts", "a million little trips", {}, { sounds: [[0, "whoosh"]] }));
say("colin", "Nine hundred and eighty-nine milliseconds.", viz("race", "Rust, a turnip at a time", { a: -9, c: 0 }, { args: { rows: [["the loop", "46.105", "a", "#c23a22", 35.4], ["Rust, one by one", "989.024", "c", "#c4622d", 760]] }, sounds: [[0, "slide"]] }), { say: "[with quiet satisfaction] Nine hundred and eighty-nine milliseconds." });
say("render", "That's twenty times SLOWER than the snake!", scene("market", [R(520, "fear", G), C(1240, "sly", { flip: true })], { cams: [look(880, 440, 1.12)] }), { hold: .2 });
say("tom", "Rust wasn't slow. The trips were. A million times, you wrapped one turnip, sent it over, and carried the answer back.", code("single", "A million trips", RT("read", null), { back: "market", type: [{ at: 0, n: 1 }], focus: [{ at: "million", lines: 1 }], sounds: [[0, "quill"]] }));
say("tom", "Send the whole cart, and how many are in it. C types needs to know what goes in, and what comes out.", [viz("carts", "one trip", { all: "whole" }, { sounds: [["whole", "whoosh"]] }), cut("types", code("batch", "One trip", RT("read", null), { back: "market", type: [{ at: 0, n: 4 }], focus: [{ at: 0, lines: [1, 2] }], sounds: [[0, "quill"]] }))]);
say("colin", "Half a millisecond.", viz("race", "Rust, all at once", { b: -9, d: 0 }, { args: { rows: [["turnips.count(0)", "0.882", "b", "#e0a92e", 760], ["Rust, all at once", "0.514", "d", "#c4622d", 443]] }, sounds: [[0, "ding"]] }), { say: "[grudgingly] Half a millisecond.", hold: .4 });
say("render", "HA! Rust WINS! By how much?", scene("market", [R(520, "hero", G), C(1240, "idle", { flip: true })], { cams: [on("render", 1.35, 0, { dy: 30 })], sounds: [[0, "fanfare"]] }), { say: "[triumphant, shouting] HA! Rust WINS! [eagerly] By how much?" });
say("colin", "You missed it.", scene("market", [R(520, "hero", G), C(1240, "bored", { flip: true })], { cams: [on("colin", 1.7)] }), { say: "[deadpan] You missed it.", hold: .9 });
say("tom", "If you count a billion times a day, take it. For one page, go and fix the snail.", scene("market", [R(560, "think", G), T(1160, null, { flip: true })], { cams: [look(860, 430, 1.12)] }), { hold: .3 });

// 6. The Oracle
say("render", "Then what do I ask the Oracle?", scene("night", [R(520, "think", G)], { props: [oracle()], cams: [look(900, 430, 1)] }), { chapter: "What to ask the oracle" });
say("tom", "Show me where the time goes. Write a test. Try the smallest fix first. Measure the whole trip again. And stop, when it's fast enough.", viz("ask", "Don't say: rewrite it", { a: "Show", b: "Write", c: "Try", d: "Measure", e: "stop" }, { sounds: [["Show", "quill"], ["Write", "quill"], ["Try", "quill"], ["Measure", "quill"], ["stop", "quill"]] }), { hold: .4 });
say("errol", "And so the page was quick, the turnips were counted, and Sir Render rode for home.", scene("hills", [R(300, "hips", { ...G, cues: [{ at: 0, x: 900, speed: .28, pose: "hips" }] })], { cams: [look(900, 430, 1)], roundel: "right" }));
say("snail", "Morning.", scene("hills", [R(900, "idle", { ...G, cues: to([.9, "gasp"]) }), S(260, null, { s: .95, ...NG, cues: [{ at: 0, x: 1900, speed: 2.1 }] })], { props: [], cams: [look(900, 430, 1)], sounds: [[0, "whoosh"]] }), { say: "[brightly] Morning!", hold: 1.2 });
say("render", "How is it faster than ME?", scene("hills", [R(900, "fear", G), T(1360, "idle", { flip: true })], { cams: [on("render", 1.6)] }), { say: "[screaming] How is it FASTER than ME?" });
say("tom", "It stopped carrying one turnip at a time.", scene("hills", [R(900, "sad", G), T(1360, null, { flip: true })], { cams: [on("tom", 1.45, 0, { dy: 60 })] }), { hold: .5 });
say("tom", "The benchmark's in the description. The lessons are free, at dunderquest dot com slash learn slash python.", { ...scene("hills", [T(240, "explain"), S(1440, null, { flip: true, s: .9, ...NG })]), kind: "outro" });
say("errol", "Here ends the tale of Sir Render, and the Holy Snail.", { ...scene("hills", [T(240, "idle"), S(1440, null, { flip: true, s: .9, ...NG })]), kind: "outro" });
say("colin", "Like and subscribe. Once is enough. Don't loop it.", { ...scene("hills", [T(240, "idle"), C(1500, null, { flip: true })]), kind: "outro" });

write("python-before-rust", {
  episode: 6, level: "advanced", snippets, music: "games/dunder-quest/assets/audio/music_castle.ogg",
  title: "Don't Rewrite Your Python in Rust Until You've Seen This Snail",
  summary: "A million turnips, four ways to count the rotten ones. One line of Python beats the loop by 52×, Rust loses by twenty times and then wins, and none of it was why the page was slow.",
  story: "A stone oracle tells Sir Render to rewrite everything in Rust.",
  thumb: { back: "night", lines: [["REWRITE IT", 70, 340, 200, "#fffaf0"], ["IN RUST?", 66, 580, 260, "#f4d675"], ["52× faster without it", 78, 740, 100]], chars: [R(1060, "both", { flip: false, s: .98, y: 860, props: { gloved: true } })], props: [prop("oracle", 1490, 850, [""], { s: .92 })] },
  thumbAlt: "A medieval manuscript painting at night: a knight with a ginger moustache shrugs beside a giant stone head with glowing eyes.",
  tags: ["python vs rust", "rewrite it in rust", "python performance", "python optimization", "python profiling", "python ctypes", "rust from python", "python bytes count", "walrus operator", "AI coding agents", "coding comedy", "Dunder Quest"],
  hashtags: "#Python #Rust #Performance",
  extra: `Run the benchmark yourself (Python + Rust, no third-party packages):\nhttps://github.com/rlancer/dunder-quest/tree/main/content/videos/python/python-before-rust\n\nOur timings are medians of 11 runs on one Windows machine, with CPython 3.12.12 and optimized Rust 1.99.1. The input was already in memory. The 500 ms page is an example. Your turnips will differ.\n\nCopy this prompt into your coding agent:\nReproduce my slow request with representative data. Write a correctness test. Profile the whole request, including database and network waits. Compare the smallest fix with a batched native call, including packing and copies. Report end-to-end timings and deployment costs. Stop when you meet my target of ___ ms.`,
});
