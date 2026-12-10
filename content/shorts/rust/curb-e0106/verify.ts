// Holds this Short to the real rustc. Run from the repo root (render.ts does,
// before it draws a frame):
//
//   bun content/shorts/rust/curb-e0106/verify.ts
//
// Every program the legal pad shows (short.json's rust.programs) is written
// out as rust.file, exactly as the pad draws it, and compiled with the
// installed rustc (edition 2021, no colour):
//
//   * the broken one (longer takes two &str and returns a &str, with no
//     lifetime) must fail with E0106 and no other error, at the line the
//     Short stops Barry on. Sharon's panel shows rustc's lines trimmed (it
//     says so): every line it shows must be a whole line rustc printed, in
//     rustc's order, except the caret line, which rustc prints with its label
//     on the end ("^ expected named lifetime parameter") and the panel splits
//     in two because the whole line is too wide for a phone. So the shown
//     carets plus " " plus the shown label must be one line of rustc's. The
//     help it shows ("borrowed from `a` or `b`") and rustc's suggested fix
//     are checked the same way, and the suggestion must be the fixed
//     program's first line, character for character: the fix on the pad is
//     the one rustc suggests. rustc's wording changes between versions; this
//     checks the installed one says exactly what's shown;
//   * the fixed one must compile with nothing on stderr (not even a
//     warning), run, and print exactly what the Short shows;
//   * the fix changes only the signature;
//   * the description's code is the pad's, line for line, with -> written →
//     and angle brackets ‹ › (YouTube refuses < and >, and the description
//     says so); there's no < or > in the title or description; the lesson's
//     code is the pad's; the end card's "ten scenes" is the game's count.
//
// Exits non-zero, saying what differs, if anything isn't so.

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const rust = short.rust;
const work = mkdtempSync(join(tmpdir(), "curb-e0106-"));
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
      const arrow = /^ *--> [^:]+:(\d+):\d+$/.exec(got[1] ?? "");
      if (!arrow || +arrow[1] !== p.line) fail(`${name}: rustc points at ${got[1]}, the Short stops Barry at line ${p.line}`);
      // Every line shown is rustc's, in rustc's order (lines left out between them are the trim).
      let at = -1;
      for (let i = 0; i < shown.length; i++) {
        const s = shown[i];
        if (s.kind === "label") continue;  // joined to the carets before it
        let want = s.text;
        if (s.kind === "carets") {
          const label = shown[i + 1];
          if (!label || label.kind !== "label") { fail(`${name}: carets shown without their label`); continue; }
          want = `${s.text} ${label.text}`;
        }
        const j = got.findIndex((l, k) => k > at && l === want);
        if (j < 0) { fail(`${name}: rustc doesn't print ${JSON.stringify(want)} after line ${at + 1} of its output:\n${built.stderr}`); continue; }
        at = j;
      }
      // The source line rustc quotes is the pad's.
      const src = shown.find((s) => s.kind === "src")!;
      if (src.text !== `${p.line} | ${p.lines[p.line - 1]}`) fail(`${name}: the quoted line ${JSON.stringify(src.text)} isn't the pad's line ${p.line}`);
      // rustc's suggestion is exactly the fix on the pad.
      const sugg = shown.filter((s) => s.kind === "src")[1];
      if (!sugg || sugg.text !== `${p.line} | ${rust.programs.fixed.lines[p.line - 1]}`) fail(`${name}: rustc's suggestion ${JSON.stringify(sugg?.text)} isn't the fixed program's line ${p.line}`);
      if (!shown.some((s) => s.kind === "help" && s.text.includes("borrowed from `a` or `b`"))) fail(`${name}: the help shown doesn't say "borrowed from \`a\` or \`b\`"`);
      console.log(`  ${name}: fails with ${p.code} at line ${p.line}; all ${shown.length} lines shown are rustc's own, and its suggestion is the fix`);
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

  // The trap is what the Short says: two &str in, a &str out, no lifetime; the fix changes only the signature.
  const broken = rust.programs.broken, fixed = rust.programs.fixed;
  if (broken.lines[0] !== "fn longer(a: &str, b: &str) -> &str {") fail("the broken signature isn't fn longer(a: &str, b: &str) -> &str");
  if (fixed.lines[0] !== "fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {") fail("the fixed signature isn't fn longer<'a>(a: &'a str, b: &'a str) -> &'a str");
  broken.lines.forEach((l: string, i: number) => { if (i > 0 && fixed.lines[i] !== l) fail(`the fix changes line ${i + 1} too`); });

  // The hook is rustc's message, and its code.
  const hook = short.hook.big.join(" ").toLowerCase();
  if (hook !== broken.message) fail(`hook "${hook}" isn't rustc's message "${broken.message}"`);
  if (!short.hook.small.includes(broken.code)) fail(`hook says "${short.hook.small}", the error is ${broken.code}`);

  // The description shows the same code (with YouTube-safe arrows and brackets) and error.
  const yt = (s: string) => s.replace(/->/g, "→").replace(/</g, "‹").replace(/>/g, "›");
  const desc: string = short.youtube.description;
  const text = desc.split("\n");
  for (const name of ["broken", "fixed"]) {
    const lines = rust.programs[name].lines.map(yt);
    if (!text.some((_, i) => lines.every((c: string, j: number) => text[i + j] === c))) fail(`the description doesn't have the ${name} program line for line`);
  }
  if (!text.includes(broken.shown[0].text)) fail("the description doesn't have rustc's error line");
  const help = broken.shown.find((s: any) => s.kind === "help").text.trim();
  if (!text.includes(help)) fail("the description doesn't have rustc's help line");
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
