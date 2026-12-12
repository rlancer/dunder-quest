// Holds this Short to the real Node.js and real rustc (debug vs -O).
// Run from the repo root (render.ts runs it before drawing a frame):
//
//   bun content/shorts/rust/curb-rewrite-js-debug-release/verify.ts
//
// Checks:
//   * Exact JavaScript file in short.json runs under real `node` and prints 150000000.
//   * Exact Rust file in short.json compiles cleanly with zero warnings under
//     both `rustc --edition 2021` (debug) and `rustc --edition 2021 -O` (release),
//     and both print the exact same sum (150000000).
//   * Real measured median wall-clock timings (5 runs each) prove every claim
//     spoken and stamped in the Short:
//       - Rust debug is genuinely slower than Node.js (at least 2x slower)
//       - Rust -O crushes both Node.js (at least 4x faster) and Rust debug
//         (at least 50x faster, matching Barry's "over fifty times faster").
//   * Writes the real measured timings to out/real.js so page.html renders the
//     exact milliseconds and ratios measured right before the render.
//   * Checks YouTube description contains the code, flags, and dunderquest.com link,
//     with zero < or > characters.

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const work = mkdtempSync(join(tmpdir(), "curb-rewrite-js-debug-release-"));
const problems: string[] = [];
const fail = (what: string) => problems.push(what);

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function measure(cmd: string[], cwd: string, wantOut: string, label: string, runs = 5): number {
  const times: number[] = [];
  for (let i = 0; i < runs; i++) {
    const t0 = performance.now();
    const r = Bun.spawnSync(cmd, { cwd });
    const dt = performance.now() - t0;
    if (r.exitCode !== 0) {
      fail(`${label} failed (exit ${r.exitCode}): ${r.stderr.toString()}`);
      return -1;
    }
    const out = r.stdout.toString().trim();
    if (out !== wantOut) {
      fail(`${label} printed ${JSON.stringify(out)}, expected ${JSON.stringify(wantOut)}`);
      return -1;
    }
    times.push(dt);
  }
  const med = median(times);
  console.log(`  ${label.padEnd(20)} median=${med.toFixed(1)} ms  (runs: ${times.map((x) => x.toFixed(1)).join(", ")})  out=${wantOut}`);
  return med;
}

try {
  const rustVer = Bun.spawnSync(["rustc", "--version"]).stdout.toString().trim();
  const nodeVer = Bun.spawnSync(["node", "--version"]).stdout.toString().trim();
  if (!rustVer) throw new Error("rustc isn't on the PATH");
  if (!nodeVer) throw new Error("node isn't on the PATH");
  console.log(`verify: ${rustVer} | node ${nodeVer}`);

  // 1. Write exact JS and Rust files from short.json.
  const jsPath = join(work, short.js.file);
  writeFileSync(jsPath, short.js.lines.join("\n") + "\n");

  const rsPath = join(work, short.rust.file);
  const rsSrc = [short.rust.head, ...short.rust.lines, short.rust.tail].join("\n") + "\n";
  writeFileSync(rsPath, rsSrc);

  // 2. Compile Rust debug (default) and release (-O), requiring zero warnings.
  const dbgBin = join(work, "bench_dbg");
  const relBin = join(work, "bench_rel");

  const cDbg = Bun.spawnSync(["rustc", "--edition", "2021", "--color", "never", "-o", dbgBin, rsPath], { cwd: work });
  if (cDbg.exitCode !== 0) fail(`rustc debug failed:\n${cDbg.stderr.toString()}`);
  else if (cDbg.stderr.toString().trim()) fail(`rustc debug warned:\n${cDbg.stderr.toString()}`);

  const cRel = Bun.spawnSync(["rustc", "--edition", "2021", "--color", "never", "-O", "-o", relBin, rsPath], { cwd: work });
  if (cRel.exitCode !== 0) fail(`rustc -O failed:\n${cRel.stderr.toString()}`);
  else if (cRel.stderr.toString().trim()) fail(`rustc -O warned:\n${cRel.stderr.toString()}`);

  // 3. Benchmark all three with real runs.
  const wantOut = short.js.stdout;
  if (short.rust.stdout !== wantOut) fail(`js.stdout (${short.js.stdout}) != rust.stdout (${short.rust.stdout})`);

  const nodeMs = measure(["node", jsPath], work, wantOut, "node bench.js");
  const rustDebugMs = cDbg.exitCode === 0 ? measure([dbgBin], work, wantOut, "rustc (debug)") : -1;
  const rustReleaseMs = cRel.exitCode === 0 ? measure([relBin], work, wantOut, "rustc -O (release)") : -1;

  if (nodeMs > 0 && rustDebugMs > 0 && rustReleaseMs > 0) {
    const debugSlowerThanNode = rustDebugMs / nodeMs;
    const releaseFasterThanNode = nodeMs / rustReleaseMs;
    const releaseFasterThanDebug = rustDebugMs / rustReleaseMs;

    console.log(
      `  ratios: debug is ${debugSlowerThanNode.toFixed(1)}x slower than node; ` +
      `release is ${releaseFasterThanNode.toFixed(1)}x faster than node and ${releaseFasterThanDebug.toFixed(0)}x faster than debug`
    );

    if (rustDebugMs <= nodeMs * 2) {
      fail(`expected debug Rust (${rustDebugMs.toFixed(1)} ms) to be >2x slower than Node (${nodeMs.toFixed(1)} ms)`);
    }
    if (nodeMs <= rustReleaseMs * 4) {
      fail(`expected release Rust (${rustReleaseMs.toFixed(1)} ms) to be >4x faster than Node (${nodeMs.toFixed(1)} ms)`);
    }
    if (releaseFasterThanDebug < 50) {
      fail(`expected release Rust to be >=50x faster than debug (got ${releaseFasterThanDebug.toFixed(1)}x)`);
    }

    // Write real measured timings to out/real.js so page.html shows these exact runs.
    const outDir = join(HERE, "out");
    mkdirSync(outDir, { recursive: true });
    const real = {
      nodeVersion: nodeVer,
      rustcVersion: rustVer.split(" ").slice(0, 2).join(" "),
      stdout: wantOut,
      nodeMs: Math.round(nodeMs),
      rustDebugMs: Math.round(rustDebugMs),
      rustReleaseMs: Math.max(1, Math.round(rustReleaseMs)),
      debugSlowerRatio: Number(debugSlowerThanNode.toFixed(1)),
      releaseVsNodeRatio: Math.round(releaseFasterThanNode),
      releaseVsDebugRatio: Math.round(releaseFasterThanDebug),
    };
    writeFileSync(
      join(outDir, "real.js"),
      `// Written by verify.ts: real Node.js and rustc (debug vs -O) timings measured before render.\nwindow.REAL = ${JSON.stringify(real, null, 2)};\n`
    );
  }

  // 4. Verify YouTube metadata rules.
  const yt = short.youtube;
  if (yt.title.length > 70) fail(`youtube.title is ${yt.title.length} chars (max 70)`);
  if (/[<>]/.test(yt.title + yt.description)) fail("youtube title or description contains < or >");
  if (!yt.description.includes("rustc -O bench.rs")) fail("description missing rustc -O command");
  if (!yt.description.includes("cargo run --release")) fail("description missing cargo run --release");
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
console.log("VERIFY result=ok: real Node.js, real rustc debug, and real rustc -O timings all verified");
