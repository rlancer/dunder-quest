// Holds the Short to real regex: every pattern it puts on the poster, with the
// flags it has at that moment, run over the reward board through JavaScript's
// own RegExp (bun's), and the answer demanded byte for byte from short.json's
// "shows" table, which is what the page lights up and prints. The page checks
// Chromium's RegExp against the same table, so the two engines are held to
// each other too.
//
//   bun content/shorts/greedy/greedy-multiline-anchors/verify.ts           # check (render.ts runs this)
//   bun content/shorts/greedy/greedy-multiline-anchors/verify.ts --write   # write "shows" and "anchors" from RegExp, then check
//
// "anchors" is where ^ and $ can stand on the board, with and without m,
// found by trying /^/y and /$/y at every position: the gold tabs the page
// draws. It also checks what the lines say (without m, ^ only at the start of
// the board and $ only at its very end; the board starts with a name; with m,
// every line; without g, only the first, at index 14), that each stamp is
// what the poster really caught, that every line of code in the YouTube
// description and the lesson prints what its comment says, and the
// description's cross-engine claims: JavaScript's $ doesn't match before a
// final line break where Python's does, and JavaScript's m takes \r\n where
// Python's re.M doesn't (python3 run for real).

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const FILE = join(import.meta.dir, "short.json");
const raw = readFileSync(FILE, "utf8");
const short = JSON.parse(raw);
const problems: string[] = [];
const fail = (s: string) => problems.push(s);
const board: string = short.board.text;
const lines = board.split("\n");

// What match() hands back, as the page prints it, and the spans it lights.
type Shown = { out: string; spans: [number, number][] };
const quote = (a: string[]) => "[" + a.map((s) => JSON.stringify(s)).join(", ") + "]";
function shows(pattern: string, flags: string, text = board): Shown {
  const got = text.match(new RegExp(pattern, flags));
  if (got === null) return { out: "null", spans: [] };
  if (flags.includes("g")) {
    const spans: [number, number][] = [];
    for (const m of text.matchAll(new RegExp(pattern, flags))) spans.push([m.index!, m.index! + m[0].length]);
    if (JSON.stringify(spans.map(([a, b]) => text.slice(a, b))) !== JSON.stringify(Array.from(got))) fail(`matchAll and match disagree on /${pattern}/${flags}`);
    return { out: quote(Array.from(got)), spans };
  }
  return { out: `${quote(Array.from(got))}, index ${got.index}`, spans: [[got.index!, got.index! + got[0].length]] };
}

// Every state the poster goes through, in the order the beats list them.
type State = { chips: string[]; flags: string };
const pattern = (s: State) => s.chips.join("");
const states: { s: State; stamp?: any; aside?: any }[] = [];
let s: State = { chips: [...short.start.chips], flags: short.start.flags };
const order: string[] = [];
for (const beat of short.beats) {
  for (const a of beat.do ?? []) {
    if (a.kind === "chip") s.chips.push(a.chip);
    else if (a.kind === "flag") s.flags = a.flags;
    else if (a.kind === "probe") { order.push("probe"); continue; }
    else if (a.kind === "aside") { states.push({ s: { chips: [...s.chips], flags: a.flags }, aside: a }); order.push(`aside ${a.flags}`); continue; }
    else if (a.stamp) { states.push({ s: structuredClone(s), stamp: a }); order.push(`stamp ${a.stamp}`); continue; }
    else continue;
    order.push(`${a.kind} ${a.chip ?? a.flags}`);
    states.push({ s: structuredClone(s) });
  }
}

