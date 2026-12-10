// The truth check for dq-if-not-zero, run by content/shorts/render.ts before it draws a
// frame (bun content/shorts/dunder-quest/dq-if-not-zero/verify.ts, from the repo root). Everything
// the Short shows or says about Python is run through the real python3 here,
// with warnings turned into errors, and it fails unless Python agrees:
//
//   - every version of purse.py on screen is valid Python, and each prints
//     exactly the lines its console shows, byte for byte, with nothing on stderr;
//   - the panel (short.json `probes`): for every row, `gold = <value>` and then
//     the panel's expression (`bool(gold)` for the trap, `gold is None` for the
//     fix) prints exactly the answer on the row;
//   - "None, 0, "" and [] are all False": the trap's rows hold those four, all
//     False, and `not gold` is True for each (so `if not gold:` takes them all),
//     and 0.0 and {} are falsy too (the description says so);
//   - "Write is None, not == None": `gold == None` gives the same answers as
//     `gold is None` for both rows (it works; `is None` is the idiom, PEP 8);
//   - "For an empty list, if not items: is fine": it's True for [] and False
//     for a list with something in it;
//   - the captions that spell code match the code on screen and the console;
//   - the description's two snippets print what their comments say and are the
//     code on screen, the lesson on /shorts/ is the code on screen with the
//     console's answers, and there's no < or > in the YouTube title or description.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const work = mkdtempSync(join(tmpdir(), "dq-if-not-zero-"));
const problems: string[] = [];
const file: string = short.file;
const env = { ...process.env, PYTHONDONTWRITEBYTECODE: "1" };

function python(source: string, name = file) {
  writeFileSync(join(work, name), source);
  const r = spawnSync("python3", ["-I", "-W", "error", name], { cwd: work, encoding: "utf8", env });
  return { out: r.stdout ?? "", err: r.stderr ?? "", status: r.status };
}
const src = (v: string) => (short.code[v] as string[]).join("\n") + "\n";
const expect = (what: string, source: string, want: string, name: string) => {
  const r = python(source, name);
  if (r.status !== 0 || r.err || r.out !== want) problems.push(`${what}: python3 printed ${JSON.stringify(r.out + r.err)}, expected ${JSON.stringify(want)}`);
  else console.log(`  ${what}: ok`);
};

console.log(`verify: ${spawnSync("python3", ["--version"], { encoding: "utf8" }).stdout.trim()}`);

// Every version shown compiles, and each prints exactly what its console shows.
for (const v of Object.keys(short.code)) {
  const lines: string[] = short.runs[v];
  if (!lines) { problems.push(`code "${v}" has no run`); continue; }
  const r = python(src(v));
  const want = lines.join("\n") + "\n";
  if (r.status !== 0 || r.err || r.out !== want) problems.push(`$ python3 ${file} (${v}) printed ${JSON.stringify(r.out)}${r.err ? ` and ${r.err}` : ""}, the Short shows ${JSON.stringify(want)}`);
  else console.log(`  ${v}: ${lines.join(" / ")}`);
}

// The panel: each row's value, then the panel's expression, printed by Python.
for (const [v, p] of Object.entries(short.probes) as [string, any][]) {
  for (const [set, answer] of p.rows as [string, string][]) {
    if (!/^gold = /.test(set)) problems.push(`the panel's row "${set}" doesn't set gold`);
    expect(`${set}; ${p.expr}`, `${set}\nprint(${p.expr})\n`, answer + "\n", `probe_${v}.py`);
  }
}

// "None, 0, "" and [] are all False", and if not gold: takes every one of them.
{
  const values = (short.probes.trap.rows as [string, string][]).map(([s]) => s.replace(/^gold = /, ""));
  if (JSON.stringify(values) !== JSON.stringify(["None", "0", '""', "[]"])) problems.push(`the trap's panel isn't None, 0, "" and []: ${values}`);
  if (short.probes.trap.expr !== "bool(gold)") problems.push("the trap's panel isn't bool(gold)");
  for (const val of [...values, "0.0", "{}"]) expect(`not ${val}`, `gold = ${val}\nprint(not gold, bool(gold))\n`, "True False\n", "falsy.py");
  if (!short.youtube.description.includes('like 0.0, "", [] and {}')) problems.push("the description's list of falsy values changed: check it here");
}

