// The truth check for dq-list-copy, run by content/shorts/render.ts before it draws a
// frame (bun content/shorts/dunder-quest/dq-list-copy/verify.ts, from the repo root). Everything the
// Short shows or says about Python is run through the real python3 here, and
// it fails unless Python agrees:
//
//   - every version of pack.py on screen is valid Python, and each prints
//     exactly the lines its console shows, byte for byte;
//   - the names-and-lists panel (short.json `models`) is what Python's own
//     objects say after the code runs: which names are the very same list
//     (by `is`), and what each list holds, so "one list, two names" for the
//     trap and "two lists" for the fix are Python's answer;
//   - "pack[:] and list(pack) copy too": each of the three spellings in
//     `aside.copies` gives a new list (not `is` pack, but == pack), and
//     appending to it leaves pack alone;
//   - "One level deep: for lists in lists, copy.deepcopy": with a list inside
//     the pack, each of those copies still shares the inner list (a change to
//     it shows through the original), and copy.deepcopy doesn't;
//   - the captions that spell code match the code on screen and the console;
//   - the description's two snippets print what their comments say, the lesson
//     on /shorts/ is the code on screen with the console's answers, and there's
//     no < or > in the YouTube title or description.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const work = mkdtempSync(join(tmpdir(), "dq-list-copy-"));
const problems: string[] = [];
const file: string = short.file;
const env = { ...process.env, PYTHONDONTWRITEBYTECODE: "1" };

function python(source: string, name = file) {
  writeFileSync(join(work, name), source);
  const r = spawnSync("python3", ["-I", name], { cwd: work, encoding: "utf8", env });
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
  writeFileSync(join(work, `${v}.py`), src(v));
  const c = spawnSync("python3", ["-m", "py_compile", `${v}.py`], { cwd: work, encoding: "utf8", env });
  if (c.status !== 0) problems.push(`code "${v}" doesn't compile:\n${c.stderr}`);
  const lines: string[] = short.runs[v];
  if (!lines) { problems.push(`code "${v}" has no run`); continue; }
  const r = python(src(v));
  const want = lines.join("\n") + "\n";
  if (r.status !== 0 || r.err || r.out !== want) problems.push(`$ python3 ${file} (${v}) printed ${JSON.stringify(r.out)}${r.err ? ` and ${r.err}` : ""}, the Short shows ${JSON.stringify(want)}`);
  else console.log(`  ${v}: ${lines.join(" / ")}`);
}

