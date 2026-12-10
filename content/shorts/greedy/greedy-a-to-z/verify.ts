// Holds the Short to real regex: every pattern the poster shows, with the
// flags it has at that moment, run over every name in the register through
// JavaScript's own RegExp (bun's), and the answer demanded byte for byte from
// short.json's "shows" table, which is what the page lights up. (The page
// runs Chromium's RegExp over the same names and the same character codes
// too, and throws if the two engines ever disagree.)
//
//   bun content/shorts/greedy/greedy-a-to-z/verify.ts           # check (render.ts runs this)
//   bun content/shorts/greedy/greedy-a-to-z/verify.ts --write   # write "shows" from RegExp, then check
//
// It also checks what the lines and the code strip claim: the codes printed
// under A, B, Y, Z, a, b, y and z are their real character codes (Z is 90,
// a is 97), the six between them are exactly [ \ ] ^ _ and the backtick, and
// [A-z] takes every one of them while [A-Za-z] and [a-z] with i take none;
// [A-z] catches the clean names and the three junk ones the Sheriff names (an
// underscore, a backtick, square brackets); [A-Za-z] and [a-z] with i catch
// exactly the clean ones, and take the same characters over every UTF-16
// code unit ("same letters"); each stamp is what the poster really did; and
// every line of code in the YouTube description and the lesson prints what
// its comment says, as do the description's other claims (the u flag's
// Kelvin sign and long s, and é).

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FILE = join(import.meta.dir, "short.json");
const raw = readFileSync(FILE, "utf8");
const short = JSON.parse(raw);
const problems: string[] = [];
const fail = (s: string) => problems.push(s);
const lines: { text: string; want: string }[] = short.register.lines;

type Found = [number, string] | null;
const run = (p: string, flags: string, text: string): Found => {
  const m = new RegExp(p, flags).exec(text);
  return m ? [m.index, m[0]] : null;
};

// Every state the poster goes through, in the order the beats list them.
type State = { chips: string[]; flags: string };
const pattern = (s: State) => s.chips.join("");
const key = (s: State) => `${pattern(s)}/${s.flags}`;
const states: { s: State; stamp?: any; probe?: boolean }[] = [];
const s: State = { chips: [...short.start.chips], flags: short.start.flags };
const order: string[] = [];
for (const beat of short.beats) {
  for (const a of beat.do ?? []) {
    if (a.kind === "chip") s.chips.splice(a.index ?? s.chips.length, 0, a.chip);
    else if (a.kind === "set") s.chips[a.index] = a.chip;
    else if (a.kind === "flag") s.flags = a.flags;
    else if (a.stamp) { states.push({ s: structuredClone(s), stamp: a }); order.push(`stamp ${a.stamp}`); continue; }
    else if (a.kind === "probe") { states.push({ s: structuredClone(s), probe: true }); order.push("probe"); continue; }
    else continue;
    order.push(`${a.kind} ${a.index ?? ""} ${a.chip ?? a.flags}`);
    states.push({ s: structuredClone(s) });
  }
}

// The table, from the real RegExp.
const table: Record<string, Found[]> = {};
for (const { s } of states) if (pattern(s)) table[key(s)] = lines.map((l) => run(pattern(s), s.flags, l.text));
if (process.argv.includes("--write")) {
  const next = raw.replace(/"shows": \{[\s\S]*?\},\n  "beats"/, () => `"shows": ${JSON.stringify(table)},\n  "beats"`);
  if (next === raw && JSON.stringify(short.shows) !== JSON.stringify(table)) throw new Error("couldn't find shows to write");
  writeFileSync(FILE, next);
  console.log("wrote shows");
  short.shows = table;
}
if (JSON.stringify(short.shows) !== JSON.stringify(table))
  fail(`short.json's "shows" isn't what RegExp says: run with --write.\n  has  ${JSON.stringify(short.shows)}\n  real ${JSON.stringify(table)}`);

const TRAP = "^[A-z]+$", FIX = "^[A-Za-z]+$", FOLD = "^[a-z]+$";
const finished = states.filter((x) => x.s.chips.at(-1) === "$").map((x) => key(x.s));
for (const k of [`${TRAP}/`, `${FIX}/`, `${FOLD}/i`]) if (!finished.includes(k)) fail(`the poster never shows /${k}`);
if (finished.at(-1) !== `${FOLD}/i`) fail(`the last poster isn't /${FOLD}/i: ${finished.at(-1)}`);
// The only poster that ever shows [a-z] has the i flag on it (the stamp that holds would break otherwise).
for (const { s } of states) if (s.chips.includes("[a-z]") && s.flags !== "i") fail(`/${key(s)} is on the poster`);

