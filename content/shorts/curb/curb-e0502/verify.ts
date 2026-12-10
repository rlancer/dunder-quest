// Holds this Short to the real rustc. Run from the repo root (render.ts does,
// before it draws a frame):
//
//   bun content/shorts/curb/curb-e0502/verify.ts
//
// Every program the legal pad shows (short.json's rust.programs) is written
// out as rust.file, between rust.head and rust.tail, exactly as the pad draws
// it, and compiled with the real rustc (edition 2021, no colour):
//
//   * the broken one must fail, and the first lines rustc prints must be the
//     diagnostic the Short shows, byte for byte: the error code, the message,
//     the --> line, and every source line, underline and label;
//   * every other one must compile with nothing on stderr (not even a
//     warning), run, and print exactly the output the Short shows;
//   * the hook on screen must be rustc's message, word for word (less the
//     variable's name), and say the right error code;
//   * Sharon's "a push can move the whole line" is checked too: the Vec that
//     vec!["Barry"] makes has room for one, so the push has to reallocate it;
//   * the description's code is the pad's, line for line, with rustc's
//     message, and the end card's "ten scenes" is the game's count.
//
// Exits non-zero, saying what differs, if anything isn't so.

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const rust = short.rust;
const work = mkdtempSync(join(tmpdir(), "curb-e0502-"));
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
  const version = Bun.spawnSync(["rustc", "--version"]).stdout.toString().trim();
  if (!version) throw new Error("rustc isn't on the PATH");
  console.log(`verify: ${version}`);

  for (const [name, p] of Object.entries<any>(rust.programs)) {
    const built = compile(source(p.lines));
    if (p.code) {
      if (built.ok) { fail(`${name}: rustc compiled it, but the Short says ${p.code}`); continue; }
      const got = built.stderr.split("\n");
      const want: string[] = p.diagnostic;
      want.forEach((line, i) => {
        if (got[i] !== line) fail(`${name}: diagnostic line ${i + 1}\n  shown: ${JSON.stringify(line)}\n  rustc: ${JSON.stringify(got[i])}`);
      });
      if (want[0] !== `error[${p.code}]: ${p.message}`) fail(`${name}: the header shown isn't error[${p.code}]: ${p.message}`);
      // What rustc says straight after what's shown: a blank line and the end, so nothing is cut off mid-diagnostic.
      if (got[want.length] !== "") fail(`${name}: rustc's diagnostic goes on past what's shown: ${JSON.stringify(got[want.length])}`);
      const codes = [...built.stderr.matchAll(/^error\[(E\d{4})\]/gm)].map((m) => m[1]);
      if (codes.length !== 1 || codes[0] !== p.code) fail(`${name}: rustc reports ${codes.join(", ") || "no code"}, the Short shows only ${p.code}`);
      console.log(`  ${name}: fails with ${p.code}, the diagnostic as shown (${want.length} lines)`);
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

  // The hook is rustc's message.
  const broken = Object.values<any>(rust.programs).find((p) => p.code);
  const hook = `${short.hook.big.join(" ")} ${short.hook.rest}`.toLowerCase();
  if (hook !== broken.message.replace(/`[^`]+` /, "")) fail(`hook "${hook}" isn't rustc's message "${broken.message}"`);
  if (!short.hook.small.includes(broken.code)) fail(`hook says "${short.hook.small}", the error is ${broken.code}`);

  // "A push can move the whole line": vec!["Barry"] has room for exactly one, so push must reallocate.
  const cap = compile(`fn main() {\n    let mut line = vec!["Barry"];\n    let before = line.capacity();\n    line.push("Gil");\n    println!("{} {}", before, line.capacity() > before);\n}\n`);
  const capRun = cap.ok ? runProg().stdout.trim() : "";
  if (capRun !== "1 true") fail(`vec!["Barry"] then push: expected capacity 1 and a reallocation, got ${JSON.stringify(capRun || cap.stderr)}`);
  else console.log(`  vec!["Barry"] has capacity 1, so the push reallocates`);

  // The description shows the same code and message.
  const desc: string = short.youtube.description;
  const descLines = desc.split("\n");
  for (const [name, p] of Object.entries<any>(rust.programs)) {
    const shownCode = p.code ? p.lines.slice(0, 4) : p.lines.slice(1, 4);
    const at = descLines.findIndex((l, i) => shownCode.every((c: string, j: number) => descLines[i + j] === c));
    if (at < 0) fail(`the description doesn't have ${name}'s lines ${JSON.stringify(shownCode)}`);
  }
  if (!descLines.includes(broken.diagnostic[0])) fail("the description doesn't have rustc's error line");
  if (!desc.includes("https://dunderquest.com/curb/")) fail("the description doesn't link the game");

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
