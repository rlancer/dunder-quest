/**
 * Holds the Short to the real git.
 *
 * Everything the Short shows of git is in short.json's "git" block. `setup`
 * builds the palace before the Short starts, in a fresh scratch folder: a
 * bare repo (ledger.git, the remote) and two clones of it, the Prince's
 * (hall) and the Princess's (tower). The Prince commits hall.txt and pushes;
 * the Princess pulls, lights the torch (the first line), commits and pushes.
 * Then the steps run in the Prince's clone: step 0 writes his uncommitted
 * edit (the gate, the last line), and each other step runs its `cmd` through
 * the real bash and git. For every step this checks, against what git says:
 *
 *   * the exit code and every line printed (`out`, blank lines kept);
 *   * hall.txt as it is on disk afterwards (`hall`, the panel and the room);
 *   * the commit HEAD is at (`head`, `git rev-parse --short HEAD`), and
 *     hall.txt as that commit has it (`committed`, `git show HEAD:hall.txt`),
 *     which the panel's "your edit" chips are drawn from;
 *   * the stash (`stash`, what `git stash list` prints).
 *
 * The order of the lines is a terminal's. git writes "Updating x..y" to
 * stdout and the error to stderr; through a pipe its stdout is buffered and
 * comes out last, so the command runs under `stdbuf -oL`, line-buffered as on
 * a terminal (checked against a real pty with `script`, which prints the
 * same lines in the same order). git's progress meter ("remote: Enumerating
 * objects", "Unpacking objects: ... KiB/s") is printed only to a terminal and
 * changes with the machine's speed, so the Short leaves it out, as the other
 * Prince of Versions Shorts do. The remote is "../ledger.git", so fetch says
 * "From ../ledger". pull.rebase is left unset: git's defaults only (a
 * fast-forward prints no hint about it). Colour is off (not a terminal).
 *
 * It also checks what the Short says in words:
 *   * the trap: the Princess's commit and the Prince's edit change different
 *     lines of the same file (so it isn't a conflict), and the pull still
 *     refuses, leaving the edit, HEAD and the stash as they were;
 *   * the stash: the working tree is clean afterwards (the gate's back to
 *     shut) and stash@{0} holds the edit;
 *   * the second pull fast-forwards to the Princess's commit;
 *   * stash pop: both changes are in hall.txt, the edit is uncommitted again,
 *     and the stash is empty ("drops the stash");
 *   * the same line: had the Prince changed the torch's line, pop stops with
 *     a conflict (exit 1, "CONFLICT") and the stash is kept;
 *   * git pull --autostash, which the description names, does all three;
 *   * a pty: `script` shows the same refusal, in the same order, once its
 *     progress lines are set aside;
 *   * every commit id a line says is one git made in the Short.
 *
 * The ids are git's own: the authors and dates are fixed (GIT_AUTHOR_* and
 * GIT_COMMITTER_*), so git computes the same ids every time, the stash's too.
 * GIT_CONFIG_NOSYSTEM, a scratch HOME and a scratch global config keep this
 * machine's settings out of it.
 *
 *     bun content/shorts/prince/prince-stash-before-pull/verify.ts           # from the repo root
 *     bun content/shorts/prince/prince-stash-before-pull/verify.ts --print   # and print what git said, as short.json's steps
 */

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const NAME = "prince-stash-before-pull";
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const G = short.git;
const PRINT = process.argv.includes("--print");
const FILE = "hall.txt";

type Run = { code: number; lines: string[] };
let root = "";
let config = "";
const roots: string[] = [];

function env(who: string, date: string) {
  const [name, email] = G.authors[who];
  return {
    PATH: process.env.PATH ?? "", HOME: root, LC_ALL: "C", TZ: "UTC", GIT_TERMINAL_PROMPT: "0",
    GIT_CONFIG_GLOBAL: config, GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: name, GIT_AUTHOR_EMAIL: email, GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_NAME: name, GIT_COMMITTER_EMAIL: email, GIT_COMMITTER_DATE: date,
    GIT_EDITOR: "true",
  };
}
const toLines = (text: string) => {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trimEnd());
  while (lines.length && lines[lines.length - 1] === "") lines.pop();
  return lines;
};
// A command line run by bash, stdout and stderr in the order a terminal shows them.
function sh(cwd: string, line: string, who = "prince", date: string = G.date): Run {
  const run = Bun.spawnSync(["stdbuf", "-oL", "-eL", "bash", "--norc", "--noprofile", "-c", `exec 2>&1\n${line}`], { cwd, env: env(who, date) });
  return { code: run.exitCode, lines: toLines(run.stdout.toString()) };
}
// The same, on a real pseudo-terminal.
function tty(cwd: string, line: string, who = "prince", date: string = G.date): Run {
  const run = Bun.spawnSync(["script", "-qec", line, "/dev/null"], { cwd, env: { ...env(who, date), TERM: "dumb" } });
  return { code: run.exitCode, lines: toLines(run.stdout.toString()) };
}
const must = (r: Run, what: string) => {
  if (r.code !== 0) throw new Error(`setup failed at ${what}:\n${r.lines.join("\n")}`);
  return r;
};

