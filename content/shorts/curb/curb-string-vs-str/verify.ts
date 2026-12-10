// Holds this Short to the real rustc. Run from the repo root (render.ts does,
// before it draws a frame):
//
//   bun content/shorts/curb/curb-string-vs-str/verify.ts
//
// Every program the legal pad shows (short.json's rust.programs) is written
// out as rust.file, exactly as the pad draws it, and compiled with the real
// rustc (edition 2021, no colour):
//
//   * the broken one (greet takes a String, called with "Gil") must fail
//     with E0308 and no other error, pointing at the line the Short stops
//     Barry on; the panel shows only two things from rustc, the header line
//     and the label "expected `String`, found `&str`", and each must be
//     printed by rustc as it is shown (the header a whole line of its own,
//     the label on the line the --> points at, after the carets). The rest
//     of rustc's prose is left out, and the panel says it's trimmed;
//   * the other two (.to_string() at the call; greet taking &str, called
//     with a literal and with &guest, a &String) must compile with nothing on
//     stderr, not even a warning, run, and print exactly what the Short shows;
//   * the &str fix really takes both: one call with a string literal, one
//     with a borrowed String;
//   * the description's code is the pad's, line for line, with rustc's error
//     line, there's no < or > in the title or description, and the lesson's
//     code is the pad's; the end card's "ten scenes" is the game's count.
//
// Exits non-zero, saying what differs, if anything isn't so.

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const rust = short.rust;
const work = mkdtempSync(join(tmpdir(), "curb-string-vs-str-"));
const problems: string[] = [];
const fail = (what: string) => problems.push(what);
const source = (lines: string[]) => lines.join("\n") + "\n";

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
  const version = Bun.spawnSync(["rustc", "--version"]).stdout.toString().trim();
  if (!version) throw new Error("rustc isn't on the PATH");
  console.log(`verify: ${version}`);

  const programs = Object.entries<any>(rust.programs);
  const n = programs[0][1].lines.length;
  for (const [name, p] of programs) if (p.lines.length !== n) fail(`${name} has ${p.lines.length} lines, the pad has room for ${n}`);

  for (const [name, p] of programs) {
    const built = compile(source(p.lines));
    if (p.code) {
      if (built.ok) { fail(`${name}: rustc compiled it, but the Short says ${p.code}`); continue; }
      const got = built.stderr.split("\n");
      const codes = [...built.stderr.matchAll(/^error\[(E\d{4})\]/gm)].map((m) => m[1]);
      if (codes.length !== 1 || codes[0] !== p.code) fail(`${name}: rustc reports ${codes.join(", ") || "no code"}, the Short shows only ${p.code}`);
      const [header, label] = p.shown;
      if (header !== `error[${p.code}]: ${p.message}`) fail(`${name}: the header shown isn't error[${p.code}]: ${p.message}`);
      if (got[0] !== header) fail(`${name}: rustc's first line is ${JSON.stringify(got[0])}, the Short shows ${JSON.stringify(header)}`);
      const arrow = /^ *--> [^:]+:(\d+):\d+$/.exec(got[1] ?? "");
      if (!arrow || +arrow[1] !== p.line) fail(`${name}: rustc points at ${got[1]}, the Short stops Barry at line ${p.line}`);
      // The label: on a line of carets under the line rustc points at, in its first section.
      const end = got.indexOf("", 1);
      const section = got.slice(0, end < 0 ? got.length : end).join("\n");
      const firstNote = got.findIndex((l, i) => i > 0 && /^(note|help|error)/.test(l));
      const first = got.slice(0, firstNote < 0 ? got.length : firstNote);
      const labelled = first.some((l) => /^\s*\|.*\^+ /.test(l) && l.endsWith(" " + label));
      if (!labelled) fail(`${name}: rustc's first section doesn't label the carets ${JSON.stringify(label)}:\n${section}`);
      const srcLine = first.find((l) => l.startsWith(`${p.line} | `));
      if (srcLine !== `${p.line} | ${p.lines[p.line - 1]}`) fail(`${name}: rustc quotes ${JSON.stringify(srcLine)}, the pad's line ${p.line} is ${JSON.stringify(p.lines[p.line - 1])}`);
      console.log(`  ${name}: fails with ${p.code} at line ${p.line}; shows ${JSON.stringify(header)} and ${JSON.stringify(label)}, both rustc's own`);
    } else {
      if (!built.ok) { fail(`${name}: rustc rejects it:\n${built.stderr}`); continue; }
      if (built.stderr.trim()) fail(`${name}: rustc warns:\n${built.stderr}`);
      const ran = runProg();
      const want = p.stdout.join("\n") + "\n";
      if (!ran.ok) fail(`${name}: it panicked: ${ran.stderr}`);
      if (ran.stdout !== want) fail(`${name}: prints ${JSON.stringify(ran.stdout)}, the Short shows ${JSON.stringify(want)}`);
      console.log(`  ${name}: compiles clean, prints ${JSON.stringify(ran.stdout)}`);
    }
  }

  // The trap is what the Short says it is: greet takes a String and gets a literal.
  const broken = rust.programs.broken;
  if (!/^fn greet\(name: String\)/.test(broken.lines[0]) || !broken.lines.includes('    greet("Gil");')) fail("the broken program isn't greet(String) called with a literal");
  // The sprinkled fix puts .to_string() at the call and keeps greet(String).
  const spr = rust.programs.sprinkled;
  if (spr.lines[0] !== broken.lines[0] || !spr.lines.includes('    greet("Gil".to_string());')) fail("the sprinkled program isn't the .to_string() call");
  // The fix takes &str, and is called with a literal and with a borrowed String.
  const fix = rust.programs.borrowed;
  if (fix.lines[0] !== "fn greet(name: &str) {") fail("the fix's greet doesn't take &str");
  if (!fix.lines.includes('    greet("Gil");')) fail("the fix isn't called with a literal");
  if (!fix.lines.includes("    let guest = String::from(\"Lamont\");") || !fix.lines.includes("    greet(&guest);")) fail("the fix isn't called with a borrowed String");

  // The hook names the two types the error does.
  if (!broken.shown[1].includes("`String`") || !broken.shown[1].includes("`&str`")) fail("the label shown doesn't name String and &str");
  const hook = short.hook.big.join(" ");
  if (!hook.includes("`String`") || !hook.includes("`&str`")) fail("the hook doesn't name String and &str");

  // The description shows the same code and error.
  const desc: string = short.youtube.description;
  const text = desc.split("\n");
  for (const name of ["broken", "borrowed"]) {
    const lines = rust.programs[name].lines;
    const at = text.findIndex((_, i) => lines.every((c: string, j: number) => text[i + j] === c));
    if (at < 0) fail(`the description doesn't have the ${name} program line for line`);
  }
  if (!text.includes(broken.shown[0])) fail("the description doesn't have rustc's error line");
  if (!desc.includes("https://dunderquest.com/curb/")) fail("the description doesn't link the game");
  if (/[<>]/.test(desc + short.youtube.title)) fail("YouTube refuses < or > in the title or description");

  // The lesson's code is the pad's.
  for (const block of short.lesson) {
    const ok = Object.values<any>(rust.programs).some((p) => p.lines.length === block.code.length && p.lines.every((c: string, j: number) => block.code[j] === c));
    if (!ok) fail(`the lesson's "${block.label}" isn't a program on the pad`);
  }

  // The end card's "ten scenes" is the game's count.
  const scenes = JSON.parse(readFileSync("games/curb/data/scenes.json", "utf8")).scenes.length;
  if (scenes !== short.endCard.scenes) fail(`the game has ${scenes} scenes, the end card says ${short.endCard.scenes}`);
  const last = short.beats.at(-1).text as string;
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  if (!last.toLowerCase().includes(`${words[scenes]} scenes`)) fail(`the end card's line doesn't say ${words[scenes]} scenes: "${last}"`);
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (problems.length) {
  console.error("VERIFY failed: the Short would show something rustc doesn't say:\n" + problems.map((p) => "  " + p).join("\n"));
  process.exit(1);
}
console.log("VERIFY result=ok: every program, error and output is rustc's own");
