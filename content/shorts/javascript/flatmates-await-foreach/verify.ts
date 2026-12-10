// Runs every program the Short puts in Jazz's editor through the real Node,
// as an ES module (`node chores.mjs`, so the top-level await is real), with the
// chores and doChore from short.json's `setup` in front of it, and demands
// that Node prints exactly the lines the Short's console shows, in the same
// order, at the same times (to the nearest tenth of a second). The programs,
// the lines and the times are read from short.json, which page.html draws
// from too. The times are taken by a module loaded first with --import that
// notes when each console.log happens, on stderr, so stdout is the program's
// own output untouched.
//
//   bun content/shorts/javascript/flatmates-await-foreach/verify.ts   (render.ts runs it)

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const setup: string[] = short.setup;
const programs: Record<string, { file: string; code: string[]; out: [string, number][] }> = short.programs;

// Every program the Short runs must be one of these, and every one is checked.
const used = short.beats.flatMap((b: any) => (b.do ?? []).filter((a: any) => a.kind === "run" || a.kind === "type").map((a: any) => a.program));
for (const p of used) if (!programs[p]) throw new Error(`the Short runs "${p}", which short.json doesn't define`);

const dir = mkdtempSync(join(tmpdir(), "await-foreach-"));
const clock = join(dir, "clock.mjs");
writeFileSync(clock, [
  "const t0 = performance.now();",
  "const log = console.log;",
  "console.log = (...a) => { process.stderr.write(`@${Math.round(performance.now() - t0)}\\n`); log(...a); };",
].join("\n"));

const version = spawnSync("node", ["--version"], { encoding: "utf8" }).stdout.trim();
const fails: string[] = [];

function runNode(name: string, code: string[]) {
  const file = join(dir, `${name}.mjs`);
  writeFileSync(file, [...setup, "", ...code, ""].join("\n"));
  const r = spawnSync("node", ["--import", clock, file], { encoding: "utf8", env: { ...process.env, NODE_DISABLE_COLORS: "1" } });
  if (r.status !== 0) throw new Error(`node ${name}.mjs failed: ${r.stderr}`);
  const lines = r.stdout.split("\n").filter((l) => l !== "");
  const times = r.stderr.split("\n").filter((l) => l.startsWith("@")).map((l) => Math.round(Number(l.slice(1)) / 100) * 100);
  return { lines, times };
}

for (const name of new Set(used as string[])) {
  const p = programs[name];
  // Each program twice: the times must hold both runs, not by luck.
  for (const pass of [1, 2]) {
    const { lines, times } = runNode(`${name}${pass}`, p.code);
    const want = p.out.map(([l]) => l), wantT = p.out.map(([, ms]) => ms);
    const ok = JSON.stringify(lines) === JSON.stringify(want) && JSON.stringify(times) === JSON.stringify(wantT);
    console.log(`  ${ok ? "ok  " : "FAIL"} ${name} (run ${pass}): ${lines.map((l, i) => `${l}@${times[i]}`).join(", ")}`);
    if (!ok) fails.push(`${name}: node prints ${JSON.stringify(lines.map((l, i) => [l, times[i]]))}, the Short shows ${JSON.stringify(p.out)}`);
  }
}

// What the stamps and the talk claim, on Node's answers.
const out = (n: string) => programs[n].out.map(([l]) => l);
const chores: string[] = JSON.parse(/\[.*\]/.exec(setup[0])![0]);
const claims: [string, boolean][] = [
  ["forEach: all done prints first, before a single chore", out("trap")[0] === "all done"],
  ["for...of: the chores in order, then all done", JSON.stringify(out("forof")) === JSON.stringify([...chores, "all done"])],
  ["for...of takes point six of a second", programs.forof.out.at(-1)![1] === 600],
  ["Promise.all: every chore, then all done", out("all").at(-1) === "all done" && [...out("all")].slice(0, -1).sort().join() === [...chores].sort().join()],
  ["Promise.all: all done waits for the slowest (0.3 s), not the sum", programs.all.out.at(-1)![1] === Math.max(...programs.all.out.slice(0, -1).map(([, ms]) => ms))],
];
for (const [what, ok] of claims) { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails.push(what); }

// The description writes the trap with a function expression (YouTube refuses
// the arrow's ">"): it must print the same as the trap.
const desc = runNode("description", ["chores.forEach(async function (c) { await doChore(c) })", "console.log(\"all done\")"]);
if (JSON.stringify(desc.lines) !== JSON.stringify(out("trap"))) fails.push(`the description's forEach prints ${desc.lines.join(", ")}`);
for (const needle of ["chores.forEach(async function (c) { await doChore(c) })", "for (const c of chores) { await doChore(c) }", "await Promise.all(chores.map(doChore))"])
  if (!short.youtube.description.includes(needle)) fails.push(`the description doesn't have ${needle}`);
const allInOne = runNode("oneline", ["await Promise.all(chores.map(doChore))", "console.log(\"all done\")"]);
if (JSON.stringify(allInOne.lines) !== JSON.stringify(out("all"))) fails.push(`Promise.all on one line prints ${allInOne.lines.join(", ")}`);
const forOne = runNode("forone", ["for (const c of chores) { await doChore(c) }", "console.log(\"all done\")"]);
if (JSON.stringify(forOne.lines) !== JSON.stringify(out("forof"))) fails.push(`for...of on one line prints ${forOne.lines.join(", ")}`);

rmSync(dir, { recursive: true, force: true });
if (fails.length) {
  console.error(`verify: the Short disagrees with Node ${version}:\n` + fails.join("\n"));
  process.exit(1);
}
console.log(`verify: every program prints what the Short shows, in order and on time, in Node ${version}`);