// The code strip: the codes printed are the real ones, and the gap is what sits between Z and a.
const { first, gap, last } = short.codes;
const az = (from: string, to: string) => Array.from({ length: to.charCodeAt(0) - from.charCodeAt(0) + 1 }, (_, i) => String.fromCharCode(from.charCodeAt(0) + i));
if (JSON.stringify(first) !== JSON.stringify(["A", "B", "Y", "Z"].map((c) => c.charCodeAt(0)))) fail(`codes of A B Y Z: ${first}`);
if (JSON.stringify(last) !== JSON.stringify(["a", "b", "y", "z"].map((c) => c.charCodeAt(0)))) fail(`codes of a b y z: ${last}`);
if ("Z".charCodeAt(0) !== 90 || "a".charCodeAt(0) !== 97) fail("Z is 90 and a is 97");
const between = Array.from({ length: 97 - 90 - 1 }, (_, i) => String.fromCharCode(91 + i)).join("");
if (gap !== between || gap !== "[\\]^_`" || gap.length !== 6) fail(`the gap: short.json has ${JSON.stringify(gap)}, really ${JSON.stringify(between)}`);
const inClass = (cls: string, flags: string, c: string) => new RegExp(`^${cls}$`, flags).test(c);
for (const c of gap) {
  if (!inClass("[A-z]", "", c)) fail(`[A-z] doesn't take ${c}`);
  if (inClass("[A-Za-z]", "", c) || inClass("[a-z]", "i", c)) fail(`the fix takes ${c}`);
  if (/\p{L}/u.test(c)) fail(`${c} is a letter`);
}
// [A-z] is exactly the 52 letters and the gap, over every code unit.
const units = Array.from({ length: 0x10000 }, (_, i) => String.fromCharCode(i));
const set = (cls: string, flags: string) => units.filter((c) => inClass(cls, flags, c)).join("");
const letters = az("A", "Z").join("") + az("a", "z").join("");
if (set("[A-z]", "") !== az("A", "Z").join("") + gap + az("a", "z").join("")) fail("[A-z] isn't A to Z, the gap and a to z");
if (set("[A-Za-z]", "") !== letters) fail("[A-Za-z] isn't the 52 letters");
// "Same letters": [a-z] with i takes exactly what [A-Za-z] does (without u).
if (set("[a-z]", "i") !== letters) fail(`[a-z] with i takes ${JSON.stringify(set("[a-z]", "i"))}`);
// The description: with u as well, the Kelvin sign and the long s come in too; é never does.
const iu = [...set("[a-z]", "iu")].sort().join("");
if (iu !== [...letters + "\u017f\u212a"].sort().join("")) fail(`[a-z] with iu takes ${JSON.stringify(iu)}`);
if (/^[A-Za-z]+$/.test("é") || /^[a-z]+$/i.test("é") || /^[A-z]+$/.test("é") || !/^\p{L}+$/u.test("é")) fail("é");
const desc: string = short.youtube.description;
for (const w of ["Capital Z is 90 and little a is 97", "[ \\ ] ^ _ and the backtick (`)", "exactly the 52 ASCII letters", "Kelvin sign (K, U+212A) and the long s (U+017F)", "/^\\p{L}+$/u"])
  if (!desc.includes(w)) fail(`the description should say "${w}"`);

// What the register should come to, name by name.
const caught = (p: string, f: string, t: string) => new RegExp(p, f).test(t);
for (const l of lines) {
  if (!caught(TRAP, "", l.text)) fail(`[A-z] frees ${l.text}`);
  for (const [p, f] of [[FIX, ""], [FOLD, "i"]]) if (caught(p, f, l.text) !== (l.want === "catch")) fail(`/${p}/${f} gets ${l.text} wrong`);
}
// The Sheriff: "an underscore, a backtick, square brackets" (rows 3, 4, 5, the rows he points at),
// and those are the only characters not letters in the register.
const point = short.beats.flatMap((b: any) => b.do ?? []).find((a: any) => a.kind === "point");
if (JSON.stringify(point?.rows) !== "[3,4,5]") fail(`the Sheriff should point at rows 3, 4 and 5: ${point?.rows}`);
const junk = (t: string) => [...t].filter((c) => !/[A-Za-z]/.test(c)).join("");
if (junk(lines[3].text) !== "_" || junk(lines[4].text) !== "`" || junk(lines[5].text) !== "[]") fail(`the junk: ${lines.map((l) => junk(l.text))}`);
for (const i of [0, 1, 2]) if (junk(lines[i].text)) fail(`${lines[i].text} isn't letters only`);
for (const c of "_`[]") if (!gap.includes(c)) fail(`${c} isn't between Z and a`);

