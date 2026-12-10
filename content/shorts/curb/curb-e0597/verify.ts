// Holds this Short to the real rustc. Run from the repo root (render.ts does,
// before it draws a frame):
//
//   bun content/shorts/curb/curb-e0597/verify.ts
//
// Every program the legal pad shows (short.json's rust.programs) is written
// out as rust.file, exactly as the pad draws it, and compiled with the
// installed rustc (edition 2021, no colour):
//
//   * the broken one (`seat` borrows `chair`, a String made inside a block,
//     and is used after the block) must fail with E0597 and no other error.
//     rustc's arrow (-->) must point at the line the Short says (the borrow),
//     and the rehearsal must stop Barry at the line rustc labels "borrow later
//     used here". Sharon's panel shows rustc's lines trimmed (it says so):
//     every line it shows must be a whole line rustc printed, in rustc's
//     order, except each caret line, which rustc prints with its label on the
//     end and the panel splits in two because the whole line is too wide for
//     a phone. So the shown carets plus " " plus the shown label must be one
//     line of rustc's, and the labels shown must be exactly the Short's three.
//     The source lines rustc quotes must be the pad's;
//   * the fixed one must compile with nothing on stderr (not even a warning),
//     run, and print exactly what the Short shows; and it must be the broken
//     one with only the `&` taken off (Sharon: "No &. The String moves into
//     your seat"), with `chair` a String made by String::from;
//   * the other fix, in the lesson and the description (the owner kept alive
//     as long as the borrow), must compile clean and print the same;
//   * the truth about non-lexical lifetimes, which Sharon tells ("At the
//     party? Fine."): the broken program with the println moved inside the
//     block, before `chair` is dropped, compiles clean and prints the same.
//     So the error really is the later use;
//   * the hook is rustc's primary label, word for word, with the right code;
//   * the description's code is the pad's (and the other fix), line for
//     line, with rustc's error line and the output; no < or > in the title or
//     description; the lesson's code is what was compiled; the end card's
//     "ten scenes" is the game's count.
//
// Exits non-zero, saying what differs, if anything isn't so.

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const rust = short.rust;
const work = mkdtempSync(join(tmpdir(), "curb-e0597-"));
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

try {
  const version = Bun.spawnSync(["rustc", "--version"]).stdout.toString().trim();
  if (!version) throw new Error("rustc isn't on the PATH");
  console.log(`verify: ${version}`);

  const broken = rust.programs.broken, fixed = rust.programs.fixed;
  if (broken.lines.length !== fixed.lines.length) fail("the fix doesn't fit the pad's lines");

  // The broken program: E0597, rustc's own lines.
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
      let at = -1;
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
        const j = got.findIndex((l, k) => k > at && l === want);
        if (j < 0) { fail(`broken: rustc doesn't print ${JSON.stringify(want)} after line ${at + 1} of its output:\n${built.stderr}`); continue; }
        at = j;
      }
      if (JSON.stringify(labels) !== JSON.stringify(p.labels)) fail(`broken: the labels shown are ${JSON.stringify(labels)}, the Short means ${JSON.stringify(p.labels)}`);
      for (const s of shown.filter((x) => x.kind === "src")) {
        const m = /^(\d+) \| (.*)$/.exec(s.text);
        if (!m || p.lines[+m[1] - 1] !== m[2]) fail(`broken: the quoted line ${JSON.stringify(s.text)} isn't the pad's`);
      }
      // Barry is stopped at the line rustc says the borrow is later used on.
      const later = shown.findIndex((x) => x.kind === "label" && x.text === "borrow later used here");
      const src = shown.slice(0, later).reverse().find((x) => x.kind === "src");
      const usedAt = src ? +/^(\d+)/.exec(src.text)![1] : -1;
      if (usedAt !== p.stop) fail(`broken: rustc says the borrow is later used at line ${usedAt}, the Short stops Barry at ${p.stop}`);
      const rehearsed = short.beats.flatMap((b: any) => b.do ?? []).filter((a: any) => a.kind === "rehearse").map((a: any) => a.line);
      if (rehearsed.at(-1) !== p.stop) fail(`the rehearsal stops at line ${rehearsed.at(-1)}, not line ${p.stop}`);
      const usedLine = p.lines[p.stop - 1];
      if (!usedLine.includes("seat")) fail("the line Barry is stopped on doesn't use seat");
      console.log(`  broken: fails with ${p.code}, rustc's arrow at line ${p.arrow}, borrow later used at line ${usedAt}; all ${shown.length} lines shown are rustc's own`);
    }
  }

  // The fix: the `&` taken off, so the String moves into seat.
  cleanRun("fixed", fixed.lines, fixed.stdout);
  const diff = broken.lines.map((l: string, i: number) => [l, fixed.lines[i]]).filter(([a, b]: string[]) => a !== b);
  if (diff.length !== 1 || diff[0][0].replace("&", "") !== diff[0][1]) fail(`the fix isn't the broken program with one & taken off: ${JSON.stringify(diff)}`);
  if (!broken.lines.some((l: string) => /let chair = String::from\(/.test(l))) fail("chair isn't a String made by String::from");

  // The other fix: the owner kept alive as long as the borrow.
  cleanRun("alt", rust.alt.lines, rust.alt.stdout);
  if (JSON.stringify(rust.alt.stdout) !== JSON.stringify(fixed.stdout)) fail("the other fix doesn't print what the fix prints");

  // NLL: borrowing at the party is fine; the error is the use after it.
  const println = broken.lines.findIndex((l: string) => l.trim().startsWith("println!"));
  const close = broken.lines.findIndex((l: string, i: number) => i > 0 && l.trim() === "}" && i < println);
  if (println < 0 || close < 0) fail("can't find the println and the block's close");
  else {
    const inside = broken.lines.filter((_: string, i: number) => i !== println);
    inside.splice(close, 0, "    " + broken.lines[println]);
    cleanRun("println inside the block", inside, fixed.stdout);
  }

  // The hook is rustc's primary label, and its code.
  const hook = `${short.hook.big.join(" ")} ${short.hook.rest}`.toLowerCase();
  if (hook !== broken.labels[0]) fail(`hook "${hook}" isn't rustc's label "${broken.labels[0]}"`);
  if (!short.hook.small.includes(broken.code)) fail(`hook says "${short.hook.small}", the error is ${broken.code}`);

  // The description shows the same code and error.
  const desc: string = short.youtube.description;
  const text = desc.split("\n");
  for (const [name, lines] of [["broken", broken.lines], ["fixed", fixed.lines], ["alt", rust.alt.lines]] as [string, string[]][]) {
    if (!text.some((_, i) => lines.every((c, j) => text[i + j] === c))) fail(`the description doesn't have the ${name} program line for line`);
  }
  if (!text.includes(broken.shown[0].text)) fail("the description doesn't have rustc's error line");
  if (!desc.includes(`It prints: ${fixed.stdout[0]}`)) fail("the description doesn't say what the fix prints");
  if (!desc.includes("https://dunderquest.com/curb/")) fail("the description doesn't link the game");
  if (/[<>]/.test(desc + short.youtube.title)) fail("YouTube refuses < or > in the title or description");
  if (short.youtube.title.length > 70) fail("the YouTube title is over 70 characters");

  // The lesson's code is what was compiled.
  const progs = [broken.lines, fixed.lines, rust.alt.lines];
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
