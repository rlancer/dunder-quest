// The three Shorts of What We Do in the Heap: content/shorts/blood/. It writes each one's short.json, from the script below,
// and the cast is the long videos' (show.ts). Where things are is in the picture's own pixels, 1080 by 1920, with the floor
// at 1530. A time is seconds from the start of the shot, or a word of the line, or "end" / "end-0.4".
//
//   bun content/videos/blood/heap/tools/shorts.ts
//   python3 content/videos/voice.py blood-needs-provide --prune
//   python3 content/videos/blood/heap/tools/both.py            # the one line two of them say at once
//   python3 content/videos/listen.py blood-needs-provide
//   bun content/shorts/render.ts blood-needs-provide
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import pinned from "../../toolchain.json";
import { type Any, CAST, D, F, H, K, M, POLKA, SERIES, SFX, W, cut, lit, look, on, prop, run, shelf, tag, to } from "./show.ts";

const SHORTS = join(import.meta.dir, "../../../../shorts/blood");
/** A line: who says it, what, the shot (or shots) it's over, and how it's said. */
const say = (who: string, text: string, shots: Any | Any[], { as, ...o }: Any = {}): Any => ({ who, text, ...(as ? { style: `${CAST[who].style}; here, ${as}` } : {}), ...o, do: [shots].flat() });
const shot = (back: string, chars: Any[], o: Any = {}): Any => ({ at: 0, kind: "scene", back, chars, ...o });
const code = (program: string, litUp: Any[] = [], runs: Any[] = [], o: Any = {}) => ({ code: { program, lit: litUp, runs, ...o } });
/** Light up a word of the code, rather than its line. */
const word = (at: number | string, line: number, w: string, o: Any = {}) => ({ at, line, word: w, ...o });
const NOTES = { held: "notes" }, HELP = "fn give(move thing: str) {}";
const MAIN = "pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {";
/** The Countess, and the address. */
const subscribe = (back: string, text: string, as: string, sub: string, o: Any = {}) => say("malloca", text, shot(back, [M(540, "proud", { s: 1.2, cues: to([sub, "scheme", { eye: "normal" }]) })], { link: true, cams: [look(540, 1000, 1.04)], sounds: [[0, "whoosh"], [sub, "stamp"]], ...o }), { as });

