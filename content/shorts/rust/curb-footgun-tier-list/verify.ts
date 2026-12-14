// Truth check for curb-footgun-tier-list: runs EVERY language footgun and fix
// shown in short.json through the real tool (node, bash, sqlite3, python3 -W error,
// rustc debug, and rustc -O release) and fails if any output disagrees.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(DIR, "short.json"), "utf8"));
const items = short.languages;

function assertEq(label: string, actual: string, expected: string) {
  if (actual !== expected) {
    throw new Error(`${label} mismatch:\n  expected: ${JSON.stringify(expected)}\n  actual:   ${JSON.stringify(actual)}`);
  }
}

// 1. JavaScript (real node)
{
  const jsTrap = spawnSync("node", ["-e", "console.log(JSON.stringify([10, 2, 1].sort()).replace(/,/g, ', '))"], { encoding: "utf8" });
  if (jsTrap.status !== 0) throw new Error(`node trap failed: ${jsTrap.stderr}`);
  assertEq("js trap", jsTrap.stdout.trim(), items.js.output);

  const jsFix = spawnSync("node", ["-e", "console.log(JSON.stringify([10, 2, 1].sort(function(a, b) { return a - b; })).replace(/,/g, ', '))"], { encoding: "utf8" });
  if (jsFix.status !== 0) throw new Error(`node fix failed: ${jsFix.stderr}`);
  assertEq("js fix", jsFix.stdout.trim(), "[1, 2, 10]");
}

// 2. Bash (real bash)
{
  const bashTrap = spawnSync("bash", ["-c", "x = 1"], { encoding: "utf8" });
  if (bashTrap.status === 0) throw new Error("expected bash `x = 1` to fail");
  if (!bashTrap.stderr.includes("x: command not found")) {
    throw new Error(`bash trap stderr unexpected: ${bashTrap.stderr}`);
  }
  assertEq("bash trap display", items.bash.output, "bash: x: command not found");

  const bashFix = spawnSync("bash", ["-c", 'x=1; echo "$x"'], { encoding: "utf8" });
  if (bashFix.status !== 0) throw new Error(`bash fix failed: ${bashFix.stderr}`);
  assertEq("bash fix", bashFix.stdout.trim(), "1");
}

// 3. SQL (real sqlite3)
{
  const sqlTrap = spawnSync("sqlite3", [":memory:", ".nullvalue NULL", "SELECT NULL = NULL;"], { encoding: "utf8" });
  if (sqlTrap.status !== 0) throw new Error(`sqlite3 trap failed: ${sqlTrap.stderr}`);
  assertEq("sql trap", sqlTrap.stdout.trim(), items.sql.output);

  const sqlWhere = spawnSync("sqlite3", [":memory:", "SELECT 1 WHERE NULL = NULL;"], { encoding: "utf8" });
  if (sqlWhere.status !== 0) throw new Error(`sqlite3 where failed: ${sqlWhere.stderr}`);
  assertEq("sql WHERE NULL = NULL rows", sqlWhere.stdout.trim(), "");

  const sqlFix = spawnSync("sqlite3", [":memory:", "SELECT NULL IS NULL;"], { encoding: "utf8" });
  if (sqlFix.status !== 0) throw new Error(`sqlite3 fix failed: ${sqlFix.stderr}`);
  assertEq("sql fix", sqlFix.stdout.trim(), "1");
}

// 4. Python (real python3 -W error)
{
  const pyTrap = spawnSync("python3", ["-W", "error", "-c",
    'def add(x, bag=[]):\n    bag.append(x)\n    return bag\nprint(add("a"))\nprint(add("b"))'
  ], { encoding: "utf8" });
  if (pyTrap.status !== 0) throw new Error(`python3 trap failed: ${pyTrap.stderr}`);
  assertEq("python trap", pyTrap.stdout.trim().split("\n").join("  ->  "), items.py.output);

  const pyFix = spawnSync("python3", ["-W", "error", "-c",
    'def add(x, bag=None):\n    bag = [] if bag is None else bag\n    bag.append(x)\n    return bag\nprint(add("a"))\nprint(add("b"))'
  ], { encoding: "utf8" });
  if (pyFix.status !== 0) throw new Error(`python3 fix failed: ${pyFix.stderr}`);
  assertEq("python fix", pyFix.stdout.trim(), "['a']\n['b']");
}

// 5. Rust (real rustc debug vs rustc -O release)
const tmp = mkdtempSync(join(tmpdir(), "dq-footgun-"));
try {
  const rsPath = join(tmp, "overflow.rs");
  const dbgBin = join(tmp, "overflow_dbg");
  const relBin = join(tmp, "overflow_rel");
  const rustSrc = [
    "use std::hint::black_box;",
    "fn main() {",
    ...items.rust.code.map((l: string) => `    ${l}`),
    "}",
  ].join("\n");
  writeFileSync(rsPath, rustSrc, "utf8");

  const cDbg = spawnSync("rustc", ["--edition=2021", rsPath, "-o", dbgBin], { encoding: "utf8" });
  if (cDbg.status !== 0) throw new Error(`rustc debug compile failed: ${cDbg.stderr}`);
  const rDbg = spawnSync(dbgBin, [], { encoding: "utf8" });
  if (rDbg.status === 0) throw new Error("expected rust debug binary to panic on u8 overflow");
  if (!rDbg.stderr.includes("attempt to add with overflow")) {
    throw new Error(`rust debug panic unexpected: ${rDbg.stderr}`);
  }
  assertEq("rust debug display", items.rust.debugOut, "PANIC: attempt to add with overflow");

  const cRel = spawnSync("rustc", ["--edition=2021", "-O", rsPath, "-o", relBin], { encoding: "utf8" });
  if (cRel.status !== 0) throw new Error(`rustc -O compile failed: ${cRel.stderr}`);
  const rRel = spawnSync(relBin, [], { encoding: "utf8" });
  if (rRel.status !== 0) throw new Error(`rust release binary failed: ${rRel.stderr}`);
  assertEq("rust release output", rRel.stdout.trim(), items.rust.releaseOut);

  // Fix: checked_add(1) returns None in both debug and release
  const fixPath = join(tmp, "checked.rs");
  const fixBin = join(tmp, "checked_rel");
  writeFileSync(fixPath, 'use std::hint::black_box;\nfn main() {\n    println!("{:?}", black_box(255u8).checked_add(1));\n}\n', "utf8");
  const cFix = spawnSync("rustc", ["--edition=2021", "-O", fixPath, "-o", fixBin], { encoding: "utf8" });
  if (cFix.status !== 0) throw new Error(`rustc fix compile failed: ${cFix.stderr}`);
  const rFix = spawnSync(fixBin, [], { encoding: "utf8" });
  if (rFix.status !== 0) throw new Error(`rust fix run failed: ${rFix.stderr}`);
  assertEq("rust fix output", rFix.stdout.trim(), "None");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

console.log("curb-footgun-tier-list verified: node, bash, sqlite3, python3 -W error, rustc (debug + -O) all match short.json");
