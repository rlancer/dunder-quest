// Holds this Short to the real shell. Everything it shows on screen comes from
// short.json: the file on the ticket (`file`), every command typed in the
// terminal and what it printed (`runs`), and the facts the cast state out loud
// (`facts`). This runs every one of them through the real bash and GNU
// coreutils, in a folder holding that file, in the C locale the game's own
// shell answers in, and fails unless the output is the same byte for byte
// (uniq -c's padding included), with nothing on stderr and exit status 0.
//
// It also checks the Short's own bookkeeping: every command it runs is the
// one its "type" actions spelled out, every run has its output in `runs`, and
// each thing Uncle Awk chalks on the board is the top line of what the
// terminal was showing when he wrote it.
//
//   bun content/shorts/shell/shell-count-duplicates/verify.ts      (render.ts runs it first)

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const dir = mkdtempSync(join(tmpdir(), "short-shell-"));
writeFileSync(join(dir, short.file.name), short.file.lines.map((l: string) => l + "\n").join(""));

const problems: string[] = [];
const bash = (cmd: string) => spawnSync("bash", ["--noprofile", "--norc", "-c", cmd], {
  cwd: dir, encoding: "utf8", env: { PATH: process.env.PATH ?? "/usr/bin:/bin", LC_ALL: "C" },
});
const check = (cmd: string, want: string[], why: string) => {
  const r = bash(cmd);
  const expect = want.map((l) => l + "\n").join("");
  if (r.status !== 0) problems.push(`${why}: \`${cmd}\` exited ${r.status}`);
  if (r.stderr) problems.push(`${why}: \`${cmd}\` wrote to stderr: ${JSON.stringify(r.stderr)}`);
  if (r.stdout !== expect) problems.push(`${why}: \`${cmd}\`\n  bash printed: ${JSON.stringify(r.stdout)}\n  the Short shows: ${JSON.stringify(expect)}`);
};

console.log(`verify: ${bash("bash --version | head -n 1; sort --version | head -n 1").stdout.trim().replace(/\n/g, "; ")}`);

// What the terminal shows.
for (const [cmd, out] of Object.entries(short.runs)) check(cmd, out as string[], "terminal");
// What the cast say is so.
for (const f of short.facts ?? []) check(f.cmd, f.out, f.why);

// The Short's actions, in the order they happen (beat by beat; within a beat
// the order written is the order in time here).
let typed = "", shown: string[] = [];
const runsSeen = new Set<string>();
for (const beat of short.beats) {
  for (const a of beat.do ?? []) {
    if (a.kind === "type") typed = a.append ? typed + a.text : a.text;
    if (a.kind === "run") {
      if (a.cmd !== typed) problems.push(`runs \`${a.cmd}\` but the line typed says \`${typed}\``);
      if (!short.runs[a.cmd]) problems.push(`runs \`${a.cmd}\`, which has no output in "runs"`);
      shown = short.runs[a.cmd] ?? [];
      runsSeen.add(a.cmd);
    }
    if (a.kind === "board") {
      const top = /^ *(\d+) (.*)$/.exec(shown[0] ?? "");
      if (!top || top[2] !== a.dish || +top[1] !== a.count)
        problems.push(`the board says ${a.dish} ${a.count}, but the terminal's top line is ${JSON.stringify(shown[0])}`);
    }
  }
}
for (const cmd of Object.keys(short.runs)) if (!runsSeen.has(cmd)) problems.push(`"runs" has \`${cmd}\`, which the Short never runs`);

rmSync(dir, { recursive: true, force: true });
if (problems.length) {
  console.error("verify: the Short would show something bash doesn't:\n" + problems.join("\n"));
  process.exit(1);
}
console.log(`verify: ${Object.keys(short.runs).length} commands and ${(short.facts ?? []).length} facts match bash byte for byte`);
