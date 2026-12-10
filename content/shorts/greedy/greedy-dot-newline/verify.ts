// Holds the Short to real regex: every pattern it puts on the poster, with the
// flags it has at that moment, run over the telegraph wire through
// JavaScript's own RegExp (bun's), and the answer demanded byte for byte from
// short.json's "shows" table, which is what the page lights up. (The page
// checks Chromium's RegExp against the same table, so the two engines are held
// to each other too.)
//
//   bun content/shorts/greedy/greedy-dot-newline/verify.ts           # check (render.ts runs this)
//   bun content/shorts/greedy/greedy-dot-newline/verify.ts --write   # write "shows" from RegExp, then check
//
// It also checks what the lines say: that the dot refuses exactly the four
// line terminators the poster lists (and takes a space and a tab), that `.*`
// runs to the end of the first line and stops there (Dot's "I stop dead", the
// red run the page draws), with or without m, that m really does move ^ and $
// to every line, that s and [\s\S] take every one of those characters, that
// each stamp is what the poster really took, and that every line of code in
// the YouTube description prints what its comment says.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FILE = join(import.meta.dir, "short.json");
const raw = readFileSync(FILE, "utf8");
const short = JSON.parse(raw);
const problems: string[] = [];
const fail = (s: string) => problems.push(s);
const wire: string = short.wire.text;

type Found = [number, string] | null;
const run = (pattern: string, flags: string, text = wire): Found => {
  const m = new RegExp(pattern, flags).exec(text);
  return m ? [m.index, m[0]] : null;
};

// Every state the poster goes through, in the order the beats list them.
type State = { chips: string[]; flags: string };
const pattern = (s: State) => s.chips.join("");
// The probe: the poster up to its star, i.e. how far the dot runs.
const probe = (s: State) => s.chips.slice(0, s.chips.indexOf("*") + 1).join("");
const states: { s: State; stamp?: any; probe?: boolean }[] = [];
let s: State = { chips: [...short.start.chips], flags: short.start.flags };
const order: string[] = [];
for (const beat of short.beats) {
  for (const a of beat.do ?? []) {
    if (a.kind === "chip") s.chips.splice(a.index ?? s.chips.length, 0, a.chip);
    else if (a.kind === "set") s.chips[a.index] = a.chip;
    else if (a.kind === "flag") s.flags = a.flags;
    else if (a.kind === "probe") { states.push({ s: structuredClone(s), probe: true }); order.push("probe"); continue; }
    else if (a.stamp) { states.push({ s: structuredClone(s), stamp: a }); order.push(`stamp ${a.stamp}`); continue; }
    else continue;
    order.push(`${a.kind} ${a.chip ?? a.flags}`);
    states.push({ s: structuredClone(s) });
  }
}

// The table, from the real RegExp: "pattern/flags" -> [index, match] or null.
const table: Record<string, Found> = {};
for (const { s, probe: p } of states) {
  const pat = pattern(s);
  if (pat) table[`${pat}/${s.flags}`] = run(pat, s.flags);
  if (p) table[`${probe(s)}/${s.flags}`] = run(probe(s), s.flags);
}
if (process.argv.includes("--write")) {
  const json = JSON.stringify(table);
  writeFileSync(FILE, raw.replace(/"shows": \{[\s\S]*?\},\n  "beats"/, () => `"shows": ${json},\n  "beats"`));
  console.log("wrote shows:", json);
  short.shows = JSON.parse(json);
}
if (JSON.stringify(short.shows) !== JSON.stringify(table))
  fail(`short.json's "shows" isn't what RegExp says: run with --write.\n  has  ${JSON.stringify(short.shows)}\n  real ${JSON.stringify(table)}`);

// The wire spans lines, and the message is the whole of it.
if (wire.split("\n").length < 3) fail("the wire should be three lines");
if (!wire.startsWith("START") || !wire.endsWith("END")) fail("the wire should run START ... END");

// The dot: any character but the four line terminators (the poster's note).
const TERMINATORS = ["\n", "\r", " ", " "];
for (const c of TERMINATORS) {
  if (/./.test(c)) fail(`/./ takes ${JSON.stringify(c)}, but the poster says it doesn't`);
  if (!/./s.test(c)) fail(`/./s refuses ${JSON.stringify(c)}`);
  if (!/[\s\S]/.test(c)) fail(`/[\\s\\S]/ refuses ${JSON.stringify(c)}`);
}
for (const c of ["a", " ", "\t", "\v", "\f", "\u0085", "$"]) if (!/./.test(c)) fail(`/./ refuses ${JSON.stringify(c)}, but the poster says only the four`);
// ...and nothing else in the first 0x10000 code points.
for (let i = 0; i < 0x10000; i++) {
  const c = String.fromCharCode(i);
  if (/./.test(c) === TERMINATORS.includes(c)) fail(`/./ on U+${i.toString(16)}`);
}

