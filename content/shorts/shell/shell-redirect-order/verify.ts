// Holds this Short to the real shell. Everything it shows comes from
// short.json: the kitchen's file (`files`), every command typed in the
// terminal, what reached the screen, its exit status, the files left after it
// with every line in them, and the wiring table (`runs`: where output, 1, and
// errors, 2, point after each redirect, read left to right). This plays the
// Short's commands in the order it runs them (a "restore" puts the kitchen
// back as it started), through the real bash and GNU coreutils in the C
// locale, in a fresh temporary folder, capturing the terminal's stdout and
// stderr separately, and fails unless:
//
//   - what reached the terminal is what the Short shows, byte for byte, with
//     the same exit status;
//   - the files left are exactly the ones the Short shows, each holding
//     exactly its lines in that order (the orders, then cat's error);
//   - every row of the wiring table is so: for each prefix of the redirects
//     (none, the first, both), run on a fresh kitchen, cat's output (the
//     orders) and its error land on the terminal or in the log exactly as
//     that row says;
//   - what the cast say is so: bash's `&> log` leaves the screen and the log
//     exactly as the fix does (`sameAs`), and the end card's commands, run on
//     a fresh kitchen, end where the Short ends.
//
// SAFETY: every command runs only in a folder this script has just made with
// mkdtemp. Before each one, bash cds into it and checks it is there (and
// under the temp folder), or exits without running anything. The folder is
// removed at the end.
//
//   bun content/shorts/shell/shell-redirect-order/verify.ts      (render.ts runs it first)

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const PREFIX = "short-redirect-order-";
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
const bytesOf = (lines: string[]) => lines.map((l) => l + "\n").join("");
const clear = () => { for (const f of readdirSync(dir)) rmSync(join(dir, f), { recursive: true, force: true }); };
const stock = () => { clear(); for (const [name, lines] of Object.entries(short.files) as [string, string[]][]) writeFileSync(join(dir, name), bytesOf(lines)); };
const ls = () => bash("ls -1A").stdout.split("\n").filter(Boolean);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const read = (f: string) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), "utf8") : null);

function holds(what: string, files: Record<string, string[]>) {
  const want = Object.keys(files).sort();
  const got = ls();
  if (!same(got, want)) problems.push(`${what}: ls says ${JSON.stringify(got)}, the Short shows ${JSON.stringify(want)}`);
  for (const [name, lines] of Object.entries(files)) {
    const real = read(name);
    if (real !== bytesOf(lines)) problems.push(`${what}: ${name} holds ${JSON.stringify(real)}, the Short shows ${JSON.stringify(bytesOf(lines))}`);
  }
}

console.log(`verify: ${bash("bash --version | head -n 1; cat --version | head -n 1").stdout.trim().replace(/\n/g, "; ")}, in ${dir}`);

