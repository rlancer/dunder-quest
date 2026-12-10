// Holds this Short to the real rustc. Run from the repo root (render.ts does,
// before it draws a frame):
//
//   bun content/shorts/rust/curb-e0382/verify.ts
//
// Every program the legal pad shows (short.json's rust.programs) is written
// out as rust.file, exactly as the pad draws it, and compiled with the real
// rustc (edition 2021, no colour):
//
//   * the broken one must fail with E0382 and nothing else, and the first
//     lines rustc prints must be the diagnostic the Short shows, byte for
//     byte: the code, the message, the --> line, and every source line,
//     underline and label. What's shown stops where rustc's first section
//     ends (the next line rustc prints is a bare "  |"). After that the
//     Short trims: of the note and the help that follow it shows only their
//     first lines, each of which must be a line rustc printed, in that order;
//     the lines between them (the note's and the help's own code excerpts)
//     are left out, and the panel says it's trimmed;
//   * every other one must compile with nothing on stderr (not even a
//     warning), run, and print exactly the output the Short shows;
//   * the clone fix's line is the one rustc's help suggests, character for
//     character, and the borrow fix is what its note suggests (the parameter
//     `give` takes is a borrow);
//   * the hook is rustc's message, less the variable's name, and its code;
//   * the description's code is the pad's, line for line, with rustc's
//     error line, and the end card's "ten scenes" is the game's count.
//
// Exits non-zero, saying what differs, if anything isn't so.

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const rust = short.rust;
const work = mkdtempSync(join(tmpdir(), "curb-e0382-"));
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

let brokenStderr = "";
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
      brokenStderr = built.stderr;
      const got = built.stderr.split("\n");
      const want: string[] = p.diagnostic;
      want.forEach((line, i) => {
        if (got[i] !== line) fail(`${name}: diagnostic line ${i + 1}\n  shown: ${JSON.stringify(line)}\n  rustc: ${JSON.stringify(got[i])}`);
      });
      if (want[0] !== `error[${p.code}]: ${p.message}`) fail(`${name}: the header shown isn't error[${p.code}]: ${p.message}`);
      if (got[want.length] !== "  |") fail(`${name}: what's shown doesn't end with rustc's first section; next is ${JSON.stringify(got[want.length])}`);
      // The trimmed lines: each a whole line rustc printed, after what's shown, in order.
      let from = want.length;
      for (const line of p.trimmed ?? []) {
        const at = got.indexOf(line, from);
        if (at < 0) fail(`${name}: rustc doesn't print ${JSON.stringify(line)} after what's shown`);
        else from = at + 1;
      }
      const codes = [...built.stderr.matchAll(/^error\[(E\d{4})\]/gm)].map((m) => m[1]);
      if (codes.length !== 1 || codes[0] !== p.code) fail(`${name}: rustc reports ${codes.join(", ") || "no code"}, the Short shows only ${p.code}`);
      console.log(`  ${name}: fails with ${p.code}, the diagnostic as shown (${want.length} lines, then ${(p.trimmed ?? []).length} trimmed to their first line)`);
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

  const broken = Object.values<any>(rust.programs).find((p) => p.code);

  // The clone fix is rustc's help, line for line: "7 |     give(gift.clone());".
  const cloned = Object.values<any>(rust.programs).find((p) => p.help !== undefined);
  const helpLine = `${cloned.help + 1} | ${cloned.lines[cloned.help]}`;
  const helpAt = brokenStderr.split("\n").findIndex((l) => l.startsWith("help: consider cloning"));
  if (helpAt < 0 || !brokenStderr.split("\n").slice(helpAt).includes(helpLine)) fail(`rustc's help doesn't suggest ${JSON.stringify(helpLine)}`);
  else console.log(`  the clone fix is rustc's own help: ${JSON.stringify(helpLine)}`);
  // The borrow fix is what the note asks for: give's parameter becomes a borrow.
  if (!brokenStderr.includes("consider changing this parameter type in function `give` to borrow instead")) fail("rustc's note doesn't suggest borrowing in give");
  if (!/fn give\(gift: &/.test(rust.programs.lent.lines[0])) fail("the lent program's give doesn't borrow");

  // The hook is rustc's message.
  const hook = short.hook.big.join(" ").toLowerCase();
  if (hook !== broken.message.replace(/: `[^`]+`$/, "")) fail(`hook "${hook}" isn't rustc's message "${broken.message}"`);
  if (!short.hook.small.includes(broken.code)) fail(`hook says "${short.hook.small}", the error is ${broken.code}`);
  if (!short.youtube.title.includes(broken.code) || !short.youtube.title.toLowerCase().includes(hook)) fail("the title doesn't name the error as rustc does");

  // The description shows the same code and error.
  const desc: string = short.youtube.description;
  const descLines = desc.split("\n");
  for (const [name, p] of Object.entries<any>(rust.programs)) {
    const shown = (p.desc as number[]).map((i) => p.lines[i]);
    const at = descLines.findIndex((_, i) => shown.every((c, j) => descLines[i + j] === c));
    if (at < 0) fail(`the description doesn't have ${name}'s lines ${JSON.stringify(shown)}`);
  }
  if (!descLines.includes(broken.diagnostic[0])) fail("the description doesn't have rustc's error line");
  if (!desc.includes("https://dunderquest.com/curb/")) fail("the description doesn't link the game");
  if (/[<>]/.test(desc + short.youtube.title)) fail("YouTube refuses < or > in the title or description");

  // The lesson's code is the pad's.
  for (const block of short.lesson) {
    const ok = Object.values<any>(rust.programs).some((p) => {
      const at = p.lines.indexOf(block.code[0]);
      return at >= 0 && block.code.every((c: string, j: number) => p.lines[at + j] === c);
    });
    if (!ok) fail(`the lesson's "${block.label}" isn't on the pad`);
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
