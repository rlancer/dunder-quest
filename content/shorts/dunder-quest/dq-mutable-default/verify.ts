// The truth check for dq-mutable-default, run by content/shorts/render.ts before it
// draws a frame (bun content/shorts/dunder-quest/dq-mutable-default/verify.ts, from the repo root).
// Everything the Short shows or says about Python is run through the real
// python3 here, and it fails unless Python agrees:
//
//   - every version of quest.py on screen is valid Python;
//   - each version the Short runs prints exactly the lines its console shows;
//   - Tom's "made once, when the def runs. Every call shares it": after the two
//     calls the trap's one default list holds both items, and it is the very
//     list each call hands back;
//   - "That runs on every call": the fix's default stays None, and two calls
//     hand back two different lists;
//   - "A dict or a set as a default? Same trap": both keep what the last call
//     put in them;
//   - "It's in the manual": Python's own reference (pydoc's "function" topic)
//     says a default is evaluated once and tells you to use None;
//   - the captions that spell code match the code, and the description's code
//     is the fix on screen.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const work = mkdtempSync(join(tmpdir(), "dq-mutable-default-"));
const problems: string[] = [];
const file: string = short.file;

function python(source: string, name = file) {
  writeFileSync(join(work, name), source);
  const r = spawnSync("python3", [name], { cwd: work, encoding: "utf8" });
  return { out: r.stdout, err: r.stderr, status: r.status };
}
const src = (v: string) => (short.code[v] as string[]).join("\n") + "\n";

console.log(`verify: ${spawnSync("python3", ["--version"], { encoding: "utf8" }).stdout.trim()}`);

// Every version shown compiles.
for (const v of Object.keys(short.code)) {
  writeFileSync(join(work, `${v}.py`), src(v));
  const r = spawnSync("python3", ["-m", "py_compile", `${v}.py`], { cwd: work, encoding: "utf8" });
  if (r.status !== 0) problems.push(`code "${v}" doesn't compile:\n${r.stderr}`);
}

// Each run prints exactly what the console shows, byte for byte.
for (const [v, lines] of Object.entries(short.runs) as [string, string[]][]) {
  const r = python(src(v));
  const want = lines.join("\n") + "\n";
  if (r.status !== 0 || r.out !== want) problems.push(`$ python3 ${file} (${v}) printed ${JSON.stringify(r.out)}${r.err ? ` and ${r.err}` : ""}, the Short shows ${JSON.stringify(want)}`);
  else console.log(`  ${v}: ${lines.join(" / ")}`);
}

// The default is made once and shared by every call.
{
  const r = python(src("trap") + [
    "print(pack.__defaults__)",
    "print(pack(\"x\") is pack.__defaults__[0])",
  ].join("\n") + "\n", "shared.py");
  const want = short.runs.trap.join("\n") + "\n(['shrub', 'grail'],)\nTrue\n";
  if (r.out !== want) problems.push(`"made once ... every call shares it": python3 printed ${JSON.stringify(r.out + r.err)}, expected ${JSON.stringify(want)}`);
}

// The fix makes a new list on every call, and its default stays None.
{
  const r = python(src("fixed") + [
    "print(pack.__defaults__)",
    "print(pack(\"a\") is pack(\"a\"))",
  ].join("\n") + "\n", "fresh.py");
  const want = short.runs.fixed.join("\n") + "\n(None,)\nFalse\n";
  if (r.out !== want) problems.push(`"runs on every call": python3 printed ${JSON.stringify(r.out + r.err)}, expected ${JSON.stringify(want)}`);
}

// A dict or a set as a default is the same trap.
{
  const r = python([
    "def stash(k, box={}):",
    "    box[k] = 1",
    "    return box",
    "stash(\"shrub\")",
    "print(stash(\"grail\"))",
    "def tally(k, seen=set()):",
    "    seen.add(k)",
    "    return seen",
    "tally(\"shrub\")",
    "print(sorted(tally(\"grail\")))",
  ].join("\n") + "\n", "others.py");
  const want = "{'shrub': 1, 'grail': 1}\n['grail', 'shrub']\n";
  if (r.out !== want) problems.push(`"a dict or a set ... same trap": python3 printed ${JSON.stringify(r.out + r.err)}, expected ${JSON.stringify(want)}`);
}

// "It's in the manual": the language reference that ships with Python.
{
  const r = spawnSync("python3", ["-c", "import pydoc_data.topics as t; print(' '.join(t.topics['function'].split()))"], { encoding: "utf8" });
  const manual = r.stdout;
  for (const phrase of ["evaluated once, when the function is defined", "same “pre- computed” value is used for each call", "use \"None\" as the default"]) {
    if (!manual.includes(phrase)) problems.push(`the manual (pydoc "function") doesn't say: ${phrase}`);
  }
}

// The captions that spell code match the code on screen.
const fixed: string[] = short.code.fixed;
const said = short.beats.map((b: any) => b.text).join("\n");
if (!short.code.trap[0].includes("sack=[]") || !said.includes("if sack is None: sack = []")) problems.push("captions and code disagree");
if (!(fixed[1].trim() === "if sack is None:" && fixed[2].trim() === "sack = []")) problems.push("the fix on screen isn't 'if sack is None: sack = []'");
const funcLines = fixed.slice(0, fixed.indexOf(""));
if (!short.youtube.description.includes(funcLines.join("\n"))) problems.push("the description's code isn't the fix on screen");
// ... and the description's code runs.
{
  const r = python(funcLines.join("\n") + "\nprint(pack(\"shrub\"), pack(\"grail\"))\n", "desc.py");
  if (r.out !== "['shrub'] ['grail']\n") problems.push(`the description's code printed ${JSON.stringify(r.out + r.err)}`);
}

if (problems.length) {
  console.error("verify.ts: the Short would show something untrue:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("verify: python3 agrees with everything the Short shows");
