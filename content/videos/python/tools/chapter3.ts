// Chapter 3: Sir Render goes shopping. Functions, print and return, comprehensions, try and except.
import { C, R, S, T, Vil, code, look, on, prop, say, scene, to, viz, write } from "./series.ts";

const snippets = {
  shout: { code: ["def price(hats):", "    print(hats * 2)", "", "bill = price(3)", "print(bill)"], out: "6\nNone" },
  ret: { code: ["def price(hats):", "    return hats * 2", "", "bill = price(3)", "print(bill)"], out: "6" },
  reuse: { code: ["def price(hats):", "    return hats * 2", "", "print(price(3) + price(1))"], out: "8" },
  half: { code: ["prices = [4, 8, 10]", "sale = [p // 2 for p in prices]", "print(sale)"], out: "[2, 4, 5]", doodle: "sack" },
  picky: { code: ["prices = [4, 8, 10]", "sale = [p // 2 for p in prices if p >= 8]", "print(sale)"], out: "[4, 5]", doodle: "sack" },
  names: { code: ["prices = {'hat': 4, 'cloak': 8}", "sale = {k: p // 2 for k, p in prices.items()}", "print(sale)"], out: "{'hat': 2, 'cloak': 4}", doodle: "gerald" },
  crash: { code: ["order = 'two'", "print(int(order))"], err: "ValueError: invalid literal\nfor int() with base 10: 'two'", doodle: "none" },
  caught: { code: ["total = 0", "for order in ['2', 'two', '5']:", "    try:", "        count = int(order)", "    except ValueError:", "        continue", "    total += count", "print(total)"], out: "7" },
};
const RT = (r?: string | null, t?: string | null) => [R(620, r), T(1120, t)];
const HATS = (x: number, y: number, k: number, front = true) => Array.from({ length: k }, (_, i) => prop("item", x + (i % 2 ? 7 : -7), y - i * 30, ["hat", 1.1], { front, rot: i % 2 ? 5 : -5 }));
const stallProps = [prop("stall", 1180, 800, ["#c23a22"], { s: 1.35 }), ...[1040, 1180, 1320].map((x, i) => prop("item", x, 610, [["hat", "cloak", "hat"][i], .95]))];
const keeper = (pose = "idle", o: any = {}) => ({ ...Vil(1, 1180, pose, { s: .95, y: 740, ...o }), who: "villagerk" });

