// Holds the Short to real JavaScript: every call the console shows is run, in
// order, on one real RegExp (bun's), and what it printed is demanded byte for
// byte from short.json's "printed" list, which is what the page shows. The
// page runs the same calls on Chromium's RegExp on every frame and throws if
// the two disagree, so the engines are held to each other too.
//
//   bun content/shorts/greedy/greedy-regex-test-lastindex/verify.ts           # check (render.ts runs this)
//   bun content/shorts/greedy/greedy-regex-test-lastindex/verify.ts --write   # write "printed" and "probes" from RegExp, then check
//
// It also checks what the lines claim: with /hobson/gi the console says true,
// false, true, and lastIndex is 12 (Dot's number); the Gibber test started at
// 12 while his Hobson starts at 7 (her other number), found nothing and put
// lastIndex back to 0; with /hobson/i every test is true and lastIndex stays
// 0; setting lastIndex = 0 before each test works too; y keeps lastIndex as g
// does; each stamp is what the console really shows; and every line of code in
// the YouTube description and the lesson prints what its comment says.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FILE = join(import.meta.dir, "short.json");
const raw = readFileSync(FILE, "utf8");
const short = JSON.parse(raw);
const problems: string[] = [];
const fail = (s: string) => problems.push(s);

// Play the console, action by action, on a real RegExp.
type Row = { arg?: string; prop?: string; out: string; before: number; after: number };
let re = new RegExp(short.start.source, short.start.flags);
let flags = short.start.flags;
let rows: Row[] = [];
const printed: string[] = [];
const probes: any[] = [];
const sessions: { flags: string; rows: Row[] }[] = [{ flags, rows }];
const stamps: { stamp: any; flags: string; rows: Row[] }[] = [];
const order: string[] = [];
for (const beat of short.beats) {
  for (const a of beat.do ?? []) {
    if (a.kind === "call") {
      const before = re.lastIndex;
      let out: string;
      if (a.arg !== undefined) out = String(re.test(a.arg));
      else if (a.prop === "lastIndex") out = String(re.lastIndex);
      else throw new Error(`a call of what? ${JSON.stringify(a)}`);
      rows.push({ arg: a.arg, prop: a.prop, out, before, after: re.lastIndex });
      printed.push(out);
      order.push(`call ${a.arg ?? a.prop}`);
    } else if (a.kind === "flags") {
      flags = a.flags; re = new RegExp(short.start.source, flags); rows = []; sessions.push({ flags, rows });
      order.push(`flags ${flags}`);
    } else if (a.kind === "probe") {
      const r = rows[a.row];
      if (!r?.arg) { fail(`the probe points at row ${a.row}, which isn't a test`); continue; }
      const at = r.arg.search(new RegExp(short.start.source, flags.replace(/[gy]/g, "")));
      const from = new RegExp(short.start.source, flags); from.lastIndex = r.before;
      const m = from.exec(r.arg);
      probes.push({ row: a.row, text: r.arg, start: r.before, at, len: short.start.source.length, found: m ? m.index : null, after: r.after });
      order.push("probe");
    } else if (a.stamp) {
      stamps.push({ stamp: a, flags, rows: [...rows] });
      order.push(`stamp ${a.stamp}`);
    }
  }
}
if (process.argv.includes("--write")) {
  const p = JSON.stringify(printed), q = JSON.stringify(probes);
  writeFileSync(FILE, raw.replace(/"printed": \[[^\n]*\],\n  "probes": \[[^\n]*\],/, () => `"printed": ${p},\n  "probes": ${q},`));
  short.printed = printed; short.probes = probes;
  console.log("wrote printed and probes");
}
if (JSON.stringify(short.printed) !== JSON.stringify(printed))
  fail(`short.json's "printed" isn't what RegExp says: run with --write.\n  has  ${JSON.stringify(short.printed)}\n  real ${JSON.stringify(printed)}`);
if (JSON.stringify(short.probes) !== JSON.stringify(probes))
  fail(`short.json's "probes" isn't what RegExp says: run with --write.\n  has  ${JSON.stringify(short.probes)}\n  real ${JSON.stringify(probes)}`);

// What the lines claim.
const [trap, fix] = sessions;
const show = (s: { rows: Row[] }) => s.rows.map((r) => `${r.arg ?? r.prop}=${r.out}`).join(", ");
if (trap.flags !== "gi" || short.start.source !== "hobson") fail(`the trap should be /hobson/gi: /${short.start.source}/${trap.flags}`);
if (show(trap) !== "Mayor Hobson=true, Gibber Hobson=false, Mayor Hobson=true, lastIndex=12") fail(`the trap's console: ${show(trap)}`);
if (!fix || fix.flags !== "i") fail(`the fix should be /hobson/i`);
else if (show(fix) !== "Mayor Hobson=true, Gibber Hobson=true, Mayor Hobson=true, lastIndex=0") fail(`the fix's console: ${show(fix)}`);
// Dot: "remembers where its last match ended: lastIndex, 12": after Mayor's match, it's 12 = the end of "Hobson" in "Mayor Hobson".
if ("Mayor Hobson".length !== 12 || trap.rows[0].after !== 12) fail(`after Mayor's test lastIndex is ${trap.rows[0].after}, not 12`);
// Dot: "Gibber's test started at 12. His Hobson starts at 7. Nothing found: false, and lastIndex goes back to 0."
if (probes.length !== 1) fail(`one probe expected: ${probes.length}`);
const p = probes[0];
if (p && (p.text !== "Gibber Hobson" || p.start !== 12 || p.at !== 7 || p.found !== null || p.after !== 0))
  fail(`the probe doesn't show what Dot says: ${JSON.stringify(p)}`);
