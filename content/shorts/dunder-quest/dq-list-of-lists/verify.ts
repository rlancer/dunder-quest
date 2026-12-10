// The truth check for dq-list-of-lists, run by content/shorts/render.ts before it
// draws a frame (bun content/shorts/dunder-quest/dq-list-of-lists/verify.ts, from the repo root).
// Everything the Short shows or says about Python is run through the real
// python3 here, and it fails unless Python agrees:
//
//   - every version of map.py on screen is valid Python, and each prints
//     exactly the lines its console shows, byte for byte;
//   - the row tags on the map (short.json `rows`: A, A, A for the trap; A, B,
//     C for the fix) are what id() says: the same letter only for the very
//     same list object, so "it repeats the same row three times" and "three
//     rows, three lists" are Python's own answer;
//   - "But [0] * 3 repeats the zero too!" "It does": row[0] is row[1] is True
//     before anything is planted, and after row[0] = 1 the other two are still
//     0 (an int can't be changed in place: ints have no method that changes
//     them, and += on one makes a new object);
//   - the captions that spell code match the code on screen, and the
//     description's two snippets print what their comments say;
//   - the lesson on /shorts/ is the code on screen with the console's answers,
//     and there's no < or > in the YouTube title or description.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const work = mkdtempSync(join(tmpdir(), "dq-list-of-lists-"));
const problems: string[] = [];
const file: string = short.file;
const env = { ...process.env, PYTHONDONTWRITEBYTECODE: "1" };

function python(source: string, name = file) {
  writeFileSync(join(work, name), source);
  const r = spawnSync("python3", ["-I", name], { cwd: work, encoding: "utf8", env });
  return { out: r.stdout ?? "", err: r.stderr ?? "", status: r.status };
}
const src = (v: string) => (short.code[v] as string[]).join("\n") + "\n";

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

// The row tags: a letter per distinct list object, in order of first appearance.
for (const [v, tags] of Object.entries(short.rows) as [string, string[]][]) {
  const r = python(src(v).replace(/^print\(.*\n/gm, "") + [
    "ids = []",
    "for r in grid:",
    "    if not any(r is s for s in ids):",
    "        ids.append(r)",
    "print(' '.join('ABC'[next(i for i, s in enumerate(ids) if s is r)] for r in grid))",
    "print(len({id(r) for r in grid}))",
  ].join("\n") + "\n", `rows_${v}.py`);
  const want = `${tags.join(" ")}\n${new Set(tags).size}\n`;
  if (r.out !== want) problems.push(`row tags "${v}": python3 says ${JSON.stringify(r.out + r.err)}, the map shows ${JSON.stringify(want)}`);
}

// "[0] * 3 repeats the zero too" ... "nobody changes a 0": the same 0 three
// times, and replacing one leaves the others alone; an int has no in-place change.
{
  const r = python([
    "row = [0] * 3",
    "print(row[0] is row[1] is row[2])",
    "row[0] = 1",
    "print(row, row[1] is row[2])",
    "z = 0",
    "before = id(z)",
    "z += 1",
    "print(id(z) != before)",
    "print([m for m in dir(int) if m.startswith('__i') and m not in ('__index__', '__init__', '__init_subclass__', '__int__', '__invert__')])",
  ].join("\n") + "\n", "zeros.py");
  const want = "True\n[1, 0, 0] True\nTrue\n[]\n";
  if (r.out !== want) problems.push(`"[0] * 3 repeats the zero too ... nobody changes a 0": python3 printed ${JSON.stringify(r.out + r.err)}, expected ${JSON.stringify(want)}`);
}

// The captions that spell code match the code on screen.
const said = short.beats.map((b: any) => b.text).join("\n");
const trap: string[] = short.code.trap, fixed: string[] = short.code.fixed;
if (!trap[0].endsWith("] * 3") || !said.includes("That last * 3")) problems.push("the caption's 'last * 3' isn't the trap's outer * 3");
if (!trap[1].startsWith("grid[0][0]") || !said.includes("Plant it at grid[0][0].")) problems.push("the caption's grid[0][0] isn't the line on screen");
for (const v of ["trap", "fixed"]) if (short.code[v][3] !== "print(grid[0] is grid[1])") problems.push(`code "${v}" doesn't ask grid[0] is grid[1]`);
if (!said.includes("grid[0] is grid[1]: True.") || short.runs.trap[1] !== "True") problems.push("the caption's True isn't the trap's answer");
if (!said.includes("False. Three rows, three lists.") || short.runs.fixed[1] !== "False") problems.push("the caption's False isn't the fix's answer");
if (!said.includes("[0] * 3") || !trap[0].includes("[0] * 3") || short.code.row[0] !== "row = [0] * 3") problems.push("the caption's [0] * 3 isn't on screen");
if (!fixed[0].includes(" for _ in range(3)")) problems.push("the fix isn't a comprehension");

// The description's snippets print what their comments say.
{
  const d: string = short.youtube.description;
  const blocks = d.split("\n\n").filter((p) => p.startsWith("grid = ") && p.includes("\n"));
  if (blocks.length !== 2) problems.push(`the description should hold two snippets, it holds ${blocks.length}`);
  blocks.forEach((block, i) => {
    const lines = block.split("\n");
    const code = lines.map((l) => l.replace(/\s*#.*$/, "")).join("\n") + "\n";
    const want = lines.filter((l) => l.includes("#")).map((l) => l.replace(/^.*#\s*/, "")).join("\n") + "\n";
    const r = python(code, `desc${i}.py`);
    if (r.out !== want) problems.push(`the description's snippet ${i + 1} printed ${JSON.stringify(r.out + r.err)}, its comment says ${JSON.stringify(want)}`);
    const v = i === 0 ? "trap" : "fixed";
    if (!block.startsWith(short.code[v].slice(0, 2).join("\n"))) problems.push(`the description's snippet ${i + 1} isn't the ${v} on screen`);
  });
  if (/[<>]/.test(d + short.youtube.title)) problems.push("YouTube refuses < or > in a title or description");
  if (short.youtube.title.length > 70) problems.push("the YouTube title is over 70 characters");
}

// The lesson on /shorts/ is the code on screen, with the console's answers.
for (const [i, v] of ["trap", "fixed"].entries()) {
  const want = [...short.code[v].slice(0, 2), `print(grid)  # ${short.runs[v][0]}`, `print(grid[0] is grid[1])  # ${short.runs[v][1]}`];
  if (JSON.stringify(short.lesson[i].code) !== JSON.stringify(want)) problems.push(`the lesson's "${short.lesson[i].label}" isn't the ${v} on screen`);
}

if (problems.length) {
  console.error("verify.ts: the Short would show something untrue:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("verify: python3 agrees with everything the Short shows");