// Dot's run: `.*` from START goes to the end of the first line and no further,
// with no flag and with m; with s it runs to the end of the wire.
for (const { s, probe: p } of states) {
  if (!p) continue;
  const r = run(probe(s), s.flags);
  const lineEnd = wire.indexOf("\n");
  if (s.flags.includes("s")) fail("a probe with the s flag on: Dot only runs and stops without it");
  if (!r || r[0] !== 0 || r[0] + r[1].length !== lineEnd) fail(`/${probe(s)}/${s.flags} doesn't stop at the first line break: ${JSON.stringify(r)}`);
}
if (run("START.*", "s")?.[1] !== wire) fail("/START.*/s doesn't run to the end of the wire");
// m moves ^ and $ to every line, and nothing else.
if (/^rides/.test(wire) || !/^rides/m.test(wire)) fail("^ doesn't behave as the m flag line says");
if (/Backtrack$/.test(wire) || !/Backtrack$/m.test(wire)) fail("$ doesn't behave as the m flag line says");

// Every stamp: "right" means the poster takes the whole wire.
for (const { s, stamp } of states) {
  if (!stamp) continue;
  const r = run(pattern(s), s.flags);
  const right = r !== null && r[0] === 0 && r[1] === wire;
  if (stamp.check !== "right") fail(`stamp ${stamp.stamp} checks ${stamp.check}, not "right"`);
  if (right !== stamp.ok) fail(`stamp "${stamp.stamp}" says ${stamp.ok}, but /${pattern(s)}/${s.flags} makes it ${right}`);
  if (/NO MATCH/.test(stamp.stamp) && r !== null) fail(`stamp "${stamp.stamp}", but /${pattern(s)}/${s.flags} matches ${JSON.stringify(r)}`);
  if (/NO FLAG/.test(stamp.stamp) && s.flags !== "") fail(`stamp "${stamp.stamp}" with flags ${s.flags}`);
}

// The timeline (when render.ts has written one) happens in the order checked here.
try {
  const tl = JSON.parse(readFileSync(join(import.meta.dir, "out", "timeline.json"), "utf8"));
  const got = tl.actions.filter((a: any) => ["chip", "set", "flag", "probe", "stamp"].includes(a.kind))
    .map((a: any) => a.kind === "stamp" ? `stamp ${a.text}` : a.kind === "probe" ? "probe" : `${a.kind} ${a.chip ?? a.flags}`);
  if (JSON.stringify(got) !== JSON.stringify(order)) fail(`the timeline's order isn't the beats' order:\n  ${got.join(" | ")}\n  ${order.join(" | ")}`);
} catch (e: any) { if (e.code !== "ENOENT") throw e; }

// The description's and the lesson's code, run.
const desc: string = short.youtube.description;
const decl = /^const wire = (".*")$/m.exec(desc);
if (!decl || JSON.parse(decl[1]) !== wire) fail("the description's wire isn't the Short's");
const code = [...desc.split("\n"), ...short.lesson.flatMap((b: any) => b.code)].filter((l: string) => l.includes(".match("));
if (code.length < 6) fail("the description has too little code");
for (const line of code) {
  const m = /^(wire|".*")\.match\(\/(.*)\/([a-z]*)\)(\[0\])?\s+\/\/ (.*)$/.exec(line);
  if (!m) { fail(`can't read: ${line}`); continue; }
  const subject = m[1] === "wire" ? wire : JSON.parse(m[1]);
  const got = subject.match(new RegExp(m[2], m[3]));
  const said = m[5];
  let ok: boolean;
  if (said.startsWith("null")) ok = got === null && !m[4];
  else if (/^(the whole wire|all three lines|the same)/.test(said)) ok = !!m[4] && got?.[0] === wire;
  else ok = !!m[4] && got?.[0] === JSON.parse(said);
  if (!ok) fail(`${line}\n  really gives ${JSON.stringify(got?.[0] ?? null)}`);
}
// YouTube refuses < and > in a title or description; and a phone cuts a title at 70.
for (const k of ["title", "description"]) if (/[<>]/.test(short.youtube[k])) fail(`YouTube won't take < or > in the ${k}`);
if (short.youtube.title.length > 70) fail(`title is ${short.youtube.title.length} characters`);

if (problems.length) { console.error("verify.ts:\n" + problems.join("\n")); process.exit(1); }
console.log(`verify.ts: ${Object.keys(table).length} patterns on the poster, every match is JavaScript's RegExp's; the dot's four line terminators checked over 65536 code points; ${code.length} lines of code run`);
