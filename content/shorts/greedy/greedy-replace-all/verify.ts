// Holds the Short to real JavaScript, in two engines: every call the console
// shows (`poster.replace("-", " ")` and the rest) is run on the poster's
// string by bun (JavaScriptCore) and by node (V8), and what each printed is
// demanded byte for byte from short.json's "printed" list, which is what the
// page shows (a string as JSON, an exception as its constructor's name). The
// page runs the same calls on Chromium's V8 on every frame and throws if it
// disagrees, so three engines are held to the one list.
//
//   bun content/shorts/greedy/greedy-replace-all/verify.ts           # check (render.ts runs this)
//   bun content/shorts/greedy/greedy-replace-all/verify.ts --write   # write "printed" from bun, then check
//
// It also checks what the lines claim: replace with a string and with /-/
// change only the first dash; replaceAll(/-/, " ") throws a TypeError (the
// page shows only "TypeError", since its message differs between engines; the
// description quotes each engine's own message, checked here word for word);
// /-/g and replaceAll with a string change every dash; each stamp is what the
// console really shows; the timeline happens in the beats' order; and every
// line of code in the YouTube description and the lesson prints what its
// comment says, in both engines.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const FILE = join(import.meta.dir, "short.json");
const short = JSON.parse(readFileSync(FILE, "utf8"));
const problems: string[] = [];
const fail = (s: string) => problems.push(s);

// One call, shown the way the console shows it, and the error's message too.
const RUN = `(poster, expr) => { try { return { out: JSON.stringify(new Function("poster", "return poster." + expr)(poster)) }; }
  catch (e) { return { out: e.constructor.name, message: e.message }; } }`;
const runHere = eval(RUN) as (p: string, e: string) => { out: string; message?: string };
function runNode(poster: string, exprs: string[]) {
  const src = `const run = ${RUN}; const [p, xs] = JSON.parse(process.argv[1]); console.log(JSON.stringify(xs.map((x) => run(p, x))));`;
  const r = spawnSync("node", ["-e", src, JSON.stringify([poster, exprs])], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`node failed: ${r.stderr}`);
  return JSON.parse(r.stdout) as { out: string; message?: string }[];
}

// Play the console, action by action.
type Row = { expr: string; out: string };
const poster: string = short.poster;
let rows: Row[] = [];
const sessions: Row[][] = [rows];
const calls: string[] = [];
const stamps: { stamp: any; rows: Row[] }[] = [];
const order: string[] = [];
for (const beat of short.beats) {
  for (const a of beat.do ?? []) {
    if (a.kind === "call") {
      const r = runHere(poster, a.expr);
      rows.push({ expr: a.expr, out: r.out }); calls.push(a.expr); order.push(`call ${a.expr}`);
    } else if (a.kind === "clear") {
      rows = []; sessions.push(rows); order.push("clear");
    } else if (a.stamp) {
      stamps.push({ stamp: a, rows: [...rows] }); order.push(`stamp ${a.stamp}`);
    }
  }
}
const printed = sessions.flat().map((r) => r.out);
if (process.argv.includes("--write")) {
  short.printed = printed;
  writeFileSync(FILE, JSON.stringify(short, null, 2) + "\n");
  console.log("wrote printed");
}
if (JSON.stringify(short.printed) !== JSON.stringify(printed))
  fail(`short.json's "printed" isn't what bun says: run with --write.\n  has  ${JSON.stringify(short.printed)}\n  real ${JSON.stringify(printed)}`);
const fromNode = runNode(poster, calls).map((r) => r.out);
if (JSON.stringify(fromNode) !== JSON.stringify(printed))
  fail(`node prints ${JSON.stringify(fromNode)}, bun ${JSON.stringify(printed)}`);

// What the lines claim.
const show = (rs: Row[]) => rs.map((r) => `${r.expr}=${r.out}`).join(" | ");
const [trap, fix] = sessions;
if (poster !== "wanted-dead-or-alive") fail(`the poster is ${poster}`);
if (show(trap) !== `replace("-", " ")="wanted dead-or-alive" | replace(/-/, " ")="wanted dead-or-alive" | replaceAll(/-/, " ")=TypeError`)
  fail(`the trap's console: ${show(trap)}`);
if (!fix || show(fix) !== `replace(/-/g, " ")="wanted dead or alive" | replaceAll("-", " ")="wanted dead or alive"`)
  fail(`the fix's console: ${fix && show(fix)}`);
