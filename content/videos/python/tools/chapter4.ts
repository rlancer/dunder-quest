// Chapter 4: Sir Render packs a bag. Two names for one list, shallow copies, and the haunted default argument.
import { C, R, S, T, Vil, code, look, on, prop, say, scene, to, viz, write } from "./series.ts";

const snippets = {
  alias: { code: ["bag = ['map']", "spare = bag", "spare.append('torch')", "print(bag)"], out: "['map', 'torch']", doodle: "none" },
  same: { code: ["bag = ['map']", "spare = bag", "print(spare is bag)"], out: "True", doodle: "sack" },
  copy: { code: ["bag = ['map']", "spare = bag.copy()", "spare.append('torch')", "print(bag)"], out: "['map']", doodle: "sack" },
  shallow: { code: ["trunk = [['map'], ['rope']]", "spare = trunk.copy()", "spare[0].append('cheese')", "print(trunk[0])"], out: "['map', 'cheese']", doodle: "none" },
  deep: { code: ["trunk = [['map'], ['rope']]", "spare = [pouch.copy() for pouch in trunk]", "spare[0].append('cheese')", "print(trunk[0])"], out: "['map']", doodle: "snail" },
  haunted: { code: ["def pack(item, bag=[]):", "    bag.append(item)", "    return bag", "", "print(pack('map'))", "print(pack('cheese'))"], out: "['map']\n['map', 'cheese']" },
  fresh: { code: ["def pack(item, bag=None):", "    if bag is None:", "        bag = []", "    bag.append(item)", "    return bag", "", "print(pack('map'))", "print(pack('cheese'))"], out: "['map']\n['cheese']" },
};
const RT = (r?: string | null, t?: string | null) => [R(620, r), T(1120, t)];
const bag = (x: number, o: any = {}) => prop("sack", x, 806, [["map"], .8], { front: true, ...o });

// 1. One list, two names
say("errol", "Chapter the fourth. Sir Render ran for his life.", scene("road", [R(-300, null, { cues: [{ at: 0, pose: "trip", x: 2100, speed: 1.25 }] })], { slam: { at: 1.9, title: "The Haunted Bag", sub: "in which something is already in it", dur: 2.7, size: 138 }, sounds: [[1.9, "thunder"]] }), { chapter: "Two names, one list" });
say("render", "I am NOT running! I'm travelling. Briskly. With a bag, and a spare bag, in case the snail gets the first.", scene("road", [R(560, "angry", { cues: to(["travelling", "hips"], ["spare", "declare"], ["snail", "gasp"]) }), T(1200, "idle", { flip: true })], { props: [bag(880)], cams: [look(880, 440, 1.15)] }), { say: "[indignant] I am NOT running! I'm travelling. Briskly. With a bag, and a spare bag, in case the snail gets the first." });
say("render", "Bag equals a list, with a map in. Spare equals bag. There! Two bags!", code("alias", "Packing", RT(null, "idle"), { back: "road", type: [{ at: 0, n: 1 }, { at: "Spare", n: 2 }], focus: [{ at: "Spare", lines: 2 }], sounds: [[0, "quill"], ["Spare", "quill"]] }));
say("colin", "That's one bag.", scene("road", [R(560, "hips"), C(1240, "idle", { flip: true })], { props: [bag(880)], cams: [look(880, 440, 1.15)] }), {});
say("render", "But it's got two names!", scene("road", [R(560, "both"), C(1240, "idle", { flip: true })], { props: [bag(880)], cams: [look(880, 440, 1.15)] }));
say("colin", "So have I. My mum calls me Precious. There's still only one of me.", scene("road", [R(560, "think"), C(1240, "idle", { flip: true, cues: to(["Precious", "sly"], ["still", "stern"]) })], { props: [bag(880)], cams: [on("colin", 1.6)] }), { say: "[deadpan] So have I. My mum calls me Precious. There's still only one of me.", hold: .7 });
say("tom", "Equals never copies anything. It just ties another label on. Put a torch in spare...", viz("alias", "spare = bag", { spare: "ties", torch: "torch" }, { sounds: [["ties", "whoosh"], ["torch", "pop"]] }));
say("colin", "Map. Torch.", code("alias", "Packing", RT("gasp", "idle"), { back: "road", type: [{ at: -9, n: 4 }], out: 0, focus: [{ at: 0, lines: 4 }], sounds: [[0, "scroll"]] }));
say("render", "The torch is in BOTH of them!", code("alias", "Packing", RT("fear", "idle"), { back: "road", out: -9 }));
say("colin", "It's in the one of them.", code("alias", "Packing", RT("think", "idle"), { back: "road", out: -9, focus: [{ at: 0, lines: 2 }] }), { hold: .3 });
say("tom", "If you're not sure, ask him with is. Is this the very same bag?", code("same", "The very same?", RT("read", null), { back: "road", type: [{ at: -9, n: 2 }, { at: "ask", n: 3 }], focus: [{ at: "very", lines: 3 }], sounds: [["ask", "quill"]] }));
say("colin", "True. It's him.", code("same", "The very same?", RT("sad", "idle"), { back: "road", out: 0, focus: [{ at: 0, lines: 3 }], sounds: [[0, "scroll"]] }), { hold: .3 });

