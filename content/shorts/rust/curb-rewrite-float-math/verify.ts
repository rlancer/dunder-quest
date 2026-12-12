// Holds this Short to real Node.js and real rustc (edition 2021) for IEEE 754
// floating-point math vs. i64 integer cents. Run from repo root:
//
//   bun content/shorts/rust/curb-rewrite-float-math/verify.ts
//
// Checks:
//   * Exact JS snippet runs in real Node.js and prints 0.30000000000000004 & false.
//   * Exact Rust f64 snippet compiles cleanly (0 warnings) and prints the exact
//     same 0.30000000000000004 & false.
//   * Exact Rust i64 cents snippet compiles cleanly (0 warnings) and prints
//     $0.30 & true.
//   * Verifies real IEEE 754 bit patterns of (0.1_f64 + 0.2_f64).to_bits() vs
//     (0.3_f64).to_bits() differ by exactly 1 ULP, and writes out/real.js for page.html.
//   * Checks YouTube title length, zero < or >, code lines in description, and CTA.

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const work = mkdtempSync(join(tmpdir(), "curb-rewrite-float-math-"));
const problems: string[] = [];
const fail = (what: string) => problems.push(what);

const wrapRust = (lines: string[]) => [short.rust.head, ...lines, short.rust.tail].join("\n") + "\n";

function compileAndRun(name: string, src: string) {
  const rs = join(work, `${name}.rs`);
  const bin = join(work, name);
  writeFileSync(rs, src);
  const c = Bun.spawnSync(["rustc", "--edition", "2021", "--color", "never", "-o", bin, rs], { cwd: work });
  if (c.exitCode !== 0) return { ok: false, err: c.stderr.toString(), stdout: "" };
  if (c.stderr.toString().trim()) fail(`${name}: rustc warned:\n${c.stderr.toString()}`);
  const r = Bun.spawnSync([bin], { cwd: work });
  if (r.exitCode !== 0) return { ok: false, err: r.stderr.toString(), stdout: "" };
  return { ok: true, err: "", stdout: r.stdout.toString() };
}

try {
  const rustVer = Bun.spawnSync(["rustc", "--version"]).stdout.toString().trim();
  const nodeVer = Bun.spawnSync(["node", "--version"]).stdout.toString().trim();
  if (!rustVer) throw new Error("rustc isn't on the PATH");
  if (!nodeVer) throw new Error("node isn't on the PATH");
  console.log(`verify: ${rustVer} | node ${nodeVer}`);

  // 1. Verify JS snippet in real Node.js.
  const jsPath = join(work, short.js.file);
  writeFileSync(jsPath, short.js.lines.join("\n") + "\n");
  const jsRun = Bun.spawnSync(["node", jsPath], { cwd: work });
  const jsWant = short.js.stdout.join("\n") + "\n";
  if (jsRun.exitCode !== 0) fail(`node failed: ${jsRun.stderr.toString()}`);
  else if (jsRun.stdout.toString() !== jsWant) {
    fail(`node printed ${JSON.stringify(jsRun.stdout.toString())}, expected ${JSON.stringify(jsWant)}`);
  } else {
    console.log(`  node (${short.js.file}): prints ${JSON.stringify(short.js.stdout)}`);
  }

  // 2. Verify Rust f64 and i64 cents snippets in real rustc.
  for (const [name, prog] of Object.entries<any>(short.rust.programs)) {
    const res = compileAndRun(name, wrapRust(prog.lines));
    const want = prog.stdout.join("\n") + "\n";
    if (!res.ok) fail(`rust ${name} failed:\n${res.err}`);
    else if (res.stdout !== want) fail(`rust ${name} printed ${JSON.stringify(res.stdout)}, expected ${JSON.stringify(want)}`);
    else console.log(`  rustc (${name}): compiles clean, prints ${JSON.stringify(prog.stdout)}`);
  }

  // 3. Verify exact IEEE 754 bit representations & 1-ULP drift in real rustc.
  const bitsRes = compileAndRun("bits", `fn main() {
    let sum = 0.1_f64 + 0.2_f64;
    let target = 0.3_f64;
    let sb = sum.to_bits();
    let tb = target.to_bits();
    println!("{:016x} {:016x} {}", sb, tb, sb - tb);
}\n`);
  if (!bitsRes.ok) {
    fail(`bits check failed: ${bitsRes.err}`);
  } else {
    const [sumHex, targetHex, diffStr] = bitsRes.stdout.trim().split(" ");
    const ulpDiff = Number(diffStr);
    if (ulpDiff !== 1) fail(`expected 1-ULP diff between 0.1+0.2 and 0.3, got ${ulpDiff}`);
    console.log(`  IEEE 754 bits: 0.1+0.2 = 0x${sumHex}, 0.3 = 0x${targetHex} (diff = +${ulpDiff} ULP)`);

    const outDir = join(HERE, "out");
    mkdirSync(outDir, { recursive: true });
    const real = {
      nodeVersion: nodeVer,
      rustcVersion: rustVer.split(" ").slice(0, 2).join(" "),
      jsOut: short.js.stdout,
      floatOut: short.rust.programs.float.stdout,
      centsOut: short.rust.programs.cents.stdout,
      sumHex: `0x${sumHex}`,
      targetHex: `0x${targetHex}`,
      ulpDiff,
    };
    writeFileSync(
      join(outDir, "real.js"),
      `// Written by verify.ts: real Node.js + rustc IEEE 754 bits and outputs.\nwindow.REAL = ${JSON.stringify(real, null, 2)};\n`
    );
  }

  // 4. Verify YouTube metadata & CTA.
  const yt = short.youtube;
  if (yt.title.length > 70) fail(`youtube.title is ${yt.title.length} chars (max 70)`);
  if (/[<>]/.test(yt.title + yt.description)) fail("youtube title or description contains < or >");
  for (const line of short.js.lines) {
    if (!yt.description.includes(line)) fail(`description missing JS line: ${line}`);
  }
  for (const prog of Object.values<any>(short.rust.programs)) {
    for (const line of prog.lines) {
      if (!yt.description.includes(line.trim())) fail(`description missing Rust line: ${line.trim()}`);
    }
  }
  if (!yt.description.includes("https://dunderquest.com/")) fail("description missing dunderquest.com link");

  const last = (short.beats.at(-1).text as string).toLowerCase();
  if (!last.includes("like") || !last.includes("subscribe")) {
    fail(`end card doesn't ask to like & subscribe: "${short.beats.at(-1).text}"`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (problems.length) {
  console.error("VERIFY failed:\n" + problems.map((p) => "  " + p).join("\n"));
  process.exit(1);
}
console.log("VERIFY result=ok: real Node.js, real rustc f64, IEEE 754 bits, and i64 cents all verified");