// "Only the first one went": exactly one dash replaced, and it was the first.
{
  const once = poster.replace("-", " ");
  if (once !== " ".concat(poster.slice(poster.indexOf("-") + 1)).replace(/^/, poster.slice(0, poster.indexOf("-"))))
    fail("replace didn't change the first dash only");
  if ((once.match(/-/g) ?? []).length !== (poster.match(/-/g) ?? []).length - 1) fail("replace changed more than one dash");
}
// "Wanted dead or alive": what the Kid reads out is the fixed poster.
if (poster.replace(/-/g, " ") !== "wanted dead or alive") fail("the fixed poster isn't 'wanted dead or alive'");
// The TypeError, and each engine's own message, as the description quotes them.
const msgBun = runHere(poster, `replaceAll(/-/, " ")`);
const msgNode = runNode(poster, [`replaceAll(/-/, " ")`])[0];
if (msgBun.out !== "TypeError" || msgNode.out !== "TypeError") fail(`replaceAll(/-/) throws ${msgBun.out} in bun and ${msgNode.out} in node`);
const desc: string = short.youtube.description;
if (!desc.includes(`Node and Chrome (V8) say "${msgNode.message}"`)) fail(`the description should quote node's message: ${msgNode.message}`);
if (!desc.includes(`Bun (JavaScriptCore) says "${msgBun.message}"`)) fail(`the description should quote bun's message: ${msgBun.message}`);
// The words on screen.
const said = short.beats.map((b: any) => b.text).join(" ");
for (const w of ["Only the first one went", "A TypeError.", "without the g", "add the g", "g for global", "replaceAll with a plain string", "Wanted dead or alive."])
  if (!said.includes(w)) fail(`a line should say "${w}"`);

// Stamps: allClean means every call on the console now gave a string with no dash left.
for (const { stamp, rows } of stamps) {
  if (stamp.check !== "allClean") { fail(`stamp ${stamp.stamp} checks ${stamp.check}`); continue; }
  const all = rows.length > 0 && rows.every((r) => r.out.startsWith('"') && !r.out.includes("-"));
  if (all !== stamp.ok) fail(`stamp "${stamp.stamp}" says ${stamp.ok}, but the console shows ${show(rows)}`);
}
if (stamps.length !== 2 || stamps[0].stamp.ok !== false || stamps[1].stamp.ok !== true) fail("one red stamp on the trap, one green on the fix");

// The timeline (when render.ts has written one) happens in the order checked here.
try {
  const tl = JSON.parse(readFileSync(join(import.meta.dir, "out", "timeline.json"), "utf8"));
  const got = tl.actions.filter((a: any) => ["call", "clear", "stamp"].includes(a.kind))
    .map((a: any) => a.kind === "stamp" ? `stamp ${a.text}` : a.kind === "clear" ? "clear" : `call ${a.expr}`);
  if (JSON.stringify(got) !== JSON.stringify(order)) fail(`the timeline's order isn't the beats' order:\n  ${got.join(" | ")}\n  ${order.join(" | ")}`);
} catch (e: any) { if (e.code !== "ENOENT") throw e; }

// The description's and the lesson's code: each block starts with
// `const poster = "...";`, and every `poster.` line after it must print what
// its comment says, in bun and in node.
const blocks: { poster: string; lines: [string, string][] }[] = [];
for (const text of [desc, ...short.lesson.map((b: any) => b.code.join("\n"))]) {
  let cur: { poster: string; lines: [string, string][] } | null = null;
  for (const line of text.split("\n")) {
    const p = /^const poster = (".*");$/.exec(line);
    if (p) { cur = { poster: JSON.parse(p[1]), lines: [] }; blocks.push(cur); continue; }
    const m = /^poster\.(.*?)\s*\/\/ (.+)$/.exec(line);
    if (cur && m) cur.lines.push([m[1], m[2]]);
    else cur = null;
  }
}
let ran = 0;
for (const b of blocks) {
  const node = runNode(b.poster, b.lines.map(([x]) => x));
  b.lines.forEach(([x, want], i) => {
    ran++;
    const here = runHere(b.poster, x).out;
    if (here !== want) fail(`poster.${x} gives ${here} in bun, the comment says ${want}`);
    if (node[i].out !== want) fail(`poster.${x} gives ${node[i].out} in node, the comment says ${want}`);
  });
}
if (blocks.length !== 4 || ran !== 10) fail(`too little code read from the description and lesson: ${blocks.length} blocks, ${ran} lines`);
// Every call the console shows is in the description too.
for (const c of calls) if (!desc.includes(`poster.${c}`)) fail(`the description lacks poster.${c}`);
// YouTube refuses < and > in a title or description; and a phone cuts a title at 70.
for (const k of ["title", "description"]) if (/[<>]/.test(short.youtube[k])) fail(`YouTube won't take < or > in the ${k}`);
if (short.youtube.title.length > 70) fail(`title is ${short.youtube.title.length} characters`);

if (problems.length) { console.error("verify.ts:\n" + problems.join("\n")); process.exit(1); }
console.log(`verify.ts: ${printed.length} console lines agree in bun and node; ${ran} lines of code from ${blocks.length} blocks run in both`);
