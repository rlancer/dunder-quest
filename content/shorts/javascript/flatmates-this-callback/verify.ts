// Runs every program the Short puts in Jazz's editor through the real Node
// (`node rota.js`, a plain script, as the console on screen shows it) and
// demands exactly what the Short's console shows: for the trap, nothing on
// stdout, exit code 1, and the TypeError line it shows word for word on
// stderr (the console shows that one line of Node's report, not the source
// excerpt and stack around it); for the fix, exactly the lines it prints.
// The programs come from short.json, which page.html draws from too. Then it
// checks the claims the talk and the description make, each as a program of
// its own:
//   - the fix is the trap with `function (j)` swapped for `(j) =>`, nothing else;
//   - a plain function gets its own this, and forEach calls it with none
//     (this is undefined in a strict callback forEach calls without a thisArg);
//   - code in a class is strict (the same callback outside a class, in a
//     sloppy script, sees the global object and prints "undefined bins");
//   - an arrow keeps the this of where it was written;
//   - the description's one-line class throws the same error, its arrow
//     (with → read as =>) and its .bind(this) both print Jazz bins, Jazz hob
//     (Clive's "Same rota": the bound function prints what the arrow does);
// and that every block of the /shorts/ lesson prints what its comment says.
//
//   bun content/shorts/javascript/flatmates-this-callback/verify.ts   (render.ts runs it)

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const programs: Record<string, { file: string; code: string[]; out: string[]; err?: string }> = short.programs;

const used: string[] = short.beats.flatMap((b: any) => (b.do ?? []).filter((a: any) => a.kind === "run" || a.kind === "type").map((a: any) => a.program));
for (const p of used) if (!programs[p]) throw new Error(`the Short runs "${p}", which short.json doesn't define`);
for (const p of ["trap", "fix"]) if (!used.includes(p)) throw new Error(`the Short never shows "${p}"`);

const dir = mkdtempSync(join(tmpdir(), "this-callback-"));
const version = spawnSync("node", ["--version"], { encoding: "utf8" }).stdout.trim();
const fails: string[] = [];
let n = 0;

