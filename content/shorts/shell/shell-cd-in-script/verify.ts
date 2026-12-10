// Holds this Short to the real bash. Everything it shows comes from
// short.json: the kitchen's files (`files`, and which are executable), every
// command typed in the terminal, the prompt in front of it, what reached the
// screen and its exit status (`takes`), and the two shells in "WHO MOVED"
// (`child`: whether a command ran in a child bash, where that child started
// and where its cd left it). This plays each take in one real bash session,
// as a terminal would, with HOME set to the kitchen, PS1 set to the Short's
// (`\w $ `, so the prompt is bash's own `~` and `~/walk-in`), in the C
// locale, in a fresh temporary folder, and fails unless:
//
//   - every prompt bash prints (bash's own `${PS1@P}`) is the one the Short
//     shows, before every command and after the last;
//   - what reached the terminal is what the Short shows, byte for byte, with
//     the same exit status;
//   - a command the Short says runs in a child really does: a probe that
//     every new bash reads (BASH_ENV) records one bash whose parent is the
//     terminal's own shell, starting where the Short says and ending, after
//     the script's cd, where the Short says; and a command the Short says runs
//     in your own shell (source, cat) starts no bash at all;
//   - go.sh is executable, and without chmod +x, ./go.sh is refused (126);
//   - what the cast say is so: `bash go.sh` leaves you where ./go.sh does,
//     with a child too, `. go.sh` does what `source go.sh` does, and a
//     sourced script's exit closes the shell that sourced it (the next
//     command never runs), where run with bash it doesn't;
//   - the end card's commands, each from a fresh kitchen, leave the prompt
//     where the fix does.
//
// SAFETY: every command runs only in a folder this script has just made with
// mkdtemp. Before each session, bash cds into it and checks it is there (and
// under the temp folder), or exits without running anything. The folder is
// removed at the end.
//
//   bun content/shorts/shell/shell-cd-in-script/verify.ts      (render.ts runs it first)

import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const PREFIX = "short-cd-in-script-";
const TMP = realpathSync(tmpdir());
const root = realpathSync(mkdtempSync(join(TMP, PREFIX)));
if (!root.startsWith(TMP + "/") || !basename(root).startsWith(PREFIX) || readdirSync(root).length !== 0)
  throw new Error(`refusing to run: ${root} is not a fresh, empty temporary folder`);
const dir = join(root, "kitchen");          // HOME, and where the terminal starts
const PROBE = join(root, "probe.sh");       // read by every new bash (BASH_ENV)
const LOG = join(root, "probe.log");

const problems: string[] = [];
const GUARD = `cd -- "$SHORT_DIR" || exit 97; [ "$(pwd -P)" = "$SHORT_DIR" ] || exit 98; case "$PWD" in "$SHORT_TMP"/${PREFIX}*/kitchen) ;; *) exit 99 ;; esac; `;
const q = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
const bash = (script: string) => {
  const r = spawnSync("bash", ["--noprofile", "--norc", "-c", GUARD + script], {
    cwd: dir, input: "", encoding: "utf8",
    env: { PATH: process.env.PATH ?? "/usr/bin:/bin", LC_ALL: "C", HOME: dir, SHORT_DIR: dir, SHORT_TMP: TMP, PROBE_LOG: LOG },
  });
  if (r.status !== null && r.status >= 97 && r.status <= 99) throw new Error(`guard tripped (${r.status}): not in ${dir}, nothing run`);
  return r;
};
const bytesOf = (lines: string[]) => lines.map((l) => l + "\n").join("");
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// The probe: a new bash notes its pid, its parent and its directory (as \w
// prints it) when it starts, and again when it exits.
writeFileSync(PROBE, [
  `PS1='\\w'; printf 'child %s %s start %s\\n' "$$" "$PPID" "\${PS1@P}" >> "$PROBE_LOG"`,
  `trap 'PS1="\\w"; printf "child %s %s end %s\\n" "$$" "$PPID" "\${PS1@P}" >> "$PROBE_LOG"' EXIT`,
  "",
].join("\n"));