// The tables, from the real RegExp.
const table: Record<string, Shown> = {};
for (const { s } of states) if (pattern(s)) table[`${pattern(s)}/${s.flags}`] = shows(pattern(s), s.flags);
const anchorsAt = (a: "^" | "$", flags: string) => {
  const out: number[] = [];
  for (let i = 0; i <= board.length; i++) { const r = new RegExp(a === "^" ? "^" : "$", flags + "y"); r.lastIndex = i; if (r.test(board)) out.push(i); }
  return out;
};
const anchors = { "": { "^": anchorsAt("^", ""), "$": anchorsAt("$", "") }, "m": { "^": anchorsAt("^", "m"), "$": anchorsAt("$", "m") } };
if (process.argv.includes("--write")) {
  let next = raw.replace(/"shows": \{[\s\S]*?\},\n  "anchors": \{[\s\S]*?\},\n  "beats"/, () =>
    `"shows": ${JSON.stringify(table)},\n  "anchors": ${JSON.stringify(anchors)},\n  "beats"`);
  if (next === raw && JSON.stringify(short.shows) !== JSON.stringify(table)) throw new Error("couldn't find shows/anchors to write");
  writeFileSync(FILE, next);
  console.log("wrote shows and anchors");
  short.shows = table; short.anchors = anchors;
}
if (JSON.stringify(short.shows) !== JSON.stringify(table))
  fail(`short.json's "shows" isn't what RegExp says: run with --write.\n  has  ${JSON.stringify(short.shows)}\n  real ${JSON.stringify(table)}`);
if (JSON.stringify(short.anchors) !== JSON.stringify(anchors))
  fail(`short.json's "anchors" isn't what RegExp says: run with --write.\n  has  ${JSON.stringify(short.anchors)}\n  real ${JSON.stringify(anchors)}`);

// The board: several lines, names and numbers, starting with a name.
const numbers = lines.filter((l) => /^[0-9]+$/.test(l));
if (lines.length !== 6 || JSON.stringify(numbers) !== '["500","25","5"]') fail(`the board's lines: ${JSON.stringify(lines)}`);
if (/^[0-9]/.test(lines[0])) fail("Dot says the board starts with a name");
// Dot: without m, ^ is only the start of the board and $ only its very end.
if (JSON.stringify(anchors[""]) !== JSON.stringify({ "^": [0], "$": [board.length] })) fail(`without m: ${JSON.stringify(anchors[""])}`);
// The sheriff: with m, the start and end of every line (and nowhere else).
const starts: number[] = [], ends: number[] = [];
{ let o = 0; for (const l of lines) { starts.push(o); ends.push(o + l.length); o += l.length + 1; } }
if (JSON.stringify(anchors.m) !== JSON.stringify({ "^": starts, "$": ends })) fail(`with m: ${JSON.stringify(anchors.m)}`);

// The poster's three moments.
const want = (key: string, out: string) => { if (table[key]?.out !== out) fail(`/${key} gives ${table[key]?.out}, the Short says ${out}`); };
want("^\\d+$/g", "null");
want("^\\d+$/gm", '["500", "25", "5"]');
want("^\\d+$/m", '["500"], index 14');
if (board.indexOf("500") !== 14) fail("500 isn't at 14");

// Every stamp: everyReward means match() hands back every line that's only digits, in order.
for (const { s, stamp } of states) {
  if (!stamp) continue;
  if (stamp.check !== "everyReward") { fail(`stamp ${stamp.stamp} checks ${stamp.check}`); continue; }
  const got = board.match(new RegExp(pattern(s), s.flags));
  const every = got !== null && s.flags.includes("g") && JSON.stringify(Array.from(got)) === JSON.stringify(numbers);
  if (every !== stamp.ok) fail(`stamp "${stamp.stamp}" says ${stamp.ok}, but /${pattern(s)}/${s.flags} gives ${JSON.stringify(got)}`);
  if (/NO MATCH/.test(stamp.stamp) && got !== null) fail(`stamp "${stamp.stamp}", but it matched`);
}
// The aside: the same poster without g, which is what Dot says.
const asides = states.filter((x) => x.aside);
if (asides.length !== 1 || pattern(asides[0].s) !== "^\\d+$" || asides[0].s.flags !== "m") fail("one aside, /^\\d+$/m");

// The words on screen.
const said = short.beats.map((b: any) => b.text).join(" ");
for (const w of ["^ is the start of the whole board, and dollar $ the very end", "starts with a name", "start and end of every line", "500. 25. 5?", "only the first"])
  if (!said.includes(w)) fail(`a line should say "${w}"`);

