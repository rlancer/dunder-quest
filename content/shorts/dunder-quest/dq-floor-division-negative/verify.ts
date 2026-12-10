// The truth check for dq-floor-division-negative, run by content/shorts/render.ts
// before it draws a frame (bun content/shorts/dunder-quest/dq-floor-division-negative/verify.ts,
// from the repo root). Everything the Short shows or says is run through the
// real python3 here, with warnings turned into errors, and it fails unless
// Python agrees:
//
//   - every version of debt.py on screen is valid Python, and each prints
//     exactly the lines its console shows, byte for byte, with nothing on stderr;
//   - the panel (short.json `probes`): for every row, x = the row's integer and
//     the panel's expression prints exactly the answer on the row;
//   - "rounds down, toward minus infinity": for every a from -50 to 50 and
//     b from -7 to 7 (not 0), a // b == math.floor(a / b), and "-3.5 floors
//     to -4": -7 / 2 is -3.5 and math.floor(-3.5) is -4;
//   - "% keeps step: -4 * 2 + 1 is -7": (a // b) * b + a % b == a for the same
//     range, and -4 * 2 + 1 prints -7;
//   - "Truncate toward zero: int(debt / 2), or math.trunc": for every a and b
//     in the range, int(a / b) and math.trunc(a / b) are the quotient
//     rounded toward zero (worked out in integers);
//   - "Toward zero, like JavaScript" (and the description's "C and
//     JavaScript truncate toward zero"): node prints Math.trunc(-7 / 2) as -3
//     and -7 % 2 as -1, and a C program compiled with cc prints -7 / 2 as -3
//     and -7 % 2 as -1;
//   - the description's "for very large integers they lose digits":
//     int(-(10**17 + 3) / 2) isn't the truncated quotient, -50000000000000001;
//   - the captions that spell code or numbers match the code and the console;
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
const work = mkdtempSync(join(tmpdir(), "dq-floor-division-negative-"));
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

// The panel: each row's x, then the panel's expression, printed by Python.
for (const [v, p] of Object.entries(short.probes) as [string, any][]) {
  if (p.label !== p.expr) problems.push(`the ${v} panel's heading isn't its expression`);
  for (const [val, answer] of p.rows as [string, string][])
    expect(`x = ${val}; ${p.expr}`, `x = ${val}\nprint(${p.expr})\n`, answer + "\n", `probe_${v}.py`);
}
if (short.probes.trap.expr !== "x // 2" || short.probes.fixed.expr !== "int(x / 2)") problems.push("the panels aren't x // 2 and int(x / 2): check the captions here");

// The rules Tom states, over a range of signs.
const RANGE = "pairs = [(a, b) for a in range(-50, 51) for b in range(-7, 8) if b]\n";
expect("a // b is the floor of a / b, and -3.5 floors to -4", "import math\n" + RANGE + [
  "print([p for p in pairs if p[0] // p[1] != math.floor(p[0] / p[1])])",
  "print(-7 / 2, math.floor(-7 / 2), -7 // 2)",
].join("\n") + "\n", "[]\n-3.5 -4 -4\n", "floor.py");
expect("(a // b) * b + a % b == a, and -4 * 2 + 1", RANGE + [
  "print([p for p in pairs if (p[0] // p[1]) * p[1] + p[0] % p[1] != p[0]])",
  "print(-4 * 2 + 1, -7 % 2)",
].join("\n") + "\n", "[]\n-7 1\n", "identity.py");
expect("int(a / b) and math.trunc(a / b) truncate toward zero", "import math\n" + RANGE + [
  "def toward_zero(a, b):",
  "    q = abs(a) // abs(b)",
  "    return q if (a < 0) == (b < 0) else -q",
  "print([p for p in pairs if int(p[0] / p[1]) != toward_zero(*p) or math.trunc(p[0] / p[1]) != toward_zero(*p)])",
].join("\n") + "\n", "[]\n", "trunc.py");
expect("a huge integer loses digits through the float", [
  "a = -(10**17 + 3)",
  "print(int(a / 2), -(-a // 2))",
].join("\n") + "\n", "-50000000000000000 -50000000000000001\n", "huge.py");

// JavaScript and C truncate toward zero.
{
  const r = spawnSync("node", ["-e", "console.log(Math.trunc(-7 / 2), -7 % 2)"], { encoding: "utf8" });
  if (r.stdout !== "-3 -1\n") problems.push(`node printed ${JSON.stringify(r.stdout + r.stderr)} for Math.trunc(-7 / 2), -7 % 2`);
  else console.log("  JavaScript: Math.trunc(-7 / 2) is -3, -7 % 2 is -1");
  writeFileSync(join(work, "div.c"), '#include <stdio.h>\nint main(void) { int a = -7, b = 2; printf("%d %d\\n", a / b, a % b); return 0; }\n');
  const cc = spawnSync("cc", ["-o", join(work, "div"), join(work, "div.c")], { encoding: "utf8" });
  const c = cc.status === 0 ? spawnSync(join(work, "div"), [], { encoding: "utf8" }) : null;
  if (!c || c.stdout !== "-3 -1\n") problems.push(`C printed ${JSON.stringify(c ? c.stdout : cc.stderr)} for -7 / 2, -7 % 2`);
  else console.log("  C: -7 / 2 is -3, -7 % 2 is -1");
}

