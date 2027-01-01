// Episode 4: a whodunit. Helga brought twelve spoons to dinner and there are eleven, so nobody leaves until it's back, which
// is what `linear` means. Everybody knows it was the Baron. But he's telling the truth: he gives it back at the end of
// dinner, and the soup was cold, so he left before the end. By the window. `defer` is "I'm GOING to".
import { type Any, CHASE, D, F, H, K, M, POLKA, W, alone, cut, lit, look, on, panel, prop, run, say, scene, tag, to, write } from "./show.ts";

const REFUSED = "linear value `spoon` must be consumed before scope exit", OK = "ok: check";
const boom = (x: number, y: number, o = {}) => prop("boom", x, y, [], { front: true, s: .9, ...o });
const SLEUTH = { hat: true };
/** Round the table. */
const dinner = (chars: Any[], o: Any = {}) => scene(chars, { back: "dining", ...o, props: [prop("feast", 960, 925, [], { front: true, s: 1.02 }), ...(o.props ?? [])] });
const SEATS = { malloca: 380, kor: 690, helga: 980, freeman: 1270, doug: 1560 };
const all = (o: Record<string, Any> = {}) => [M(SEATS.malloca, o.m?.pose ?? "idle", { flip: false, ...o.m }), K(SEATS.kor, o.k?.pose ?? "idle", { flip: false, ...o.k }), H(SEATS.helga, o.h?.pose ?? "idle", { flip: false, ...o.h }), F(SEATS.freeman, o.f?.pose ?? "idle", { flip: true, ...o.f }), D(SEATS.doug, o.d?.pose ?? "idle", { flip: true, ...o.d })];
const AT_HIM = { m: { pose: "stare", face: { look: 1 } }, k: { pose: "stare", face: { look: 1 } }, h: { pose: "fold", face: { look: 1 } }, d: { pose: "deadpan", face: { look: 1 } } };

// 1. Dinner
say("warren", "It was a dark night. It's always a dark night. We live in the dark.", alone([W(960, "idle", { face: SLEUTH })], { dim: .35, tag: tag(.5, "Warren Inge", "detective", { until: "end+0.2" }), cams: [on("warren", 1.5), on("warren", 1.75, .2, { slow: 5 })], props: [prop("beam", 900, 900, ["#cfd8ff", .12])] }), { as: "attempting a hard-boiled detective's voice-over, and still crushingly dull", hold: .4, chapter: "Dinner" });
say("helga", "I brought TWELVE spoons. I've got eleven.", dinner(all({ h: { pose: "hold", held: "spoons", flip: true } }), { cams: [on("helga", 1.5)], sounds: [["eleven", "thunder"]], shakes: [{ at: "eleven", k: .6 }] }), { as: "quiet and dangerous", hold: .9 });
say("freeman", "Why is everybody looking at ME?", [dinner(all(AT_HIM), { hush: true, cams: [look(960, 540, 1.05), on("freeman", 1.5, .5, { slow: 1.4 })] }), cut("end-0.05", dinner(all(AT_HIM), { music: POLKA, slam: { at: .15, top: "episode four of", title: "What We Do in the Heap", sub: "the case of the missing spoon", dur: 2.9, size: 182 }, sounds: [[.15, "boom"]], mute: true }))], { as: "far too innocent", hold: 3.1 });
say("malloca", "Six. Hundred. YEARS.", dinner(all({ ...AT_HIM, m: { pose: "angry" }, f: { pose: "shrug" } }), { cams: [on("malloca", 1.5)] }), { as: "through her teeth", hold: .3 });
say("warren", "Nobody leaves this function.", scene([W(960, "stare", { face: SLEUTH, from: "right", speed: 1.1 })], { back: "dining", hush: true, cams: [on("warren", 1.5)], sounds: [["end", "thunder"]], tag: tag(1.2, "Warren Inge", "has waited centuries to say that", { until: "end+1" }) }), { as: "flat, but it's the best moment of his life", hold: 1 });

