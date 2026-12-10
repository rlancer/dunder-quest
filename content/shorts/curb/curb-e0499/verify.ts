// Holds this Short to the real rustc. Run from the repo root (render.ts does,
// before it draws a frame):
//
//   bun content/shorts/curb/curb-e0499/verify.ts
//
// Every program the legal pad shows (short.json's rust.programs) is written
// out as rust.file, exactly as the pad draws it, and compiled with the
// installed rustc (edition 2021, no colour):
//
//   * the broken one (two `&mut foursome` alive together: Barry's borrow is
//     used after Gil's is made) must fail with E0499 and no other error, at
//     the line the Short stops Barry on. Sharon's panel shows rustc's lines
//     trimmed (it says so): every line it shows must be a whole line rustc
//     printed, in rustc's order, except each caret line, which rustc prints
//     with its label on the end ("------ first mutable borrow occurs here")
//     and the panel splits in two because the whole line is too wide for a
//     phone. So the shown carets plus " " plus the shown label must be one
//     line of rustc's, and the three labels shown must be exactly the
//     Short's three: first mutable borrow, second mutable borrow, first
//     borrow later used. The source lines rustc quotes must be the pad's;
//   * the fixed one must compile with nothing on stderr (not even a
//     warning), run, and print exactly what the Short shows;
//   * the truth about non-lexical lifetimes, which the Short tells: the fix
//     still makes two `&mut foursome` borrows (Sharon: "two &mut borrows are
//     fine, one at a time") and only moves Barry's push above Gil's borrow,
//     so the fix is the same lines in another order. And the trap really is
//     the late use: the broken program with Barry's push taken out (so his
//     borrow is never used after Gil's is made) compiles;
//   * the hook is rustc's message, word for word (less the variable's name),
//     with the right error code;
//   * the description's code is the pad's, line for line, with rustc's
//     error line and the output; no < or > in the title or description; the
//     lesson's code is the pad's; the end card's "ten scenes" is the game's
//     count.
//
// Exits non-zero, saying what differs, if anything isn't so.

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const rust = short.rust;
const work = mkdtempSync(join(tmpdir(), "curb-e0499-"));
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
      const shown: { text: string; kind: string }[] = p.shown;
      if (shown[0].text !== `error[${p.code}]: ${p.message}`) fail(`${name}: the header shown isn't error[${p.code}]: ${p.message}`);
      if (got[0] !== shown[0].text) fail(`${name}: rustc's first line is ${JSON.stringify(got[0])}, the Short shows ${JSON.stringify(shown[0].text)}`);
      const arrow = /^ *--> [^:]+:(\d+):\d+$/.exec(got[1] ?? "");
      if (!arrow || +arrow[1] !== p.line) fail(`${name}: rustc points at ${got[1]}, the Short stops Barry at line ${p.line}`);
      // Every line shown is rustc's, in rustc's order (lines left out between them are the trim).
      let at = -1;
      const labels: string[] = [];
      for (let i = 0; i < shown.length; i++) {
        const s = shown[i];
        if (s.kind === "label") continue;  // joined to the carets before it
        let want = s.text;
        if (s.kind === "carets") {
          const label = shown[i + 1];
          if (!label || label.kind !== "label") { fail(`${name}: carets shown without their label`); continue; }
          want = `${s.text} ${label.text}`;
          labels.push(label.text);
        }
        const j = got.findIndex((l, k) => k > at && l === want);
        if (j < 0) { fail(`${name}: rustc doesn't print ${JSON.stringify(want)} after line ${at + 1} of its output:\n${built.stderr}`); continue; }
        at = j;
      }
      if (JSON.stringify(labels) !== JSON.stringify(p.labels)) fail(`${name}: the labels shown are ${JSON.stringify(labels)}, the Short means ${JSON.stringify(p.labels)}`);
      // The source lines rustc quotes are the pad's.
      for (const s of shown.filter((x) => x.kind === "src")) {
        const m = /^(\d+) \| (.*)$/.exec(s.text);
        if (!m || p.lines[+m[1] - 1] !== m[2]) fail(`${name}: the quoted line ${JSON.stringify(s.text)} isn't the pad's`);
      }
      console.log(`  ${name}: fails with ${p.code} at line ${p.line}; all ${shown.length} lines shown are rustc's own, labels ${JSON.stringify(labels)}`);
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

  // Non-lexical lifetimes, told honestly.
  const broken = rust.programs.broken, fixed = rust.programs.fixed;
  const borrows = (lines: string[]) => lines.filter((l) => /= &mut foursome;$/.test(l)).length;
  if (borrows(broken.lines) !== 2) fail("the broken program doesn't make two &mut foursome borrows");
  if (borrows(fixed.lines) !== 2) fail("the fix doesn't still make two &mut foursome borrows, so it can't show they're fine one at a time");
  if ([...broken.lines].sort().join("\n") !== [...fixed.lines].sort().join("\n")) fail("the fix isn't the same lines in another order");
  const barryUse = fixed.lines.findIndex((l: string) => l.trim().startsWith("barry."));
  const gilBorrow = fixed.lines.findIndex((l: string) => l.includes("let gil = &mut"));
  if (!(barryUse >= 0 && barryUse < gilBorrow)) fail("the fix doesn't finish with Barry's borrow before Gil's starts");
  const noLateUse = broken.lines.filter((l: string) => !l.trim().startsWith("barry."));
  const nll = compile(source(noLateUse));
  if (!nll.ok) fail(`two &mut lines with the first never used after the second should compile, but rustc says:\n${nll.stderr}`);
  else console.log("  without Barry's late push, the same two &mut lines compile: the trap is the late use");

  // The hook is rustc's message, and its code.
  const hook = `${short.hook.big.join(" ")} ${short.hook.rest}`.toLowerCase();
  if (hook !== broken.message.replace(/`[^`]+` /, "")) fail(`hook "${hook}" isn't rustc's message "${broken.message}"`);
  if (!short.hook.small.includes(broken.code)) fail(`hook says "${short.hook.small}", the error is ${broken.code}`);

  // The description shows the same code and error.
  const desc: string = short.youtube.description;
  const text = desc.split("\n");
  for (const name of ["broken", "fixed"]) {
    const lines = rust.programs[name].lines;
    if (!text.some((_, i) => lines.every((c: string, j: number) => text[i + j] === c))) fail(`the description doesn't have the ${name} program line for line`);
  }
  if (!text.includes(broken.shown[0].text)) fail("the description doesn't have rustc's error line");
  if (!desc.includes(`It prints: ${fixed.stdout[0]}`)) fail("the description doesn't say what the fix prints");
  if (!desc.includes("https://dunderquest.com/curb/")) fail("the description doesn't link the game");
  if (/[<>]/.test(desc + short.youtube.title)) fail("YouTube refuses < or > in the title or description");
  if (short.youtube.title.length > 70) fail("the YouTube title is over 70 characters");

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
