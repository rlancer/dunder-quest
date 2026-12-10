// Holds this Short to the real bash. Everything it shows comes from
// short.json: the script in both versions (`versions`), every line typed in
// the terminal, what reached the screen and the exit status (`steps`), the
// words `[` was handed and what it exited (`sees`), Dev's double brackets
// (`doubleBracket`) and the end card's lines. This writes pass.sh into a
// fresh temporary folder and runs it with the real bash in the C locale, and
// fails unless:
//
//   - every step, run on the version of pass.sh the Short shows at that
//     moment, prints exactly the screen shown (stdout and stderr through one
//     pipe, so in the order a terminal shows them, byte for byte) and exits
//     with the status shown; the Short's own actions run the steps in order,
//     each on the version on screen when it's run, and type the line they run;
//   - the trap's screen holds the error named in the title ("unary operator
//     expected") and then the else branch's line, and the fix's never does;
//   - the words `[` gets are the words bash really makes (printf one per line
//     of the same words between the brackets, with order empty), and `[`
//     exits with the status shown: 2 for the trap (a usage error, not false),
//     1 for the quoted test (a clean false);
//   - [[ $order = ready ]] exits 1 when order is empty and 0 for ready, with
//     nothing on stderr;
//   - each end-card line, made into a whole if, prints the else for an empty
//     order and the then for ready, with nothing on stderr.
//
// SAFETY: every command runs only in a folder this script has just made with
// mkdtemp. Before each one, bash cds into it and checks it is there (and
// under the temp folder), or exits without running anything. The folder is
// removed at the end.
//
//   bun content/shorts/shell/shell-unary-operator-expected/verify.ts      (render.ts runs it first)

import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const PREFIX = "short-unary-operator-";
const TMP = realpathSync(tmpdir());
const dir = realpathSync(mkdtempSync(join(TMP, PREFIX)));
if (!dir.startsWith(TMP + "/") || !basename(dir).startsWith(PREFIX) || readdirSync(dir).length !== 0)
  throw new Error(`refusing to run: ${dir} is not a fresh, empty temporary folder`);

const problems: string[] = [];
const GUARD = `cd -- "$SHORT_DIR" || exit 97; [ "$(pwd -P)" = "$SHORT_DIR" ] || exit 98; case "$PWD" in "$SHORT_TMP"/${PREFIX}*) ;; *) exit 99 ;; esac; `;
// Runs `cmd` in bash; `merged` sends stderr into the same pipe as stdout, so the order is a terminal's.
const bash = (cmd: string, merged = false) => {
  const r = spawnSync("bash", ["--noprofile", "--norc", "-c", GUARD + (merged ? `exec 2>&1; ` : "") + cmd], {
    cwd: dir, input: "", encoding: "utf8",
    env: { PATH: process.env.PATH ?? "/usr/bin:/bin", LC_ALL: "C", SHORT_DIR: dir, SHORT_TMP: TMP },
  });
  if (r.status !== null && r.status >= 97 && r.status <= 99) throw new Error(`guard tripped (${r.status}): not in ${dir}, nothing run`);
  return r;
};
const bytesOf = (lines: string[]) => lines.map((l) => l + "\n").join("");
const q = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const SCRIPT: string = short.script;

console.log(`verify: ${bash("bash --version | head -n 1").stdout.trim()}, in ${dir}`);

