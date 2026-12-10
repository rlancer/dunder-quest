// Holds this Short to the real shell. Everything it shows on screen comes from
// short.json: the kitchen's files (`files`), every command typed in the
// terminal, what it printed, its exit status and what `ls` lists after it
// (`runs`). This plays the Short's commands in the order it runs them, through
// the real bash and GNU coreutils in the C locale, in a fresh temporary folder
// holding those files, and fails unless every line on screen is what bash and
// rm printed, byte for byte, and the files left are the ones the Short shows.
//
// For `rm -i`, the answers ("y") come in on stdin, as a person would type
// them. rm writes its questions to stderr with no newline, and a terminal
// echoes the answer after each one; so the screen's lines, with the answers
// taken off their ends, joined together, must be exactly what rm wrote.
//
// SAFETY: every command runs only in a folder this script has just made with
// mkdtemp. Before each one, bash cds into it and checks it is there (and
// that it is under the temp folder), or exits without running anything. The
// folder is removed at the end.
//
//   bun content/shorts/shell/shell-rm-stray-space/verify.ts      (render.ts runs it first)

import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const TMP = realpathSync(tmpdir());
const dir = realpathSync(mkdtempSync(join(TMP, "short-rm-stray-space-")));
if (!dir.startsWith(TMP + "/") || !basename(dir).startsWith("short-rm-stray-space-") || readdirSync(dir).length !== 0)
  throw new Error(`refusing to run: ${dir} is not a fresh, empty temporary folder`);

const problems: string[] = [];
const GUARD = `cd -- "$SHORT_DIR" || exit 97; [ "$(pwd -P)" = "$SHORT_DIR" ] || exit 98; case "$PWD" in "$SHORT_TMP"/short-rm-stray-space-*) ;; *) exit 99 ;; esac; `;
const bash = (cmd: string, input = "") => {
  const r = spawnSync("bash", ["--noprofile", "--norc", "-c", GUARD + cmd], {
    cwd: dir, input, encoding: "utf8",
    env: { PATH: process.env.PATH ?? "/usr/bin:/bin", LC_ALL: "C", SHORT_DIR: dir, SHORT_TMP: TMP },
  });
  if (r.status !== null && r.status >= 97 && r.status <= 99) throw new Error(`guard tripped (${r.status}): not in ${dir}, nothing run`);
  return r;
};
const ls = () => {
  const r = bash("ls -1");
  return r.stdout.split("\n").filter(Boolean);
};
const all = Object.keys(short.files);
const stock = () => { for (const [name, text] of Object.entries(short.files)) writeFileSync(join(dir, name), text + "\n"); };
const same = (a: string[], b: string[]) => JSON.stringify(a) === JSON.stringify(b);

console.log(`verify: ${bash("bash --version | head -n 1; rm --version | head -n 1").stdout.trim().replace(/\n/g, "; ")}, in ${dir}`);

try {
  stock();
  const start = ls();
  if (!same(start, [...all].sort())) problems.push(`the kitchen starts with ${JSON.stringify(start)}, the Short shows ${JSON.stringify(all)}`);

  let typed = "";
  const seen = new Set<string>();
  for (const beat of short.beats) {
    for (const a of beat.do ?? []) {
      if (a.kind === "restore") {
        stock();
        if (!same(ls(), [...all].sort())) problems.push(`after the next shift's restock, ls says ${JSON.stringify(ls())}`);
      }
      if (a.kind === "type") typed = a.append ? typed + a.text : a.text;
      if (a.kind !== "run") continue;
      const run = short.runs[a.cmd];
      if (a.cmd !== typed) problems.push(`runs \`${a.cmd}\` but the line typed says \`${typed}\``);
      if (!run) { problems.push(`runs \`${a.cmd}\`, which has nothing in "runs"`); continue; }
      if (seen.has(a.cmd)) problems.push(`runs \`${a.cmd}\` twice`);
      seen.add(a.cmd);
      const answers: string[] = run.answers ?? [];
      const r = bash(a.cmd, answers.map((x) => x + "\n").join(""));
      if (r.status !== run.status) problems.push(`\`${a.cmd}\` exited ${r.status}, the Short says ${run.status}`);
      if (answers.length) {
        // The questions on stderr, the answers echoed by the terminal.
        if (r.stdout) problems.push(`\`${a.cmd}\` printed on stdout: ${JSON.stringify(r.stdout)}`);
        if (run.screen.length !== answers.length) problems.push(`\`${a.cmd}\`: ${run.screen.length} lines on screen for ${answers.length} answers`);
        const asked = run.screen.map((l: string, i: number) => {
          const tail = " " + answers[i];
          if (!l.endsWith(tail)) problems.push(`\`${a.cmd}\`: line ${JSON.stringify(l)} doesn't end with the answer ${JSON.stringify(answers[i])}`);
          return l.slice(0, l.length - answers[i].length);
        }).join("");
        if (r.stderr !== asked) problems.push(`\`${a.cmd}\`\n  rm asked: ${JSON.stringify(r.stderr)}\n  the Short shows: ${JSON.stringify(asked)}`);
      } else {
        const want = run.screen.map((l: string) => l + "\n").join("");
        const got = r.stdout + r.stderr;
        if (r.stdout && r.stderr) problems.push(`\`${a.cmd}\` wrote to both stdout and stderr; the screen's order would be a guess`);
        if (got !== want) problems.push(`\`${a.cmd}\`\n  bash printed: ${JSON.stringify(got)}\n  the Short shows: ${JSON.stringify(want)}`);
      }
      const left = ls();
      if (!same(left, run.ls)) problems.push(`after \`${a.cmd}\`, ls says ${JSON.stringify(left)}, the Short shows ${JSON.stringify(run.ls)}`);
    }
  }
  for (const cmd of Object.keys(short.runs)) if (!seen.has(cmd)) problems.push(`"runs" has \`${cmd}\`, which the Short never runs`);

  // What the cast say is so.
  stock();
  const each = bash("for f in *; do echo \"$f\"; done").stdout.split("\n").filter(Boolean);
  if (!same(each, [...all].sort())) problems.push(`a star on its own is every file: bash gives ${JSON.stringify(each)}`);
  const stray = bash("printf '%s\\n' * .bak").stdout.split("\n").filter(Boolean);
  if (!same(stray, [...[...all].sort(), ".bak"])) problems.push(`the stray space makes two words, * and .bak: bash gives ${JSON.stringify(stray)}`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}

if (problems.length) {
  console.error("verify: the Short would show something bash doesn't:\n" + problems.join("\n"));
  process.exit(1);
}
console.log(`verify: ${Object.keys(short.runs).length} commands, their output, exit status and the files left match bash and GNU rm`);