const problems: string[] = [];
const same = (what: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`${what}\n  git:   ${JSON.stringify(got)}\n  short: ${JSON.stringify(want)}`);
};
const write = (dir: string, files: Record<string, string[]>) => {
  for (const [file, lines] of Object.entries(files)) writeFileSync(join(dir, file), lines.map((l) => `${l}\n`).join(""));
};

// The palace as the Short finds it, in a fresh scratch folder: returns the Prince's clone.
function build(): string {
  root = mkdtempSync(join(tmpdir(), "prince-stash-"));
  roots.push(root);
  config = join(root, "gitconfig");
  writeFileSync(config, "[init]\n\tdefaultBranch = main\n");
  must(sh(root, "git init -q --bare ledger.git"), "init");
  must(sh(root, "git clone -q ledger.git hall 2>/dev/null && git -C hall remote set-url origin ../ledger.git"), "clone hall");
  const hall = join(root, "hall");
  const [first, ...rest] = G.setup;
  write(hall, first.files);
  must(sh(hall, `git add -A && git commit -q -m "${first.commit}" && git push -q origin main`, first.who, first.date), first.commit);
  must(sh(root, "git clone -q ledger.git tower && git -C tower remote set-url origin ../ledger.git"), "clone tower");
  const tower = join(root, "tower");
  for (const c of rest) {
    write(tower, c.files);
    must(sh(tower, `git commit -q -am "${c.commit}" && git push -q origin main`, c.who, c.date), c.commit);
  }
  return hall;
}

function play(hall: string, s: any): Run {
  if (s.files) write(hall, s.files);
  return s.cmd ? sh(hall, s.cmd) : { code: 0, lines: [] };
}
function replay(upto: number): string {
  const hall = build();
  for (let i = 0; i <= upto; i++) play(hall, G.steps[i]);
  return hall;
}
const hallOf = (dir: string) => toLines(readFileSync(join(dir, FILE), "utf8"));
function state(hall: string, r: Run) {
  return {
    exit: r.code, out: r.lines, hall: hallOf(hall),
    head: sh(hall, "git rev-parse --short HEAD").lines[0],
    committed: sh(hall, `git show HEAD:${FILE}`).lines,
    stash: sh(hall, "git stash list").lines,
  };
}