// The panel: names to lists, by identity, in order of first appearance, and each list's contents.
for (const [v, m] of Object.entries(short.models) as [string, any][]) {
  const names = Object.keys(m.names);
  const r = python(src(v).replace(/^print\(.*\n/gm, "") + [
    "import json",
    `names = ${JSON.stringify(names)}`,
    "objs = []",
    "where = {}",
    "for n in names:",
    "    o = globals()[n]",
    "    k = next((i for i, p in enumerate(objs) if p is o), None)",
    "    if k is None:",
    "        objs.append(o)",
    "        k = len(objs) - 1",
    "    where[n] = k",
    "print(json.dumps({'names': where, 'lists': objs}, separators=(',', ':')))",
  ].join("\n") + "\n", `model_${v}.py`);
  const want = JSON.stringify({ names: m.names, lists: m.lists }) + "\n";
  if (r.out !== want) problems.push(`the panel for "${v}": python3 says ${JSON.stringify(r.out + r.err)}, the Short shows ${JSON.stringify(want)}`);
  else console.log(`  panel ${v}: ${m.lists.length} list(s)`);
}

// "pack[:] and list(pack) copy too": each is a new, equal list, and changing it leaves pack alone.
for (const expr of short.aside.copies as string[]) {
  expect(`${expr} is a new list`, [
    'pack = ["rope", "torch"]',
    `spare = ${expr}`,
    "print(spare is pack, spare == pack)",
    'spare.append("grail")',
    "print(pack)",
  ].join("\n") + "\n", "False True\n['rope', 'torch']\n", "aside.py");
}

// "One level deep ... for lists in lists, copy.deepcopy."
for (const expr of short.aside.copies as string[]) {
  expect(`${expr} shares a list inside`, [
    'pack = [["rope"], "torch"]',
    `spare = ${expr}`,
    'spare[0].append("grail")',
    "print(pack, spare[0] is pack[0])",
  ].join("\n") + "\n", "[['rope', 'grail'], 'torch'] True\n", "shallow.py");
}
expect(`${short.aside.deep} copies the list inside too`, [
  "import copy",
  'pack = [["rope"], "torch"]',
  `spare = ${short.aside.deep}(pack)`,
  'spare[0].append("grail")',
  "print(pack, spare[0] is pack[0])",
].join("\n") + "\n", "[['rope'], 'torch'] False\n", "deep.py");

// The captions that spell code match the code on screen and the console.
const said: string = short.beats.map((b: any) => b.text).join("\n");
const trap: string[] = short.code.trap, fixed: string[] = short.code.fixed;
const line = (code: string[], s: string) => code.some((l) => l.includes(s));
if (!said.includes("spare = pack.") || !trap.includes("spare = pack")) problems.push("the caption's spare = pack isn't the trap's line");
if (!said.includes("spare = pack copies nothing")) problems.push("Tom's caption doesn't name spare = pack");
if (!said.includes("pack.copy() makes a new list") || !fixed.includes("spare = pack.copy()")) problems.push("the caption's pack.copy() isn't the fix's line");
if (!said.includes("spare is pack? True.") || short.runs.trap[1] !== "True" || !line(trap, "print(spare is pack)")) problems.push("the caption's True isn't the trap's answer");
if (!said.includes("spare is pack? False.") || short.runs.fixed[1] !== "False" || !line(fixed, "print(spare is pack)")) problems.push("the caption's False isn't the fix's answer");
if (!said.includes("The grail goes in spare.") || !line(trap, 'spare.append("grail")')) problems.push("the grail doesn't go in spare on screen");
if (!short.runs.trap[0].includes("'grail'")) problems.push("the squire says the grail's in his pack, the console doesn't");
if (!said.includes("No grail.") || short.runs.fixed[0].includes("grail")) problems.push("Tom says no grail, the console disagrees");
for (const e of [...short.aside.copies.slice(1), short.aside.deep]) if (!said.includes(e)) problems.push(`the caption doesn't say ${e}`);
if (trap.length !== fixed.length || trap.some((l, i) => i !== 1 && l !== fixed[i])) problems.push("the fix changes more than the spare line");

// The description's snippets print what their comments say, and are the code on screen.
{
  const d: string = short.youtube.description;
  const blocks = d.split("\n\n").filter((p) => p.startsWith("pack = ") && p.includes("\n"));
  if (blocks.length !== 2) problems.push(`the description should hold two snippets, it holds ${blocks.length}`);
  blocks.forEach((block, i) => {
    const lines = block.split("\n");
    const code = lines.map((l) => l.replace(/\s*#.*$/, "")).join("\n") + "\n";
    const want = lines.filter((l) => l.includes("#")).map((l) => l.replace(/^.*#\s*/, "")).join("\n") + "\n";
    const r = python(code, `desc${i}.py`);
    if (r.out !== want) problems.push(`the description's snippet ${i + 1} printed ${JSON.stringify(r.out + r.err)}, its comment says ${JSON.stringify(want)}`);
    const v = i === 0 ? "trap" : "fixed";
    if (code !== src(v)) problems.push(`the description's snippet ${i + 1} isn't the ${v} on screen`);
  });
  if (/[<>]/.test(d + short.youtube.title)) problems.push("YouTube refuses < or > in a title or description");
  if (short.youtube.title.length > 70) problems.push("the YouTube title is over 70 characters");
}

// The lesson on /shorts/ is the code on screen, with the console's answers.
for (const [i, v] of ["trap", "fixed"].entries()) {
  const c: string[] = short.code[v];
  const want = [...c.slice(0, 3), `${c[3]}  # ${short.runs[v][0]}`, `${c[4]}  # ${short.runs[v][1]}`];
  if (JSON.stringify(short.lesson[i].code) !== JSON.stringify(want)) problems.push(`the lesson's "${short.lesson[i].label}" isn't the ${v} on screen`);
}

if (problems.length) {
  console.error("verify.ts: the Short would show something untrue:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("verify: python3 agrees with everything the Short shows");
