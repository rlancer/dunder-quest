// Truth check for rust-footgun-tier-list (16:9 long-form video):
// Executes EVERY language trap and fix shown in video.json against the real tools:
// node, bash, RegExp, sqlite3, Chromium CSS layout, python3 -W error, rustc debug & rustc -O.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "../../../shorts/node_modules/playwright/index.mjs";

const DIR = dirname(fileURLToPath(import.meta.url));
const video = JSON.parse(readFileSync(join(DIR, "video.json"), "utf8"));
const items = video.languages;

function assertEq(label: string, actual: string, expected: string) {
  if (actual !== expected) {
    throw new Error(`${label} mismatch:\n  expected: ${JSON.stringify(expected)}\n  actual:   ${JSON.stringify(actual)}`);
  }
}

// 1. JavaScript (real node)
{
  const sortTrap = spawnSync("node", ["-e", "console.log(JSON.stringify([10, 2, 1].sort()).replace(/,/g, ', '))"], { encoding: "utf8" });
  if (sortTrap.status !== 0) throw new Error(`node sort trap failed: ${sortTrap.stderr}`);
  assertEq("js sort trap", sortTrap.stdout.trim(), items.js.output);

  const banana = spawnSync("node", ["-e", 'console.log("b" + "a" + +"a" + "a")'], { encoding: "utf8" });
  if (banana.status !== 0) throw new Error(`node banana failed: ${banana.stderr}`);
  assertEq("js banana", banana.stdout.trim(), items.js.bonusOut);

  const sortFix = spawnSync("node", ["-e", "console.log(JSON.stringify([10, 2, 1].sort((a, b) => a - b)).replace(/,/g, ', '))"], { encoding: "utf8" });
  if (sortFix.status !== 0) throw new Error(`node sort fix failed: ${sortFix.stderr}`);
  assertEq("js sort fix", sortFix.stdout.trim(), items.js.fixOut);
}

// 2. Bash (real bash)
{
  const trap = spawnSync("bash", ["-c", "x = 1"], { encoding: "utf8" });
  if (trap.status === 0) throw new Error("expected bash `x = 1` to fail");
  if (!trap.stderr.includes("x: command not found")) throw new Error(`unexpected bash stderr: ${trap.stderr}`);
  assertEq("bash trap display", items.bash.output, "bash: x: command not found");

  const fix = spawnSync("bash", ["-c", 'x=1; echo "$x"'], { encoding: "utf8" });
  if (fix.status !== 0) throw new Error(`bash fix failed: ${fix.stderr}`);
  assertEq("bash fix", fix.stdout.trim(), items.bash.fixOut);
}

// 3. Regex (real JS RegExp in node)
{
  const trap = spawnSync("node", ["-e", 'console.log(\'"hot" and "cold"\'.match(/".*"/)[0])'], { encoding: "utf8" });
  if (trap.status !== 0) throw new Error(`regex trap failed: ${trap.stderr}`);
  assertEq("regex trap", trap.stdout.trim(), items.regex.output);

  const fix = spawnSync("node", ["-e", 'console.log(\'"hot" and "cold"\'.match(/".*?"/)[0])'], { encoding: "utf8" });
  if (fix.status !== 0) throw new Error(`regex fix failed: ${fix.stderr}`);
  assertEq("regex fix", fix.stdout.trim(), items.regex.fixOut);
}

// 4. SQL (real sqlite3)
{
  const trap = spawnSync("sqlite3", [":memory:", ".nullvalue NULL", "SELECT NULL = NULL;"], { encoding: "utf8" });
  if (trap.status !== 0) throw new Error(`sqlite3 trap failed: ${trap.stderr}`);
  assertEq("sql trap", trap.stdout.trim(), items.sql.output);

  const count0 = spawnSync("sqlite3", [":memory:", "CREATE TABLE t(note TEXT); INSERT INTO t VALUES (NULL); SELECT COUNT(*) FROM t WHERE note = NULL;"], { encoding: "utf8" });
  if (count0.status !== 0) throw new Error(`sqlite3 count0 failed: ${count0.stderr}`);
  assertEq("sql WHERE note = NULL", count0.stdout.trim(), "0");

  const fix = spawnSync("sqlite3", [":memory:", "SELECT NULL IS NULL;"], { encoding: "utf8" });
  if (fix.status !== 0) throw new Error(`sqlite3 fix failed: ${fix.stderr}`);
  assertEq("sql fix", fix.stdout.trim(), items.sql.fixOut);
}