// ---------- 1. Use after free: Kor wants to go to bed, and the Baron's given his coffin back ----------
const coffin = (shut: boolean, o: Any = {}) => prop("coffin", 776, 1540, [shut], { s: 1.8, ...o });
const crypt = (chars: Any[], o: Any = {}) => { const { shut = false, ...rest } = o; return shot("tall-crypt", chars, { ...rest, props: [coffin(shut), ...(o.props ?? [])] }); };
const inside = (x = 776, pose = "deadpan", o: Any = {}) => W(x, pose, { s: .82, y: 1502, flip: true, ...NOTES, ...o });
const C = { before: ["#include <stdio.h>", "#include <stdlib.h>", "#include <string.h>", "int main(void) {", "char *coffin = malloc(64);", 'strcpy(coffin, "Kor");'], after: ["}"] };
const BED = { before: [HELP, "fn sleep(bed: str) needs { std.sys.Stdio } fails { std.sys.IoError } {", '    std.sys.Stdio.write_out("Asleep in ${bed}")?', "}", "", MAIN], after: ["}"] };
const bed = [
  say("kor", "There is somebody in my COFFIN.", crypt([K(265, "gasp", { flip: false, cues: to(["COFFIN", "point"]) }), inside()], { cams: [look(540, 960, 1), look(600, 1020, 1.22, "COFFIN")], shakes: [{ at: "COFFIN", k: .8 }], sounds: [[0, "creak"], ["COFFIN", "boom"]] }), { as: "outraged, building to a roar on the last word" }),
  say("warren", "Morning.", crypt([K(265, "stare", { flip: false }), inside()], { hush: true, cams: [on("warren", 2, 0, { dx: -30 })], tag: tag(.05, "Warren Inge", "is very comfortable", { until: "end+0.5" }) }), { as: "perfectly calm, settling in", hold: .45 }),
  say("kor", "It is MINE! And the sun is coming UP!", crypt([K(265, "angry", { flip: false, cues: to(["sun", "horror"]) }), inside()], { cams: [look(520, 980, 1.12)], props: [prop("beam", 700, 1500, ["#ffd9a8", .34, 190], { at: "sun", front: true })], sounds: [["sun", "rooster"]] }), { as: "fast, furious, then panicking" }),
  say("freeman", "You'd got up. So I gave it back.", crypt([F(300, "proud", { flip: false, cues: to(["gave", "declare"]) }), inside()], { cams: [look(470, 1000, 1.2)], sounds: [["gave", "fanfare"]], tag: tag(.1, "Baron Freeman", "gives things back", { until: "end+0.1" }) }), { as: "delighted with himself" }),
  say("doug", "In the C language, that's free. And the computer gave the space to somebody else.", crypt([D(230, null, { flip: false }), inside()], code("reused", [...lit(["free", 0], ["computer", 1]), word("somebody", 2, '"Warren"')])), { hold: .05 }),
  say("doug", "Then you got in anyway. That's a use after free.", crypt([D(230, "point", { flip: false }), inside()], { ...code("reused", lit([0, 3, { bad: true }]), [run("use", "./coffin", ["Warren", { bad: true }])]), sounds: [["use", "stamp"]] }), { as: "pronouncing the term use, after, free slowly and very clearly", hold: .35 }),
  say("kor", "It just... LET me?", crypt([K(265, "sad", { flip: false }), inside()], { hush: true, cams: [on("kor", 1.7)] }), { as: "hurt, betrayed, quiet" }),
  say("doug", "Yep. So this is Blood. It's a new language, and everything in it has ONE owner.", shot("tall-crypt", [D(200, "offer", { flip: false, held: "sheet", cues: to(["ONE", "point", { held: null }]) }), F(860, "offer", { flip: true, s: .95, cues: to(["ONE", "proud", { heldL: "sheet" }]) })], { cams: [look(520, 1000, 1.14)], tag: tag("Blood", "Blood", "a programming language", { until: "end+0.1" }), sounds: [["Blood", "whoosh"], ["ONE", "ding"]] })),
  say("doug", "Move it to somebody, and it's theirs. Now that mistake won't even compile.", crypt([D(230, "count", { flip: false }), inside()], { ...code("moved", lit([0, 1], ["Now", 2, { bad: true }]), [run("Now", "blood check", ["use of moved value `coffin`", { bad: true }])]), sounds: [["mistake", "stamp"]] }), { hold: .5 }),
  say("kor", "It's LOCKED! Good! Where do I SLEEP?", crypt([K(300, "press", { flip: false, x: 380, cues: to(["Good", "proud", { x: 290, back: true, flip: false }], ["Where", "horror"]) })], { shut: true, props: [prop("stars", 470, 700, [], { at: 0, until: .8, front: true, wobble: 8 }), prop("beam", 700, 1500, ["#ffd9a8", .4, 190], { front: true })], shakes: [{ at: 0, k: 1 }], sounds: [[0, "bonk"]], cams: [look(520, 980, 1.1)] }), { as: "stunned, then pleased, then sudden panic" }),
  say("doug", "Sleep in it first. THEN give it away.", crypt([D(230, "point", { flip: false }), K(776, "asleep", { s: .74, y: 1500, flip: true })], { ...code("first", lit([0, 1], ["THEN", 2]), [run("THEN", "blood run", ["Asleep in Kor's coffin", { good: true }])]), sounds: [["first", "snore"], ["end", "ding"]] }), { hold: .5 }),
  say("freeman", "The ONE time I give something back.", shot("tall-crypt", [F(540, "fold", { flip: false, face: { look: 0 } })], { hush: true, cams: [on("freeman", 1.7)] }), { as: "sulking like a teenager" }),
  say("warren", "Small print. Blood's early pre-alpha. It can still miss one.", crypt([inside(776, "read"), K(250, "idle", { flip: false })], { cams: [on("warren", 1.75, 0, { dx: -40 })], tag: tag(.2, "Warren Inge", "has read it all", { until: "end" }) })),
  say("kor", "MOVE over, Warren.", [crypt([inside(850, "gasp", { s: .78, held: undefined }), K(704, "fold", { s: .72, y: 1500, flip: false })], { cams: [look(640, 1060, 1.2)], sounds: [[0, "squeak"]] }), cut("end+0.05", crypt([], { shut: true, cams: [look(640, 1060, 1.2)], shakes: [{ at: 0, k: 1 }], sounds: [[0, "lid"]], mute: true }))], { as: "gruff, muttering", hold: .5 }),
  subscribe("tall-nook", "Like and subscribe. Or I'll have YOUR coffin.", "imperious, a casual threat", "YOUR"),
  say("warren", "There's somebody in my coffin.", crypt([], { shut: true, hush: true, cams: [look(776, 1120, 1.3, 0, { slow: 2 })], tag: tag(.1, "Warren Inge", "does not like to complain", { until: 9 }) }), { as: "muffled, mildly put out", hold: .5 }),
];