try {
  // The Short, step by step.
  const hall = build();
  const said: any[] = [];
  for (const [i, s] of G.steps.entries()) {
    const got = state(hall, play(hall, s));
    said.push(got);
    const where = `step ${i} ${s.cmd ? `"${s.cmd}"` : "(the start)"}`;
    for (const k of ["exit", "out", "hall", "head", "committed", "stash"] as const) same(`${where}: ${k}`, got[k], s[k]);
  }
  if (PRINT) console.log(JSON.stringify(G.steps.map((s: any, i: number) => ({ ...s, ...said[i] })), null, 2));

  const steps = G.steps as any[];
  const find = (cmd: string, from = 0) => { const i = steps.findIndex((s, j) => j >= from && s.cmd === cmd); if (i < 0) throw new Error(`no step runs ${cmd}`); return i; };
  const pull1 = find("git pull");
  const stash = find("git stash", pull1);
  const pull2 = find("git pull", stash);
  const pop = find("git stash pop", pull2);
  const base = G.setup[0].files[FILE] as string[];
  const theirs = G.setup[1].files[FILE] as string[];
  const mine = steps[0].files[FILE] as string[];
  const changed = (a: string[], b: string[]) => a.map((l, i) => (l === b[i] ? -1 : i)).filter((i) => i >= 0);
  const ids = sh(hall, "git log --format=%h origin/main").lines;   // the Princess's, then the Prince's
  const [princess, prince] = ids;

  // The trap: different lines of the same file, and the pull still refuses.
  same("the trap: the Princess changes only the first line", changed(base, theirs), [0]);
  same("the trap: the Prince changes only the last line", changed(base, mine), [2]);
  if (said[pull1].exit === 0) problems.push("the trap: the first pull didn't fail");
  same("the trap: the refusal names hall.txt", said[pull1].out.includes(`\t${FILE}`), true);
  same("the trap: the refusal ends in Aborting", said[pull1].out[said[pull1].out.length - 1], "Aborting");
  same("the trap: Updating comes before the error", said[pull1].out.findIndex((l: string) => l.startsWith("Updating")) < said[pull1].out.findIndex((l: string) => l.startsWith("error:")), true);
  same("the trap: Updating names the two commits", said[pull1].out.includes(`Updating ${prince}..${princess}`), true);
  same("the trap: the edit is still there", said[pull1].hall, mine);
  same("the trap: HEAD hasn't moved", said[pull1].head, prince);
  same("the trap: no stash yet", said[pull1].stash, []);
  // The real pty prints the same refusal, in the same order, beside its progress meter.
  const t = build();
  play(t, steps[0]);
  const pty = tty(t, "git pull");
  same("a pty: git pull's exit code", pty.code, said[pull1].exit);
  same("a pty: the lines that aren't progress", pty.lines.filter((l) => !/^(remote: |Unpacking objects|Receiving objects)/.test(l)), said[pull1].out);

  // The stash: the tree is clean (the gate shut again) and stash@{0} holds the edit.
  same("the stash: hall.txt goes back to the commit", said[stash].hall, base);
  const s = replay(stash);
  same("the stash: git status --short", sh(s, "git status --short").lines, []);
  same("the stash: stash@{0} holds the gate", sh(s, "git stash show -p stash@{0}").lines.filter((l) => /^[-+][^-+]/.test(l)), ["-gate: shut", "+gate: open"]);

  // The second pull fast-forwards to the Princess's commit.
  same("the second pull: exit", said[pull2].exit, 0);
  same("the second pull: Fast-forward", said[pull2].out.includes("Fast-forward"), true);
  same("the second pull: HEAD is the Princess's commit", said[pull2].head, princess);
  same("the second pull: hall.txt is hers", said[pull2].hall, theirs);

  // stash pop: both changes, the edit uncommitted again, the stash dropped.
  const both = [theirs[0], base[1], mine[2]];
  same("stash pop: exit", said[pop].exit, 0);
  same("stash pop: both changes in hall.txt", said[pop].hall, both);
  same("stash pop: the stash is empty", said[pop].stash, []);
  same("stash pop: it says it dropped the stash", said[pop].out.some((l: string) => /^Dropped refs\/stash@\{0\} \([0-9a-f]{40}\)$/.test(l)), true);
  const p = replay(pop);
  same("stash pop: only the gate is uncommitted", sh(p, "git status --short").lines, [` M ${FILE}`]);
  same("stash pop: HEAD is still the Princess's", said[pop].head, princess);

  // The same line: pop stops with a conflict, and the stash is kept.
  const c = build();
  write(c, { [FILE]: ["torch: dim", base[1], base[2]] });
  must(sh(c, "git stash"), "stash on the same line");
  must(sh(c, "git pull"), "pull on the same line");
  const cpop = sh(c, "git stash pop");
  same("the same line: pop fails", cpop.code, 1);
  same("the same line: pop says CONFLICT", cpop.lines.some((l) => l.startsWith("CONFLICT (content): Merge conflict in hall.txt")), true);
  same("the same line: the stash is kept", sh(c, "git stash list").lines.length, 1);

  // git pull --autostash does all three.
  const a = build();
  play(a, steps[0]);
  const auto = sh(a, "git pull --autostash");
  same("--autostash: exit", auto.code, 0);
  same("--autostash: both changes", hallOf(a), both);
  same("--autostash: no stash left", sh(a, "git stash list").lines, []);

  // Every commit id a line or command says is one git made in the Short.
  const made = new Set(ids);
  for (const b of short.beats) for (const x of `${b.text} ${b.say ?? ""}`.match(/\b[0-9a-f]{7}\b/g) ?? []) {
    if (!made.has(x)) problems.push(`beat "${b.text}" names ${x}, which isn't a commit in the Short`);
  }
} finally {
  for (const r of roots) rmSync(r, { recursive: true, force: true });
}

if (problems.length) {
  console.error(`${NAME}: the Short doesn't show what git does:\n` + problems.join("\n"));
  process.exit(1);
}
console.log(`${NAME}: ${G.steps.length} steps, the refusal, stash, pull, pop, the same-line conflict and --autostash, every line as git says it`);
