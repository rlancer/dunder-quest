// Holds this Short to the real rustc. Run from the repo root (render.ts does,
// before it draws a frame):
//
//   bun content/shorts/curb/curb-e0384/verify.ts
//
// Every program the legal pad shows (short.json's rust.programs) is written
// out as rust.file, exactly as the pad draws it, and compiled with the
// installed rustc (edition 2021, no colour):
//
//   * the broken one (`let tip = 15;`, printed, then `tip = 20;`) must fail
//     with E0384 and no other error, with the header the Short shows, and
//     rustc's arrow (-->) on the line the rehearsal stops Barry at (the second
//     assignment). Sharon's panel shows rustc's lines trimmed (it says so):
//     every line it shows must be a whole line rustc printed, in rustc's
//     order, except each caret line, which rustc prints with its label on the
//     end and the panel splits in two because it's too wide for a phone: the
//     shown carets plus " " plus the shown label must be one line of rustc's,
//     and the labels must be exactly the Short's two ("first assignment",
//     "cannot assign twice"). The source lines rustc quotes for the error
//     must be the pad's, the first-assignment label on the `let` line and the
//     primary one on the arrow's line. The help shown must be rustc's, the
//     source line under it the fix's line, word for word, and its `+` marks
//     exactly what the fix adds (`mut`, rustc's +++, and the space after it);
//   * the fix must compile with nothing on stderr (not even a warning), run,
//     and print exactly the two lines the Short shows, and be the broken
//     program with only the `let` line changed, by adding `mut `;
//   * the shadowing that Sharon names and the lesson and the description
//     show (`let tip = 20;`) must compile clean and print the same, and be
//     the broken program with only `let ` added before the second assignment;
//   * the hook is rustc's primary label, word for word, with the right code;
//   * the description's code is the pad's (and the shadowing), line for line,
//     with rustc's error line, its help line and the output; no < or > in the
//     title or description; the lesson's code is what was compiled; the end
//     card's "ten scenes" is the game's count.
//
// Exits non-zero, saying what differs, if anything isn't so.

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const rust = short.rust;
const work = mkdtempSync(join(tmpdir(), "curb-e0384-"));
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
// Only line `at` differs between a and b.
function onlyLine(a: string[], b: string[], at: number) {
  if (a.length !== b.length) return false;
  const diff = a.map((l, i) => i).filter((i) => a[i] !== b[i]);
  return diff.length === 1 && diff[0] === at;
}