// ---------- 2. needs and provide: the Baron's tested it with his face ----------
const SKY = ["service Sky { fn hour() -> u64; }", "layer Sky.Noon: Sky { fn hour() -> u64 { 12 } }", ""];
const night = (rule: string) => ["fn is_night() -> bool", "    needs { Sky } {", "    let hour = Sky.hour()", `    ${rule}`, "}"];
const NOON = ['test "noon" {', "    provide { Sky.Noon } {", "        assert !is_night()", "    }", "}"], END = ["", "pub fn main() {}"];
const hall = (chars: Any[], o: Any = {}) => { const { door = "shut", ...rest } = o; return shot("tall-hall", chars, { ...rest, props: [prop("gate", 540, 1490, [door]), ...(o.props ?? [])] }); };
const burnt = (x: number, pose: string, o: Any = {}) => F(x, pose, { burnt: true, ...o }), fumes = (x: number, y = 900) => prop("smoke", x, y, [], { front: true });
const SUN = (o: Any = {}) => prop("sun", 560, 500, [], { s: 1.05, ...o }), HIDE = { eye: "wide" };
const outside = [
  say("freeman", "It SAID it was NIGHT.", hall([burnt(540, "deadpan", { flip: false, face: { look: 0, eye: "wide" } })], { door: "day", props: [fumes(540)], cams: [look(540, 960, 1), look(540, 1010, 1.18, "NIGHT")], sounds: [[0, "hiss"], ["NIGHT", "poof"]] }), { as: "dazed, crisp, furious dignity, as if just set on fire", hold: .3 }),
  say("doug", "Did nobody TEST it?", hall([D(270, "horror", { flip: false }), burnt(780, "deadpan", { flip: true })], { props: [fumes(780)], cams: [look(540, 1000, 1.1)], sounds: [[0, "door"]] }), { as: "horrified" }),
  say("freeman", "I tested it. With my FACE.", hall([D(270, "horror", { flip: false }), burnt(780, "stare", { flip: true, face: { look: 0 } })], { hush: true, props: [fumes(780)], cams: [on("freeman", 1.75)], tag: tag("FACE", "Baron Freeman", "tests in production", { until: "end+0.6" }) }), { as: "icy", hold: .6 }),
  say("doug", "A bat wrote this. It's night if it's after six. Six in the MORNING.", hall([D(270, null, { flip: false }), burnt(790, "fold", { flip: true })], { ...code("bug", [word("after", 3, "hour > 6"), ...lit(["MORNING", 3, { bad: true }])]), props: [fumes(790, 960)], sounds: [["MORNING", "stamp"]] }), { hold: .2 }),
  say("kor", "Fix it. Then send him out AGAIN.", hall([K(300, "fold", { flip: false, cues: to(["AGAIN", "point"]) }), burnt(820, "deadpan", { flip: true, cues: to(["AGAIN", "horror"]) })], { props: [fumes(820)], cams: [look(540, 980, 1.06)] }), { as: "a general giving an order" }),
  say("doug", "No. Look. It says it NEEDS the sky. So we can hand it a different one.", hall([D(270, "point", { flip: false }), burnt(790, "idle", { flip: true })], code("bug", [word("NEEDS", 1, "needs { Sky }")]))),
  say("doug", "For a test, we PROVIDE a pretend noon.", hall([K(560, "idle", { s: .86, cues: to(["pretend", "shield"]) }), burnt(890, "idle", { s: .92, flip: true, cues: to(["pretend", "shield"]) }), D(165, "pointup", { flip: false })], { props: [SUN({ y: -420, at: "pretend", pop: false, to: { y: 500, dur: .5, ease: true } })], sounds: [["pretend", "slide"], ["noon", "hiss"]] })),
  say("freeman", "AAARGH!", hall([K(560, "shield", { s: .86 }), D(165, "deadpan", { flip: false }), burnt(890, "horror", { s: .92, flip: true, cues: [{ at: .1, x: 900 }] })], { props: [SUN()], shakes: [{ at: .05, k: 1.3 }], cams: [look(700, 960, 1.14)] }), { as: "a huge theatrical scream" }),
  say("doug", "It's CARDBOARD.", hall([K(560, "shield", { s: .86 }), D(165, "deadpan", { flip: false, face: { look: 0 } }), burnt(890, "shield", { s: .92, flip: true })], { hush: true, props: [SUN()], cams: [on("doug", 1.7)] }), { as: "flat, very tired", hold: .35 }),
  say("doug", "It's noon, and it says night. So the test fails, and nobody's on FIRE.", hall([D(270, null, { flip: false }), burnt(800, "clutch", { s: .84, flip: true })], { ...code("noon", [word(0, 1, "Sky.Noon"), ...lit(["says", 2])], [run("test", "blood test", ["passed=0 failed=1", { bad: true }])]), sounds: [["fails", "stamp"]] }), { hold: .3 }),
  say("doug", "Fix it. Run it again. Passed.", hall([D(270, "point", { flip: false }), burnt(800, "stare", { s: .84, flip: true })], { ...code("mended", lit([0, 3]), [run("Run", "blood test", ["passed=1 failed=0", { good: true, at: "Passed" }])]), sounds: [["Passed", "ding"]] }), { hold: .4 }),
  say("kor", "NIGHT! REAL night!", hall([K(280, "declare", { flip: false })], { door: "night", music: POLKA, sounds: [[0, "door"], ["REAL", "choir"]], cams: [look(540, 960, 1), look(480, 1000, 1.12, "REAL")] }), { as: "joyful, arms wide, a free man", hold: .2 }),
  say("freeman", "I'm not going out. Not while THAT's up.", hall([burnt(330, "point", { flip: false, cues: to([.1, "fold"], ["THAT's", "pointup", HIDE]) }), D(840, "deadpan", { flip: true })], { door: "night", props: [SUN()], cams: [look(540, 940, 1.03)] }), { as: "sulky and frightened", hold: .3 }),
  say("warren", "Blood's early pre-alpha, and will change. So will the weather.", hall([W(540, "hold", { ...NOTES, flip: false })], { cams: [on("warren", 1.6)], tag: tag(.1, "Warren Inge", "packed a hat", { until: "end+0.1" }) })),
  subscribe("tall-nook", "Like and subscribe. Or go outside. At NOON.", "imperious, then sweetly menacing", "NOON"),
  say("freeman", "I'll go tomorrow. At six.", hall([F(540, "proud", { flip: false, face: { look: 0 } })], { hush: true, cams: [on("freeman", 1.5)], tag: tag(.1, "Baron Freeman", "has learned nothing", { until: 9 }) }), { as: "breezy, suave, entirely recovered", hold: .55 }),
];

