// Holds this Short to the real rustc. Run from the repo root (render.ts does,
// before it draws a frame):
//
//   bun content/shorts/rust/curb-e0507/verify.ts
//
// Every program the legal pad shows (short.json's rust.programs) is written
// out as rust.file, exactly as the pad draws it, and compiled with the
// installed rustc (edition 2021, no colour):
//
//   * the broken one (`let mine = tray[0];`, with `tray` a Vec<String>) must
//     fail with E0507 and no other error, with the header the Short shows,
//     rustc's arrow (-->) on the line the rehearsal stops Barry at. Sharon's
//     panel shows rustc's lines trimmed (it says so): every line it shows
//     must be a whole line rustc printed, in rustc's order, except the caret
//     line, which rustc prints with its label on the end and the panel splits
//     in two (and wraps) because it's too wide for a phone: the shown carets
//     plus " " plus the shown label must be one line of rustc's. The source
//     line rustc quotes for the error must be the pad's; the two help lines
//     shown must be rustc's, and the source line rustc puts under each must
//     be, word for word, that fix's line on the pad (the borrow) and in the
//     lesson (the clone). Each `+` line must mark exactly what that fix adds;
//   * the fix (`&tray[0]`) and the clone (`tray[0].clone()`) must each compile
//     with nothing on stderr (not even a warning), run, and print exactly what
//     the Short shows, and each must be the broken program with only that one
//     line changed, and that line changed only by what rustc suggests;
//   * "The tray keeps its shrimp": the fix with the tray's length printed after
//     the borrow compiles and still says 2;
//   * the description's other case: dereferencing a `&String` (`*r`) is E0507
//     "cannot move out of `*r` which is behind a shared reference", and rustc
//     helps with the two fixes the description names;
//   * the hook is rustc's message, word for word, with the right code;
//   * the description's code is the pad's, line for line (with ‹ › for
//     YouTube in place of < and >), with rustc's error line, the clone line and
//     the output; no < or > in the title or description; the lesson's code is
//     what was compiled; the end card's "ten scenes" is the game's count.
//
// Exits non-zero, saying what differs, if anything isn't so.

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const rust = short.rust;
const work = mkdtempSync(join(tmpdir(), "curb-e0507-"));
const problems: string[] = [];
const fail = (what: string) => problems.push(what);
const source = (lines: string[]) => lines.join("\n") + "\n";
const yt = (s: string) => s.replace(/</g, "‹").replace(/>/g, "›");

function compile(src: string, file = rust.file) {
  writeFileSync(join(work, file), src);
  const r = Bun.spawnSync(["rustc", "--edition", "2021", "--color", "never", "-o", "prog", file], { cwd: work });
  return { ok: r.exitCode === 0, stderr: r.stderr.toString() };
}
function runProg() {
  const r = Bun.spawnSync([join(work, "prog")], { cwd: work });
  return { ok: r.exitCode === 0, stdout: r.stdout.toString(), stderr: r.stderr.toString() };
}
// Compiles clean (no warnings) and prints exactly `stdout`.
function cleanRun(name: string, lines: string[], stdout: string[]) {
  const built = compile(source(lines));
  if (!built.ok) { fail(`${name}: rustc rejects it:\n${built.stderr}`); return; }
  if (built.stderr.trim()) fail(`${name}: rustc warns:\n${built.stderr}`);
  const ran = runProg();
  const want = stdout.join("\n") + "\n";
  if (!ran.ok) fail(`${name}: it panicked: ${ran.stderr}`);
  if (ran.stdout !== want) fail(`${name}: prints ${JSON.stringify(ran.stdout)}, the Short shows ${JSON.stringify(want)}`);
  else console.log(`  ${name}: compiles clean, prints ${JSON.stringify(ran.stdout)}`);
}