// 2. Copies
say("tom", "If you want a second bag, say so. Dot copy.", code("copy", "A real copy", RT("think", null), { back: "road", type: [{ at: -9, n: 1 }, { at: "Dot", n: 4 }], focus: [{ at: "Dot", lines: 2 }], sounds: [["Dot", "quill"]] }), { chapter: "Copies, and what's inside them" });
say("render", "At LAST! And I shall pack like a professional! A trunk, with little pouches inside, and a copy of the trunk, and a cheese!", code("shallow", "Pouches in a trunk", RT(null, "idle"), { back: "road", type: [{ at: "trunk", n: 1 }, { at: "copy", n: 2 }, { at: "cheese", n: 3 }], focus: [{ at: "cheese", lines: 3 }], sounds: [["trunk", "quill"], ["cheese", "quill"]] }), { say: "[delighted] At LAST! And I shall pack like a professional! A trunk, with little pouches inside, and a copy of the trunk, and a cheese!" });
say("colin", "There's cheese in the first one.", code("shallow", "Pouches in a trunk", RT("gasp", "idle"), { back: "road", type: [{ at: -9, n: 4 }], out: .1, focus: [{ at: 0, lines: 4 }], sounds: [[.1, "scroll"]] }));
say("render", "HOW is there cheese in the first one?", scene("road", [R(620, "angry"), T(1180, "whisper", { flip: true })], { cams: [on("render", 1.55)] }), { say: "[bewildered, shouting] HOW is there CHEESE in the first one?!" });
say("tom", "Copy gives you a new trunk. But it doesn't make new pouches. Both trunks are holding the same ones.", viz("shallow", "a shallow copy", { copy: "new", same: "Both", cheese: "same" }, { sounds: [["new", "whoosh"], ["same", "pop"]] }));
say("tom", "So copy every pouch as well. And if there are pouches in the pouches, import copy, and use deepcopy. It goes all the way down.", code("deep", "Copy the pouches, too", RT("read", null), { back: "road", type: [{ at: -9, n: 1 }, { at: .2, n: 4 }], focus: [{ at: "every", lines: 2 }], sounds: [[.2, "quill"]] }));
say("render", "How deep does the cheese go, Tom?", scene("road", [R(640, "think"), T(1180, "slump", { flip: true })], { cams: [on("render", 1.7)] }), { say: "[whispering, haunted] How deep does the cheese go, Tom?", hold: .6 });