// ---------- 3. Against Rust: Helga left him for something stable ----------
const nook = (chars: Any[], o: Any = {}) => shot("tall-nook", chars, o), garden = (chars: Any[], o: Any = {}) => shot("tall-garden", chars, o);
const BODY = ["    if a.len() > b.len() { a } else { b }", "}"], FORM = ["fn longer<'a>(", "    a: &'a str,", "    b: &'a str,", ") -> &'a str {"], VIEW = ["fn longer(a: str, b: str)", "    -> view str {"];
const LENT = { r: ["fn give(_thing: String) {}", 'fn swing(axe: &str) { println!("{axe}"); }', "fn main() {", 'let (a, b) = (String::from("Steve"), String::from("Skullbiter"));'], b: ["", HELP, "fn swing(axe: str) needs { std.sys.Stdio } fails { std.sys.IoError } {", "    std.sys.Stdio.write_out(axe)?", "}", "", MAIN, '    let (a, b) = ("Steve", "Skullbiter")'] };
const TWO = { held: "axeb", heldL: "axea" }, BOTH = "content/shorts/blood/blood-vs-rust/voice/both.ogg";
const stable = [
  say("helga", "I left him for something STABLE.", nook([H(540, "hips", { flip: false, face: { look: 0 } })], { cams: [on("helga", 1.3), on("helga", 1.45, .2, { slow: 2 })], tag: tag("STABLE", "Helga", "uses Rust", { until: "end+0.4" }), sounds: [["STABLE", "ding"]] }), { hold: .35 }),
  say("kor", "I have CHANGED.", nook([K(540, "clutch", { flip: false, face: { look: 0 } })], { cams: [on("kor", 1.5)], tag: tag(.1, "Kor the Dumped", "uses Blood", { until: "end+0.2" }) }), { as: "earnest, pleading" }),
  say("doug", "He has. Nearly every DAY.", nook([D(540, "sip", { flip: false, held: "mug", face: { look: 0 } })], { hush: true, cams: [on("doug", 1.6)], tag: tag("Nearly", "Doug Bugg", "has read the release notes", { until: "end+0.5" }) }), { as: "dry, tired", hold: .45 }),
  say("helga", "Kor. I need to borrow an axe. The longer one.", garden([H(205, "hips", { flip: false, s: .95 }), K(765, "arms", { flip: true, s: .85, ...TWO })], { cams: [look(540, 980, 1)], sounds: [[0, "door"]] }), { as: "all business" }),
  say("kor", "TAKE it, my love!", garden([H(270, "fold", { flip: false }), K(790, "declare", { flip: true, ...TWO })], { cams: [look(600, 980, 1.12)], sounds: [["TAKE", "choir"]] }), { as: "swept away" }),
  say("helga", "Not without the FORM.", garden([H(270, "hold", { flip: false, held: "sheet" })], { hush: true, cams: [on("helga", 1.5, 0, { dx: 70 })] }), { as: "deadpan", hold: .1 }),
  say("doug", "In Rust, this hands you one of two axes. It won't compile till you say WHICH one.", garden([H(260, "hold", { s: .88, flip: false, held: "sheet" }), D(840, null, { s: .95, flip: true })], { ...code("rust_plain", [word("hands", 3, "&str"), word("two", 1, "&str"), word("two", 2, "&str")], [run("compile", "rustc axe.rs", ["missing lifetime specifier", { bad: true }])]), sounds: [["compile", "stamp"]] }), { hold: .15 }),
  say("helga", "Tick a. Tick a. Tick a. Tick a.", garden([H(270, "read", { flip: false, held: "sheet" }), K(870, "deadpan", { flip: true, s: .9 })], { ...code("rust_form", [word("a", 0, "'a"), word("a#2", 1, "'a"), word("a#3", 2, "'a"), word("a#4", 3, "'a")]), sounds: [["a", "pop"], ["a#2", "pop"], ["a#3", "pop"], ["a#4", "pop"]] }), { say: "Tick, A. Tick, A. Tick, A. Tick, A.", as: "brisk, filling in a form, enjoying it", hold: .15 }),
  say("kor", "In Blood, there is no form! It is a VIEW!", garden([D(200, "idle", { flip: false }), K(790, "declare", { flip: true, ...TWO, s: .94 })], { ...code("blood_view", [word("VIEW", 1, "view str")]), sounds: [["VIEW", "fanfare"]] }), { as: "triumphant" }),
  say("helga", "Then who knows whose it IS?", garden([H(270, "shrug", { flip: false })], { cams: [on("helga", 1.5, 0, { dx: 60 })] }), { as: "sceptical" }),
  say("doug", "The compiler works it out.", garden([H(300, "hold", { flip: false, held: "axeb" }), D(880, "count", { flip: true })], { cams: [look(560, 1000, 1.06)], sounds: [[0, "pop"]] })),
  say("freeman", "I'll just give this one BACK.", garden([H(250, "hold", { flip: false, held: "axeb", cues: to(["give", "gasp", { held: null }]) }), F(1400, "idle", { flip: true, cues: [{ at: 0, x: 620, speed: 2 }, { at: "give", x: 830, pose: "hold", held: "axeb", flip: true, back: true }] })], { cams: [look(540, 990, 1.06)], sounds: [["give", "whoosh"]], tag: tag(.3, "Baron Freeman", "is helping", { until: "end" }) }), { as: "airy and helpful" }),
  say("kor", "It's still BORROWED!", garden([F(540, "horror", { s: 1.04, flip: false, face: { look: 0 } }), H(150, "point", { flip: false, s: .92 }), K(940, "point", { flip: true, s: .84 })], { hush: true, props: [prop("bareaxe", 540, 640, ["b"], { s: 1.25, front: true })], shakes: [{ at: "BORROWED", k: 1.2 }], cams: [look(540, 980, 1.08)], sounds: [["BORROWED", "boom"]] }), { clip: BOTH, also: ["helga"], hold: .15 }),
  say("doug", "Same mistake. Rust says no. And Blood says no.", [garden([D(270, null, { flip: false }), F(800, "sad", { flip: true, held: "axeb" })], { ...code("rust_lent", lit([0, 1, { bad: true }]), [run("Rust", "rustc axe.rs", ["cannot move out of `b`", { bad: true }])]), sounds: [["says", "stamp"]] }), cut("And", garden([D(270, "point", { flip: false }), F(800, "sad", { flip: true, held: "axeb" })], { ...code("blood_lent", lit([0, 1, { bad: true }]), [run(.05, "blood check", ["cannot mutate or move `b`", { bad: true }])]), sounds: [[.5, "stamp"]] }))], { hold: .5 }),
  say("kor", "We AGREE. Helga... come home.", garden([H(270, "idle", { flip: false }), K(790, "clutch", { flip: true })], { music: POLKA, cams: [look(540, 980, 1.08), on("kor", 1.5, "come")] }), { as: "tender, hopeful" }),
  say("helga", "Are you STABLE?", garden([H(270, "fold", { flip: false }), K(790, "idle", { flip: true })], { hush: true, cams: [on("helga", 1.7)] }), { as: "gentle but firm", hold: .4 }),
  say("kor", "I am... early pre-alpha. With known gaps.", garden([H(270, "fold", { flip: false }), K(790, "sad", { flip: true, face: { look: 0 } })], { hush: true, cams: [on("kor", 1.6), on("kor", 1.95, .3, { slow: 3 })] }), { as: "crushed, an honest confession", hold: .3 }),
  say("helga", "Ring me at one point oh.", garden([K(790, "cry", { flip: true }), H(270, "hold", { flip: false, held: "axeb", cues: [{ at: "one", x: -420, speed: .9, pose: "hold" }] })], { cams: [look(540, 1000, 1.06)], sounds: [["end", "sad"]] }), { as: "kind, already leaving", hold: .35 }),
  subscribe("tall-nook", "Like and subscribe. I'll mind the AXE.", "greedy and smooth", "AXE"),
];