function stock() {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir);
  for (const [name, lines] of Object.entries(short.files) as [string, string[]][]) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), bytesOf(lines));
    chmodSync(join(dir, name), short.executable.includes(name) ? 0o755 : 0o644);
  }
  writeFileSync(LOG, "");
}
// Every file in the kitchen, with its lines: nothing the Short does writes one.
function filesHold(what: string) {
  const r = bash("find . -type f | sort");
  const got = r.stdout.split("\n").filter(Boolean).map((f) => f.slice(2));
  const want = Object.keys(short.files).sort();
  if (!same(got, want)) problems.push(`${what}: the kitchen holds ${JSON.stringify(got)}, the Short shows ${JSON.stringify(want)}`);
  for (const f of want) if (readFileSync(join(dir, f), "utf8") !== bytesOf(short.files[f])) problems.push(`${what}: ${f} isn't what the Short shows`);
}

// One take, as one terminal session: the prompt, the command, what it printed
// and its status, step by step, and every bash the step started.
function session(cmds: string[]) {
  let script = `PS1=${q(short.ps1)}; export BASH_ENV=${q(PROBE)}; exec 2>&1; `;
  cmds.forEach((c, i) => {
    script += `printf '\\036prompt %s\\n' "\${PS1@P}"; printf 'step ${i} parent %s\\n' "$$" >> "$PROBE_LOG"; ${c}\nprintf '\\036status %s\\n' "$?"; `;
  });
  script += `printf '\\036prompt %s\\n' "\${PS1@P}"`;
  const r = bash(script);
  const parts = r.stdout.split("\x1e").slice(1);
  const steps: { prompt: string; out: string; status: number }[] = [];
  let after: string | null = null;
  for (let i = 0; i < parts.length; i++) {
    const m = /^prompt (.*)\n([\s\S]*)$/.exec(parts[i]);
    if (!m) { problems.push(`unexpected output: ${JSON.stringify(parts[i])}`); continue; }
    const st = /^status (\d+)\n$/.exec(parts[i + 1] ?? "");
    if (st) { steps.push({ prompt: m[1], out: m[2], status: Number(st[1]) }); i++; }
    else { after = m[1]; if (m[2]) problems.push(`printed after the last prompt: ${JSON.stringify(m[2])}`); }
  }
  // The probe's log, split by step: each step's children, and the parent's pid.
  const log = readFileSync(LOG, "utf8").split("\n").filter(Boolean);
  const kids: { parent: string; children: Record<string, { ppid: string; start?: string; end?: string }> }[] = [];
  for (const line of log) {
    const s = /^step (\d+) parent (\d+)$/.exec(line);
    if (s) { kids[Number(s[1])] = { parent: s[2], children: {} }; continue; }
    const c = /^child (\d+) (\d+) (start|end) (.*)$/.exec(line);
    if (!c || !kids.length) { problems.push(`probe: ${line}`); continue; }
    const k = kids[kids.length - 1].children;
    k[c[1]] ??= { ppid: c[2] };
    k[c[1]][c[3] as "start" | "end"] = c[4];
  }
  return { steps, after, kids, raw: r.stdout };
}

function checkTake(label: string, take: any, cmds: string[]) {
  stock();
  const got = session(cmds);
  if (got.steps.length !== take.steps.length) problems.push(`${label}: ran ${got.steps.length} steps, the Short shows ${take.steps.length}\n${got.raw}`);
  take.steps.forEach((want: any, i: number) => {
    const g = got.steps[i];
    if (!g) return;
    const cmd = cmds[i];
    if (g.prompt !== want.prompt) problems.push(`${label} \`${cmd}\`: bash's prompt was ${JSON.stringify(g.prompt)}, the Short shows ${JSON.stringify(want.prompt)}`);
    if (g.out !== bytesOf(want.screen)) problems.push(`${label} \`${cmd}\`\n  the terminal got: ${JSON.stringify(g.out)}\n  the Short shows: ${JSON.stringify(bytesOf(want.screen))}`);
    if (g.status !== want.status) problems.push(`${label} \`${cmd}\` exited ${g.status}, the Short says ${want.status}`);
    const k = got.kids[i];
    const children = k ? Object.values(k.children) : [];
    if (!want.child) {
      if (children.length) problems.push(`${label} \`${cmd}\` started ${children.length} bash(es); the Short says it runs in your own shell`);
    } else {
      if (children.length !== 1) problems.push(`${label} \`${cmd}\` started ${children.length} bash(es); the Short shows one child`);
      const c = children[0];
      if (c && k && c.ppid !== k.parent) problems.push(`${label} \`${cmd}\`: the new bash's parent is ${c.ppid}, not the terminal's shell ${k.parent}`);
      if (c && c.start !== want.child.start) problems.push(`${label} \`${cmd}\`: the child started in ${c.start}, the Short shows ${want.child.start}`);
      if (c && c.end !== want.child.cd) problems.push(`${label} \`${cmd}\`: the child ended in ${c.end}, the Short shows ${want.child.cd}`);
    }
  });
  if (got.after !== take.after) problems.push(`${label}: the prompt after the last command was ${JSON.stringify(got.after)}, the Short shows ${JSON.stringify(take.after)}`);
  filesHold(`after ${label}`);
}