// 1. Functions
say("errol", "Chapter the third. With no army left, Sir Render went shopping.", scene("market", [R(520, null, { from: "left" }), keeper("wave")], { props: stallProps, slam: { at: 1.4, title: "The Hats", sub: "in which a snake falls over", dur: 2.6 }, sounds: [[1.4, "fanfare"]] }), { chapter: "Functions: print is not return" });
say("render", "Good sir! I fight a dreadful beast at dawn. I require... hats.", scene("market", [R(520, "declare", { cues: to(["require", "think"], ["hats", "hero"]) }), keeper("idle")], { props: stallProps, cams: [on("render", 1.3), look(860, 430, 1.02, "hats")] }), { say: "[grandly] Good sir! I fight a dreadful beast at dawn. I require... hats.", hold: .3 });
say("tom", "You'll be asking the price a lot. So make a function. Def, a name, and what goes in.", code("shout", "A function", RT("think", null), { back: "market", type: [{ at: "Def", n: 2 }], focus: [{ at: "Def", lines: 1 }], sounds: [["Def", "quill"]] }));
say("render", "Three hats! What's my bill?", code("shout", "A function", RT("point", "idle"), { back: "market", type: [{ at: -9, n: 2 }, { at: 0, n: 5 }], focus: [{ at: "bill", lines: 4 }], sounds: [[0, "quill"]] }));
say("colin", "Six! None.", code("shout", "A function", RT("gasp", "idle"), { back: "market", out: 0, focus: [{ at: 0, lines: 2 }, { at: "None", lines: 5 }], sounds: [[0, "scroll"]] }), { say: "[shouting] Six! [quietly] None.", hold: .4 });
say("render", "Well, which? Six, or none?", scene("market", [R(520, "shrug"), C(1250, "idle", { flip: true })], { cams: [look(880, 440, 1.15)] }));
say("colin", "You told me to shout six. So I shouted six. You never told me to hand it over. So your bill is none.", viz("shout", "print shouts it, and keeps nothing", { go: "shout", yell: "shouted", none: "none" }, { sounds: [["shouted", "pop"], ["none", "sad"]] }));
say("render", "My bill is NONE! They're FREE!", scene("market", [R(520, "hero", { cues: [...to(["FREE", "both"]), { at: "FREE", x: -500, speed: 1.5 }] }), keeper("look")], { props: [...stallProps, ...HATS(1180, 180, 0)], cams: [look(860, 430, 1.02)], sounds: [["FREE", "fanfare"]] }), { say: "[ecstatic] My bill is NONE! They're FREE!", hold: .35 });
say("tom", "They are NOT free! Print only shouts the answer. Return hands it back to you. You want return!", code("ret", "Return hands it back", RT("sad", "angry"), { back: "market", type: [{ at: -9, n: 1 }, { at: "Return", n: 5 }], focus: [{ at: "Return", lines: 2 }], sounds: [["Return", "quill"]] }), { say: "[outraged] They are NOT free! Print only shouts the answer. Return hands it BACK to you. You want return!" });
say("colin", "Six.", code("ret", "Return hands it back", RT("sad", "idle"), { back: "market", out: 0, focus: [{ at: 0, lines: 5 }], sounds: [[0, "scroll"]] }), { hold: .2 });
say("render", "I preferred it before.", scene("market", [R(520, "sad"), keeper("fold")], { props: stallProps, cams: [on("render", 1.4)] }), { say: "[sulking] I preferred it before.", hold: .4 });
say("tom", "But now you can use the answer. Three hats for you, and one for Gerald.", code("reuse", "Write it once, use it twice", RT("angry", null), { back: "market", type: [{ at: -9, n: 3 }, { at: "Three", n: 4 }], focus: [{ at: "Three", lines: 4 }], sounds: [["Three", "quill"]] }));
say("colin", "Eight.", code("reuse", "Write it once, use it twice", RT("angry", "idle"), { back: "market", out: 0, focus: [{ at: 0, lines: 4 }], sounds: [[0, "scroll"]] }));
say("render", "Gerald gets NOTHING.", scene("market", [R(480, "angry"), { ...Vil(3, 1100, "wave", { flip: true }), who: "villagerg" }], { cams: [look(800, 440, 1.2)] }), { say: "[bitterly] Gerald gets NOTHING.", hold: .5 });

