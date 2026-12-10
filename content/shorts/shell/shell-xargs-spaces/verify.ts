// Holds this Short to the real bash, GNU findutils (find, xargs) and GNU
// coreutils (rm). Everything it shows comes from short.json: the kitchen's
// files (`files`), each command typed in the terminal, the bytes find sends
// down the pipe (`sends`, drawn with \n and \0 spelled out), the names rm was
// handed (`args`), what reached the terminal and the exit status (`screen`,
// `status`), and the files left after it (`ls`). This runs each of them in a
// fresh kitchen, in the C locale, in a fresh temporary folder, and fails
// unless:
//
//   - find, on its own, writes exactly `sends`, byte for byte (one file
//     matches, so find's directory order can't change it);
//   - with rm swapped for a probe (printf '%s\0', which prints each name it
//     is handed, ended by a null byte), xargs hands over exactly `args`;
//   - the real command prints exactly `screen` (stdout and stderr together,
//     and never both, so the order isn't a guess), exits `status`, and leaves
//     exactly `ls`, each file left still holding what it held;
//   - what Dev says is so: `find ... -exec rm {} +` hands rm the same one
//     name as the fix and leaves the same files;
//   - the end card's commands, each from a fresh kitchen, leave what the fix
//     leaves;
//   - the beats only type and run the takes that exist, typed before run.
//
// SAFETY: these commands delete files. Every command runs only in a folder
// this script has just made with mkdtemp. Before each one, bash cds into it
// and checks it is there (and under the temp folder), or exits without
// running anything. The folder is removed at the end.
//
//   bun content/shorts/shell/shell-xargs-spaces/verify.ts      (render.ts runs it first)

import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const PREFIX = "short-xargs-spaces-";
const TMP = realpathSync(tmpdir());
const root = realpathSync(mkdtempSync(join(TMP, PREFIX)));
if (!root.startsWith(TMP + "/") || !basename(root).startsWith(PREFIX) || readdirSync(root).length !== 0)
  throw new Error(`refusing to run: ${root} is not a fresh, empty temporary folder`);
const dir = join(root, "kitchen");

const problems: string[] = [];
const GUARD = `cd -- "$SHORT_DIR" || exit 97; [ "$(pwd -P)" = "$SHORT_DIR" ] || exit 98; case "$PWD" in "$SHORT_TMP"/${PREFIX}*/kitchen) ;; *) exit 99 ;; esac; `;
const bash = (cmd: string) => {
  const r = spawnSync("bash", ["--noprofile", "--norc", "-c", GUARD + cmd], {
    cwd: dir, input: "", encoding: "utf8",
    env: { PATH: process.env.PATH ?? "/usr/bin:/bin", LC_ALL: "C", HOME: dir, SHORT_DIR: dir, SHORT_TMP: TMP },
  });
  if (r.status !== null && r.status >= 97 && r.status <= 99) throw new Error(`guard tripped (${r.status}): not in ${dir}, nothing run`);
  return r;
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const all = Object.keys(short.files);

function stock() {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir);
  for (const [name, text] of Object.entries(short.files) as [string, string][]) writeFileSync(join(dir, name), text + "\n");
}
// The files left, in the C locale's order, each still holding what it held.
function left(what: string) {
  const got = readdirSync(dir).sort();
  for (const f of got) {
    if (!(f in short.files)) problems.push(`${what}: a file the kitchen never had: ${f}`);
    else if (readFileSync(join(dir, f), "utf8") !== short.files[f] + "\n") problems.push(`${what}: ${f} changed`);
  }
  return got;
}
// rm swapped for a probe that prints every name it is handed, each ended by a null byte.
const PROBE = `printf '%s\\0'`;
function probe(cmd: string) {
  const swapped = cmd.endsWith(" rm") ? cmd.slice(0, -3) + " " + PROBE : cmd.replace(/ -exec rm \{\} \+$/, ` -exec ${PROBE} {} +`);
  if (swapped === cmd) { problems.push(`can't find rm to swap for the probe in \`${cmd}\``); return []; }
  stock();
  const r = bash(swapped);
  if (r.status !== 0 || r.stderr) problems.push(`probe \`${swapped}\` exited ${r.status}: ${r.stderr}`);
  if (!same(left(`after the probe for \`${cmd}\``), all.slice().sort())) problems.push(`the probe for \`${cmd}\` changed the kitchen`);
  return r.stdout.split("\0").slice(0, -1);
}
function run(label: string, cmd: string, want: { screen: string[]; status: number; ls: string[] }) {
  stock();
  const r = bash(cmd);
  const got = r.stdout + r.stderr;
  if (r.stdout && r.stderr) problems.push(`${label} \`${cmd}\` wrote to both stdout and stderr; the screen's order would be a guess`);
  const screen = want.screen.map((l) => l + "\n").join("");
  if (got !== screen) problems.push(`${label} \`${cmd}\`\n  the terminal got: ${JSON.stringify(got)}\n  the Short shows: ${JSON.stringify(screen)}`);
  if (r.status !== want.status) problems.push(`${label} \`${cmd}\` exited ${r.status}, the Short says ${want.status}`);
  const ls = left(`after ${label}`);
  if (!same(ls, want.ls)) problems.push(`${label}: after \`${cmd}\` the kitchen holds ${JSON.stringify(ls)}, the Short shows ${JSON.stringify(want.ls)}`);
}