try {
  stock();
  holds("at the start", short.files);
  const ORDERS = bytesOf(short.files.orders);

  // The wiring table: where 1 (cat's output: the orders) and 2 (its error)
  // really go after each prefix of the redirects. "terminal" is either of the
  // terminal's streams (both are the screen); a file name is that file.
  for (const [cmd, run] of Object.entries(short.runs) as [string, any][]) {
    if (cmd !== [run.base, ...run.redirects].join(" ")) problems.push(`\`${cmd}\` isn't its base and redirects, ${JSON.stringify([run.base, ...run.redirects])}`);
    if (run.wiring.length !== run.redirects.length + 1) problems.push(`\`${cmd}\`: the wiring table needs a row for the start and one per redirect`);
    // The error cat prints, as cat prints it alone.
    stock();
    const err = bash(run.base).stderr;
    if (!err) problems.push(`\`${run.base}\` printed no error`);
    run.wiring.forEach((row: Record<string, string>, k: number) => {
      stock();
      const line = [run.base, ...run.redirects.slice(0, k)].join(" ");
      const r = bash(line);
      const where = (bytes: string) => {
        const at: string[] = [];
        if (r.stdout.includes(bytes) || r.stderr.includes(bytes)) at.push("terminal");
        for (const f of ls()) if (f !== "orders" && (read(f) ?? "").includes(bytes)) at.push(f);
        return at;
      };
      for (const [fd, bytes] of [["1", ORDERS], ["2", err]] as const) {
        const at = where(bytes);
        if (!same(at, [row[fd]])) problems.push(`\`${line}\`: ${fd} went to ${JSON.stringify(at)}, the Short's table says ${row[fd]}`);
      }
    });
  }

  stock();
  let typed = "";
  const seen = new Set<string>();
  for (const beat of short.beats) {
    for (const a of beat.do ?? []) {
      if (a.kind === "restore") { stock(); holds("after take two", short.files); }
      if (a.kind === "type") typed = a.text;
      if (a.kind === "wire" && !short.runs[a.cmd]) problems.push(`wires \`${a.cmd}\`, which has nothing in "runs"`);
      if (a.kind === "wire" && !(a.step >= 0 && a.step < short.runs[a.cmd].wiring.length)) problems.push(`wires step ${a.step} of \`${a.cmd}\`, which has no such row`);
      if (a.kind !== "run") continue;
      const run = short.runs[a.cmd];
      if (a.cmd !== typed) problems.push(`runs \`${a.cmd}\` but the line typed says \`${typed}\``);
      if (!run) { problems.push(`runs \`${a.cmd}\`, which has nothing in "runs"`); continue; }
      if (seen.has(a.cmd)) problems.push(`runs \`${a.cmd}\` twice`);
      seen.add(a.cmd);
      const r = bash(a.cmd);
      if (r.status !== run.status) problems.push(`\`${a.cmd}\` exited ${r.status}, the Short says ${run.status}`);
      if (r.stdout && r.stderr) problems.push(`\`${a.cmd}\` wrote to both stdout and stderr; the screen's order would be a guess`);
      const want = bytesOf(run.screen);
      if (r.stdout + r.stderr !== want) problems.push(`\`${a.cmd}\`\n  the terminal got: ${JSON.stringify(r.stdout + r.stderr)}\n  the Short shows: ${JSON.stringify(want)}`);
      holds(`after \`${a.cmd}\``, run.files);
    }
  }
  for (const cmd of Object.keys(short.runs)) if (!seen.has(cmd)) problems.push(`"runs" has \`${cmd}\`, which the Short never runs`);

  // Dev's line: bash's &> does what the fix does, screen, status and log.
  for (const [cmd, like] of Object.entries(short.sameAs) as [string, string][]) {
    stock();
    const r = bash(cmd);
    const run = short.runs[like];
    if (r.stdout + r.stderr !== bytesOf(run.screen) || r.status !== run.status) problems.push(`\`${cmd}\` printed ${JSON.stringify(r.stdout + r.stderr)} (${r.status}), not what \`${like}\` does`);
    holds(`\`${cmd}\``, run.files);
  }

  // The end card's commands, each from a fresh kitchen, end where the Short ends.
  const last = [...short.beats].flatMap((b: any) => b.do ?? []).filter((a: any) => a.kind === "run").pop();
  for (const cmd of short.endLines) {
    if (!short.runs[cmd] && !short.sameAs[cmd]) problems.push(`the end card shows \`${cmd}\`, which the Short never shows working`);
    stock();
    const r = bash(cmd);
    if (r.stdout + r.stderr !== "") problems.push(`end card: \`${cmd}\` printed ${JSON.stringify(r.stdout + r.stderr)}`);
    holds(`end card \`${cmd}\``, short.runs[last.cmd].files);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}

if (problems.length) {
  console.error("verify: the Short would show something bash doesn't:\n" + problems.join("\n"));
  process.exit(1);
}
console.log(`verify: ${Object.keys(short.runs).length} commands, their wiring step by step, and ${Object.keys(short.sameAs).length} more: screen, exit status and every file's lines match bash and GNU coreutils`);