// 2. linear
say("doug", "OK. Normally, Blood clears up after you. But some things have to be given BACK. An open file. A spoon.", dinner(all({ d: { pose: undefined, cues: to([0, "talk"], ["file", "count"]) } }), { cams: [on("doug", 1.4)] }), { chapter: "linear" });
say("doug", "So you call it linear. That means it's given back once. Not never. And not twice.", panel("kept", [D(300, null, { s: .95 })], { back: "dining", lit: lit(["linear", 0], ["never", 3, { bad: true }]), sounds: [["linear", "slide"]] }), { hold: .2 });
say("doug", "If you keep it, Blood won't even build.", panel("kept", [D(300, "point", { s: .95 })], { back: "dining", lit: lit([0, 3, { bad: true }]), runs: [run(.2, "blood check", [REFUSED, { bad: true }])], sounds: [["end", "stamp"]] }), { hold: .8 });
say("warren", "It says the spoon must be CONSUMED.", scene([W(960, "read", { held: "notes", face: SLEUTH })], { back: "dining", cams: [on("warren", 1.6)], props: [boom(1370, 130)] }), { as: "reading with suspicion", hold: .2 });
say("kor", "I have consumed NOTHING.", dinner(all({ k: { pose: "gasp" }, m: { pose: "stare", face: { look: 1 } } }), { cams: [on("kor", 1.6)], sounds: [["end", "clink"]] }), { as: "deeply offended, with his mouth slightly full", hold: .4 });
say("doug", "It just means handed over. For good.", dinner(all({ d: { pose: "deadpan" } }), { cams: [on("doug", 1.6)] }), { as: "weary" });

// 3. The suspects
say("malloca", "I take things. I have never denied it. But I do not take a thing TWICE.", alone([M(960, "proud", { cues: to(["TWICE", "scheme"]) })], { tag: tag(.2, "Countess Malloca", "suspect number one"), dim: .2 }), { as: "haughty, being interviewed by the police", chapter: "The suspects" });
say("kor", "I ate with my HANDS. Like a KING.", alone([K(960, "proud")], { tag: tag(.2, "Kor the Dumped", "has soup in his beard", { until: "end+0.3" }), dim: .2 }), { as: "magnificent" });
say("doug", "The bats say they've counted. And there were always eleven.", scene([D(960, null)], { back: "attic", props: [...[250, 640, 1280, 1670].map((x, i) => prop("bat", x, 14, [], { o: { seed: i }, s: 1.15 })), prop("bubble", 1420, 330, ["Perfect!", 60], { at: "eleven", front: true })], sounds: [[0, "typing"], ["eleven", "pop"]], tag: tag(.3, "Doug Bugg", "does not believe the bats") }), { as: "tired" });
say("freeman", "But I gave it BACK! I finish my soup, and I give it BACK!", dinner(all({ ...AT_HIM, f: { pose: "both" } }), { cams: [on("freeman", 1.5)] }), { as: "wounded, protesting too much", hold: .3 });
say("warren", "He's telling the truth.", scene([W(960, "stare", { face: { ...SLEUTH, look: 0 } })], { back: "dining", hush: true, cams: [on("warren", 1.5), on("warren", 2, .1, { slow: 1.2 })], sounds: [["end", "gasp"]] }), { hold: .9 });
say("warren", "Line four. Give back the spoon. It's right there.", panel("window", [W(300, "read", { held: "notes", s: .95, face: SLEUTH })], { back: "dining", lit: lit(["Give", 3]), sounds: [["Give", "slide"]] }), { hold: .2 });
say("warren", "Tell me, Helga. Was the soup hot?", scene([W(700, "pointup", { face: SLEUTH }), H(1240, "gasp", { flip: true })], { back: "dining", hush: true, cams: [look(960, 500, 1.3)] }), { as: "closing in, still a monotone", hold: .5 });
say("helga", "It was gazpacho.", scene([H(960, "stare", { face: { eye: "wide", look: 0 } })], { back: "dining", hush: true, cams: [on("helga", 1.9)], sounds: [["end", "thunder"]] }), { as: "horrified realisation", hold: .9 });
say("warren", "Line THREE. If it isn't hot, return. He left early. He never got to line four.", panel("window", [W(300, "point", { s: .95, face: SLEUTH })], { back: "dining", lit: lit(["THREE", 2, { bad: true }], ["four", 3, { bad: true }]), runs: [run("never", "blood check", [REFUSED, { bad: true }])], sounds: [["THREE", "stamp"]] }), { hold: .5 });
say("malloca", "He went out of the WINDOW!", scene([F(1200, "proud", { held: "spoon", flip: false, cues: [{ at: .15, x: 1380, speed: 1.3, held: "spoon" }, { at: .62, pose: "arms", y: 800, dur: .18, held: "spoon" }, { at: .78, x: 2700, speed: 1.25, slide: true, back: true, y: 640, dur: .3, tip: 72, held: "spoon" }], face: { look: .6 } })], { back: "dining", mute: true, dim: .12, sounds: [[.7, "whoosh"], [.85, "window"], [1.5, "thud"]], cams: [look(1250, 540, 1.3)], tag: tag(.1, "Earlier that evening", "the soup is cold", { until: "end+0.3" }) }), { as: "scandalised", hold: .9 });
say("freeman", "I was GOING to!", dinner(all({ ...AT_HIM, f: { pose: "horror" } }), { cams: [on("freeman", 1.7)] }), { as: "cornered, like a teenager", hold: .4 });
say("doug", "Everybody writes that bug. You tidy up at the END. Then one day, you leave in the MIDDLE.", dinner(all({ d: { pose: undefined, cues: to([0, "talk"], ["END", "count"], ["MIDDLE", "shrug"]) } }), { cams: [on("doug", 1.5)] }), { as: "kindly", hold: .3 });

