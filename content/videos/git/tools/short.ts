// The Golden Ruins in under a minute: the Short, content/shorts/git/prince-worst-git-command. It writes short.json. A time
// (`at`, `until`) is seconds into the shot, "end", or a word of the line, whose time comes from the last render's
// timeline: so voice it, render it --at 1, and run this again.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { disasters } from "./disasters.ts";
import { type Any, CAST, D, E, F, H, O, P, S, SFX, V, look, on, prop, to } from "./show.ts";

const DIR = join(import.meta.dir, "../../../shorts/git/prince-worst-git-command"), all = disasters();
const line = existsSync(join(DIR, "out/timeline.json")) ? JSON.parse(readFileSync(join(DIR, "out/timeline.json"), "utf8")) : null;
const old = existsSync(join(DIR, "short.json")) ? JSON.parse(readFileSync(join(DIR, "short.json"), "utf8")) : {};
const was = all.branch[1].out[0].match(/was (\w+)/)![1];
const beats: Any[] = [], bare = (s: string) => s.toLowerCase().replace(/[^\w']/g, "");
/** Seconds into the line: a number, "end", "end-0.4", or a word (or "word+0.2"). */
function secs(at: any, i: number): number {
  if (typeof at === "number") return at;
  const b = line?.beats[i], [, name, off = "0"] = /^(.+?)([+-][\d.]+)?$/.exec(at)!;
  if (!b) return 0;
  if (name === "end") return b.end - b.start + +off;
  const w = b.sentences.flatMap((s: Any) => s.words).find((q: Any) => bare(q.text) === bare(name));
  if (!w) throw new Error(`"${name}" isn't said in line ${i}`);
  return +(w.start - b.start + +off).toFixed(3);
}
const timed = (o: any, i: number, from: number): any => Array.isArray(o) ? o.map((q) => timed(q, i, from)) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, ["at", "until", "markAt"].includes(k) && v !== undefined ? (typeof v === "number" ? v : +(secs(v, i) - from).toFixed(3)) : timed(v, i, from)])) : o;
/** say(who, text, shots, extras): a shot is { at, chars, props, cams, shakes, back }, and `sounds` are [when, effect]. */
function say(who: string, text: string, shots: Any[], o: Any = {}) {
  const i = beats.length, { sounds = [], panel = [], ...rest } = o;
  const scenes = shots.map((s) => { const at = secs(s.at ?? 0, i); return { ...timed({ back: "stage", ...s, at: undefined }, i, at), kind: "scene", at }; });
  beats.push({ who, text, ...rest, do: [...scenes, ...panel.map((q: Any) => ({ ...timed({ ...q, at: undefined }, i, secs(q.at, i)), at: secs(q.at, i) })), ...sounds.map(([at, sfx]: any) => ({ at: secs(at, i), kind: "sound", sfx }))].map((q) => JSON.parse(JSON.stringify(q))) });
}
const term = (at: any, run: string, i: number, mark = "", lines?: number[], markAt: any = 0): Any => ({ at, kind: "term", run, i, mark, markAt, ...(lines ? { lines } : {}) });
const rank = (at: any, tier: string, cmd: string): Any => ({ at, kind: "rank", tier, cmd });
const palace = (kind: string, o: Any = {}) => prop("palace", 960, 782, [kind], o), plinth = prop("plinth", 960, 900, ["MY WEEK"]);

