// Runs every program the Short puts in the editor through the real Node, the
// way the console on screen runs it: `node rent.js` (a plain script, sloppy
// mode) or `node rent.mjs` (an ES module, which is always strict), and
// demands exactly what the console shows: the lines on stdout and exit 0, or,
// for a program that throws, nothing on stdout, exit 1 and the one error line
// shown, word for word (the console shows that line of Node's report, not the
// source excerpt and stack around it). Programs come from short.json, which
// page.html draws from too. Then the claims the talk, the description and the
// /shorts/ lesson make, each as a program of its own:
//   - each edit on screen turns one program into exactly the next;
//   - the module run is the very same code as the frozen script, only .mjs;
//   - `const` locks the name: a new value throws "Assignment to constant variable."
//     in sloppy and strict code alike;
//   - push works on a const array (Jazz's "Goes right in");
//   - a frozen object ignores the write in a sloppy script (still 900) and
//     throws in strict mode, with 'use strict' as with a module;
//   - Object.freeze is shallow (the description says so);
//   - the description's code, and every lesson block's comment, is what Node does.
//
//   bun content/shorts/javascript/flatmates-const-object/verify.ts   (render.ts runs it)

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
type Prog = { file: string; code: string[]; out: string[]; err?: string; strict?: boolean };
const programs: Record<string, Prog> = short.programs;

const acts = short.beats.flatMap((b: any) => b.do ?? []);
const used: string[] = acts.filter((a: any) => a.kind === "run").map((a: any) => a.program);
for (const p of Object.keys(programs)) if (!used.includes(p)) throw new Error(`the Short never runs "${p}"`);

const dir = mkdtempSync(join(tmpdir(), "const-object-"));
const version = spawnSync("node", ["--version"], { encoding: "utf8" }).stdout.trim();
const fails: string[] = [];
let n = 0;

type Run = { out: string[]; err: string[]; status: number | null };
function node(code: string[], ext = "js"): Run {
  const sub = join(dir, String(n++));
  spawnSync("mkdir", [sub]);
  const file = join(sub, `rent.${ext}`);
  writeFileSync(file, code.join("\n") + "\n");
  const r = spawnSync("node", [file], { encoding: "utf8", cwd: sub, env: { ...process.env, NODE_DISABLE_COLORS: "1" } });
  return { out: r.stdout.split("\n").filter((l) => l !== ""), err: r.stderr.split("\n"), status: r.status };
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
function expect(what: string, got: unknown, want: unknown) {
  const ok = same(got, want);
  console.log(`  ${ok ? "ok  " : "FAIL"} ${what}: ${JSON.stringify(got)}`);
  if (!ok) fails.push(`${what}: node gives ${JSON.stringify(got)}, the Short says ${JSON.stringify(want)}`);
}
function expectThrow(what: string, r: Run, want: string) {
  expect(`${what} (exit code)`, r.status, 1);
  expect(`${what} (stdout)`, r.out, []);
  expect(`${what} (error line)`, r.err.filter((l) => /^[A-Za-z]*Error: /.test(l)), [want]);
}

// Every program the console runs, twice, as the file the console names.
for (const [name, p] of Object.entries(programs)) {
  const ext = p.file.split(".").pop()!;
  if ((ext === "mjs") !== !!p.strict) fails.push(`${name}: only the .mjs program is strict`);
  for (const pass of [1, 2]) {
    const r = node(p.code, ext);
    if (p.err) expectThrow(`${name} as ${p.file} (run ${pass})`, r, p.err);
    else { expect(`${name} as ${p.file} (run ${pass})`, r.out, p.out); expect(`${name} exits 0`, r.status, 0); }
  }
}
const RO = "TypeError: Cannot assign to read only property 'rent' of object '#<Object>'";
if (!same(programs.trap.out, ["1200"])) fails.push("the trap should print 1200");
if (programs.swap.err !== "TypeError: Assignment to constant variable.") fails.push("the swap should throw Assignment to constant variable.");
if (!same(programs.fix.out, ["900"])) fails.push("the frozen script should print 900");
if (programs.module.err !== RO) fails.push("the module should throw the read-only error");
if (!same(programs.module.code, programs.fix.code)) fails.push("the module must be the frozen script's code, as .mjs");

// The edits on screen, each from the program shown before it.
let shown = used[0];
for (const a of acts.filter((a: any) => a.kind === "type")) {
  let text = programs[shown].code.join("\n");
  for (const [from, to] of a.edits) {
    if (text.split(from).length !== 2) fails.push(`edit ${from}: not once in ${shown}`);
    text = text.replace(from, to);
  }
  if (text !== programs[a.program].code.join("\n")) fails.push(`the edits don't turn ${shown} into ${a.program}`);
  shown = a.program;
}

// The claims.
expect("const locks the name, in strict code too", node(["'use strict'", "const flat = { rent: 900 }", "flat = {}"]).err.filter((l) => /Error: /.test(l)), ["TypeError: Assignment to constant variable."]);
expect("push on a const array goes right in", node(["const chores = []", "chores.push('bins')", "console.log(JSON.stringify(chores))"]).out, ['["bins"]']);
expect("'use strict' throws as the module does", node(["'use strict'", ...programs.fix.code]).err.filter((l) => /Error: /.test(l)), [RO]);
expect("freeze is shallow", node(["const flat = Object.freeze({ rent: 900, chores: [] })", "flat.chores.push('bins')", "flat.rent = 1", "console.log(flat.rent, flat.chores.length, Object.isFrozen(flat), Object.isFrozen(flat.chores))"]).out, ["900 1 true false"]);

// The description: no < or >, and its code does what it says.
const desc: string = short.youtube.description;
if (/[<>]/.test(desc + short.youtube.title)) fails.push("a < or > in the YouTube title or description");
for (const needle of ["const flat = { rent: 900 }; flat.rent = 1200; console.log(flat.rent) prints 1200", "const chores = []; chores.push('bins') works", "flat = {} throws TypeError: Assignment to constant variable.", "Object.freeze(flat)", "(flat.rent is still 900)", "throws TypeError: Cannot assign to read only property 'rent' of object '#‹Object›'", "https://dunderquest.com/flatmates/"])
  if (!desc.includes(needle)) fails.push(`the description no longer says: ${needle}`);
if (RO.replace("<", "‹").replace(">", "›") !== "TypeError: Cannot assign to read only property 'rent' of object '#‹Object›'") fails.push("the description's error isn't Node's with ‹ ›");

// The lesson on /shorts/: each block's comment is what it prints (or throws).
for (const block of short.lesson) {
  const code = block.code.filter((l: string) => !l.startsWith("//"));
  const said: string = block.code.find((l: string) => l.startsWith("//")).slice(3);
  const r = node(code);
  if (said.startsWith("TypeError")) expectThrow(`lesson "${block.label}"`, r, said);
  else expect(`lesson "${block.label}"`, r.out, [said.split(" ")[0]]);
}

rmSync(dir, { recursive: true, force: true });
if (fails.length) {
  console.error(`verify: the Short disagrees with Node ${version}:\n` + fails.join("\n"));
  process.exit(1);
}
console.log(`verify: every program does what the Short shows, and its claims hold, in Node ${version}`);
