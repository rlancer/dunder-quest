// Holds this Short to the real rustc (edition 2021) for E0716 temporary lifetime.
// Run from the repo root (render.ts runs it first):
//
//   bun content/shorts/rust/curb-rewrite-e0716/verify.ts
//
// Checks:
//   * Broken snippet fails with exact `error[E0716]` and byte-for-byte diagnostic lines.
//   * Fixed snippet compiles cleanly (0 warnings) and prints exact `Order: latte`.
//   * Writes real rustc version to out/real.js for page.html.
//   * Checks YouTube title length, zero < or >, code presence in description, and CTA.

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const rust = short.rust;
const work = mkdtempSync(join(tmpdir(), "curb-rewrite-e0716-"));
const problems: string[] = [];
const fail = (what: string) => problems.push(what);

const source = (lines: string[]) => [rust.head, ...lines, rust.tail].join("\n") + "\n";

function compile(src: string) {
  writeFileSync(join(work, rust.file), src);
  const r = Bun.spawnSync(["rustc", "--edition", "2021", "--color", "never", "-o", "prog", rust.file], { cwd: work });
  return { ok: r.exitCode === 0, stderr: r.stderr.toString() };
}

function runProg() {
  const r = Bun.spawnSync([join(work, "prog")], { cwd: work });
  return { ok: r.exitCode === 0, stdout: r.stdout.toString(), stderr: r.stderr.toString() };
}

try {
  const rustVer = Bun.spawnSync(["rustc", "--version"]).stdout.toString().trim();
  if (!rustVer) throw new Error("rustc isn't on the PATH");
  console.log(`verify: ${rustVer}`);

  // 1. Verify broken & fixed programs against real rustc.
  for (const [name, p] of Object.entries<any>(rust.programs)) {
    const built = compile(source(p.lines));
    if (p.code) {
      if (built.ok) { fail(`${name}: rustc compiled it, expected ${p.code}`); continue; }
      const got = built.stderr.split("\n");
      const want: string[] = p.diagnostic;
      want.forEach((line, i) => {
        if (got[i] !== line) {
          fail(`${name}: diagnostic line ${i + 1}\n  shown: ${JSON.stringify(line)}\n  rustc: ${JSON.stringify(got[i])}`);
        }
      });
      if (want[0] !== `error[${p.code}]: ${p.message}`) fail(`${name}: header isn't error[${p.code}]: ${p.message}`);
      const codes = [...built.stderr.matchAll(/^error\[(E\d{4})\]/gm)].map((m) => m[1]);
      if (codes.length !== 1 || codes[0] !== p.code) fail(`${name}: rustc reports ${codes.join(", ") || "no code"}, expected ${p.code}`);
      console.log(`  ${name}: fails with ${p.code}, diagnostic matches byte-for-byte (${want.length} lines)`);
    } else {
      if (!built.ok) { fail(`${name}: rustc rejects it:\n${built.stderr}`); continue; }
      if (built.stderr.trim()) fail(`${name}: rustc warns:\n${built.stderr}`);
      const ran = runProg();
      const want = p.stdout.join("\n") + "\n";
      if (!ran.ok) fail(`${name}: panicked: ${ran.stderr}`);
      if (ran.stdout !== want) fail(`${name}: prints ${JSON.stringify(ran.stdout)}, expected ${JSON.stringify(want)}`);
      console.log(`  ${name}: compiles clean (0 warnings), prints ${JSON.stringify(ran.stdout)}`);
    }
  }

  // Write real rustc metadata to out/real.js.
  const outDir = join(HERE, "out");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    join(outDir, "real.js"),
    `// Written by verify.ts: real rustc version verified before render.\nwindow.REAL = ${JSON.stringify({ rustcVersion: rustVer.split(" ").slice(0, 2).join(" ") }, null, 2)};\n`
  );

  // 2. Verify YouTube metadata & CTA.
  const yt = short.youtube;
  if (yt.title.length > 70) fail(`youtube.title is ${yt.title.length} chars (max 70)`);
  if (/[<>]/.test(yt.title + yt.description)) fail("youtube title or description contains < or >");
  for (const p of Object.values<any>(rust.programs)) {
    for (const line of p.lines) {
      if (!yt.description.includes(line.trim())) fail(`description missing Rust line: ${line.trim()}`);
    }
  }
  if (!yt.description.includes(rust.programs.broken.diagnostic[0])) fail("description missing E0716 header");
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
console.log("VERIFY result=ok: real rustc E0716 diagnostic and let-binding fix all verified");
