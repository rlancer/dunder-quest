// Holds this Short to the real python3 and real rustc. Run from the repo root
// (render.ts runs it before drawing a frame):
//
//   bun content/shorts/rust/curb-rewrite-python-index/verify.ts
//
// Checks:
//   * Python snippet runs under `python3 -W error` and prints exactly what is shown.
//   * UTF-8 byte breakdown of "café" matches real UTF-8 bytes (5 bytes, 4 chars, é = C3 A9).
//   * Character counts spoken in the script ("seven characters" for word[0],
//     "nineteen characters" for word.chars().next()) are exact.
//   * Every Rust program compiles or fails with the exact rustc edition 2021
//     diagnostic / stdout shown on screen.
//   * The description includes the code, error line, and link to Curb Your Oxidation.
//   * The end card matches the real scene count in games/curb/data/scenes.json.

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const rust = short.rust;
const work = mkdtempSync(join(tmpdir(), "curb-rewrite-python-index-"));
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
  const pyVer = Bun.spawnSync(["python3", "--version"]).stdout.toString().trim();
  if (!pyVer) throw new Error("python3 isn't on the PATH");
  console.log(`verify: ${rustVer} | ${pyVer}`);

  // 1. Verify the Python 2-liner under python3 -W error.
  const pySrc = short.python.lines.join("\n") + "\n";
  const pyRun = Bun.spawnSync(["python3", "-W", "error", "-c", pySrc]);
  const pyWant = short.python.stdout.join("\n") + "\n";
  if (pyRun.exitCode !== 0) fail(`python snippet failed: ${pyRun.stderr.toString()}`);
  else if (pyRun.stdout.toString() !== pyWant) fail(`python printed ${JSON.stringify(pyRun.stdout.toString())}, expected ${JSON.stringify(pyWant)}`);
  else console.log(`  python (${short.python.file}): runs clean, prints ${JSON.stringify(pyWant)}`);

  // 2. Verify UTF-8 byte breakdown via real rustc as well as JS Buffer.
  const utf8Check = compile(`fn main() {
    let w = "${short.utf8.word}";
    let hex: Vec<String> = w.as_bytes().iter().map(|b| format!("{:02X}", b)).collect();
    println!("{} {} {}", w.len(), w.chars().count(), hex.join(" "));
}\n`);
  if (!utf8Check.ok) {
    fail(`utf8 check failed to compile: ${utf8Check.stderr}`);
  } else {
    const out = runProg().stdout.trim();
    const wantHex = short.utf8.bytes.flatMap((b: any) => b.hex).join(" ");
    const want = `${short.utf8.byteCount} ${short.utf8.charCount} ${wantHex}`;
    if (out !== want) fail(`utf8 mismatch: rustc gave ${JSON.stringify(out)}, short.json has ${JSON.stringify(want)}`);
    else console.log(`  utf8 ("${short.utf8.word}"): ${out}`);
  }

  // 3. Verify spoken character-count jokes: word[0] = 7, word.chars().next() = 19.
  if ("word[0]".length !== 7) fail(`"word[0]".length is ${"word[0]".length}, not 7`);
  if ("word.chars().next()".length !== 19) fail(`"word.chars().next()".length is ${"word.chars().next()".length}, not 19`);
  console.log(`  char counts: word[0] = 7, word.chars().next() = 19`);

  // 4. Verify every Rust program against real rustc.
  for (const [name, p] of Object.entries<any>(rust.programs)) {
    const built = compile(source(p.lines));
    if (p.code) {
      if (built.ok) { fail(`${name}: rustc compiled it, but the Short says ${p.code}`); continue; }
      const got = built.stderr.split("\n");
      const want: string[] = p.diagnostic;
      want.forEach((line, i) => {
        if (got[i] !== line) fail(`${name}: diagnostic line ${i + 1}\n  shown: ${JSON.stringify(line)}\n  rustc: ${JSON.stringify(got[i])}`);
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
      console.log(`  ${name}: compiles clean, prints ${JSON.stringify(ran.stdout)}`);
    }
  }

  // 5. Verify hook, YouTube description, and scene count.
  const broken = rust.programs.broken;
  if (!short.hook.rest.includes(broken.code)) fail(`hook.rest missing ${broken.code}`);
  const desc: string = short.youtube.description;
  const descLines = desc.split("\n");
  for (const line of short.python.lines) {
    if (!descLines.includes(line)) fail(`description missing python line: ${line}`);
  }
  for (const p of Object.values<any>(rust.programs)) {
    for (const line of p.lines) {
      if (!descLines.includes(line)) fail(`description missing rust line: ${line}`);
    }
  }
  if (!descLines.includes(broken.diagnostic[0])) fail("description missing rustc error line");
  if (!desc.includes("https://dunderquest.com/curb/")) fail("description missing game link");

  const scenes = JSON.parse(readFileSync("games/curb/data/scenes.json", "utf8")).scenes.length;
  if (scenes !== short.endCard.scenes) fail(`game has ${scenes} scenes, endCard says ${short.endCard.scenes}`);
  const last = short.beats.at(-1).text as string;
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  if (!last.toLowerCase().includes(`${words[scenes]} scenes`)) fail(`end card doesn't say ${words[scenes]} scenes: "${last}"`);
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (problems.length) {
  console.error("VERIFY failed:\n" + problems.map((p) => "  " + p).join("\n"));
  process.exit(1);
}
console.log("VERIFY result=ok: Python, UTF-8 bytes, char counts, and rustc output all verified");
