// Holds this Short to the real shell. Everything it shows comes from
// short.json: the kitchen's file (`files`), every line typed in the terminal,
// what it printed and its exit status (`runs`), the names cat was handed
// (`args`, the chips under "cat SEES"), and the end card's lines. This plays
// the Short's lines in the order it runs them, as one bash session (each line
// runs after every earlier one, so `f` is still set), through the real bash
// and GNU coreutils in the C locale, in a fresh temporary folder, and fails
// unless:
//
//   - every line on screen is what bash and cat printed, byte for byte, with
//     the same exit status, and the line run is the line typed;
//   - the names cat got are the words bash really made: the same line with
//     cat swapped for printf '%s\n' prints exactly `args`, one per line;
//   - the kitchen's file is untouched, as the Short shows it;
//   - what the cast say is so: with a file called one.txt beside
//     "table one.txt", `rm $f` deletes one.txt and leaves the ticket
//     (`rmTrap`); and the end card's lines, on a fresh kitchen, print the
//     ticket.
//
// SAFETY: every command runs only in a folder this script has just made with
// mkdtemp. Before each one, bash cds into it and checks it is there (and
// under the temp folder), or exits without running anything. The folder is
// removed at the end.
//
//   bun content/shorts/shell/shell-quote-your-variables/verify.ts      (render.ts runs it first)

import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const PREFIX = "short-quote-your-variables-";
const TMP = realpathSync(tmpdir());
const dir = realpathSync(mkdtempSync(join(TMP, PREFIX)));
if (!dir.startsWith(TMP + "/") || !basename(dir).startsWith(PREFIX) || readdirSync(dir).length !== 0)
  throw new Error(`refusing to run: ${dir} is not a fresh, empty temporary folder`);

const problems: string[] = [];
const GUARD = `cd -- "$SHORT_DIR" || exit 97; [ "$(pwd -P)" = "$SHORT_DIR" ] || exit 98; case "$PWD" in "$SHORT_TMP"/${PREFIX}*) ;; *) exit 99 ;; esac; `;
const bash = (cmd: string) => {
  const r = spawnSync("bash", ["--noprofile", "--norc", "-c", GUARD + cmd], {
    cwd: dir, input: "", encoding: "utf8",
    env: { PATH: process.env.PATH ?? "/usr/bin:/bin", LC_ALL: "C", SHORT_DIR: dir, SHORT_TMP: TMP },
  });
  if (r.status !== null && r.status >= 97 && r.status <= 99) throw new Error(`guard tripped (${r.status}): not in ${dir}, nothing run`);
  return r;
};
// The earlier lines of the session, run first with their output dropped.
const session = (before: string[], cmd: string) => before.map((c) => `${c} >/dev/null 2>&1\n`).join("") + cmd;
const bytesOf = (lines: string[]) => lines.map((l) => l + "\n").join("");
const clear = () => { for (const f of readdirSync(dir)) rmSync(join(dir, f), { recursive: true, force: true }); };
const stock = () => { clear(); for (const [name, lines] of Object.entries(short.files) as [string, string[]][]) writeFileSync(join(dir, name), bytesOf(lines)); };
const ls = () => bash("ls -1A").stdout.split("\n").filter(Boolean);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function untouched(what: string) {
  const want = Object.keys(short.files).sort();
  if (!same(ls(), want)) problems.push(`${what}: ls says ${JSON.stringify(ls())}, the Short shows ${JSON.stringify(want)}`);
  for (const [name, lines] of Object.entries(short.files) as [string, string[]][]) {
    let real = "";
    try { real = readFileSync(join(dir, name), "utf8"); } catch { continue; }
    if (real !== bytesOf(lines)) problems.push(`${what}: ${name} holds ${JSON.stringify(real)}, the Short shows ${JSON.stringify(bytesOf(lines))}`);
  }
}

console.log(`verify: ${bash("bash --version | head -n 1; cat --version | head -n 1").stdout.trim().replace(/\n/g, "; ")}, in ${dir}`);

try {
  stock();
  untouched("at the start");

  let typed = "";
  const done: string[] = [];
  for (const beat of short.beats) {
    for (const a of beat.do ?? []) {
      if (a.kind === "type") typed = a.text;
      if (a.kind === "split") {
        if (!done.includes(a.cmd)) problems.push(`shows what \`${a.cmd}\` hands cat before it has run`);
        if (!short.runs[a.cmd]?.args) problems.push(`shows what \`${a.cmd}\` hands cat, but it has no "args"`);
      }
      if (a.kind !== "run") continue;
      const run = short.runs[a.cmd];
      if (a.cmd !== typed) problems.push(`runs \`${a.cmd}\` but the line typed says \`${typed}\``);
      if (!run) { problems.push(`runs \`${a.cmd}\`, which has nothing in "runs"`); continue; }
      if (done.includes(a.cmd)) problems.push(`runs \`${a.cmd}\` twice`);
      const r = bash(session(done, a.cmd));
      if (r.status !== run.status) problems.push(`\`${a.cmd}\` exited ${r.status}, the Short says ${run.status}`);
      if (r.stdout && r.stderr) problems.push(`\`${a.cmd}\` wrote to both stdout and stderr; the screen's order would be a guess`);
      const got = r.stdout + r.stderr, want = bytesOf(run.screen);
      if (got !== want) problems.push(`\`${a.cmd}\`\n  bash printed: ${JSON.stringify(got)}\n  the Short shows: ${JSON.stringify(want)}`);
      if (run.args) {
        if (!a.cmd.startsWith("cat ")) problems.push(`\`${a.cmd}\` has "args" but isn't a cat line`);
        const words = bash(session(done, `printf '%s\\n' ${a.cmd.slice(4)}`)).stdout;
        if (words !== bytesOf(run.args)) problems.push(`\`${a.cmd}\` hands cat ${JSON.stringify(words)}, the Short shows ${JSON.stringify(run.args)}`);
      }
      untouched(`after \`${a.cmd}\``);
      done.push(a.cmd);
    }
  }
  for (const cmd of Object.keys(short.runs)) if (!done.includes(cmd)) problems.push(`"runs" has \`${cmd}\`, which the Short never runs`);

  // Dev Null: unquoted, rm $f deletes a different file called one.txt.
  const trap = short.rmTrap;
  clear();
  for (const f of trap.files) writeFileSync(join(dir, f), "x\n");
  const setF = Object.keys(short.runs)[0];
  bash(session([setF], trap.cmd));
  if (!same(ls(), trap.left)) problems.push(`\`${trap.cmd}\` beside ${JSON.stringify(trap.files)} leaves ${JSON.stringify(ls())}, Dev says ${JSON.stringify(trap.left)}`);

  // The end card's lines, on a fresh kitchen, print the ticket.
  stock();
  const end = bash(short.endLines.join("\n"));
  if (end.status !== 0 || end.stderr || end.stdout !== bytesOf(short.files["table one.txt"]))
    problems.push(`the end card's lines print ${JSON.stringify(end.stdout + end.stderr)} (exit ${end.status})`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}

if (problems.length) {
  console.error("verify: the Short would show something bash doesn't:\n" + problems.join("\n"));
  process.exit(1);
}
console.log(`verify: ${Object.keys(short.runs).length} lines, their output, exit status and the words cat got match bash and GNU cat; rm $f and the end card too`);
