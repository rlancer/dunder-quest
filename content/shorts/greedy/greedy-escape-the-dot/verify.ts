// Holds the Short to real regex: every pattern the poster shows, run over every
// address in the line-up through JavaScript's own RegExp (bun's), and the
// answer demanded byte for byte from short.json's "shows" table, which is what
// the page lights up. The red and green blocks the page puts behind the
// characters each bare dot took come from short.json's "dots" table, which is
// the same pattern with each dot put in a group and run with the d flag
// (hasIndices), so the positions are RegExp's own. (The page checks
// Chromium's RegExp against both tables on every frame it draws, so the two
// engines are held to each other too.)
//
//   bun content/shorts/greedy/greedy-escape-the-dot/verify.ts           # check (render.ts runs this)
//   bun content/shorts/greedy/greedy-escape-the-dot/verify.ts --write   # write "shows" and "dots" from RegExp, then check
//
// It also checks what the lines claim: the bare-dot poster catches every real
// address and all three fakes too, the fakes the Sheriff names really were let
// through by a dash, a comma and (in pi) a digit, as Dot says; the escaped
// poster catches every real one and frees every fake; each stamp is what the
// poster really did; and every line of code in the YouTube description and the
// lesson prints what its comment says.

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
const caught = (p: string, text: string) => new RegExp(p).test(text);

const TRAP = "^\\d+.\\d+.\\d+.\\d+$";
const FIX = "^\\d+\\.\\d+\\.\\d+\\.\\d+$";
const BRACKET = "^\\d+[.]\\d+[.]\\d+[.]\\d+$";

// Every state the poster goes through, in the order the beats list them.
type State = { lineup: string; chips: string[] };
const pattern = (s: State) => s.chips.join("");
const states: { s: State; stamp?: any; probe?: boolean }[] = [];
const s: State = { lineup: short.start.lineup, chips: [...short.start.chips] };
states.push({ s: structuredClone(s) });
const order: string[] = [];
for (const beat of short.beats) {
  for (const a of beat.do ?? []) {
    if (a.kind === "chip") s.chips.splice(a.index ?? s.chips.length, 0, a.chip);
    else if (a.kind === "set") s.chips[a.index] = a.chip;
    else if (a.stamp) { states.push({ s: structuredClone(s), stamp: a }); order.push(`stamp ${a.stamp}`); continue; }
    else if (a.kind === "probe") { states.push({ s: structuredClone(s), probe: true }); order.push("probe"); continue; }
    else continue;
    order.push(`${a.kind} ${a.index ?? ""} ${a.chip}`);
    states.push({ s: structuredClone(s) });
  }
}

// Where each bare dot of a pattern landed: the same pattern with every bare
// "." chip put in a group, run with the d flag.
const dotsOf = (chips: string[], text: string): number[] | null => {
  const grouped = chips.map((c) => (c === "." ? "(.)" : c)).join("");
  const m = new RegExp(grouped, "d").exec(text);
  const plain = new RegExp(chips.join("")).exec(text);
  if (JSON.stringify(m ? [m.index, m[0]] : null) !== JSON.stringify(plain ? [plain.index, plain[0]] : null))
    fail(`grouping the dots changed the match of /${chips.join("")}/ on ${text}`);
  return m ? m.indices!.slice(1).map((r) => r![0]) : null;
};

// The tables, from the real RegExp.
const table: Record<string, Record<string, Found[]>> = {};
const dots: Record<string, (number[] | null)[]> = {};
for (const { s, probe } of states) {
  const p = pattern(s);
  if (!p) continue;
  const lines = short.lineups[s.lineup].lines;
  (table[s.lineup] ??= {})[p] = lines.map((l: any) => run(p, l.text));
  if (probe) dots[p] = lines.map((l: any) => dotsOf(s.chips, l.text));
}
if (process.argv.includes("--write")) {
  short.shows = table; short.dots = dots;
  const a = JSON.stringify(table), b = JSON.stringify(dots);
  writeFileSync(FILE, raw.replace(/"shows": \{[\s\S]*?\},\n  "dots": \{[\s\S]*?\},\n  "beats"/, () => `"shows": ${a},\n  "dots": ${b},\n  "beats"`));
  console.log("wrote shows and dots");
  short.shows = JSON.parse(a); short.dots = JSON.parse(b);
}
if (JSON.stringify(short.shows) !== JSON.stringify(table))
  fail(`short.json's "shows" isn't what RegExp says: run with --write.\n  has  ${JSON.stringify(short.shows)}\n  real ${JSON.stringify(table)}`);
if (JSON.stringify(short.dots) !== JSON.stringify(dots))
  fail(`short.json's "dots" isn't what RegExp says: run with --write.\n  has  ${JSON.stringify(short.dots)}\n  real ${JSON.stringify(dots)}`);

// The two finished posters are the ones the Short teaches, and the probe is
// on the bare-dot one.
const finished = states.filter((x) => x.s.chips.at(-1) === "$").map((x) => pattern(x.s));
if (!finished.includes(TRAP)) fail(`the bare-dot poster never appears: ${finished.join(" | ")}`);
if (finished.at(-1) !== FIX) fail(`the last poster isn't the escaped one: ${finished.at(-1)}`);
if (JSON.stringify(Object.keys(dots)) !== JSON.stringify([TRAP])) fail(`the probe should run on /${TRAP}/ only: ${Object.keys(dots)}`);