// The timeline (when render.ts has written one) happens in the order checked here.
try {
  const tl = JSON.parse(readFileSync(join(import.meta.dir, "out", "timeline.json"), "utf8"));
  const got = tl.actions.filter((a: any) => ["chip", "flag", "stamp", "probe", "aside"].includes(a.kind))
    .map((a: any) => a.kind === "stamp" ? `stamp ${a.text}` : a.kind === "probe" ? "probe" : `${a.kind} ${a.chip ?? a.flags}`);
  if (JSON.stringify(got) !== JSON.stringify(order)) fail(`the timeline's order isn't the beats' order:\n  ${got.join(" | ")}\n  ${order.join(" | ")}`);
} catch (e: any) { if (e.code !== "ENOENT") throw e; }

// The description's and the lesson's code, run.
const desc: string = short.youtube.description;
const decl = /^const board = (".*")$/m.exec(desc);
if (!decl || JSON.parse(decl[1]) !== board) fail("the description's board isn't the Short's");
const code = [...desc.split("\n"), ...short.lesson.flatMap((b: any) => b.code)].filter((l: string) => l.includes(".match("));
let ran = 0;
for (const line of code) {
  const m = /^(board|".*")\.match\(\/(.*)\/([a-z]*)\)\s+\/\/ (.*)$/.exec(line);
  if (!m) { fail(`can't read: ${line}`); continue; }
  const subject = m[1] === "board" ? board : JSON.parse(m[1]);
  const got = subject.match(new RegExp(m[2], m[3]));
  let printed: string;
  if (got === null) printed = "null";
  else if (m[3].includes("g")) printed = quote(Array.from(got));
  else printed = `${quote(Array.from(got))}, the first only, at index ${got.index}`;
  ran++;
  if (printed !== m[4]) fail(`${line}\n  really gives ${printed}`);
}
if (ran < 7) fail(`too little code read: ${ran} lines`);
// "In JavaScript, $ without m matches only at the very end, not before a final line break."
if ("500\n".match(/^\d+$/) !== null || /\d+$/.test("500\n") || !/\d+$/.test("500")) fail("JavaScript's $ before a final \\n");
if (!desc.includes("In JavaScript, $ without m matches only at the very end of the text, not before a final line break (Python and PCRE match there too)")) fail("the description's $ sentence moved");
// "JavaScript's m counts \r as a line end."
for (const c of ["\r", "\n", " ", " "]) if (JSON.stringify(`1${c}2`.match(/^\d$/gm)) !== '["1","2"]') fail(`m and ${JSON.stringify(c)}`);
// Python and PCRE, for real.
const py = spawnSync("python3", ["-I", "-c", [
  "import re",
  "print(bool(re.search(r'^\\d+$', '500\\n')))",
  "print(re.findall(r'^\\d+$', '500\\r\\n25', re.M))",
].join("\n")], { encoding: "utf8" });
if (py.status !== 0 || py.stdout !== "True\n['25']\n") fail(`python3 says ${JSON.stringify(py.stdout)} ${py.stderr}`);
if (!desc.includes("Python's re.M doesn't: there the \\r is in the way, and only 25 is found.")) fail("the description's Python sentence moved");
// PCRE's $ follows Perl's: it matches before a final newline too ("500\n" =~ /^\d+$/), and \z doesn't.
const pl = spawnSync("perl", ["-e", String.raw`print(("500\n" =~ /^\d+$/) ? "yes" : "no"); print(("500\n" =~ /^\d+\z/) ? "yes" : "no")`], { encoding: "utf8" });
if (pl.status !== 0 || pl.stdout !== "yesno") fail(`perl says ${JSON.stringify(pl.stdout)} ${pl.stderr ?? ""}`);
// YouTube refuses < and > in a title or description; and a phone cuts a title at 70.
for (const k of ["title", "description"]) if (/[<>]/.test(short.youtube[k])) fail(`YouTube won't take < or > in the ${k}`);
if (short.youtube.title.length > 70) fail(`title is ${short.youtube.title.length} characters`);

if (problems.length) { console.error("verify.ts:\n" + problems.join("\n")); process.exit(1); }
console.log(`verify.ts: ${Object.keys(table).length} patterns on the poster and the anchors at ${board.length + 1} positions from JavaScript's RegExp; ${ran} lines of code run; python3's re checked`);