// 2. Comprehensions
say("errol", "And lo, there was a sale.", scene("market", [keeper("cheer")], { props: [...stallProps, prop("ribbon", 1180, 180, ["HALF PRICE", 110], { at: .2, front: true })], cams: [look(1100, 440, 1.2)], roundel: "left", sounds: [[0, "choir"]] }), { chapter: "Comprehensions", hold: .8 });
say("render", "Half price? On EVERYTHING? Quickly, a new list! Before it ends!", scene("market", [R(560, "fear", { cues: to(["Quickly", "both"]) }), T(1060, "idle", { flip: true })], { cams: [on("render", 1.45)] }), { say: "[breathless] Half price? On EVERYTHING? Quickly, a new list! Before it ends!" });
say("tom", "A comprehension. It's a loop, folded up small. Start in the middle: for each p in prices. Then the left: halve it, and keep that.", code("half", "A list comprehension", RT("read", null), { back: "market", type: [{ at: 0, n: 2 }], focus: [{ at: "middle", lines: 2 }], sounds: [[0, "quill"]] }));
say("colin", "Two. Four. Five.", viz("half", "[p // 2 for p in prices]", { a: "Two", b: "Four", c: "Five" }, { sounds: [["Two", "chop"], ["Four", "chop"], ["Five", "chop"]] }), { hold: .3 });
say("tom", "Two slashes mean divide, and round down. Now add an if at the end, to be picky. Only things that cost eight or more.", code("picky", "And only the good ones", RT("think", null), { back: "market", type: [{ at: -9, n: 1 }, { at: "add", n: 3 }], focus: [{ at: "add", lines: 2 }], sounds: [["add", "quill"]] }));
say("colin", "Four. Five.", code("picky", "And only the good ones", RT("hero", "idle"), { back: "market", out: 0, focus: [{ at: 0, lines: 3 }], sounds: [[0, "scroll"]] }));
say("render", "But which one's the HAT?", code("picky", "And only the good ones", RT("shrug", "idle"), { back: "market", out: -9 }), { say: "[anxiously] But which one's the HAT?" });
say("tom", "Then keep the names. Curly braces, and a colon, and you've built a dictionary instead.", code("names", "A dictionary comprehension", RT("read", null), { back: "market", type: [{ at: -9, n: 1 }, { at: .2, n: 3 }], focus: [{ at: "colon", lines: 2 }], sounds: [[.2, "quill"]] }));
say("colin", "Hat, two. Cloak, four.", code("names", "A dictionary comprehension", RT("gasp", "idle"), { back: "market", out: 0, focus: [{ at: 0, lines: 3 }], sounds: [[0, "scroll"]] }));
say("render", "I'll take NINE.", scene("market", [R(700, "hero")], { props: HATS(706, 214, 5), cams: [on("render", 1.15)], sounds: [[0, "coins"]] }), { say: "[blissful] I'll take NINE.", hold: .5 });