try {
  const version = Bun.spawnSync(["rustc", "--version"]).stdout.toString().trim();
  if (!version) throw new Error("rustc isn't on the PATH");
  console.log(`verify: ${version}`);

  const broken = rust.programs.broken, fixed = rust.programs.fixed, shadow = rust.shadow;
  const at = broken.arrow - 1, first = broken.first - 1;

  // The broken program: E0384, rustc's own lines.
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
      // Before the help: the pad's lines, the first-assignment label on the let, the primary on the arrow's line.
      const help = shown.findIndex((s) => s.kind === "sugg");
      const errPart = shown.slice(0, help);
      for (const s of errPart.filter((x) => x.kind === "src")) {
        const m = /^(\d+) \| (.*)$/.exec(s.text);
        if (!m || p.lines[+m[1] - 1] !== m[2]) fail(`broken: the quoted line ${JSON.stringify(s.text)} isn't the pad's`);
      }
      const srcBefore = (label: string) => {
        const i = errPart.findIndex((x) => x.kind === "label" && x.text === label);
        const src = errPart.slice(0, i).reverse().find((x) => x.kind === "src");
        return src ? +/^(\d+)/.exec(src.text)![1] : -1;
      };
      if (srcBefore(p.labels[0]) !== p.first) fail(`broken: rustc's first assignment is on line ${srcBefore(p.labels[0])}, the Short says ${p.first}`);
      if (srcBefore(p.labels[1]) !== p.arrow) fail(`broken: rustc's primary label is on line ${srcBefore(p.labels[1])}, the Short says ${p.arrow}`);
      if (!shown.find((x) => x.kind === "carets" && x.text.includes("^"))) fail("broken: no primary carets shown");
      // The help: rustc's, the fix's line under it, + marks on exactly what's added.
      const helps = shown.filter((s) => s.kind === "sugg").map((s) => s.text);
      if (JSON.stringify(helps) !== JSON.stringify(p.helps.map((h: any) => h.text))) fail(`broken: the helps shown are ${JSON.stringify(helps)}, the Short means ${JSON.stringify(p.helps)}`);
      for (const h of p.helps) {
        const i = shown.findIndex((s) => s.kind === "sugg" && s.text === h.text);
        const src = shown[i + 1], plus = shown[i + 2];
        const fix = rust.programs[h.fix];
        if (!src || src.kind !== "src" || src.text !== `${p.first} | ${fix.lines[first]}`) fail(`broken: under "${h.text}" rustc's line ${JSON.stringify(src?.text)} isn't the ${h.fix} program's line ${p.first}`);
        if (!plus || plus.kind !== "plus") { fail(`broken: no + line under "${h.text}"`); continue; }
        const off = `${p.first} | `.length;
        const start = plus.text.indexOf("+"), end = plus.text.lastIndexOf("+") + 1;
        const added = src.text.slice(start, end);
        // rustc marks the keyword itself (`+++` under `mut`); the space after it comes with it.
        const without = (src.text.slice(0, start) + src.text.slice(end).replace(/^ /, "")).slice(off);
        if (added !== "mut" || without !== p.lines[first]) fail(`broken: rustc's + marks under "${h.text}" don't mark what the fix adds`);
        else console.log(`  rustc suggests adding ${JSON.stringify(added)}: ${fix.lines[first].trim()}`);
      }
      const rehearsed = short.beats.flatMap((b: any) => b.do ?? []).filter((a: any) => a.kind === "rehearse").map((a: any) => a.line);
      if (rehearsed.at(-1) !== p.arrow) fail(`the rehearsal stops at line ${rehearsed.at(-1)}, not rustc's line ${p.arrow}`);
      if (!/^\s*let tip = 15;$/.test(p.lines[first]) || !/^\s*tip = 20;$/.test(p.lines[at])) fail("the pad isn't let tip = 15 then tip = 20");
      console.log(`  broken: fails with ${p.code} at line ${p.arrow} (first assignment line ${p.first}); all ${shown.length} lines shown are rustc's own`);
    }
  }

  // The fix: `mut` on the let, and nothing else.
  cleanRun("fixed", fixed.lines, fixed.stdout);
  if (!onlyLine(broken.lines, fixed.lines, first) || fixed.lines[first] !== broken.lines[first].replace("let ", "let mut ")) fail("the fix isn't the broken program with only `mut ` added to the let");

  // Shadowing: a second `let`, and nothing else.
  cleanRun("shadow", shadow.lines, shadow.stdout);
  if (JSON.stringify(shadow.stdout) !== JSON.stringify(fixed.stdout)) fail("the shadowing doesn't print what the fix prints");
  if (!onlyLine(broken.lines, shadow.lines, at) || shadow.lines[at] !== broken.lines[at].replace("tip", "let tip")) fail("the shadowing isn't the broken program with only `let ` before the second assignment");

  // The hook is rustc's primary label, and its code.
  const hook = `${short.hook.big.join(" ")} ${short.hook.rest}`.toLowerCase();
  if (hook !== broken.labels[1]) fail(`hook "${hook}" isn't rustc's label "${broken.labels[1]}"`);
  if (!short.hook.small.includes(broken.code)) fail(`hook says "${short.hook.small}", the error is ${broken.code}`);

  // The description shows the same code, error, help and output.
  const desc: string = short.youtube.description;
  const text = desc.split("\n");
  const has = (lines: string[]) => text.some((_, i) => lines.every((c, j) => text[i + j] === c));
  for (const [name, lines] of [["broken", broken.lines], ["fixed", fixed.lines], ["shadow", shadow.lines]] as [string, string[]][]) {
    if (!has(lines)) fail(`the description doesn't have the ${name} program line for line`);
  }
  if (!text.includes(broken.shown[0].text)) fail("the description doesn't have rustc's error line");
  if (!text.includes(broken.helps[0].text)) fail("the description doesn't have rustc's help line");
  if (!has(["It prints:", ...fixed.stdout])) fail("the description doesn't say what the fix prints");
  if (!desc.includes("https://dunderquest.com/curb/")) fail("the description doesn't link the game");
  if (/[<>]/.test(desc + short.youtube.title)) fail("YouTube refuses < or > in the title or description");
  if (short.youtube.title.length > 70) fail("the YouTube title is over 70 characters");

  // The lesson's code is what was compiled.
  const progs = [broken.lines, fixed.lines, shadow.lines];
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