// ---------- writing them down ----------
const arrow = (l: string) => l.replace(/->/g, "→").replace(/</g, "‹").replace(/>/g, "›");
type Meta = { level: string; title: string; ytTitle: string; intro: string; outro?: string; tags: string[]; hook: Any; coverAt: number; programs: Record<string, Any>; lesson: [string, string[]][]; beats: Any[] };
function write(slug: string, m: Meta) {
  const out = join(SHORTS, slug, "short.json"), old = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {}, mine = old.series === SERIES ? old.youtube : {};
  const shots = m.beats.flatMap((b) => b.do), sounds = [...new Set(shots.flatMap((a) => (a.sounds ?? []).map((s: any) => s[1])))].sort() as string[];
  const art = Object.fromEntries([...new Set([...shots.map((a) => a.back), "grain"])].sort().map((k) => [k, `content/videos/blood/heap/art/${k}.jpg`]));
  const lesson = m.lesson.map(([label, lines]) => ({ label, code: lines }));
  const short = {
    title: m.title, series: SERIES, level: m.level, url: "dunderquest.com", blood: pinned.version,
    youtube: {
      title: m.ytTitle,
      description: [m.intro, ...lesson.map((b) => `${b.label}\n${b.code.map(arrow).join("\n")}`), ...(m.outro ? [m.outro] : []),
        `Blood is early pre-alpha: every program here was checked with Blood ${pinned.version}, it will change a lot, and its ownership checker has known gaps, so it can still miss a mistake.\nhttps://github.com/anomalyco/blood`,
        "The whole series, five episodes: https://www.youtube.com/watch?v=UTogWrYVlUM",
        "Like and subscribe for more one-minute coding lessons. Learn free at https://dunderquest.com/",
        "A parody of What We Do in the Shadows, with our own cast. Not affiliated with or endorsed by its makers, or by Blood's.\n"].join("\n\n").trimEnd(),
      tags: m.tags, playlists: ["Shorts", SERIES], video: mine?.video ?? "", published: mine?.published ?? "",
    },
    lesson, fps: 30, tempo: 1.18, lipsync: true, deepTimes: true, coverAt: m.coverAt, hook: m.hook,
    background: art[shots[0].back], art,
    music: { file: POLKA, gain_db: -12, duck: { ratio: 5 } },
    sfxFiles: Object.fromEntries(sounds.map((k) => [k, shelf(k)])), sfxGain: Object.fromEntries(sounds.map((k) => [k, SFX[k]])),
    cast: Object.fromEntries(Object.entries(CAST).filter(([k]) => m.beats.some((b) => b.who === k))),
    programs: m.programs, beats: m.beats,
  };
  writeFileSync(out, JSON.stringify(short, null, 1) + "\n");
  console.log(slug, m.beats.reduce((k, b) => k + (b.say ?? b.text).length, 0), "characters,", m.beats.length, "lines, title", m.ytTitle.length);
}
const blood = (file: string, lines: string[], o: Any) => ({ lang: "blood", file, lines, ...o }), rust = (lines: string[], o: Any) => ({ lang: "rust", file: "axe.rs", lines, ...o });
const TAGS = ["blood programming language", "blood lang", "new programming language"], US = ["what we do in the shadows parody", "Dunder Quest"];