// The words on screen carry the numbers they should.
const said = short.beats.map((b: any) => b.text).join(" ");
for (const w of ["lastIndex, 12.", "started at 12.", "starts at 7.", "goes back to 0.", "stays 0.", "lastIndex = 0"]) if (!said.includes(w)) fail(`a line should say "${w}"`);
// "Set lastIndex = 0 before each test" really fixes the g version.
{
  const w = new RegExp("hobson", "gi");
  const got = ["Mayor Hobson", "Gibber Hobson", "Mayor Hobson"].map((s) => { w.lastIndex = 0; return w.test(s); });
  if (got.join() !== "true,true,true") fail(`resetting lastIndex gives ${got}`);
}
// The description's "(or y)": a sticky regex keeps lastIndex too, and a miss sets it back to 0.
{
  const y = /hobson/yi; y.lastIndex = 6;
  if (!y.test("Mayor Hobson") || y.lastIndex !== 12) fail("y doesn't keep lastIndex as g does");
  if (y.test("Gibber Hobson") || y.lastIndex !== 0) fail("a y miss doesn't reset lastIndex");
}

// Every stamp: allCaught means every test on the console so far found its Hobson.
for (const { stamp, rows } of stamps) {
  if (stamp.check !== "allCaught") { fail(`stamp ${stamp.stamp} checks ${stamp.check}`); continue; }
  const tests = rows.filter((r) => r.arg !== undefined);
  const all = tests.length > 0 && tests.every((r) => r.out === "true");
  if (all !== stamp.ok) fail(`stamp "${stamp.stamp}" says ${stamp.ok}, but the console shows ${show({ rows })}`);
}
if (stamps.length !== 2 || stamps[0].stamp.ok !== false || stamps[1].stamp.ok !== true) fail("one red stamp on the trap, one green on the fix");

// The timeline (when render.ts has written one) happens in the order checked here.
try {
  const tl = JSON.parse(readFileSync(join(import.meta.dir, "out", "timeline.json"), "utf8"));
  const got = tl.actions.filter((a: any) => ["call", "flags", "stamp", "probe"].includes(a.kind))
    .map((a: any) => a.kind === "stamp" ? `stamp ${a.text}` : a.kind === "probe" ? "probe" : a.kind === "flags" ? `flags ${a.flags}` : `call ${a.arg ?? a.prop}`);
  if (JSON.stringify(got) !== JSON.stringify(order)) fail(`the timeline's order isn't the beats' order:\n  ${got.join(" | ")}\n  ${order.join(" | ")}`);
} catch (e: any) { if (e.code !== "ENOENT") throw e; }

// The description's and the lesson's code, run: each block starts with
// `const wanted = /.../flags;`, then every line runs in order, and a line with
// a `// value` comment must print that value.
const blocks: string[][] = [];
for (const text of [short.youtube.description, ...short.lesson.map((b: any) => b.code.join("\n"))]) {
  let cur: string[] | null = null;
  for (const line of text.split("\n")) {
    if (line.startsWith("const wanted = ")) { cur = [line]; blocks.push(cur); }
    else if (cur && line.startsWith("wanted.")) cur.push(line);
    else cur = null;
  }
}
let ran = 0;
for (const block of blocks) {
  const m = /^const wanted = \/(\w+)\/([a-z]*);$/.exec(block[0]);
  if (!m) { fail(`can't read: ${block[0]}`); continue; }
  const wanted = new RegExp(m[1], m[2]);
  for (const line of block.slice(1)) {
    const c = /^(.*?);?\s*(?:\/\/ (.+))?$/.exec(line)!;
    const got = new Function("wanted", `return (${c[1]});`)(wanted);
    ran++;
    if (c[2] !== undefined && String(got) !== c[2]) fail(`${line}\n  really gives ${got}`);
  }
}
if (blocks.length < 5 || ran < 17) fail(`too little code read from the description and lesson: ${blocks.length} blocks, ${ran} lines`);
// The description's sentence about Gibber: "started at 12, but Hobson starts at 7".
if (!short.youtube.description.includes("started at 12, but Hobson starts at 7")) fail("the description's numbers moved");
// YouTube refuses < and > in a title or description; and a phone cuts a title at 70.
for (const k of ["title", "description"]) if (/[<>]/.test(short.youtube[k])) fail(`YouTube won't take < or > in the ${k}`);
if (short.youtube.title.length > 70) fail(`title is ${short.youtube.title.length} characters`);

if (problems.length) { console.error("verify.ts:\n" + problems.join("\n")); process.exit(1); }
console.log(`verify.ts: ${printed.length} console lines and the probe from JavaScript's RegExp; ${ran} lines of code from ${blocks.length} blocks run`);