try {
  stock();
  console.log(`verify: ${bash("bash --version | head -n 1; cat --version | head -n 1").stdout.trim().replace(/\n/g, "; ")}, in ${root}`);
  filesHold("at the start");
  for (const f of short.executable) if (!(statSync(join(dir, f)).mode & 0o100)) problems.push(`${f} isn't executable`);

  // The takes, as the Short plays them.
  short.takes.forEach((take: any, i: number) => checkTake(`take ${i + 1}`, take, take.steps.map((s: any) => s.cmd)));

  // The actions only point at steps that exist, in order, typed before run.
  let typed: string | null = null;
  for (const a of short.beats.flatMap((b: any) => b.do ?? [])) {
    if (a.kind === "type" || a.kind === "run") {
      const step = short.takes[a.take]?.steps[a.step];
      if (!step) { problems.push(`${a.kind} points at take ${a.take} step ${a.step}, which isn't there`); continue; }
      if (a.kind === "type") typed = step.cmd;
      else if (typed !== step.cmd) problems.push(`runs \`${step.cmd}\` but the line typed says \`${typed}\``);
    }
    if (a.kind === "proc" && !short.takes[a.take]) problems.push(`proc points at take ${a.take}, which isn't there`);
  }

  // Without chmod +x, ./go.sh is refused.
  stock();
  chmodSync(join(dir, "go.sh"), 0o644);
  const no = bash("./go.sh");
  if (no.status !== 126) problems.push(`./go.sh without chmod +x exited ${no.status}, not 126`);

  // What the cast say: bash go.sh is a child too; . go.sh is source go.sh.
  for (const [cmd, like] of Object.entries(short.sameAs) as [string, string][]) {
    const t = short.takes.findIndex((tk: any) => tk.steps.some((s: any) => s.cmd === like));
    if (t < 0) { problems.push(`sameAs: \`${like}\` isn't in any take`); continue; }
    const take = short.takes[t];
    checkTake(`\`${cmd}\` for \`${like}\``, take, take.steps.map((s: any) => (s.cmd === like ? cmd : s.cmd)));
  }

  // Dev's caution: sourced, an exit closes the shell that sourced it, so the
  // next command never runs; run as bash shut.sh, it doesn't.
  const x = short.exitTrap;
  stock();
  writeFileSync(join(dir, "shut.sh"), bytesOf(x.script));
  const sourced = bash(`${x.cmd}; ${x.after}`);
  if (sourced.stdout !== "") problems.push(`\`${x.cmd}; ${x.after}\` printed ${JSON.stringify(sourced.stdout)}: the shell didn't close`);
  const child = bash(`bash shut.sh; ${x.after}`);
  if (child.stdout !== "still here\n") problems.push(`\`bash shut.sh; ${x.after}\` printed ${JSON.stringify(child.stdout)}`);

  // The end card's commands, each from a fresh kitchen, leave you where the fix does.
  const fix = short.takes[short.takes.length - 1];
  for (const cmd of short.endLines) {
    stock();
    const g = session([cmd]);
    if (g.after !== fix.steps[1].prompt) problems.push(`end card: after \`${cmd}\` the prompt is ${JSON.stringify(g.after)}, not ${JSON.stringify(fix.steps[1].prompt)}`);
    if (Object.keys(g.kids[0]?.children ?? {}).length) problems.push(`end card: \`${cmd}\` started a child bash`);
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}

if (problems.length) {
  console.error("verify: the Short would show something bash doesn't:\n" + problems.join("\n"));
  process.exit(1);
}
console.log(`verify: ${short.takes.length} takes in one real bash session each (prompts, screen, status, and which commands ran in a child bash and where it went), ${Object.keys(short.sameAs).length} more commands, chmod +x, a sourced exit and the end card all match bash`);