// 4. defer
say("doug", "So don't leave it till the end. Say it as soon as you pick it UP. Defer. Give back the spoon.", panel("defer", [D(300, null, { s: .95 })], { back: "dining", lit: lit(["pick", 1], ["Defer", 2]), runs: [run("spoon", "blood check", [OK, { good: true }])], sounds: [["Defer", "pop"], ["end", "ding"]], music: POLKA }), { hold: .4, chapter: "defer" });
say("doug", "Now it happens however you leave. By the door, or by the window.", panel("defer", [D(300, "both", { s: .95 })], { back: "dining", lit: lit(["door", 4], ["window", 3]) }), { hold: .2 });
say("freeman", "So this... DEFER. It's how you say...", scene([F(960, "clutch", { face: { look: 0 } })], { back: "dining", hush: true, cams: [on("freeman", 1.5), on("freeman", 1.9, .3, { slow: 2 })] }), { as: "very slowly working something out", hold: .6 });
say("freeman", "I'm GOING to.", scene([F(960, "stare", { stare: true, face: { eye: "wide", look: 0, brow: 12 } })], { back: "dining", hush: true, cams: [on("freeman", 2.1)], sounds: [["end", "choir"]] }), { as: "hushed, holy wonder", hold: 1 });
say("doug", "...Yeah. That's exactly what it is.", scene([D(960, "stare", { face: { eye: "wide" } })], { back: "dining", hush: true, cams: [on("doug", 1.8)] }), { as: "surprised to find he agrees", hold: .4 });
say("freeman", "Six hundred years! I was ahead of my TIME!", scene([F(960, "arms"), M(420, "fold", { face: { eye: "half" } })], { back: "dining", music: POLKA, sounds: [["TIME", "fanfare"]], cams: [look(820, 520, 1.15)] }), { as: "triumphant, vindicated" });
say("malloca", "Except that THIS one DOES it.", scene([F(960, "sad"), M(420, "point", { flip: false })], { back: "dining", cams: [on("malloca", 1.6)] }), { as: "withering", hold: .5 });

// 5. Twelve
say("freeman", "Helga. Your spoon.", scene([F(640, "offer", { held: "spoon", flip: false }), H(1200, "stare", { flip: true })], { back: "dining", hush: true, cams: [look(920, 500, 1.35)] }), { as: "solemn, like surrendering a sword", hold: .9, chapter: "Twelve" });
say("helga", "Twelve.", scene([F(640, "proud", { flip: false }), H(1200, "hold", { held: "spoons", flip: true }), D(300, "gasp"), K(1560, "cry", { flip: true })], { back: "dining", music: POLKA, sounds: [[0, "choir"], [.1, "clink"]], cams: [look(960, 540, 1.05)] }), { as: "deeply satisfied", hold: .5 });
say("malloca", "Darling. Do that AGAIN.", scene([M(700, "clutch", { face: { eye: "wide", brow: 12 } }), F(1180, "proud", { flip: true })], { back: "dining", cams: [on("malloca", 1.6)], hush: true }), { as: "breathless, seeing her husband in a new light", hold: .3 });
say("freeman", "I can't.", scene([M(700, "clutch"), F(1180, "stare", { flip: true, face: { look: 0 } })], { back: "dining", cams: [on("freeman", 1.7)], hush: true }), { as: "honest and sad", hold: .2 });
say("doug", "Once. That's what linear means. Exactly once.", scene([D(960, "pointup")], { back: "dining", cams: [on("doug", 1.6)] }), { as: "helpfully" });
say("warren", "Case closed. I've only got forty pages of small print. Blood is early pre-alpha...", scene([W(960, "read", { held: "notes", face: SLEUTH }), ...[M(250, "idle", { cues: [{ at: "forty", x: 2300, speed: 2.4 }] }), K(480, "idle", { cues: [{ at: "small", x: 2300, speed: 2.4 }] }), F(1420, "idle", { flip: true, cues: [{ at: "forty", x: 2300, speed: 1.8 }] })]], { back: "dining", sounds: [["print", "window"], ["end", "window"]], props: [boom(1300, 130)], tag: tag(.2, "Warren Inge", "solved it", { until: 2.6 }) }), { as: "settling in happily", hold: .7 });
say("warren", "They've all left by the window.", scene([W(960, "stare", { held: "notes", face: { ...SLEUTH, look: 0 } })], { back: "dining", hush: true, cams: [on("warren", 1.6)] }), { hold: .7 });