say("vizier", "Which Git command ruins the MOST days? One rule: can you get it back?", [{ chars: [V(960, "declare", { cues: to(["One", "scheme"]) })], cams: [on("vizier", 1.12), on("vizier", 1.3, "One", { dy: -20 })] }], { say: "[a showman, fast and gleeful] Which Git command ruins the MOST days? [conspiratorial] One rule: can you get it back?", sounds: [[0, "drumroll"]] });
say("axeman", "Branch, capital D. There we are. And here's your receipt, sir.", [{ chars: [D(1180, "up", { flip: true, cues: to(["D", "chop"], ["And", "give"]) }), P(660, "talk", { cues: to(["D", "gasp"], ["And", "cry"]) })], props: [prop("block", 890, 892), prop("branch", 890, 760, [], { until: "D+0.1" }), prop("branch", 890, 760, [true], { at: "D+0.1", pop: false }), prop("receipt", 860, 560, [was], { at: "receipt", front: true, s: .8 })], shakes: [{ at: "D+0.1" }], cams: [look(940, 560, 1.05)] }], { say: "[a very polite butler] Branch, capital D. [satisfied] There we are. [pleasantly] And here's your receipt, sir!", sounds: [["D", "chop"], ["receipt", "ding"]], panel: [term("D+0.2", "branch", 1, was, undefined, "receipt")] });
say("princess", "That number brings it back. F.", [{ chars: [S(860, "smug")], props: [prop("badge", 1200, 430, ["F"], { at: "F", front: true, s: .8, rot: 8 })], cams: [look(960, 560, 1.3)] }], { hold: .35, panel: [rank("F", "F", "branch -D")], sounds: [["F", "stamp"]] });
say("hard", "HARD!", [{ chars: [P(590, "proud", { s: .9, cues: to([.2, "fear"]) }), H(1370, "up", { flip: true, cues: to([.12, "smash", { x: 1310, speed: 2 }]) })], props: [plinth, palace("whole", { until: .26 }), palace("rubble", { at: .26, pop: false }), prop("dust", 960, 780, [], { at: .26, front: true, s: 1.5 })], shakes: [{ at: .26, k: 2 }] }], { say: "[bellowing] HARD!", hold: .7, sounds: [[.2, "mallet"]], panel: [term(.35, "reset", 1)] });
say("princess", "Your commits come back. What you never committed? A lovely idea you once had. B.", [{ chars: [S(1180, "count", { flip: true, cues: to(["What", "fold"]) }), P(720, "cry", { cues: to(["What", "shifty"]) })], props: [prop("badge", 930, 410, ["B"], { at: "B", front: true, s: .8, rot: 8 })], cams: [look(950, 560, 1.12)] }], { hold: .35, panel: [term(0, "reset", 3, "HEAD@{1}"), rank("B", "B", "reset --hard")], sounds: [["B", "stamp"]] });
say("vizier", "Push! Dash dash FORCE!", [{ chars: [V(560, "declare", { s: .9, cues: to(["FORCE", "laugh"]) }), E(1900, "trumpet", { s: .85, flip: true, cues: [{ at: 0, x: 1120, speed: 1.3, pose: "happy" }] })], props: [prop("bridge", 1120, 892, [], { until: "FORCE+0.2", s: .8 }), prop("bridge", 1120, 892, [true], { at: "FORCE+0.2", pop: false, s: .9 }), prop("sign", 1120, 690, ["SHIRIN'S BRIDGE", 40], { s: .8, until: "FORCE+0.2" }), prop("dust", 1120, 870, [], { at: "FORCE+0.2", front: true, s: 1.4 })], shakes: [{ at: "FORCE+0.2", k: 2 }] }], { say: "[building to a roar] Push! Dash dash FORCE!", hold: .5, sounds: [[0, "elephant"], ["FORCE+0.15", "mallet"]], panel: [term("FORCE", "force", 2, "(forced update)", [1], "FORCE+0.3")] });
say("princess", "That was MY work. A.", [{ chars: [S(840, "angry"), E(1400, "shy", { flip: true, s: .8, cues: to(["A", "happy"]) })], props: [prop("badge", 1160, 430, ["A"], { at: "A", front: true, s: .8, rot: 8 })], cams: [look(980, 560, 1.12)] }], { say: "[seething, very calm] That was MY work. A.", hold: .35, panel: [rank("A", "A", "push --force")], sounds: [["A", "stamp"]] });
say("cleaner", "Clean, F D X! Not in Git? In the BIN!", [{ chars: [F(620, "sweep", { flip: false, cues: [{ at: 0, x: 1250, speed: .75, pose: "sweep" }, { at: "BIN", pose: "glee" }] })], props: [prop("file", 860, 850, ["notes.txt"], { rot: -6, at: 0, pop: false, to: { x: 1700, y: 250, rot: 500, dur: .7, after: .7 } }), prop("lamp", 1180, 880, [], { at: 0, pop: false, to: { x: 1800, y: 200, rot: 400, dur: .6, after: 1.3 } })], cams: [look(960, 560, 1.08)] }], { say: "[bright cockney, sweeping] Clean, F D X! Not in Git? In the BIN!", hold: .2, sounds: [[0, "sweep"], [.7, "whoosh"], [1.3, "whoosh"]], panel: [term("X", "clean", 1, "notes.txt", undefined, "BIN")] });
say("princess", "Git never met those files. It can't miss them. Also A.", [{ chars: [S(1120, "grave", { flip: true }), P(740, "cry")], props: [prop("badge", 930, 410, ["A"], { at: "A", front: true, s: .8, rot: 8 })], cams: [look(930, 560, 1.12)] }], { hold: .35, panel: [rank("A", "A", "clean -fdx")], sounds: [["A", "stamp"]] });
say("vizier", "Which leaves S tier... for ME!", [{ chars: [V(960, "envelope", { cues: to(["for", "both", { hop: 40 }]) })], props: [prop("envelope", 1110, 590, [false], { until: "for", front: true, s: .62 }), prop("confetti", 0, 0, [], { at: "ME", front: true })], cams: [on("vizier", 1.45), look(960, 540, 1.1, "for")] }], { say: "[trembling with excitement] Which leaves S tier... [screaming with joy] for ME!", hold: .3, sounds: [[0, "drumroll"], ["ME", "fanfare"]] });
say("princess", "Git add... dot.", [{ hush: true, chars: [S(700, "flat"), V(1180, "both", { flip: true, cues: to(["dot", "horror"]) })], props: [prop("envelope", 930, 560, [true, "."], { front: true, s: .8, at: "dot" })], cams: [look(940, 560, 1.12)] }], { say: "[deadpan] Git add... dot.", hold: .4, sounds: [["dot", "gasp"]] });
say("dot", "I just pick things up, dear!", [{ up: true, chars: [O(1080, "chuckle", { flip: true, s: 1.15, from: "left", speed: 2.2, face: { full: 1 } }), V(640, "look", { s: .95 })], props: [prop("key", 830, 470, [], { at: "up", s: 2.2, rot: 20, front: true })], cams: [look(930, 560, 1.12)] }], { say: "[a sweet old lady, delighted] I just pick things up, dear!", hold: .2, sounds: [[0, "ding"], ["up", "keys"]], panel: [term(0, "add", 0)] });
say("prince", "That's the key to the PALACE!", [{ chars: [P(960, "neck", { keyless: true, cues: to(["key", "fear"]) })], cams: [on("prince", 1.6)], shakes: [{ at: "PALACE", k: .6 }] }], { say: "[horrified] That's the key to the PALACE!", hold: .1 });
say("princess", "Which you pushed. You can delete it, but Git remembers. Change the locks. S.", [{ chars: [S(860, "count", { cues: to(["Change", "stop"], ["S", "flat"]) })], props: [prop("badge", 1140, 440, ["S"], { at: "S", front: true, s: .95, rot: 8 })], cams: [look(960, 560, 1.2), look(960, 540, 1.35, "Change")] }], { say: "[grave] Which you pushed. You can delete it, but Git REMEMBERS. Change the locks. S.", hold: .5, panel: [term("delete", "add", 6, "open-sesame", undefined, "remembers"), rank("S", "S", "add .")], sounds: [["remembers", "keys"], ["S", "stamp"], ["S+0.1", "fanfare"]] });
say("vizier", "She's been here the WHOLE TIME?", [{ chars: [V(720, "horror"), O(1210, "stare", { flip: true, stare: true, s: 1.15, face: { full: 1, eye: "happy" } })], cams: [on("vizier", 1.4, 0, { dx: 120 }), on("dot", 1.5, "end-0.1", { dy: 20 })] }], { say: "[shrieking] She's been here the WHOLE TIME?", hold: 1.5, panel: [{ at: 0, kind: "link" }], sounds: [["end", "titter"]] });