// The captions that spell code or numbers match the code on screen and the console.
const said: string = short.beats.map((b: any) => b.text).join("\n");
const trap: string[] = short.code.trap, fixed: string[] = short.code.fixed;
const rows = (v: string) => Object.fromEntries(short.probes[v].rows);
if (!said.includes("We owe 7 gold, split two ways. debt // 2 is my share.") || trap[0] !== "debt = -7" || !trap.includes("print(debt // 2)")) problems.push("the squire's debt // 2 of 7 gold owed isn't the trap's code");
if (!said.includes("That's -3 each, near enough.")) problems.push("the squire's expectation changed: check it here");
if (!said.includes("-4?! And debt % 2 says 1?") || short.runs.trap.join() !== "-4,1" || !trap.includes("print(debt % 2)")) problems.push("the squire's -4 and 1 aren't the console's");
if (!said.includes("// is floor division. It rounds down, toward minus infinity.")) problems.push("Tom's rule changed: check it here");
if (!said.includes("-3.5 floors to -4.") || rows("trap")["-7"] !== "-4") problems.push("Tom's -3.5 to -4 isn't the panel's");
if (!said.includes("And % keeps step: -4 * 2 + 1 is -7.")) problems.push("Tom's identity changed: check it here");
if (!said.includes("So how do I get -3?")) problems.push("the squire's question changed: check it here");
if (!said.includes("Truncate toward zero. int(debt / 2), or math.trunc.") || !fixed.includes("print(int(debt / 2))") || !fixed.includes("print(math.trunc(debt / 2))") || fixed[1] !== "debt = -7") problems.push("the caption's fix isn't the fix's code");
if (!said.includes("-3 each. Toward zero, like JavaScript.") || short.runs.fixed.join() !== "-3,-3" || rows("fixed")["-7"] !== "-3") problems.push("Tom says -3 each, the console or the panel disagrees");
for (const b of short.beats) for (const a of b.do ?? []) if (a.stamp) {
  const want = a.ok ? ["✓ int(-7/2)", "IS -3"] : ["✗ -7 // 2", "IS -4"];
  if (JSON.stringify(a.lines) !== JSON.stringify(want)) problems.push(`a stamp says ${a.lines.join(" ")}: check it here`);
}
expect("the stamps' -7 // 2 and int(-7/2)", "print(-7 // 2, int(-7/2))\n", "-4 -3\n", "stamps.py");

// The description's snippets print what their comments say, and are the code on screen.
{
  const d: string = short.youtube.description;
  const blocks = d.split("\n\n").filter((p) => /^(debt|import math)/.test(p) && p.includes("\n"));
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
  for (const claim of ["-7 // 2 is -4, not -3 (-3.5 floors to -4)", "-7 % 2 is 1, because (a // b) * b + a % b == a, and -4 * 2 + 1 is -7",
                       "C and JavaScript truncate toward zero", "use int(-7 / 2) or math.trunc(-7 / 2)", "for very large integers they lose digits"])
    if (!d.includes(claim)) problems.push(`the description's claim "${claim}" changed: check it here`);
  expect("the description's expressions", "import math\nprint(-7 // 2, -7 % 2, int(-7 / 2), math.trunc(-7 / 2))\n", "-4 1 -3 -3\n", "desc_exprs.py");
  if (/[<>]/.test(d + short.youtube.title)) problems.push("YouTube refuses < or > in a title or description");
  if (short.youtube.title.length > 70) problems.push("the YouTube title is over 70 characters");
}

// The lesson on /shorts/ is the code on screen, with the console's answers.
{
  const t = short.code.trap, f = short.code.fixed;
  const want = [
    [t[0], `${t[1]}  # ${short.runs.trap[0]}`, `${t[2]}  # ${short.runs.trap[1]}`],
    [f[0], f[1], `${f[2]}  # ${short.runs.fixed[0]}`, `${f[3]}  # ${short.runs.fixed[1]}`],
  ];
  want.forEach((w, i) => { if (JSON.stringify(short.lesson[i].code) !== JSON.stringify(w)) problems.push(`the lesson's "${short.lesson[i].label}" isn't the code on screen`); });
}

if (problems.length) {
  console.error("verify.ts: the Short would show something untrue:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("verify: python3 agrees with everything the Short shows");