// 6. Daylight
say("helga", "It's the SUN! Spoons in the BAG! Go, go, GO!", scene([H(400, "hold", { held: "spoons", flip: false, cues: [{ at: "Go", x: 2300, speed: 1.9 }] }), W(820, "idle", { held: "notes", cues: [{ at: "go#2", x: 2300, speed: 1.3 }] })], { back: "dining", sunup: true, music: CHASE, shakes: [{ at: .1, k: .6 }], sounds: [[.1, "hiss"], ["end", "window"]], props: [prop("beam", 1300, 900, ["#ffe2a0", .35], { front: true })] }), { as: "barking orders like a general", hold: .7, chapter: "Daylight" });
say("doug", "If it has to be given back, call it linear. And say defer the moment you pick it up.", scene([D(760, null)], { back: "morning", sounds: [[.1, "rooster"]], props: [1240, 1450, 1660].map((x) => prop("bat", x, 14, [], { o: { asleep: true }, s: 1.15 })), cams: [look(960, 540, 1), on("doug", 1.4, "And", { slow: 1 })] }), { as: "calm, alone at last, almost happy" });
say("doug", "And next time, I'm having a day OFF.", scene([D(760, "sip", { held: "mug" })], { back: "morning", props: [1240, 1450, 1660].map((x) => prop("bat", x, 14, [], { o: { asleep: true }, s: 1.15 })), cams: [on("doug", 1.6)] }), { as: "like a man who has never said it before", hold: .3 });
say("freeman", "Subscribe? I'm GOING to.", scene([F(-260, "proud", { face: { look: 0 }, cues: [{ at: .1, x: 320, speed: 2, slide: true, back: true }] })], { back: "crypt", link: "like & subscribe  ·  more Blood, free", sounds: [[0, "creak"]] }), { as: "smug", hold: .8 });

await write("blood-the-missing-spoon", {
  episode: 4, title: "The case of the missing spoon", ytTitle: "The Case of the Missing Spoon: Blood, by Vampires | What We Do in the Heap, Ep 4", level: "intermediate",
  summary: "Linear values and defer in the Blood programming language: how the compiler makes sure that something borrowed from the outside world is given back exactly once, however you leave.",
  story: "Helga brought twelve spoons to dinner and there are eleven, so nobody leaves. Everybody knows it was the Baron, and for once he's telling the truth: he gives it back at the end, and he left before the end. The bug everybody writes, the early return, and why defer is just a way of saying I'm going to.",
  extra: "A parody of What We Do in the Shadows, with our own cast. Not affiliated with or endorsed by its makers, or by Blood's.\n\nEvery program here was compiled in Blood 0.0.28. Blood is early pre-alpha: it will change a lot, and its ownership checker has known gaps, so it can still miss a mistake. Blood: https://github.com/anomalyco/blood",
  thumbAlt: "Paper puppets: Warren in a detective's hat, and the Baron caught holding a silver spoon, in a candlelit dining hall.",
  tags: ["blood programming language", "blood lang", "linear types", "defer", "resource leaks", "early return bug", "ownership", "raii", "coding agents", "new programming language", "learn programming", "what we do in the shadows parody"],
  hashtags: "#programming #blood #coding", wall: "hooks",
  thumb: { back: "dining", dim: .25, lines: [["Who kept", 80, 230, 210], ["the spoon?", 80, 440, 250, "#f4d58a"]], chars: [W(1010, "pointup", { s: 1.3, y: 1380, flip: false, face: { hat: true, look: 1 } }), F(1560, "hold", { s: 1.45, y: 1330, held: "spoon", flip: true, face: { eye: "wide", look: 0, brow: 12 } })], props: [] },
});
