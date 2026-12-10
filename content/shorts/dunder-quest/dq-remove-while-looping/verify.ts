// The truth check for dq-remove-while-looping, run by content/shorts/render.ts before
// it draws a frame (bun content/shorts/dunder-quest/dq-remove-while-looping/verify.ts, from the
// repo root). Everything the Short shows or says about Python is run through
// the real python3 here, and it fails unless Python agrees:
//
//   - every version of bridge.py on screen is valid Python, and each prints
//     exactly the line its console shows;
//   - the list panel's trace (the loop's index, the item it hands the loop,
//     the list before and after each pass, and where it stops) is what the
//     trap's own loop does, recorded by running it with a counter beside it
//     and checking bridge[i] is x on every pass;
//   - "The other knight slid back to 1. Skipped.": the loop runs three times
//     for four items, never hands it the second knight, and that knight ends
//     at index 1;
//   - "Or loop over a copy: bridge[:]": the copy version clears both knights;
//   - "A dict won't even let you. RuntimeError.": deleting from a dict in a
//     loop over it raises exactly the error short.json names;
//   - the description's code is the code on screen, and it prints the same.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const work = mkdtempSync(join(tmpdir(), "dq-remove-while-looping-"));
const problems: string[] = [];
const file: string = short.file;

function python(source: string, name = file) {
  writeFileSync(join(work, name), source);
  const r = spawnSync("python3", [name], { cwd: work, encoding: "utf8" });
  return { out: r.stdout, err: r.stderr, status: r.status };
}
const src = (lines: string[]) => lines.join("\n") + "\n";

console.log(`verify: ${spawnSync("python3", ["--version"], { encoding: "utf8" }).stdout.trim()}`);

// Every version shown compiles.
for (const [v, lines] of Object.entries(short.code) as [string, string[]][]) {
  writeFileSync(join(work, `${v}.py`), src(lines));
  const r = spawnSync("python3", ["-m", "py_compile", `${v}.py`], { cwd: work, encoding: "utf8" });
  if (r.status !== 0) problems.push(`code "${v}" doesn't compile:\n${r.stderr}`);
}

// Each run prints exactly what the console shows, byte for byte.
for (const [v, lines] of Object.entries(short.runs) as [string, string[]][]) {
  const r = python(src(short.code[v]));
  const want = lines.join("\n") + "\n";
  if (r.status !== 0 || r.out !== want) problems.push(`$ python3 ${file} (${v}) printed ${JSON.stringify(r.out)}${r.err ? ` and ${r.err}` : ""}, the Short shows ${JSON.stringify(want)}`);
  else console.log(`  ${v}: ${lines.join(" / ")}`);
}

// The trace: the trap's loop, exactly as on screen, with a counter beside it.
// A list's for loop keeps an index; it stops when the index reaches len().
{
  const trap: string[] = short.code.trap;
  const loopAt = trap.findIndex((l) => l.startsWith("for x in bridge:"));
  const body = trap.slice(loopAt + 1, trap.findIndex((l, i) => i > loopAt && !l.startsWith(" ")));
  const prog = [
    "import json",
    ...trap.slice(0, loopAt),
    "trace = []",
    "i = 0",
    "for x in bridge:",
    "    assert bridge[i] is x, (i, x, bridge)",
    "    before = list(bridge)",
    ...body,
    "    trace.append({'i': i, 'x': x, 'before': before, 'after': list(bridge)})",
    "    i += 1",
    "trace.append({'i': i, 'stop': True, 'before': list(bridge), 'after': list(bridge)})",
    "assert i == len(bridge)",
    "print(json.dumps(trace))",
  ].join("\n") + "\n";
  const r = python(prog, "trace.py");
  if (r.status !== 0) problems.push(`the traced loop failed: ${r.err}`);
  else {
    const got = JSON.parse(r.out);
    if (JSON.stringify(got) !== JSON.stringify(short.trace)) problems.push(`the trace on screen isn't Python's:\n  python: ${JSON.stringify(got)}\n  short:  ${JSON.stringify(short.trace)}`);
    else console.log(`  trace: ${got.map((s: any) => s.stop ? `i=${s.i} stop` : `i=${s.i} ${s.x}`).join(", ")}`);
    // Three passes for four items, never the second knight, which ends at index `skipped`.
    const seen = got.filter((s: any) => !s.stop).map((s: any) => s.x);
    if (seen.length !== 3 || seen.filter((x: string) => x === "knight").length !== 1) problems.push(`the loop saw ${JSON.stringify(seen)}`);
    const last = got[got.length - 1].after;
    if (last[short.skipped] !== "knight") problems.push(`the skipped knight isn't at index ${short.skipped}: ${JSON.stringify(last)}`);
    // The removal on screen takes the item at the loop's index (remove() takes the first match).
    for (const s of got.filter((s: any) => !s.stop && s.before.length !== s.after.length)) {
      const want = [...s.before]; want.splice(s.i, 1);
      if (JSON.stringify(want) !== JSON.stringify(s.after)) problems.push(`remove() at index ${s.i} didn't take the item at the loop's index`);
    }
  }
}

// Or loop over a copy.
{
  const r = python(src(short.copy), "copy.py");
  if (r.status !== 0 || r.out !== "['shrub', 'grail']\n") problems.push(`the copy version printed ${JSON.stringify(r.out + r.err)}`);
  if (!short.copy.includes("for x in bridge[:]:")) problems.push("the copy version doesn't loop over bridge[:]");
}

// A dict refuses.
{
  const r = python(src(short.dict.code), "dict.py");
  const lastLine = r.err.trim().split("\n").pop();
  if (r.status === 0 || lastLine !== short.dict.error) problems.push(`the dict loop ended with ${JSON.stringify(lastLine)}, the Short says ${short.dict.error}`);
  else console.log(`  dict: ${lastLine}`);
}

// The captions that spell code match the code.
const said = short.beats.map((b: any) => b.text).join("\n");
if (!said.includes("bridge[:]") || !said.includes("RuntimeError")) problems.push("captions don't name bridge[:] and RuntimeError");
if (!short.code.fixed.join("\n").includes('if x != "knight"')) problems.push("the fix on screen isn't 'if x != \"knight\"'");

// The description's code is the code on screen, joined onto single lines, and it prints the same.
{
  const d: string = short.youtube.description;
  // A line inside an open bracket joins the one before it.
  const join1 = (lines: string[]) => {
    const out: string[] = [];
    let depth = 0;
    for (const l of lines) {
      if (depth > 0) out[out.length - 1] += " " + l.trim();
      else out.push(l);
      for (const c of l) depth += c === "[" || c === "(" ? 1 : c === "]" || c === ")" ? -1 : 0;
    }
    return out.join("\n");
  };
  for (const v of ["trap", "fixed"]) {
    const code = join1(short.code[v]);
    const shown = `${code}   # ${short.runs[v][0]}`;
    if (!d.includes(shown)) problems.push(`the description doesn't show the ${v} code as:\n${shown}`);
    const r = python(code + "\n", `desc_${v}.py`);
    if (r.out !== short.runs[v].join("\n") + "\n") problems.push(`the description's ${v} code printed ${JSON.stringify(r.out + r.err)}`);
  }
  if (/[<>]/.test(d + short.youtube.title)) problems.push("YouTube refuses < or > in a title or description");
}

if (problems.length) {
  console.error("verify.ts: the Short would show something untrue:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("verify: python3 agrees with everything the Short shows");