// What the lines claim, address by address.
const lines = short.lineups.ip.lines;
const real = lines.filter((l: any) => l.want === "catch");
const fakes = lines.filter((l: any) => l.want === "free");
for (const l of real) {
  if (!caught(TRAP, l.text)) fail(`the bare-dot poster misses the real ${l.text}`);
  if (!caught(FIX, l.text)) fail(`the escaped poster misses the real ${l.text}`);
  if (!caught(BRACKET, l.text)) fail(`[.] misses the real ${l.text}`);
}
for (const l of fakes) {
  if (!caught(TRAP, l.text)) fail(`the bare-dot poster frees the fake ${l.text}, so it isn't caught`);
  if (caught(FIX, l.text)) fail(`the escaped poster catches the fake ${l.text}`);
  if (caught(BRACKET, l.text)) fail(`[.] catches the fake ${l.text}`);
}
// The Sheriff: "a dash, a comma, even pi" (rows 3, 4, 5, the rows he points at).
const point = short.beats.flatMap((b: any) => b.do ?? []).find((a: any) => a.kind === "point");
if (JSON.stringify(point?.rows) !== "[3,4,5]") fail(`the Sheriff should point at rows 3, 4 and 5: ${point?.rows}`);
const took = (i: number) => (dots[TRAP]?.[i] ?? []).map((k) => lines[i].text[k]);
if (lines[3].text !== "10-0-0-1" || !took(3).includes("-")) fail(`row 3 isn't let through by a dash: ${took(3)}`);
if (lines[4].text !== "1,000,000,000" || !took(4).includes(",")) fail(`row 4 isn't let through by a comma: ${took(4)}`);
if (lines[5].text !== "3.14159" || !took(5).some((c) => /\d/.test(c))) fail(`pi isn't let through by a digit: ${took(5)}`);
// Dot: "any character at all": in the real rows the dots took real dots, in the fakes at least one didn't.
for (let i = 0; i < lines.length; i++) {
  const t = took(i);
  if (t.length !== 3) fail(`${lines[i].text}: the probe has ${t.length} dots`);
  if (lines[i].want === "catch" && t.some((c) => c !== ".")) fail(`${lines[i].text}: a bare dot took ${t}`);
  if (lines[i].want === "free" && t.every((c) => c === ".")) fail(`${lines[i].text}: every bare dot took a real dot`);
}

// Every stamp: "right" means every catch is caught and every free is freed.
const verdict = (p: string) => p.endsWith("$") && lines.every((l: any) => caught(p, l.text) === (l.want === "catch"));
for (const { s, stamp } of states) {
  if (!stamp) continue;
  if (stamp.check !== "right") fail(`stamp ${stamp.stamp} checks ${stamp.check}`);
  else if (verdict(pattern(s)) !== stamp.ok) fail(`stamp "${stamp.stamp}" says right=${stamp.ok}, but /${pattern(s)}/ makes it ${verdict(pattern(s))}`);
}

// The timeline (when render.ts has written one) happens in the order checked here.
try {
  const tl = JSON.parse(readFileSync(join(import.meta.dir, "out", "timeline.json"), "utf8"));
  const got = tl.actions.filter((a: any) => ["chip", "set", "stamp", "probe"].includes(a.kind))
    .map((a: any) => a.kind === "stamp" ? `stamp ${a.text}` : a.kind === "probe" ? "probe" : `${a.kind} ${a.index ?? ""} ${a.chip}`);
  if (JSON.stringify(got) !== JSON.stringify(order)) fail(`the timeline's order isn't the beats' order:\n  ${got.join(" | ")}\n  ${order.join(" | ")}`);
} catch (e: any) { if (e.code !== "ENOENT") throw e; }

// The description's and the lesson's code, run.
const code = [...short.youtube.description.split("\n"), ...short.lesson.flatMap((b: any) => b.code)].filter((l: string) => l.includes(".test("));
if (code.length < 8) fail("the description has too little code");
for (const line of code) {
  const m = /\/(\^.*?\$)\/\.test\("([^"]*)"\)\s+\/\/ (true|false)\b/.exec(line);
  if (!m) { fail(`can't read: ${line}`); continue; }
  if (![TRAP, FIX, BRACKET].includes(m[1])) fail(`${line}: not one of the Short's posters`);
  const got = new RegExp(m[1]).test(m[2]);
  if (String(got) !== m[3]) fail(`${line}\n  really gives ${got}`);
}
// YouTube refuses < and > in a title or description; and a phone cuts a title at 70.
for (const k of ["title", "description"]) if (/[<>]/.test(short.youtube[k])) fail(`YouTube won't take < or > in the ${k}`);
if (short.youtube.title.length > 70) fail(`title is ${short.youtube.title.length} characters`);

if (problems.length) { console.error("verify.ts:\n" + problems.join("\n")); process.exit(1); }
const n = Object.values(table).reduce((k, t) => k + Object.keys(t).length, 0);
console.log(`verify.ts: ${n} patterns on the poster over ${lines.length} addresses, every match and every dot JavaScript's RegExp's; ${code.length} lines of code run`);