// 5. CSS (real headless Chromium box-sizing measurement)
{
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    await page.setContent(`<!DOCTYPE html>
      <style>
        .wrap { width: 400px; display: flex; flex-wrap: wrap; }
        .trap .box { width: 50%; padding: 20px; box-sizing: content-box; }
        .fix  .box { width: 50%; padding: 20px; box-sizing: border-box; }
      </style>
      <div class="wrap trap"><div class="box" id="t1">A</div><div class="box" id="t2">B</div></div>
      <div class="wrap fix"><div class="box" id="f1">A</div><div class="box" id="f2">B</div></div>
    `);
    const res = await page.evaluate(() => {
      const r = (id: string) => document.getElementById(id)!.getBoundingClientRect();
      const t1 = r("t1"), t2 = r("t2"), f1 = r("f1"), f2 = r("f2");
      return {
        trapWidth: Math.round(t1.width),
        trapWrapped: t2.top > t1.top,
        fixWidth: Math.round(f1.width),
        fixSideBySide: Math.round(f2.top) === Math.round(f1.top) && Math.round(f2.left) === Math.round(f1.right),
      };
    });
    if (res.trapWidth !== 240 || !res.trapWrapped) {
      throw new Error(`CSS trap mismatch: ${JSON.stringify(res)}`);
    }
    if (res.fixWidth !== 200 || !res.fixSideBySide) {
      throw new Error(`CSS fix mismatch: ${JSON.stringify(res)}`);
    }
  } finally {
    await browser.close();
  }
}

// 6. Python (real python3 -W error)
{
  const trap = spawnSync("python3", ["-W", "error", "-c",
    'def add(x, bag=[]):\n    bag.append(x)\n    return bag\nprint(add("a"))\nprint(add("b"))'
  ], { encoding: "utf8" });
  if (trap.status !== 0) throw new Error(`python trap failed: ${trap.stderr}`);
  assertEq("python trap", trap.stdout.trim().split("\n").join("  ->  "), items.py.output);

  const fix = spawnSync("python3", ["-W", "error", "-c",
    'def add(x, bag=None):\n    bag = [] if bag is None else bag\n    bag.append(x)\n    return bag\nprint(add("a"))\nprint(add("b"))'
  ], { encoding: "utf8" });
  if (fix.status !== 0) throw new Error(`python fix failed: ${fix.stderr}`);
  assertEq("python fix", fix.stdout.trim().split("\n").join("  ->  "), items.py.fixOut);
}

// 7. Rust (real rustc debug vs rustc -O release + checked_add fix)
const tmp = mkdtempSync(join(tmpdir(), "dq-vid-footgun-"));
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
  if (rDbg.status === 0 || !rDbg.stderr.includes("attempt to add with overflow")) {
    throw new Error(`expected rust debug panic, got status=${rDbg.status} stderr=${rDbg.stderr}`);
  }
  assertEq("rust debug display", items.rust.debugOut, "PANIC: attempt to add with overflow");

  const cRel = spawnSync("rustc", ["--edition=2021", "-O", rsPath, "-o", relBin], { encoding: "utf8" });
  if (cRel.status !== 0) throw new Error(`rustc -O compile failed: ${cRel.stderr}`);
  const rRel = spawnSync(relBin, [], { encoding: "utf8" });
  if (rRel.status !== 0) throw new Error(`rust release run failed: ${rRel.stderr}`);
  assertEq("rust release output", rRel.stdout.trim(), items.rust.releaseOut);

  const fixPath = join(tmp, "checked.rs");
  const fixBin = join(tmp, "checked_rel");
  writeFileSync(fixPath, 'use std::hint::black_box;\nfn main() {\n    println!("{:?}", black_box(255u8).checked_add(1));\n}\n', "utf8");
  const cFix = spawnSync("rustc", ["--edition=2021", "-O", fixPath, "-o", fixBin], { encoding: "utf8" });
  if (cFix.status !== 0) throw new Error(`rustc fix compile failed: ${cFix.stderr}`);
  const rFix = spawnSync(fixBin, [], { encoding: "utf8" });
  if (rFix.status !== 0) throw new Error(`rust fix run failed: ${rFix.stderr}`);
  assertEq("rust fix output", rFix.stdout.trim(), items.rust.fixOut);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

console.log("rust-footgun-tier-list verified: node, bash, RegExp, sqlite3, Chromium CSS, python3 -W error, and rustc (debug + -O) all match video.json");