try {
  stock();
  console.log(`verify: ${bash("bash --version | head -n 1; find --version | head -n 1; xargs --version | head -n 1; rm --version | head -n 1").stdout.trim().replace(/\n/g, "; ")}, in ${root}`);
  if (!same(left("at the start"), all.slice().sort())) problems.push("the kitchen didn't start with the Short's files");

  short.takes.forEach((take: any, i: number) => {
    const label = `take ${i + 1}`;
    // What find sends down the pipe.
    const find = take.cmd.split(" | ")[0];
    stock();
    const f = bash(find);
    if (f.stdout !== take.sends || f.stderr || f.status !== 0) problems.push(`${label}: \`${find}\` sent ${JSON.stringify(f.stdout)} (${f.status} ${f.stderr}), the Short shows ${JSON.stringify(take.sends)}`);
    // The names rm was handed.
    const args = probe(take.cmd);
    if (!same(args, take.args)) problems.push(`${label}: \`${take.cmd}\` hands rm ${JSON.stringify(args)}, the Short shows ${JSON.stringify(take.args)}`);
    // The real thing.
    run(label, take.cmd, take);
  });

  // What Dev says: -exec rm {} + does what the fix does.
  for (const [cmd, t] of Object.entries(short.sameAs) as [string, number][]) {
    const take = short.takes[t];
    const args = probe(cmd);
    if (!same(args, take.args)) problems.push(`\`${cmd}\` hands rm ${JSON.stringify(args)}, not ${JSON.stringify(take.args)}`);
    run(`\`${cmd}\` for take ${t + 1}`, cmd, take);
  }

  // The end card's commands leave what the fix leaves.
  const fix = short.takes[short.takes.length - 1];
  for (const cmd of short.endLines) run("end card", cmd, fix);

  // The beats only type and run takes that exist, typed before run.
  let typed: number | null = null;
  const ran = new Set<number>();
  for (const a of short.beats.flatMap((b: any) => b.do ?? [])) {
    if (a.kind !== "type" && a.kind !== "run") continue;
    if (!short.takes[a.take]) { problems.push(`${a.kind} points at take ${a.take}, which isn't there`); continue; }
    if (a.kind === "type") typed = a.take;
    else { if (typed !== a.take) problems.push(`runs take ${a.take} but the line typed is take ${typed}`); ran.add(a.take); }
  }
  short.takes.forEach((_: any, i: number) => { if (!ran.has(i)) problems.push(`take ${i + 1} is never run`); });
} finally {
  rmSync(root, { recursive: true, force: true });
}

if (problems.length) {
  console.error("verify: the Short would show something bash, find, xargs or rm doesn't:\n" + problems.join("\n"));
  process.exit(1);
}
console.log(`verify: ${short.takes.length} takes (find's bytes, the names rm got, the screen, status and the files left), -exec rm {} + and the end card all match bash, findutils and coreutils`);