const used = [...new Set(beats.flatMap((b) => b.do.filter((q: Any) => q.sfx).map((q: Any) => q.sfx)))].sort() as string[], REL = "content/videos/git";
const block = (label: string, ...code: string[]) => ({ label, code });
const short = {
  game: "prince", level: "beginner", title: "Which Git command ruins your day?", url: "dunderquest.com", tagline: "Learn real code, free in your browser.",
  youtube: {
    title: "Which Git command ruins the most days? #git #programming",
    description: "Dangerous Git commands ranked by one rule: can you get it back? git branch -D prints the number you need (git branch name number). git reset --hard is undone with git reflog, then git reset --hard HEAD@{1}, but edits you never committed are gone. git push --force overwrites other people's work, so use --force-with-lease. git clean -fdx deletes files Git never had, so run git clean -ndx first. And git add . picks up everything, your .env and its keys included: once that's pushed, cancel the key, because deleting the file doesn't take it out of the history.\n\nWatch the front of the stage from the start.\n\nAll seven commands, and how to undo each: https://www.youtube.com/watch?v=w_XS8DtHowo\n\nLike and subscribe for more coding lessons: https://dunderquest.com/",
    tags: ["git", "git commands", "git tier list", "git reset hard undo", "git reflog", "git push force", "git clean fdx", "git add .", "leaked api key", "learn git", "Prince of Versions", "Dunder Quest"],
    playlists: ["Shorts", "Prince of Versions"], video: old.youtube?.video ?? "", published: old.youtube?.published ?? "",
  },
  lesson: [
    block("F tier: branch -D prints what you need", `git branch -D bridge       # Deleted branch bridge (was ${was}).`, `git branch bridge ${was}  # and it's back`),
    block("B tier: undo a hard reset", "git reflog                  # everywhere you've been", "git reset --hard HEAD@{1}   # commits come back, uncommitted edits don't"),
    block("A tier: look before you leap", "git push --force-with-lease  # stops if somebody pushed since", "git clean -ndx               # only says what it would delete"),
    block("S tier: add . picks up your keys too", "echo .env >> .gitignore   # BEFORE you add", "git add .", "git show HEAD~1:.env      # a deleted key is still in the history"),
  ],
  fps: 30, tempo: 1.2, coverAt: 0.3, background: `${REL}/art/stage.jpg`,
  music: { file: `${REL}/music/gala.ogg`, gain_db: -9, duck: { ratio: 5 } }, sfx: `${REL}/sfx`,
  sfxFiles: Object.fromEntries(used.map((k) => [k, `${existsSync(join(import.meta.dir, `../sfx/${k}.ogg`)) ? REL : "content/videos/python"}/sfx/${k}.ogg`])), sfxGain: Object.fromEntries(used.map((k) => [k, SFX[k]])),
  hook: { small: "ONE RULE: CAN YOU GET IT BACK?", big: ["WORST GIT", "COMMAND?"] },
  cast: Object.fromEntries(Object.entries(CAST).filter(([k]) => beats.some((b) => b.who === k))),
  runs: Object.fromEntries([...new Set(beats.flatMap((b) => b.do.filter((q: Any) => q.run).map((q: Any) => q.run)))].map((k) => [k, all[k as string]])),
  beats,
};
writeFileSync(join(DIR, "short.json"), JSON.stringify(short, null, 1) + "\n");
console.log(beats.length, "lines,", beats.reduce((k, b) => k + (b.say ?? b.text).length, 0), "characters");