try {
  const version = Bun.spawnSync(["rustc", "--version"]).stdout.toString().trim();
  if (!version) throw new Error("rustc isn't on the PATH");
  console.log(`verify: ${version}`);

  const broken = rust.programs.broken, fixed = rust.programs.fixed, cloned = rust.programs.cloned;
  const at = broken.arrow - 1;  // the line rustc points at, 0-based

  // The broken program: E0507, rustc's own lines.
  {
    const p = broken;
    const built = compile(source(p.lines));
    if (built.ok) fail(`broken: rustc compiled it, but the Short says ${p.code}`);
    else {
      const got = built.stderr.split("\n");
      const codes = [...built.stderr.matchAll(/^error\[(E\d{4})\]/gm)].map((m) => m[1]);
      if (codes.length !== 1 || codes[0] !== p.code) fail(`broken: rustc reports ${codes.join(", ") || "no code"}, the Short shows only ${p.code}`);
      const shown: { text: string; kind: string }[] = p.shown;
      if (shown[0].text !== `error[${p.code}]: ${p.message}`) fail(`broken: the header shown isn't error[${p.code}]: ${p.message}`);
      if (got[0] !== shown[0].text) fail(`broken: rustc's first line is ${JSON.stringify(got[0])}, the Short shows ${JSON.stringify(shown[0].text)}`);
      const arrow = /^ *--> [^:]+:(\d+):\d+$/.exec(got[1] ?? "");
      if (!arrow || +arrow[1] !== p.arrow) fail(`broken: rustc points at ${got[1]}, the Short says line ${p.arrow}`);
      // Every line shown is rustc's, in rustc's order.
      let k = -1;
      const labels: string[] = [];
      for (let i = 0; i < shown.length; i++) {
        const s = shown[i];
        if (s.kind === "label") continue;
        let want = s.text;
        if (s.kind === "carets") {
          const label = shown[i + 1];
          if (!label || label.kind !== "label") { fail("broken: carets shown without their label"); continue; }
          want = `${s.text} ${label.text}`;
          labels.push(label.text);
        }
        const j = got.findIndex((l, n) => n > k && l === want);
        if (j < 0) { fail(`broken: rustc doesn't print ${JSON.stringify(want)} after line ${k + 1} of its output:\n${built.stderr}`); continue; }
        k = j;
      }
      if (JSON.stringify(labels) !== JSON.stringify(p.labels)) fail(`broken: the labels shown are ${JSON.stringify(labels)}, the Short means ${JSON.stringify(p.labels)}`);
      // The quoted line before the first help is the pad's; after each help, it's that fix's line.
      const firstHelp = shown.findIndex((s) => s.kind === "sugg");
      const errSrc = shown.slice(0, firstHelp).filter((s) => s.kind === "src");
      for (const s of errSrc) {
        const m = /^(\d+) \| (.*)$/.exec(s.text);
        if (!m || p.lines[+m[1] - 1] !== m[2]) fail(`broken: the quoted line ${JSON.stringify(s.text)} isn't the pad's`);
      }
      if (!errSrc.some((s) => s.text.startsWith(`${p.arrow} | `))) fail(`broken: the panel doesn't quote line ${p.arrow}`);
      const helps = shown.filter((s) => s.kind === "sugg").map((s) => s.text);
      if (JSON.stringify(helps) !== JSON.stringify(p.helps.map((h: any) => h.text))) fail(`broken: the helps shown are ${JSON.stringify(helps)}, the Short means ${JSON.stringify(p.helps)}`);
      for (const h of p.helps) {
        const i = shown.findIndex((s) => s.kind === "sugg" && s.text === h.text);
        const src = shown[i + 1], plus = shown[i + 2];
        const fix = rust.programs[h.fix];
        if (!src || src.kind !== "src" || src.text !== `${p.arrow} | ${fix.lines[at]}`) fail(`broken: under "${h.text}" rustc's line ${JSON.stringify(src?.text)} isn't the ${h.fix} program's line ${p.arrow}`);
        if (!plus || plus.kind !== "plus") { fail(`broken: no + line under "${h.text}"`); continue; }
        // The +s sit under exactly what the fix adds to the broken line.
        const off = `${p.arrow} | `.length;
        const start = plus.text.indexOf("+"), end = plus.text.lastIndexOf("+") + 1;
        const added = src.text.slice(start, end);
        const without = (src.text.slice(0, start) + src.text.slice(end)).slice(off);
        if (without !== p.lines[at]) fail(`broken: rustc's + marks under "${h.text}" don't mark what the fix adds`);
        else console.log(`  rustc suggests adding ${JSON.stringify(added)}: ${fix.lines[at].trim()}`);
      }
      const rehearsed = short.beats.flatMap((b: any) => b.do ?? []).filter((a: any) => a.kind === "rehearse").map((a: any) => a.line);
      if (rehearsed.at(-1) !== p.arrow) fail(`the rehearsal stops at line ${rehearsed.at(-1)}, not rustc's line ${p.arrow}`);
      if (!/^\s*let mine = tray\[0\];$/.test(p.lines[at])) fail("the line rustc rejects isn't the move out of tray[0]");
      if (!p.lines.some((l: string) => /String::from\(/.test(l)) || !p.lines.some((l: string) => /vec!\[/.test(l))) fail("tray isn't a Vec of Strings made by String::from");
      console.log(`  broken: fails with ${p.code} at line ${p.arrow}; all ${shown.length} lines shown are rustc's own, its two helps are the fix and the clone`);
    }
  }

  // The fix and the clone: one line each, changed only as rustc suggests.
  for (const [name, prog] of [["fixed", fixed], ["cloned", cloned]] as [string, any][]) {
    cleanRun(name, prog.lines, prog.stdout);
    const diff = broken.lines.map((l: string, i: number) => [i, l, prog.lines[i]]).filter(([, a, b]: any[]) => a !== b);
    if (prog.lines.length !== broken.lines.length || diff.length !== 1 || diff[0][0] !== at) fail(`${name} isn't the broken program with only line ${broken.arrow} changed: ${JSON.stringify(diff)}`);
  }
  if (fixed.lines[at] !== broken.lines[at].replace("tray[0]", "&tray[0]")) fail("the fix isn't the borrow &tray[0]");
  if (cloned.lines[at] !== broken.lines[at].replace("tray[0]", "tray[0].clone()")) fail("the clone isn't tray[0].clone()");

  // The tray keeps its shrimp: still two after the borrow.
  {
    const probe = [...fixed.lines];
    probe.splice(probe.length - 1, 0, '    println!("{}", tray.len());');
    cleanRun("the tray after the borrow", probe, [...fixed.stdout, "2"]);
  }

  // The description's other E0507: a String taken through a shared reference.
  {
    const sh = rust.shared;
    const built = compile(source(sh.lines), "shared.rs");
    const first = built.stderr.split("\n")[0];
    if (built.ok) fail("shared: rustc compiled *r");
    else if (first !== `error[E0507]: ${sh.message}`) fail(`shared: rustc says ${JSON.stringify(first)}, the description says ${sh.message}`);
    else console.log(`  shared: ${first}`);
    for (const h of sh.helps) if (!built.stderr.split("\n").includes(h)) fail(`shared: rustc doesn't say ${JSON.stringify(h)}`);
  }

  // The hook is rustc's message, and its code.
  const hook = `${short.hook.big.join(" ")} ${short.hook.rest}`;
  if (hook.toLowerCase() !== broken.message.replace(/`/g, "").toLowerCase() || !hook.endsWith(short.hook.rest) || !broken.message.includes(short.hook.rest.replace(/^of /, "")))
    fail(`hook "${hook}" isn't rustc's message "${broken.message}"`);
  if (!short.hook.small.includes(broken.code)) fail(`hook says "${short.hook.small}", the error is ${broken.code}`);

  // The description shows the same code and error.
  const desc: string = short.youtube.description;
  const text = desc.split("\n");
  for (const [name, lines] of [["broken", broken.lines], ["fixed", fixed.lines]] as [string, string[]][]) {
    if (!text.some((_, i) => lines.every((c, j) => text[i + j] === c))) fail(`the description doesn't have the ${name} program line for line`);
  }
  if (!text.includes(cloned.lines[at])) fail("the description doesn't have the clone line");
  if (!text.includes(yt(broken.shown[0].text))) fail("the description doesn't have rustc's error line");
  if (!desc.includes(`It prints: ${fixed.stdout[0]}`)) fail("the description doesn't say what the fix prints");
  if (!desc.includes(rust.shared.message) || !desc.includes(rust.shared.lines[3].trim())) fail("the description's shared-reference case isn't the one checked");
  if (!desc.includes("https://dunderquest.com/curb/")) fail("the description doesn't link the game");
  if (/[<>]/.test(desc + short.youtube.title)) fail("YouTube refuses < or > in the title or description");
  if (short.youtube.title.length > 70) fail("the YouTube title is over 70 characters");

  // The lesson's code is what was compiled.
  const progs = [broken.lines, fixed.lines, cloned.lines];
  for (const block of short.lesson) {
    if (!progs.some((p) => p.length === block.code.length && p.every((c: string, j: number) => block.code[j] === c))) fail(`the lesson's "${block.label}" isn't a program verified here`);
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