// "Write is None, not == None": == None gives the same answers here; is None is the idiom.
for (const [set, answer] of short.probes.fixed.rows as [string, string][])
  expect(`${set}; ${short.aside.equals}`, `${set}\nprint(${short.aside.equals})\n`, answer + "\n", "equals.py");

// "For an empty list, if not items: is fine."
expect(`${short.aside.empty} on [] and ["rope"]`, [
  "for items in ([], [\"rope\"]):",
  `    ${short.aside.empty}`,
  "        print(\"empty\")",
  "    else:",
  "        print(len(items))",
].join("\n") + "\n", "empty\n1\n", "empty.py");

// The captions that spell code match the code on screen and the console.
const said: string = short.beats.map((b: any) => b.text).join("\n");
const trap: string[] = short.code.trap, fixed: string[] = short.code.fixed;
const has = (code: string[], s: string) => code.some((l) => l.trim() === s);
if (!said.includes("if not gold: means no purse") || !has(trap, "if not gold:")) problems.push("the caption's if not gold: isn't the trap's line");
if (!said.includes("if not gold: catches None. But 0 is falsy")) problems.push("Tom's caption doesn't name if not gold: and 0");
if (!said.includes("Ask exactly. if gold is None:") || !has(fixed, "if gold is None:")) problems.push("the caption's if gold is None: isn't the fix's line");
if (!said.includes("Then count my 0 gold.") || !has(trap, "print(count(0))")) problems.push("the squire counts 0 gold, the code doesn't");
if (!said.includes("No purse given?") || short.runs.trap[1] !== "no purse given") problems.push("the squire says 0 gold gave no purse given, the console doesn't");
if (!said.includes("0 gold, counted.") || short.runs.fixed[1] !== "0 gold") problems.push("Tom says 0 gold is counted, the console disagrees");
{
  const zero = (short.probes.fixed.rows as [string, string][]).find(([s]) => s === "gold = 0");
  if (!said.includes("gold is None? False.") || short.probes.fixed.expr !== "gold is None" || zero?.[1] !== "False") problems.push("the caption's gold is None? False. isn't the panel's answer for 0");
}
if (!said.includes('None, 0, "" and [] are all False.')) problems.push("the caption's falsy list changed: check it here");
if (!said.includes("Write is None, not == None.") || short.aside.equals !== "gold == None") problems.push("the caption's == None isn't the one checked");
if (!said.includes(`if not items: is fine`) || short.aside.empty !== "if not items:") problems.push("the caption's if not items: isn't the one checked");
if (trap.length !== fixed.length || trap.some((l, i) => i !== 1 && l !== fixed[i])) problems.push("the fix changes more than the if line");

// The description's snippets print what their comments say, and are the code on screen.
{
  const d: string = short.youtube.description;
  const blocks = d.split("\n\n").filter((p) => p.startsWith("def count") && p.includes("\n"));
  if (blocks.length !== 2) problems.push(`the description should hold two snippets, it holds ${blocks.length}`);
  blocks.forEach((block, i) => {
    const lines = block.split("\n");
    const code = lines.map((l) => l.replace(/\s*#.*$/, "")).join("\n") + "\n";
    const want = lines.filter((l) => l.includes("#")).map((l) => l.replace(/^.*#\s*/, "")).join("\n") + "\n";
    const r = python(code, `desc${i}.py`);
    if (r.out !== want || r.err) problems.push(`the description's snippet ${i + 1} printed ${JSON.stringify(r.out + r.err)}, its comment says ${JSON.stringify(want)}`);
    const v = i === 0 ? "trap" : "fixed";
    if (code !== src(v)) problems.push(`the description's snippet ${i + 1} isn't the ${v} on screen`);
  });
  if (/[<>]/.test(d + short.youtube.title)) problems.push("YouTube refuses < or > in a title or description");
  if (short.youtube.title.length > 70) problems.push("the YouTube title is over 70 characters");
}

// The lesson on /shorts/ is the code on screen, with the console's answers.
for (const [i, v] of ["trap", "fixed"].entries()) {
  const c: string[] = short.code[v];
  const want = [...c.slice(0, 4), `${c[4]}  # ${short.runs[v][0]}`, `${c[5]}  # ${short.runs[v][1]}`];
  if (JSON.stringify(short.lesson[i].code) !== JSON.stringify(want)) problems.push(`the lesson's "${short.lesson[i].label}" isn't the ${v} on screen`);
}

if (problems.length) {
  console.error("verify.ts: the Short would show something untrue:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("verify: python3 agrees with everything the Short shows");
