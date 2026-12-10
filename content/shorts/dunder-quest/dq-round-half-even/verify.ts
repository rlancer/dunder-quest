// The truth check for dq-round-half-even, run by content/shorts/render.ts before it
// draws a frame (bun content/shorts/dunder-quest/dq-round-half-even/verify.ts, from the repo root).
// Everything the Short shows or says about Python is run through the real
// python3 here, with warnings turned into errors, and it fails unless Python
// agrees:
//
//   - every version of coins.py on screen is valid Python, and each prints
//     exactly the lines its console shows, byte for byte, with nothing on stderr;
//   - the panel (short.json `probes`): for every row, x is made from the row's
//     value (a float for round(x), Decimal("...") for ROUND_HALF_UP) and the
//     panel's expression prints exactly the answer on the row; the trap's rows
//     are 0.5, 1.5, 2.5 and 3.5 giving 0, 2, 2 and 4, as Tom says;
//   - "sends a half to the even number": for every half from -9.5 to 9.5,
//     round() gives the even neighbour;
//   - "Banker's rounding ... it doesn't drift up": the description's sums
//     (0.5 + 1.5 + ... + 99.5 is 5000, 5000 rounded to even, 5050 half up);
//   - "Give Decimal a string, not a float": Decimal(2.675) is 2.67499999...,
//     quantized half up to 2.67, Decimal("2.675") to 2.68, and round(2.675, 2)
//     is 2.67 (the description says so);
//   - "For positive x: math.floor(x + 0.5)": it agrees with
//     ROUND_HALF_UP for every positive half and some non-halves, and it doesn't
//     for -2.5 (which is why the caption says positive);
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
const work = mkdtempSync(join(tmpdir(), "dq-round-half-even-"));
const problems: string[] = [];
const file: string = short.file;
const env = { ...process.env, PYTHONDONTWRITEBYTECODE: "1" };
const IMPORTS = "import math\nfrom decimal import Decimal, ROUND_HALF_UP\n";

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
  for (const [val, answer] of p.rows as [string, string][]) {
    const make = p.make.replace("{v}", val);
    expect(`x = ${make}; ${p.expr}`, `${IMPORTS}x = ${make}\nprint(${p.expr})\n`, answer + "\n", `probe_${v}.py`);
  }
}
if (JSON.stringify(short.probes.trap.rows) !== JSON.stringify([["0.5", "0"], ["1.5", "2"], ["2.5", "2"], ["3.5", "4"]])) problems.push("the trap's panel changed: check the captions here");
if (short.probes.trap.make !== "{v}" || short.probes.trap.expr !== "round(x)" || short.probes.trap.label !== "round(x)") problems.push("the trap's panel isn't round(x) of a float");
if (short.probes.fixed.make !== 'Decimal("{v}")' || !short.probes.fixed.expr.includes("ROUND_HALF_UP") || short.probes.fixed.label !== "ROUND_HALF_UP") problems.push("the fix's panel isn't ROUND_HALF_UP on a Decimal from a string");

// "round() sends a half to the even number", for every half from -9.5 to 9.5.
expect("round() of every half goes to the even neighbour", [
  "bad = []",
  "for k in range(-10, 10):",
  "    x = k + 0.5",
  "    r = round(x)",
  "    if r % 2 or abs(r - x) != 0.5:",
  "        bad.append((x, r))",
  "print(bad)",
].join("\n") + "\n", "[]\n", "even.py");

// "Banker's rounding, on purpose. Over many sums, it doesn't drift up."
expect("the sums of 0.5 .. 99.5", IMPORTS + [
  "xs = [k + 0.5 for k in range(100)]",
  "print(sum(xs), sum(round(x) for x in xs), sum(math.floor(x + 0.5) for x in xs))",
].join("\n") + "\n", "5000.0 5000 5050\n", "sums.py");

// "Give Decimal a string, not a float", and round(2.675, 2).
expect("2.675 as a float and as a string", IMPORTS + [
  "print(Decimal(2.675))",
  'print(Decimal(2.675).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))',
  'print(Decimal("2.675").quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))',
  "print(round(2.675, 2))",
].join("\n") + "\n", "2.67499999999999982236431605997495353221893310546875\n2.67\n2.68\n2.67\n", "string.py");