// 3. Exceptions
say("render", "And to avoid confusion, I have written my order down. Two! T, W, O!", scene("market", [R(560, "declare"), C(1220, "idle", { flip: true })], { props: [...HATS(566, 214, 5), prop("item", 900, 420, ["slip", 2.2], { at: "Two", front: true }), prop("words", 900, 446, ["two", 92], { at: "Two", front: true, plain: true })], cams: [look(880, 440, 1.05)] }), { chapter: "Exceptions: try and except" });
say("tom", "Int turns text into a number...", code("crash", "Text into numbers", RT("hips", "whisper"), { back: "market", type: [{ at: 0, n: 2 }], focus: [{ at: "Int", lines: 2 }], sounds: [[0, "quill"]] }), { say: "[nervously] Int turns text into a number..." });
say("colin", "Value error!", code("crash", "Text into numbers", RT("fear", "shrug"), { back: "market", out: .1, faint: .45, focus: [{ at: 0, lines: 2 }], sounds: [[0, "scroll"], [.45, "thud"]], shakes: [{ at: .45 }] }), { say: "[alarmed] Value error! Aaargh!", hold: .7 });
say("render", "Speak to me, Colin!", scene("market", [R(640, "kneel"), { who: "colin", x: 1180, y: 806, s: .98, flip: true, pose: "shut", tip: 0, face: { head: 38 } }], { cams: [look(900, 470, 1.25)], props: HATS(646, 214, 0) }), { say: "[tragically] SPEAK to me, Colin!" });
say("colin", "I can read the digit two. I can't read the word two. So I stop. And everything after me stops.", scene("market", [R(640, "think"), C(1180, "stern", { flip: true })], { cams: [on("colin", 1.6)] }), { say: "[matter-of-fact] I can read the digit two. I can't read the word two. So I stop. And everything after me stops." });
say("tom", "So catch him. Put the risky line inside try. If he falls, except catches him, and life goes on.", code("caught", "Catch him", RT("read", null), { back: "market", type: [{ at: -9, n: 2 }, { at: "Put", n: 4 }, { at: "except", n: 6 }], focus: [{ at: "risky", lines: [3, 4] }, { at: "except", lines: 5 }], sounds: [["Put", "quill"], ["except", "quill"]] }));
say("tom", "Continue means: skip this one, on to the next.", code("caught", "Catch him", RT("read", null), { back: "market", type: [{ at: -9, n: 6 }, { at: .3, n: 8 }], focus: [{ at: 0, lines: 6 }], sounds: [[.3, "quill"]] }));
say("colin", "Two. Value err... oh. Ta. Five.", viz("net", "try, and somebody to catch you", { a: "Two", fall: "Value", ok: "oh", b: "Five" }, { sounds: [["Two", "ding"], ["Value", "slide"], ["Five", "ding"]] }), { say: "Two. [alarmed] Value err... [pleasantly surprised] oh. Ta. [flatly] Five.", hold: .3 });
say("colin", "Seven.", code("caught", "Catch him", RT("hero", "idle"), { back: "market", type: [{ at: -9, n: 8 }], out: 0, focus: [{ at: 0, lines: 8 }], sounds: [[0, "scroll"]] }));
say("render", "Why not simply catch EVERYTHING?", scene("market", [R(620, "both"), T(1120, "idle", { flip: true })], { cams: [look(870, 440, 1.15)] }));
say("tom", "Because then you'd catch your own mistakes as well, and never hear about them. Say which error you expect.", code("caught", "Name what you catch", RT("think", null), { back: "market", type: [{ at: -9, n: 8 }], focus: [{ at: "Say", lines: 5 }] }));
say("errol", "And so, at dawn, he faced the snail. In armour.", scene("hills", [R(520, "hero"), S(1400, null, { flip: true, s: 1.1 })], { props: HATS(526, 214, 4), sounds: [["armour", "fanfare"]] }), { hold: .3 });
say("render", "Behold my ARMOUR!", scene("hills", [R(520, "hero"), S(1400, null, { flip: true, s: 1.1 })], { props: HATS(526, 214, 4), cams: [on("render", 1.2)] }), { say: "[triumphant] Behold my ARMOUR!" });
say("errol", "It was mostly hats. The snail had bought one, too.", scene("hills", [R(520, "gasp"), S(1400, null, { flip: true, s: 1.1, props: { halo: false } })], { props: [...HATS(526, 214, 4), prop("item", 1262, 506, ["hat", 1.1], { front: true, rot: 6 })], cams: [look(700, 430, 1.05), look(1330, 560, 1.8, "snail")], roundel: "right", sounds: [["snail", "choir"]] }), { say: "[drily] It was mostly hats. The snail... had bought one, too.", hold: 1 });
say("tom", "Try it, and catch something, for free, at dunderquest dot com slash learn slash python.", { ...scene("hills", [T(240, "explain"), S(1440, null, { flip: true, s: .9 })]), kind: "outro" });
say("errol", "Next time, Sir Render packs a bag. Something is already in it.", { ...scene("hills", [T(240, "idle"), S(1440, null, { flip: true, s: .9 })]), kind: "outro" });
say("colin", "Like and subscribe. Or I'll raise something.", { ...scene("hills", [T(240, "idle"), C(1500, null, { flip: true })]), kind: "outro" });

write("python-functions-comprehensions", {
  episode: 3, level: "intermediate", snippets, music: "games/dunder-quest/assets/audio/music_ministry.ogg",
  title: "Python Functions, print vs return, Comprehensions and try/except (with Hats)",
  summary: "Why your function returns None, what return really does, list and dictionary comprehensions, and catching a ValueError with try and except, while a knight buys far too many hats.",
  story: "Sir Render buys armour for his duel with the snail. It's mostly hats.",
  thumb: { back: "market", lines: [["WHY IS IT", 70, 330, 190, "#fffaf0"], ["NONE?", 66, 620, 330, "#f4d675"], ["print is not return", 78, 760, 110]], chars: [R(1290, "gasp", { s: 1.02, y: 860 })], props: [0, 1, 2].map((i) => prop("item", 1296 + (i % 2 ? 7 : -7), 262 - i * 44, ["hat", 1.35], { front: true, rot: i % 2 ? 5 : -5 })) },
  thumbAlt: "A medieval manuscript painting: a baffled knight with a ginger moustache wears three purple hats on top of his helmet.",
  tags: ["python functions", "python return vs print", "why does my function return None", "python list comprehension", "python dictionary comprehension", "python try except", "python ValueError", "python tutorial", "learn python", "coding comedy", "Dunder Quest"],
  hashtags: "#Python #LearnPython #Coding",
});
