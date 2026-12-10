// Holds the Short to real regex: every pattern it puts on the poster, run over
// every line it shows, through JavaScript's own RegExp (bun's), and the answer
// demanded byte for byte from short.json's "shows" table, which is what the
// page lights up. (The page checks Chromium's RegExp against the same table on
// every frame it draws, so the two engines are held to each other too.)
//
//   bun content/shorts/greedy/greedy-lazy-regex/verify.ts           # check (render.ts runs this)
//   bun content/shorts/greedy/greedy-lazy-regex/verify.ts --write   # write "shows" from RegExp, then check
//
// It also checks what the lines say about it: that ".* runs to the end of the
// line, that the greedy poster ends at the line's last quote (or bracket) and
// the lazy one at the first it can, that each stamp is what the poster really
// took, and that every line of code in the YouTube description prints what its
// comment says.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FILE = join(import.meta.dir, "short.json");
const raw = readFileSync(FILE, "utf8");
const short = JSON.parse(raw);
const problems: string[] = [];
const fail = (s: string) => problems.push(s);

type Found = [number, string] | null;
const run = (pattern: string, text: string): Found => {
  const m = new RegExp(pattern).exec(text);
  return m ? [m.index, m[0]] : null;
};

// Every state the poster goes through, in the order the beats list them (each
// beat's actions are written in the order they happen; render.ts sorts by time,
// and the check below on the timeline makes sure that's the same order).
type State = { lineup: string; chips: string[]; ghost: number };
const pattern = (s: State) => s.chips.slice(0, s.chips.length - s.ghost).join("");
const states: { s: State; stamp?: any }[] = [];
let s: State = { lineup: short.start.lineup, chips: [...short.start.chips], ghost: 0 };
states.push({ s: structuredClone(s) });
const order: string[] = [];
for (const beat of short.beats) {
  for (const a of beat.do ?? []) {
    if (a.kind === "chip") { s.chips.splice(a.index ?? s.chips.length, 0, a.chip); }
    else if (a.kind === "ghost") { s.ghost = a.n; }
    else if (a.kind === "lineup") { s.lineup = a.to; s.chips = [...a.chips]; s.ghost = 0; }
    else if (a.stamp) { states.push({ s: structuredClone(s), stamp: a }); order.push(`stamp ${a.stamp}`); continue; }
    else continue;
    order.push(`${a.kind} ${a.chip ?? a.n ?? a.to}`);
    states.push({ s: structuredClone(s) });
  }
}

// The table, from the real RegExp.
const table: Record<string, Record<string, Found[]>> = {};
for (const { s } of states) {
  const p = pattern(s);
  if (!p) continue;
  (table[s.lineup] ??= {})[p] = short.lineups[s.lineup].lines.map((l: any) => run(p, l.text));
}
if (process.argv.includes("--write")) {
  short.shows = table;
  const json = JSON.stringify(short.shows);
  writeFileSync(FILE, raw.replace(/"shows": \{[\s\S]*?\},\n  "beats"/, () => `"shows": ${json},\n  "beats"`));
  console.log("wrote shows:", json);
  short.shows = JSON.parse(json);
}
if (JSON.stringify(short.shows) !== JSON.stringify(table))
  fail(`short.json's "shows" isn't what RegExp says: run with --write.\n  has  ${JSON.stringify(short.shows)}\n  real ${JSON.stringify(table)}`);