// "For positive x, math.floor(x + 0.5) works too" (and not for -2.5).
expect(`${short.aside.floor} against ROUND_HALF_UP`, IMPORTS + [
  "bad = []",
  "for k in range(0, 200):",
  "    for x in (k + 0.5, k + 0.25, k + 0.75, float(k)):",
  `        up = int(Decimal(str(x)).quantize(Decimal("1"), rounding=ROUND_HALF_UP))`,
  `        if ${short.aside.floor} != up:`,
  "            bad.append(x)",
  "print(bad)",
  "x = -2.5",
  `print(${short.aside.floor}, Decimal("-2.5").quantize(Decimal("1"), rounding=ROUND_HALF_UP))`,
].join("\n") + "\n", "[]\n-2 -3\n", "floor.py");

// The captions that spell code or numbers match the code on screen and the console.
const said: string = short.beats.map((b: any) => b.text).join("\n");
const trap: string[] = short.code.trap, fixed: string[] = short.code.fixed;
const rows = (v: string) => Object.fromEntries(short.probes[v].rows);
if (!said.includes("round(share) is my half.") || !trap.includes("print(round(share))") || trap[0] !== "share = 5 / 2") problems.push("the squire's round(share) of five coins isn't the trap's code");
if (!said.includes("2.5 rounds up to 3.")) problems.push("the squire's expectation changed: check it here");
if (!said.includes("2?! Where did my coin go?") || short.runs.trap[0] !== "2.5" || short.runs.trap[1] !== "2") problems.push("the squire says round gave 2, the console doesn't");
if (!said.includes("round() sends a half to the even number.")) problems.push("Tom's rule changed: check it here");
{
  const t = rows("trap");
  if (!said.includes("0.5 gives 0. 2.5 gives 2. 3.5 gives 4.") || t["0.5"] !== "0" || t["2.5"] !== "2" || t["3.5"] !== "4") problems.push("Tom's three halves aren't the panel's");
}
if (!said.includes("Use decimal, with ROUND_HALF_UP.") || !fixed.some((l) => l.includes("rounding=ROUND_HALF_UP")) || !fixed[0].startsWith("from decimal import")) problems.push("the caption's decimal with ROUND_HALF_UP isn't the fix's code");
if (!said.includes("3 coins.") || short.runs.fixed[1] !== "3" || rows("fixed")["2.5"] !== "3") problems.push("Tom says 3 coins, the console or the panel disagrees");
if (!said.includes("Give Decimal a string, not a float.") || !fixed.some((l) => l.includes('Decimal("5")')) || fixed.some((l) => /Decimal\(\d/.test(l))) problems.push("the fix doesn't give Decimal strings, as the caption says");
if (!said.includes(`For positive x: ${short.aside.floor}.`)) problems.push("the caption's math.floor isn't the one checked");
if (trap.slice(-2).join() !== [fixed[2], "print(round(share))"].join()) problems.push("the trap and the fix don't print the same things");

// The description's snippets print what their comments say, and are the code on screen.
{
  const d: string = short.youtube.description;
  const blocks = d.split("\n\n").filter((p) => /^(share|from decimal)/.test(p) && p.includes("\n"));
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
  for (const claim of ["round(0.5) is 0, round(1.5) is 2, round(2.5) is 2, round(3.5) is 4", "is 5000; rounded to even it's still 5000, rounded half up it's 5050",
                       "2.675 is stored as 2.67499999…", "round(2.675, 2) is 2.67", "math.floor(x + 0.5) works too"])
    if (!d.includes(claim)) problems.push(`the description's claim "${claim}" changed: check it here`);
  expect("the description's round() of four halves", "print(round(0.5), round(1.5), round(2.5), round(3.5))\n", "0 2 2 4\n", "desc_halves.py");
  if (/[<>]/.test(d + short.youtube.title)) problems.push("YouTube refuses < or > in a title or description");
  if (short.youtube.title.length > 70) problems.push("the YouTube title is over 70 characters");
}

// The lesson on /shorts/ is the code on screen, with the console's answers.
{
  const t = short.code.trap, f = short.code.fixed;
  const want = [
    [t[0], `${t[1]}  # ${short.runs.trap[0]}`, `${t[2]}  # ${short.runs.trap[1]}`],
    [f[0], f[1], `${f[2]}  # ${short.runs.fixed[0]}`, f[3], `${f[4]}  # ${short.runs.fixed[1]}`],
  ];
  want.forEach((w, i) => { if (JSON.stringify(short.lesson[i].code) !== JSON.stringify(w)) problems.push(`the lesson's "${short.lesson[i].label}" isn't the code on screen`); });
}

if (problems.length) {
  console.error("verify.ts: the Short would show something untrue:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("verify: python3 agrees with everything the Short shows");