try {
  // The steps, in the order the Short's actions run them, each on the version on screen.
  let version = "trap", typed = -1;
  const ran: number[] = [];
  for (const beat of short.beats) for (const a of beat.do ?? []) {
    if (a.kind === "edit") version = a.version;
    if (a.kind === "type") typed = a.step;
    if (a.kind === "sees" && !short.sees[a.version]) problems.push(`shows what [ gets for "${a.version}", which "sees" doesn't have`);
    if (a.kind !== "run") continue;
    const step = short.steps[a.step];
    if (a.step !== typed) problems.push(`runs step ${a.step} but the line typed is step ${typed}`);
    if (step.version !== version) problems.push(`step ${a.step} says pass.sh is "${step.version}", but "${version}" is on screen when it runs`);
    ran.push(a.step);
  }
  if (!same(ran, short.steps.map((_: unknown, i: number) => i))) problems.push(`the Short runs steps ${JSON.stringify(ran)}, not each step once in order`);

  for (const [i, step] of short.steps.entries()) {
    writeFileSync(join(dir, SCRIPT), bytesOf(short.versions[step.version]));
    const r = bash(step.cmd, true);
    const want = bytesOf(step.screen);
    if (r.stdout !== want) problems.push(`step ${i}, \`${step.cmd}\` on the ${step.version} script\n  bash printed: ${JSON.stringify(r.stdout)}\n  the Short shows: ${JSON.stringify(want)}`);
    if (r.status !== step.status) problems.push(`step ${i}, \`${step.cmd}\` exited ${r.status}, the Short says ${step.status}`);
    const err = step.screen.some((l: string) => l.endsWith("unary operator expected"));
    if (err !== (step.version === "trap")) problems.push(`step ${i}: the ${step.version} script ${err ? "shows" : "doesn't show"} the error`);
    if (readFileSync(join(dir, SCRIPT), "utf8") !== bytesOf(short.versions[step.version])) problems.push(`step ${i} changed ${SCRIPT}`);
  }
  const trapOut = short.steps[0].screen;
  if (trapOut[1] !== short.versions.trap[4].trim().replace(/^echo "(.*)"$/, "$1")) problems.push(`the trap's second line isn't the else branch's echo`);

  // What [ is handed, and what it exits, with order empty.
  for (const [name, s] of Object.entries(short.sees) as [string, any][]) {
    const inner = s.test.replace(/^\[ /, "").replace(/ \]$/, "");
    if (!short.versions[name][1].includes(s.test)) problems.push(`"${s.test}" isn't line 2 of the ${name} script`);
    const words = bash(`order=${q(s.order)}; printf '%s\\n' ${inner}`).stdout;
    if (words !== bytesOf(s.words)) problems.push(`${s.test} hands [ ${JSON.stringify(words)}, the Short shows ${JSON.stringify(s.words)}`);
    const r = bash(`order=${q(s.order)}; ${s.test}`);
    if (r.status !== s.status) problems.push(`${s.test} exits ${r.status}, the Short says ${s.status}`);
    if ((r.stderr.includes("unary operator expected")) !== (s.status === 2)) problems.push(`${s.test}: stderr ${JSON.stringify(r.stderr)} with exit ${r.status}`);
  }

  // Dev: [[ ]] never splits.
  const db = short.doubleBracket;
  for (const [order, status] of Object.entries(db.statuses) as [string, number][]) {
    const r = bash(`order=${q(order)}; ${db.test}`);
    if (r.status !== status || r.stderr) problems.push(`${db.test} with order=${q(order)} exits ${r.status} (stderr ${JSON.stringify(r.stderr)}), the Short says ${status}`);
  }

  // The end card's lines, as whole ifs: empty takes the else cleanly, ready the then.
  for (const line of short.endLines) for (const [order, want] of [["", "Not yet."], ["ready", "Plate up!"]]) {
    const r = bash(`order=${q(order)}; ${line}; then echo "Plate up!"; else echo "Not yet."; fi`);
    if (r.stdout !== want + "\n" || r.stderr || r.status !== 0) problems.push(`end card \`${line}\` with order=${q(order)} prints ${JSON.stringify(r.stdout + r.stderr)}`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}

if (problems.length) {
  console.error("verify: the Short would show something bash doesn't:\n" + problems.join("\n"));
  process.exit(1);
}
console.log(`verify: ${short.steps.length} runs of pass.sh, the words [ gets and its exit statuses, [[ ]] and the end card match bash`);