// What the lines claim.
const first = (t: string, c: string) => t.indexOf(c);
const last = (t: string, c: string) => t.lastIndexOf(c);
for (const [key, lineup] of Object.entries<any>(short.lineups)) {
  const [open, close] = key === "quotes" ? ['"', '"'] : ["<", ">"];
  const greedy = `${open}.*${close}`, lazy = `${open}.*?${close}`;
  for (const l of lineup.lines) {
    const g = run(greedy, l.text), z = run(lazy, l.text);
    // Greedy: from the first one to the last one on the line.
    if (!g || g[0] !== first(l.text, open) || g[0] + g[1].length !== last(l.text, close) + 1)
      fail(`${greedy} on ${l.text}: not first ${open} to last ${close}: ${JSON.stringify(g)}`);
    // Lazy: to the first one it can, which is what the judge wants.
    if (!z || z[0] !== first(l.text, open) || z[0] + z[1].length !== l.text.indexOf(close, z[0] + 1) + 1)
      fail(`${lazy} on ${l.text}: doesn't stop at the first ${close}: ${JSON.stringify(z)}`);
    if (!z || z[1] !== l.want || z[0] !== l.text.indexOf(l.want)) fail(`${lazy} on ${l.text} takes ${JSON.stringify(z)}, the judge wants ${l.want}`);
    // ".* (Dot's "clear to the end of the line").
    if (key === "quotes") {
      const r = run(`${open}.*`, l.text);
      if (!r || r[0] + r[1].length !== l.text.length) fail(`${open}.* on ${l.text} doesn't run to the end: ${JSON.stringify(r)}`);
    }
  }
}
// The greedy poster has to take too much somewhere, or there's no lesson.
for (const key of Object.keys(short.lineups)) {
  const lines = short.lineups[key].lines;
  const p = key === "quotes" ? '".*"' : "<.*>";
  if (lines.every((l: any) => run(p, l.text)?.[1] === l.want)) fail(`${p} takes nothing too much on ${key}`);
}

// Every stamp: "right" means every line's take is exactly what the judge wants.
for (const { s, stamp } of states) {
  if (!stamp) continue;
  const right = short.lineups[s.lineup].lines.every((l: any) => {
    const r = run(pattern(s), l.text);
    return r !== null && r[1] === l.want && r[0] === l.text.indexOf(l.want);
  });
  if (stamp.check !== "right") fail(`stamp ${stamp.stamp} checks ${stamp.check}, not "right"`);
  if (right !== stamp.ok) fail(`stamp "${stamp.stamp}" says ${stamp.ok}, but /${pattern(s)}/ makes it ${right}`);
}

// The timeline (when render.ts has written one) happens in the order checked here.
try {
  const tl = JSON.parse(readFileSync(join(import.meta.dir, "out", "timeline.json"), "utf8"));
  const got = tl.actions.filter((a: any) => ["chip", "ghost", "lineup", "stamp"].includes(a.kind))
    .map((a: any) => a.kind === "stamp" ? `stamp ${a.text}` : `${a.kind} ${a.chip ?? a.n ?? a.to}`);
  if (JSON.stringify(got) !== JSON.stringify(order)) fail(`the timeline's order isn't the beats' order:\n  ${got.join(" | ")}\n  ${order.join(" | ")}`);
} catch (e: any) { if (e.code !== "ENOENT") throw e; }

// The description's code, run.
const code = short.youtube.description.split("\n").filter((l: string) => l.includes(".match("));
if (code.length < 2) fail("the description has no code");
for (const line of code) {
  const m = /^'(.*)'\.match\(\/(.*)\/\)\[0\]\s+\/\/ (.*)$/.exec(line);
  if (!m) { fail(`can't read: ${line}`); continue; }
  const got = m[1].match(new RegExp(m[2]))?.[0];
  if (got !== m[3]) fail(`${line}\n  really gives ${JSON.stringify(got)}`);
}
// YouTube refuses < and > in a title or description; and a phone cuts a title at 70.
for (const k of ["title", "description"]) if (/[<>]/.test(short.youtube[k])) fail(`YouTube won't take < or > in the ${k}`);
if (short.youtube.title.length > 70) fail(`title is ${short.youtube.title.length} characters`);

if (problems.length) { console.error("verify.ts:\n" + problems.join("\n")); process.exit(1); }
const n = Object.values(table).reduce((k, t) => k + Object.keys(t).length, 0);
console.log(`verify.ts: ${n} patterns on the poster, every match is JavaScript's RegExp's; ${code.length} lines of description code run`);