// 3. The haunted bag
say("errol", "That night, they reached an inn, where a stranger would pack your bag for you.", scene("night", [R(420, null, { from: "left", speed: .8 }), T(180, "idle", {}), ], { props: [prop("machine", 1240, 800, ["pack"], { s: 1.05 })], roundel: "right", dim: .28, sounds: [[0, "thunder"]] }), { say: "[spooky, hushed] That night, they reached an inn, where a stranger would pack your bag for you.", chapter: "The haunted bag: default arguments" });
say("tom", "You give it a thing to pack. If you don't bring a bag, it starts you off with an empty one.", code("haunted", "pack(item, bag=[])", RT("read", null), { back: "night", type: [{ at: 0, n: 3 }], focus: [{ at: "bring", lines: 1 }], sounds: [[0, "quill"]] }));
say("render", "I'll go first. One map, please. Lovely. And now, a cheese.", code("haunted", "pack(item, bag=[])", RT(null, "idle"), { back: "night", type: [{ at: -9, n: 3 }, { at: "map", n: 5 }, { at: "cheese", n: 6 }], focus: [{ at: "map", lines: 5 }, { at: "cheese", lines: 6 }], sounds: [["map", "quill"], ["cheese", "quill"]] }));
say("colin", "Map. Then: map, cheese.", code("haunted", "pack(item, bag=[])", RT("gasp", "idle"), { back: "night", out: 0, focus: [{ at: 0, lines: 5 }, { at: "Then", lines: 6 }], sounds: [[0, "scroll"]] }), { hold: .3 });
say("render", "That's a new bag. I didn't put a map in it. WHOSE MAP IS THIS?", scene("night", [R(700, "gasp", { cues: to(["WHOSE", "fear"]) })], { props: [bag(1010)], dim: .28, cams: [look(850, 480, 1.4), on("render", 2, "WHOSE")], shakes: [{ at: "WHOSE" }], sounds: [["WHOSE", "thunder"]] }), { say: "[trembling] That's a new bag. I didn't put a map in it. [terrified, shouting] WHOSE MAP IS THIS?", hold: .5 });
say("errol", "It had belonged to the last man who stood in that very spot.", scene("night", [R(700, "fear"), ], { props: [bag(1010)], dim: .4, cams: [look(860, 460, 1.2), look(900, 500, 1.5, .3, { slow: 3 })], roundel: "right" }), { say: "[ominous, hushed] It had belonged to the last man... who stood in that very spot.", hold: .5 });
say("colin", "That was you.", scene("night", [R(560, "fear"), C(1240, "bored", { flip: true })], { props: [bag(880)], dim: .28, cams: [on("colin", 1.7)] }), { say: "[flatly] That was you.", hold: .8 });
say("render", "This bag is HAUNTED!", scene("night", [R(560, "trip"), T(1180, "angry", { flip: true })], { props: [bag(880)], dim: .28, cams: [look(870, 440, 1.2)] }), { say: "[shrieking] This bag is HAUNTED!" });
say("tom", "It is NOT haunted! Those empty brackets are made ONCE, when Python first reads the def. Everyone who doesn't bring a bag is handed that same one.", viz("haunted", "made once, and shared by everyone", { once: "ONCE", a: "Everyone", b: "bring", c: "same" }, { sounds: [["ONCE", "thud"], ["Everyone", "pop"], ["bring", "pop"], ["same", "pop"]] }), { say: "[exasperated] It is NOT haunted! Those empty brackets are made ONCE, when Python first reads the def. Everyone who doesn't bring a bag is handed that same one." });