const MOVED = [`let coffin = "Kor's coffin"`, "give(move coffin)", "sleep(coffin)?"], SLEPT = [MOVED[0], MOVED[2], MOVED[1]], REUSED = ["free(coffin);", "char *bed = malloc(64);", 'strcpy(bed, "Warren");', "puts(coffin);"];
write("blood-what-is-blood", {
  level: "beginner", title: "What is the Blood programming language?", ytTitle: "Somebody's in my coffin! The Blood programming language #coding",
  intro: "Kor wants to go to bed, but the Baron has already given his coffin back, and there's somebody in it. That's a use after free: C compiles it without a word, and Blood refuses it.\n\nBlood is a new open-source programming language. Everything in it has one owner, and its compiler checks who owns what before anything runs. Once you've moved a value to somebody else, using it is an error.",
  outro: "(give and sleep are two small functions of ours: give takes what it's handed, and sleep prints a line. What a use after free does in C is anyone's guess. On Linux, this one prints Warren.)",
  tags: [...TAGS, "what is blood programming language", "use after free", "malloc and free", "ownership", "memory safety", "systems programming", ...US],
  hook: { big: ["Who's in", "my coffin?"], small: "a use after free" }, coverAt: 1,
  programs: {
    reused: { lang: "c", file: "coffin.c", ...C, lines: REUSED, prints: "Warren" },
    moved: blood("coffin.blood", MOVED, { ...BED, refused: { code: "use_after_move", message: "use of moved value `coffin`" } }),
    first: blood("coffin.blood", SLEPT, { ...BED, prints: "Asleep in Kor's coffin" }),
  },
  lesson: [["C compiles this, and prints Warren", REUSED], ["Blood refuses it: use_after_move", MOVED], ["Use it first, then give it away", SLEPT]], beats: bed,
});
write("blood-needs-provide", {
  level: "intermediate", title: "Blood programming language: needs and provide, explained", ytTitle: "Testing in production, with a vampire. Blood language #coding",
  intro: "The door said it was night, and the Baron believed it. How do you test code that depends on the time of day, without waiting for noon, or setting fire to anybody?\n\nIn Blood, a function says what it uses in its signature, with needs. That means a test can hand it a pretend one, with provide. This Sky is a service of our own, and Sky.Noon is a pretend one where it's always twelve o'clock.",
  tags: [...TAGS, "needs and provide", "testing in production", "how to mock time in tests", "dependency injection", "unit testing", "effect system", ...US],
  hook: { big: ["Testing in", "production"], small: "with a vampire" }, coverAt: 1,
  programs: {
    bug: blood("door.blood", night("hour > 6"), { before: SKY, after: ["", ...NOON, ...END], fails: "passed=0 failed=1" }),
    noon: blood("door.blood", NOON, { before: [...SKY, ...night("hour > 6"), ""], after: END, fails: "passed=0 failed=1" }),
    mended: blood("door.blood", night("hour > 18 || hour < 6"), { before: SKY, after: ["", ...NOON, ...END], tests: "passed=1 failed=0" }),
  },
  lesson: [["A service of our own, and a pretend one", SKY.slice(0, 2)], ["It says what it needs, and it's wrong", night("hour > 6")], ["The test provides a pretend noon, and fails", NOON], ["Mended, and it passes", night("hour > 18 || hour < 6")]], beats: outside,
});
const RLENT = ["let axe = longer(&a, &b);", "give(b);", "swing(axe);"], BLENT = ["let axe = longer(a, b)", "give(move b)", "swing(axe)?"], PLAIN = ["fn longer(", "    a: &str,", "    b: &str,", ") -> &str {"];
write("blood-vs-rust", {
  level: "advanced", title: "Blood programming language vs Rust: no lifetimes", ytTitle: "She left him for something stable. Blood language vs Rust #rustlang",
  intro: "Helga uses Rust, and wants a form filled in. Kor uses Blood, and would like her to come home. All she wants is to borrow the longer axe.\n\nIt's the same function in both: return the longer of two borrowed strings. Rust needs a named lifetime in this signature. Blood has no lifetime syntax: you return a view, and its compiler works out what it borrows from. Then both refuse to let the Baron give away an axe that's still borrowed.",
  tags: [...TAGS.slice(0, 2), "blood vs rust", "rust lifetimes", "rust lifetimes explained", "missing lifetime specifier", "E0106", "E0505", "borrow checker", ...US],
  hook: { big: ["She left him", "for Rust"], small: "something stable", size: 150 }, coverAt: 1,
  programs: {
    rust_plain: rust(PLAIN, { after: [...BODY, "fn main() {}"], refused: { code: "E0106", message: "missing lifetime specifier" } }),
    rust_form: rust(FORM, { after: [...BODY, 'fn main() { println!("{}", longer("Steve", "Skullbiter")); }'], prints: "Skullbiter" }),
    blood_view: blood("axe.blood", VIEW, { after: [...BODY, "", MAIN, '    std.sys.Stdio.write_out(longer("Steve", "Skullbiter"))?', "}"], prints: "Skullbiter" }),
    rust_lent: rust(RLENT, { before: [...FORM, ...BODY, ...LENT.r], after: ["}"], refused: { code: "E0505", message: "cannot move out of `b` because it is borrowed" } }),
    blood_lent: blood("axe.blood", BLENT, { before: [...VIEW, ...BODY, ...LENT.b], after: ["}"], refused: { code: "live_view", message: "cannot mutate or move `b` while view `axe` borrows it" } }),
  },
  lesson: [["Rust refuses this: E0106, missing lifetime specifier", [...PLAIN, ...BODY]], ["Rust, with a named lifetime", [...FORM, ...BODY]], ["Blood", [...VIEW, ...BODY]], ["Rust won't let you give away what's borrowed: E0505", RLENT], ["Nor will Blood: live_view", BLENT]], beats: stable,
});