type Run = { out: string[]; err: string[]; status: number | null };
function node(name: string, code: string[]): Run {
  const file = join(dir, `${name}-${n++}.js`);
  writeFileSync(file, code.join("\n") + "\n");
  const r = spawnSync("node", [file], { encoding: "utf8", env: { ...process.env, NODE_DISABLE_COLORS: "1" } });
  return { out: r.stdout.split("\n").filter((l) => l !== ""), err: r.stderr.split("\n"), status: r.status };
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
function expect(what: string, got: unknown, want: unknown) {
  const ok = same(got, want);
  console.log(`  ${ok ? "ok  " : "FAIL"} ${what}: ${JSON.stringify(got)}`);
  if (!ok) fails.push(`${what}: node gives ${JSON.stringify(got)}, the Short says ${JSON.stringify(want)}`);
}
// A program that must throw: nothing on stdout, exit 1, and its one error line on stderr.
function expectThrow(what: string, r: Run, want: string) {
  const errLines = r.err.filter((l) => /^[A-Za-z]*Error: /.test(l));
  expect(`${what} (exit code)`, r.status, 1);
  expect(`${what} (stdout)`, r.out, []);
  expect(`${what} (error line)`, errLines, [want]);
}

// Every program the console runs, twice.
for (const [name, p] of Object.entries(programs)) {
  for (const pass of [1, 2]) {
    const r = node(name, p.code);
    if (p.err) expectThrow(`${name} (run ${pass})`, r, p.err);
    else { expect(`${name} (run ${pass})`, r.out, p.out); expect(`${name} exits 0`, r.status, 0); }
  }
}
if (!programs.trap.err || programs.trap.out.length) fails.push("the trap must throw and print nothing");
if (programs.trap.err !== "TypeError: Cannot read properties of undefined (reading 'name')") fails.push("the trap's error isn't the one the Short is about");
if (!same(programs.fix.out, ["Jazz bins", "Jazz hob"])) fails.push("the fix should print Jazz bins, Jazz hob");

// The fix differs from the trap only where the talk says it does.
const trap = programs.trap.code.join("\n");
if (programs.fix.code.join("\n") !== trap.replace("function (j)", "(j) =>")) fails.push("fix isn't the trap with an arrow for the function");
const edits = short.beats.flatMap((b: any) => (b.do ?? []).filter((a: any) => a.kind === "type"));
if (!same(edits.map((a: any) => a.edit), [["function (j)", "(j) =>"]])) fails.push("the one edit on screen should be function (j) to (j) =>");

// The claims.
expect("forEach calls the callback with no this (strict)", node("nothis", [
  "'use strict'",
  "const seen = []",
  ";[1].forEach(function () { seen.push(this) })",
  "console.log(seen[0])",
]).out, ["undefined"]);
expect("a plain function gets its own this, set by the caller", node("own", [
  "class Rota { name = 'Jazz'; who() { return (function () { return this })() } }",
  "console.log(new Rota().who())",
  "const o = { name: 'Clive', f: function () { return this.name } }",
  "console.log(o.f())",
]).out, ["undefined", "Clive"]);
expect("code in a class is strict, the same function outside isn't", node("strict", [
  "class Rota { read() { return (function () { return this === undefined })() } }",
  "console.log(new Rota().read())",
  "function read(jobs) { jobs.forEach(function (j) { console.log(this === globalThis, this.name, j) }) }",
  "read(['bins'])",
]).out, ["true", "true undefined bins"]);
expect("an arrow keeps the this of where it was written", node("arrow", [
  "class Rota { name = 'Jazz'; read() { const outer = this; return [1].map(() => this === outer)[0] } }",
  "console.log(new Rota().read())",
]).out, ["true"]);

// The description: no < or >, its one-line trap throws the same, its fixes print the same.
const desc: string = short.youtube.description;
if (/[<>]/.test(desc + short.youtube.title)) fails.push("a < or > in the YouTube title or description");
const one = "class Rota { name = 'Jazz'; read(jobs) { jobs.forEach(function (j) { console.log(this.name, j) }) } } new Rota().read(['bins', 'hob'])";
const arrow = "jobs.forEach((j) → { console.log(this.name, j) })";
const bound = "jobs.forEach(function (j) { console.log(this.name, j) }.bind(this))";
for (const needle of [one, arrow, bound, "throws " + programs.trap.err + ".", "Both print Jazz bins, Jazz hob", "you'd get undefined bins rather than an error", "https://dunderquest.com/flatmates/"])
  if (!desc.includes(needle)) fails.push(`the description no longer says: ${needle}`);
expectThrow("the description's trap", node("desc", [one]), programs.trap.err!);
const body = "jobs.forEach(function (j) { console.log(this.name, j) })";
expect("the description's arrow (→ read as =>)", node("desc-arrow", [one.replace(body, arrow.replace("→", "=>"))]).out, programs.fix.out);
expect("the description's .bind(this)", node("desc-bind", [one.replace(body, bound)]).out, programs.fix.out);
expect("the description's sloppy-mode aside", node("desc-sloppy", ["function read(jobs) { jobs.forEach(function (j) { console.log(this.name, j) }) }", "read(['bins'])"]).out, ["undefined bins"]);

// The lesson on /shorts/: each block's code, and its comment is what it prints (or throws).
for (const block of short.lesson) {
  const code = block.code.filter((l: string) => !l.startsWith("//"));
  const said: string = block.code.find((l: string) => l.startsWith("//")).slice(3);
  const r = node("lesson", code);
  if (said.startsWith("TypeError")) expectThrow(`lesson "${block.label}"`, r, said);
  else expect(`lesson "${block.label}"`, r.out, said.split(", "));
}

rmSync(dir, { recursive: true, force: true });
if (fails.length) {
  console.error(`verify: the Short disagrees with Node ${version}:\n` + fails.join("\n"));
  process.exit(1);
}
console.log(`verify: every program does what the Short shows, and its claims hold, in Node ${version}`);