// 4. The fix
say("tom", "So say none instead. None means: no bag. Then make a new one inside the function. That line runs every time.", code("fresh", "bag=None", RT("read", null), { back: "night", type: [{ at: "say", n: 1 }, { at: "Then", n: 5 }], focus: [{ at: "None#2", lines: 1 }, { at: "inside", lines: [2, 3] }], sounds: [["say", "quill"], ["Then", "quill"]] }), { chapter: "A new bag every time" });
say("colin", "Map. And: cheese.", code("fresh", "bag=None", RT("gasp", "idle"), { back: "night", type: [{ at: -9, n: 8 }], out: 0, focus: [{ at: 0, lines: 7 }, { at: "cheese", lines: 8 }], sounds: [[0, "scroll"]] }));
say("render", "Only cheese. The spirits are at rest.", scene("night", [R(700, "sad", { face: { eye: "shut" } })], { props: [prop("item", 960, 640, ["cheese", 1.6], { front: true })], cams: [look(850, 480, 1.5)], sounds: [[.3, "choir"]] }), { say: "[relieved, solemn] Only cheese. The spirits are at rest.", hold: .5 });
say("render", "Couldn't I write, if not bag?", code("fresh", "bag=None", RT("think", "idle"), { back: "night", type: [{ at: -9, n: 8 }], focus: [{ at: 0, lines: 2 }] }));
say("tom", "An empty bag counts as false too. Bring your own empty bag, and he'd ignore it, and pack a different one. So ask exactly: is it none?", code("fresh", "bag=None", RT("hips", null), { back: "night", type: [{ at: -9, n: 8 }], focus: [{ at: "exactly", lines: 2 }] }));
say("errol", "So Sir Render ran...", scene("road", [R(-300, null, { cues: [{ at: 0, pose: "trip", x: 1200, speed: 1.6 }] })], { props: [] }), {});
say("render", "TRAVELLED!", scene("road", [R(800, "angry", {})], { cams: [on("render", 1.8)] }), { say: "[indignant, shouting] TRAVELLED!" });
say("errol", "Travelled, for a day and a night, until he was quite sure he was alone.", scene("hall", [R(620, "sad", { face: { eye: "half" } })], { props: [bag(960)], cams: [look(860, 460, 1.2)], roundel: "right" }));
say("render", "Safe at last. Now, let's have that cheese...", scene("hall", [R(620, "hips", { cues: to(["Now", "read"]) })], { props: [bag(960)], cams: [look(820, 480, 1.35)] }), { say: "[sighing happily] Safe at last. Now... let's have that cheese...", hold: .3 });
say("render", "WHOSE SNAIL IS THIS?", scene("hall", [R(560, "fear")], { props: [prop("sack", 1010, 806, [[], .95], { front: true, pop: false })], cams: [look(850, 440, 1.2), look(840, 470, 1.4, "SNAIL")], shakes: [{ at: "SNAIL" }], sounds: [[0, "choir"], ["SNAIL", "thunder"]] , chars: [R(560, "fear"), S(1010, null, { y: 660, s: .8, flip: true })] }), { say: "[screaming in terror] WHOSE SNAIL IS THIS?!", hold: 1 });
say("tom", "Unpack it all, for free, at dunderquest dot com slash learn slash python.", { ...scene("hall", [T(240, "explain"), S(1440, null, { flip: true, s: .9 })]), kind: "outro" });
say("errol", "Next time: the duel.", { ...scene("hall", [T(240, "idle"), S(1440, null, { flip: true, s: .9 })]), kind: "outro" }, { say: "[gravely] Next time... the duel." });
say("colin", "Like and subscribe. It's one list. Everybody's on it.", { ...scene("hall", [T(240, "idle"), C(1500, null, { flip: true })]), kind: "outro" });

write("python-shared-lists", {
  episode: 4, level: "advanced", snippets, music: "games/dunder-quest/assets/audio/music_cave.ogg",
  title: "Python's Haunted List: Copies, Shallow Copies and Mutable Default Arguments",
  summary: "Why changing one list changes another, what is really asks, shallow and deep copies, and the famous bug where a default list remembers the last person who called your function.",
  story: "Sir Render packs a bag to flee from the snail, and finds somebody else's things in it.",
  thumb: { back: "night", lines: [["WHOSE MAP", 70, 350, 212, "#f4d675"], ["IS THIS?", 70, 560, 212, "#f4d675"], ["def pack(bag=[])", 78, 720, 108]], chars: [R(1130, "fear", { flip: false, s: 1.04, y: 860 })], props: [prop("sack", 1580, 850, [["map", "cheese"], 1.15], { front: true })] },
  thumbAlt: "A medieval manuscript painting at night: a terrified knight with a ginger moustache recoils from a sack with a map and a cheese in it.",
  tags: ["python mutable default argument", "python copy list", "python shallow copy vs deep copy", "python list changes when copied", "python is vs ==", "python None", "python gotchas", "python tutorial", "advanced python", "coding comedy", "Dunder Quest"],
  hashtags: "#Python #LearnPython #Coding",
});
