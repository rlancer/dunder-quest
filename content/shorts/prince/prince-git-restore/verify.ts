/**
 * Holds the Short to the real git.
 *
 * Everything the Short shows of git is in short.json's "git" block. `setup`
 * builds the room before the Short starts, in a fresh scratch folder: one
 * repo with one commit, torch.txt ("torch: out") and gate.txt ("gate: open").
 * Then the steps run in order: a step's `files` are written as the Prince
 * (or the Vizier) edits them, and its `cmd` runs through the real bash and
 * git. For every step this checks, against what git says:
 *
 *   * the exit code and every line printed (`out`, blank lines kept);
 *   * both files as they are on disk afterwards (`room`, the panel and the
 *     room's torch and door);
 *   * the commit HEAD is at (`head`), and both files as that commit has them
 *     (`committed`), which the panel's "not committed" chips are drawn from.
 *
 * It also checks what the Short says in words:
 *   * the trap: git reset --hard puts both files back, the torch with the
 *     gate, and leaves nothing to commit; git checkout . (in the lesson and
 *     the description) does the same;
 *   * "uncommitted work has no reflog": after the reset the reflog holds
 *     only the one commit, and no object in the repo holds the lit torch;
 *   * git status names both files and its hint says git restore discards
 *     changes in the working directory (the line the Short marks);
 *   * git restore gate.txt puts back the gate only: the torch is still lit
 *     and still the only change (git status --short), and git diff shows
 *     just torch.txt;
 *   * the Vizier's tip: once gate.txt is staged, git restore gate.txt does
 *     nothing to it; git restore --staged gate.txt unstages it (still
 *     barred, now an unstaged change), and git restore then puts it back;
 *     git restore --staged --worktree gate.txt (in the lesson) does both;
 *   * every commit id a line says is one git made in the Short.
 *
 * The ids are git's own: the author and dates are fixed, so git computes the
 * same ids every time. GIT_CONFIG_NOSYSTEM, a scratch HOME and a scratch
 * global config (init.defaultBranch = main) keep this machine's settings
 * out of it. git's wording of `git status` has been the same since git 2.23
 * brought in git restore; if another git words it differently, this fails
 * rather than let the Short show something git didn't print.
 *
 *     bun content/shorts/prince/prince-git-restore/verify.ts           # from the repo root
 *     bun content/shorts/prince/prince-git-restore/verify.ts --print   # and print what git said, as short.json's steps
 */

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const NAME = "prince-git-restore";
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const G = short.git;
const PRINT = process.argv.includes("--print");
const FILES = ["torch.txt", "gate.txt"];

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
function tty(cwd: string, line: string): Run {
  const run = Bun.spawnSync(["script", "-qec", line, "/dev/null"], { cwd, env: { ...env("prince", G.date), TERM: "dumb" } });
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

// The room as the Short finds it, before its first step, in a fresh scratch folder.
function build(): string {
  root = mkdtempSync(join(tmpdir(), "prince-restore-"));
  roots.push(root);
  config = join(root, "gitconfig");
  writeFileSync(config, "[init]\n\tdefaultBranch = main\n");
  const room = join(root, "room");
  must(sh(root, "git init -q room"), "init");
  for (const c of G.setup) {
    write(room, c.files);
    must(sh(room, `git add -A && git commit -q -m "${c.commit}"`, c.who, c.date), c.commit);
  }
  return room;
}
function play(room: string, s: any): Run {
  if (s.files) write(room, s.files);
  return s.cmd ? sh(room, s.cmd) : { code: 0, lines: [] };
}
function replay(upto: number): string {
  const room = build();
  for (let i = 0; i <= upto; i++) play(room, G.steps[i]);
  return room;
}
const fileOf = (dir: string, f: string) => toLines(readFileSync(join(dir, f), "utf8"));
const roomOf = (dir: string) => FILES.map((f) => fileOf(dir, f)[0]);
function state(room: string, r: Run) {
  return {
    exit: r.code, out: r.lines, room: roomOf(room),
    head: sh(room, "git rev-parse --short HEAD").lines[0],
    committed: FILES.map((f) => sh(room, `git show HEAD:${f}`).lines[0]),
  };
}

try {
  same("git is new enough to have git restore", sh(tmpdir(), "git restore -h").lines.some((l) => l.startsWith("usage: git restore")), true);

  // The Short, step by step.
  const room = build();
  const said: any[] = [];
  for (const [i, s] of G.steps.entries()) {
    const got = state(room, play(room, s));
    said.push(got);
    const where = `step ${i} ${s.cmd ? `"${s.cmd}"` : "(files)"}`;
    for (const k of ["exit", "out", "room", "head", "committed"] as const) same(`${where}: ${k}`, got[k], s[k]);
  }
  if (PRINT) console.log(JSON.stringify(G.steps.map((s: any, i: number) => ({ ...s, ...said[i] })), null, 2));

  const steps = G.steps as any[];
  const find = (cmd: string) => { const i = steps.findIndex((s) => s.cmd === cmd); if (i < 0) throw new Error(`no step runs ${cmd}`); return i; };
  const reset = find("git reset --hard");
  const status = find("git status");
  const restore = find("git restore gate.txt");
  const diff = find("git diff");
  const base = FILES.map((f) => G.setup[0].files[f][0]);
  const edited = FILES.map((f) => steps[0].files[f][0]);
  const commit = sh(room, "git rev-parse --short HEAD").lines[0];

  // The start: both files changed, neither committed.
  same("the start: both files are edited", edited.map((l, i) => l !== base[i]), [true, true]);
  same("the start: the torch is lit and the gate barred", edited, ["torch: lit", "gate: barred"]);

  // The trap: reset --hard puts back both files.
  same("the trap: reset --hard exit", said[reset].exit, 0);
  same("the trap: it says where HEAD is", said[reset].out, [`HEAD is now at ${commit} ${G.setup[0].commit}`]);
  same("the trap: both files are back as committed", said[reset].room, base);
  const r = replay(reset);
  same("the trap: nothing left to commit", sh(r, "git status --short").lines, []);
  // "No reflog": the reflog has only the commit, and no object holds the lit torch.
  same("no reflog: the reflog after the reset", sh(r, "git reflog --format=%h").lines.every((l) => l === commit), true);
  const blob = sh(r, "printf 'torch: lit\\n' | git hash-object --stdin").lines[0];
  same("no reflog: no object in the repo holds the lit torch", sh(r, `git cat-file -e ${blob}`).code !== 0, true);
  same("no reflog: fsck finds nothing dangling", sh(r, "git fsck --no-reflogs --unreachable").lines, []);
  // git checkout . does the same.
  const co = build();
  play(co, steps[0]);
  must(sh(co, "git checkout ."), "git checkout .");
  same("git checkout .: both files are back as committed", roomOf(co), base);

  // Take two: the same edits as at the start.
  same("take two: the same edits again", said[status - 1].room, edited);
  // git status names both, and its hint names git restore.
  const out = said[status].out as string[];
  same("git status: exit", said[status].exit, 0);
  same("git status: both files modified", out.filter((l) => /^\tmodified: /.test(l)), ["\tmodified:   gate.txt", "\tmodified:   torch.txt"]);
  const hint = out.indexOf('  (use "git restore <file>..." to discard changes in working directory)');
  if (hint < 0) problems.push("git status: no hint naming git restore");
  const mark = short.beats.flatMap((b: any) => b.do ?? []).find((a: any) => a.kind === "mark");
  same("the mark is on git status's git restore hint", mark?.line, hint);
  same("the mark comes after git status runs", short.beats.findIndex((b: any) => (b.do ?? []).includes(mark)) > short.beats.findIndex((b: any) => (b.do ?? []).some((a: any) => a.kind === "run" && a.step === status)), true);
  // The same, on a real terminal (colour off: TERM=dumb).
  const t = replay(status - 1);
  same("a pty: git status", tty(t, "git status").lines, out);

  // The fix: only the gate goes back.
  same("git restore: exit and no output", [said[restore].exit, said[restore].out], [0, []]);
  same("git restore: the gate is back, the torch still lit", said[restore].room, [edited[0], base[1]]);
  const f = replay(restore);
  same("git restore: the torch is the only change", sh(f, "git status --short").lines, [" M torch.txt"]);
  same("git restore: HEAD hasn't moved", said[restore].head, commit);
  same("git diff: only torch.txt", said[diff].out.filter((l: string) => l.startsWith("diff --git")), ["diff --git a/torch.txt b/torch.txt"]);
  same("git diff: out to lit", said[diff].out.filter((l: string) => /^[-+][^-+]/.test(l)), ["-torch: out", "+torch: lit"]);

  // The Vizier's tip: once staged, git restore alone doesn't put it back.
  const s = replay(status - 1);
  must(sh(s, "git add gate.txt"), "git add");
  must(sh(s, "git restore gate.txt"), "restore while staged");
  same("staged: git restore alone leaves the gate barred", fileOf(s, "gate.txt"), ["gate: barred"]);
  must(sh(s, "git restore --staged gate.txt"), "restore --staged");
  same("staged: --staged unstages it, still barred", [fileOf(s, "gate.txt"), sh(s, "git status --short gate.txt").lines], [["gate: barred"], [" M gate.txt"]]);
  must(sh(s, "git restore gate.txt"), "restore after --staged");
  same("staged: then git restore puts it back", [fileOf(s, "gate.txt"), sh(s, "git status --short").lines], [["gate: open"], [" M torch.txt"]]);
  const w = replay(status - 1);
  must(sh(w, "git add gate.txt"), "git add");
  must(sh(w, "git restore --staged --worktree gate.txt"), "--staged --worktree");
  same("--staged --worktree: both at once", [roomOf(w), sh(w, "git status --short").lines], [[edited[0], base[1]], [" M torch.txt"]]);

  // Every commit id a line says is one git made in the Short.
  for (const b of short.beats) for (const x of `${b.text} ${b.say ?? ""}`.match(/\b[0-9a-f]{7}\b/g) ?? []) {
    if (x !== commit) problems.push(`beat "${b.text}" names ${x}, which isn't a commit in the Short`);
  }
} finally {
  for (const r of roots) rmSync(r, { recursive: true, force: true });
}

if (problems.length) {
  console.error(`${NAME}: the Short doesn't show what git does:\n` + problems.join("\n"));
  process.exit(1);
}
console.log(`${NAME}: ${G.steps.length} steps, reset --hard, status, restore, diff, the staged case and checkout ., every line as git says it`);
