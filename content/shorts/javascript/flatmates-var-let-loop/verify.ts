// Runs every program the Short puts in Jazz's editor through the real Node
// (`node mugs.js`, a plain script, as the console on screen shows it) and
// demands that it prints exactly the lines the Short's console shows, in the
// same order. The programs and their lines are read from short.json, which
// page.html draws from too. Then it checks the claims the talk makes that the
// console doesn't show on its own, each as a program of its own:
//   - the callbacks only run once the loop's finished (a line logged after
//     the loop prints before any of them);
//   - by then the one var i is 3 (it's still there after the loop, and 3);
//   - it isn't the timer: the delay of 0 is the same program with 0;
//   - let gives each time round a fresh i (the callbacks see 0, 1, 2 while
//     the loop's i would have ended on 3);
// and that the description's spelling (function () {...}, with ‹ for the
// less-than sign) and the /shorts/ lesson print the same as the Short.
//
//   bun content/shorts/javascript/flatmates-var-let-loop/verify.ts   (render.ts runs it)

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const programs: Record<string, { file: string; code: string[]; out: string[] }> = short.programs;

const used: string[] = short.beats.flatMap((b: any) => (b.do ?? []).filter((a: any) => a.kind === "run" || a.kind === "type").map((a: any) => a.program));
for (const p of used) if (!programs[p]) throw new Error(`the Short runs "${p}", which short.json doesn't define`);
for (const p of ["trap", "zero", "fix"]) if (!used.includes(p)) throw new Error(`the Short never shows "${p}"`);

const dir = mkdtempSync(join(tmpdir(), "var-let-loop-"));
const version = spawnSync("node", ["--version"], { encoding: "utf8" }).stdout.trim();
const fails: string[] = [];
let n = 0;

function node(name: string, code: string[]): string[] {
  const file = join(dir, `${name}-${n++}.js`);
  writeFileSync(file, code.join("\n") + "\n");
  const r = spawnSync("node", [file], { encoding: "utf8", env: { ...process.env, NODE_DISABLE_COLORS: "1" } });
  if (r.status !== 0) throw new Error(`node ${name} failed: ${r.stderr}`);
  return r.stdout.split("\n").filter((l) => l !== "");
}
const same = (a: string[], b: string[]) => JSON.stringify(a) === JSON.stringify(b);
function expect(what: string, got: string[], want: string[]) {
  const ok = same(got, want);
  console.log(`  ${ok ? "ok  " : "FAIL"} ${what}: ${got.join(", ")}`);
  if (!ok) fails.push(`${what}: node prints ${JSON.stringify(got)}, the Short says ${JSON.stringify(want)}`);
}

// Every program the console runs, twice (the order must hold, not by luck).
for (const name of Object.keys(programs)) {
  for (const pass of [1, 2]) expect(`${name} (run ${pass})`, node(name, programs[name].code), programs[name].out);
}

// The programs differ only where the talk says they do.
const trap = programs.trap.code.join("\n");
if (programs.zero.code.join("\n") !== trap.replace("}, 100)", "}, 0)")) fails.push("zero isn't the trap with a delay of 0");
if (programs.fix.code.join("\n") !== trap.replace("for (var i", "for (let i")) fails.push("fix isn't the trap with let for var");

// The claims.
expect("the callbacks run once the loop has finished", node("after", [...programs.trap.code, 'console.log("loop done")']), ["loop done", "3", "3", "3"]);
expect("by then the one var i is 3", node("var-after", [...programs.trap.code, "console.log(i)"]), ["3", "3", "3", "3"]);
expect("one var i, shared: every callback reads the same i", node("shared", [
  "var fs = []",
  "for (var i = 0; i < 3; i++) fs.push(() => i)",
  "console.log(fs[0]() === fs[2]())",
  "i = 42",
  "console.log(fs[0]())",
]), ["true", "42"]);
expect("let: a fresh i each time round", node("fresh", [
  "const fs = []",
  "for (let i = 0; i < 3; i++) fs.push(() => i)",
  "console.log(fs.map((f) => f()).join(' '))",
  "console.log(typeof i)",
]), ["0 1 2", "undefined"]);

// The description's code, with ‹ read as <.
const desc: string = short.youtube.description;
if (/[<>]/.test(desc + short.youtube.title)) fails.push("a < or > in the YouTube title or description");
const varLine = /for \(var i = 0; i ‹ 3; i\+\+\) \{ setTimeout\(function \(\) \{ console\.log\(i\) \}, 100\) \}/.exec(desc);
if (!varLine) fails.push("the description doesn't have the trap as a function");
else expect("the description's trap", node("desc", [varLine[0].replace("‹", "<")]), programs.trap.out);
if (!desc.includes("for (let i = 0; i ‹ 3; i++)")) fails.push("the description doesn't have the let loop");
else expect("the description's fix", node("desc-let", [varLine![0].replace("‹", "<").replace("var", "let")]), programs.fix.out);
for (const [needle, ok] of [["prints 3, 3, 3", same(programs.trap.out, ["3", "3", "3"])], ["prints 0, 1, 2", same(programs.fix.out, ["0", "1", "2"])], ["a delay of 0 it still prints 3, 3, 3", same(programs.zero.out, ["3", "3", "3"])]] as [string, boolean][])
  if (!desc.includes(needle) || !ok) fails.push(`the description says "${needle}"`);

// The lesson on /shorts/: each block is one of the programs, and its comment is what it prints.
for (const block of short.lesson) {
  const code = block.code.filter((l: string) => !l.startsWith("//"));
  const said = block.code.find((l: string) => l.startsWith("//")).slice(3).split(", ");
  expect(`lesson "${block.label}"`, node("lesson", code), said);
}

rmSync(dir, { recursive: true, force: true });
if (fails.length) {
  console.error(`verify: the Short disagrees with Node ${version}:\n` + fails.join("\n"));
  process.exit(1);
}
console.log(`verify: every program prints what the Short shows, and its claims hold, in Node ${version}`);