// Every stamp: "right" means the poster is finished, every catch is caught and every free freed.
const verdict = (s: State) => pattern(s).endsWith("$") && lines.every((l) => caught(pattern(s), s.flags, l.text) === (l.want === "catch"));
for (const { s, stamp } of states) {
  if (!stamp) continue;
  if (stamp.check !== "right") fail(`stamp ${stamp.stamp} checks ${stamp.check}`);
  else if (verdict(s) !== stamp.ok) fail(`stamp "${stamp.stamp}" says right=${stamp.ok}, but /${key(s)} makes it ${verdict(s)}`);
}
// The stamp that holds stays true for every poster after it.
const hold = states.findIndex((x) => x.stamp?.holds);
for (const x of states.slice(hold)) if (!verdict(x.s)) fail(`/${key(x.s)} after the holding stamp isn't right`);
// The probe is on the trap.
const probes = states.filter((x) => x.probe).map((x) => key(x.s));
if (JSON.stringify(probes) !== JSON.stringify([`${TRAP}/`])) fail(`the probe should run on /${TRAP}/ only: ${probes}`);

// The words on screen.
const said = short.beats.map((b: any) => b.text).join(" ");
for (const w of ["Capital Z is 90, little a is 97", "six in between aren't letters", "underscore. Backtick. Square brackets", "Same letters, case ignored"])
  if (!said.includes(w)) fail(`a line should say "${w}"`);
// A code word in a caption must not be an ordinary English word by accident (the article "a").
for (const b of short.beats) for (const w of b.text.split(/\s+/)) {
  const bare = w.replace(/[.,?!:]+$/, "");
  if (short.codeWords.includes(bare) && /^[aA]$/.test(bare)) {
    const words = b.text.split(/\s+/); const i = words.indexOf(w);
    if (!/^(little|capital)$/i.test(words[i - 1] ?? "")) fail(`"${w}" in "${b.text}" would be drawn as code`);
  }
}

// The timeline (when render.ts has written one) happens in the order checked here.
try {
  const tl = JSON.parse(readFileSync(join(import.meta.dir, "out", "timeline.json"), "utf8"));
  const got = tl.actions.filter((a: any) => ["chip", "set", "flag", "stamp", "probe"].includes(a.kind))
    .map((a: any) => a.kind === "stamp" ? `stamp ${a.text}` : a.kind === "probe" ? "probe" : `${a.kind} ${a.index ?? ""} ${a.chip ?? a.flags}`);
  if (JSON.stringify(got) !== JSON.stringify(order)) fail(`the timeline's order isn't the beats' order:\n  ${got.join(" | ")}\n  ${order.join(" | ")}`);
} catch (e: any) { if (e.code !== "ENOENT") throw e; }

// The description's and the lesson's code, run.
const code = [...desc.split("\n"), ...short.lesson.flatMap((b: any) => b.code)].filter((l: string) => l.includes(".test("));
for (const line of code) {
  const m = /^\/(\^.*?\$)\/([a-z]*)\.test\("([^"]*)"\)\s+\/\/ (true|false)$/.exec(line);
  if (!m) { fail(`can't read: ${line}`); continue; }
  if (![TRAP, FIX, FOLD].includes(m[1])) fail(`${line}: not one of the Short's posters`);
  const got = new RegExp(m[1], m[2]).test(m[3]);
  if (String(got) !== m[4]) fail(`${line}\n  really gives ${got}`);
}
if (code.length < 13) fail(`too little code read: ${code.length} lines`);
// YouTube refuses < and > in a title or description; and a phone cuts a title at 70.
for (const k of ["title", "description"]) if (/[<>]/.test(short.youtube[k])) fail(`YouTube won't take < or > in the ${k}`);
if (short.youtube.title.length > 70) fail(`title is ${short.youtube.title.length} characters`);

if (problems.length) { console.error("verify.ts:\n" + problems.join("\n")); process.exit(1); }
console.log(`verify.ts: ${Object.keys(table).length} posters over ${lines.length} names from JavaScript's RegExp; the gap between Z and a and three classes over all 65536 code units; ${code.length} lines of code run`);
