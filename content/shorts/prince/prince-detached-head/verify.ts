/**
 * Holds the Short to the real git.
 *
 * Everything the Short shows of git is in short.json's "git" block. `setup`
 * builds the hall before the Short starts, in a fresh scratch folder: the
 * Princess's "Dark hall" (left and right torches dark), then the Prince's
 * "Light left torch", on main. Then the steps run in order: a step's `files`
 * are written as the Prince lights a torch, and its `cmd` runs through the
 * real bash and git. For every step this checks, against what git says:
 *
 *   * the exit code and every line printed (`out`, blank lines kept, all of
 *     it, even the advice the console trims);
 *   * the history panel (`log`): `git log --oneline --all`, decorated as on a
 *     terminal;
 *   * the panel's status line (`status`): the first line of `git status`;
 *   * both torch files (`left`, `right`), which the room is drawn from.
 *
 * The console shows git's long advice trimmed (`show`): a number is a whole
 * line of `out`, {"line": i, "cut": n} its first n characters (cut at the end
 * of a sentence, with an ellipsis the page draws dim), and {"skip": [a, b]}
 * a dim marker for lines a to b. This checks that `show` takes every line in
 * order, once, and never changes a character of what it shows.
 *
 * It also checks what the Short says in words:
 *   * the trap: after `git checkout <id>` HEAD is on no branch (git status
 *     says "HEAD detached at"), the commit made there goes on no branch, and
 *     after `git switch main` no branch and no `git log --all` reaches it,
 *     though the commit is still in the repo and in the reflog;
 *   * git printed its id in the warning, and `git branch <name> <id>` (the
 *     fix) puts a branch on it: the branch's tip is that commit, holding the
 *     lit right torch;
 *   * "before you leave, git switch -c": run instead while still detached,
 *     it makes the branch there, and `git switch main` then warns of nothing;
 *   * the description's "git switch --detach does the same, quietly": it
 *     detaches HEAD at the same commit and prints only "HEAD is now at";
 *   * every commit id a line says is one git made in the Short.
 *
 * The ids are git's own: the authors and dates are fixed, so git computes the
 * same ids every time. GIT_CONFIG_NOSYSTEM, a scratch HOME and a scratch
 * global config keep this machine's settings out of it; the config sets
 * log.decorate=short, which is what git's default ("auto") does on a terminal.
 *
 *     bun content/shorts/prince/prince-detached-head/verify.ts           # from the repo root
 *     bun content/shorts/prince/prince-detached-head/verify.ts --print   # and print what git said, as short.json's steps
 */

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const NAME = "prince-detached-head";
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const G = short.git;
const PRINT = process.argv.includes("--print");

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
const must = (r: Run, what: string) => {
  if (r.code !== 0) throw new Error(`${what} failed:\n${r.lines.join("\n")}`);
  return r;
};

const problems: string[] = [];
const same = (what: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`${what}\n  git:   ${JSON.stringify(got)}\n  short: ${JSON.stringify(want)}`);
};
const write = (dir: string, files: Record<string, string>) => {
  for (const [file, line] of Object.entries(files ?? {})) writeFileSync(join(dir, file), `${line}\n`);
};

// The hall as the Short finds it, in a fresh scratch folder.
function build(): string {
  root = mkdtempSync(join(tmpdir(), "prince-detached-"));
  roots.push(root);
  config = join(root, "gitconfig");
  writeFileSync(config, "[log]\n\tdecorate = short\n");
  const hall = join(root, "hall");
  must(sh(root, "git init -q -b main hall"), "init");
  for (const c of G.setup) {
    write(hall, c.files);
    must(sh(hall, "git add -A", c.author), "add");
    must(sh(hall, `git commit -q -m "${c.commit}"`, c.author, c.date ?? G.date), `commit ${c.commit}`);
  }
  return hall;
}
const step = (hall: string, s: any): Run | null => {
  write(hall, s.files);
  return s.cmd ? sh(hall, s.cmd, s.author ?? "prince", s.date ?? G.date) : null;
};
const torch = (hall: string, side: string) => readFileSync(join(hall, side), "utf8").trimEnd();
const state = (hall: string) => ({
  log: sh(hall, "git log --oneline --all").lines,
  status: sh(hall, "git status").lines[0],
  left: torch(hall, "left"),
  right: torch(hall, "right"),
});

// `show` takes every line of `out` once, in order, and changes none.
function checkShow(where: string, out: string[], show: any[] | undefined) {
  if (!show) return;
  let next = 0;
  for (const item of show) {
    if (typeof item === "number") {
      if (item !== next) problems.push(`${where}: show takes line ${item}, expected ${next}`);
      next = item + 1;
    } else if (item.skip) {
      const [a, b] = item.skip;
      if (a !== next || b < a || b >= out.length) problems.push(`${where}: show skips ${a}..${b}, expected from ${next}`);
      next = b + 1;
    } else if ("cut" in item) {
      if (item.line !== next) problems.push(`${where}: show cuts line ${item.line}, expected ${next}`);
      const line = out[item.line] ?? "";
      const kept = line.slice(0, item.cut);
      if (!(item.cut < line.length) || !/[.:]$/.test(kept) || line[item.cut] !== " ") problems.push(`${where}: line ${item.line} isn't cut at the end of a sentence: "${kept}"`);
      next = item.line + 1;
    } else problems.push(`${where}: show item ${JSON.stringify(item)}`);
  }
  if (next !== out.length) problems.push(`${where}: show stops at line ${next} of ${out.length}`);
}

try {
  // The Short, step by step.
  const hall = build();
  const printed: any[] = [];
  for (const [i, s] of G.steps.entries()) {
    const r = step(hall, s);
    const st = state(hall);
    const got = { code: r?.code ?? 0, out: r?.lines ?? [], ...st };
    printed.push({ ...s, exit: got.code, out: got.out, ...st });
    const where = `step ${i} "${s.cmd ?? "(start)"}"`;
    same(`${where}: exit code`, got.code, s.exit);
    same(`${where}: output`, got.out, s.out);
    same(`${where}: git log --oneline --all`, st.log, s.log);
    same(`${where}: git status`, st.status, s.status);
    same(`${where}: left torch`, st.left, s.left);
    same(`${where}: right torch`, st.right, s.right);
    checkShow(where, s.out ?? [], s.show);
  }
  if (PRINT) console.log(JSON.stringify(printed, null, 2));
  const [start, checkout, commit, leave, fix] = G.steps;

  // The trap. Detached at the old commit, on no branch.
  const dark = checkout.cmd.split(" ").pop();
  if (!/^HEAD detached at /.test(checkout.status)) problems.push(`after checkout, git status says "${checkout.status}"`);
  if (!checkout.out.includes("You are in 'detached HEAD' state. You can look around, make experimental")) problems.push("checkout didn't say detached HEAD");
  if (!checkout.out.includes("  git switch -c <new-branch-name>")) problems.push("checkout's advice doesn't name git switch -c");
  // The commit made there is on no branch.
  const right = /^\[detached HEAD ([0-9a-f]{7})\] Light right torch$/.exec(commit.out[0])?.[1];
  if (!right) problems.push(`the commit didn't go on a detached HEAD: ${commit.out[0]}`);
  // Leaving: no branch, no git log --all, reaches it; it's still in the repo and the reflog.
  const scratch = build();
  for (const s of G.steps.slice(0, 4)) step(scratch, s);
  same("after leaving: branches holding it", sh(scratch, `git branch --contains ${right}`).lines, []);
  if (leave.log.some((l: string) => l.startsWith(right + " "))) problems.push("after leaving, git log --all still shows the commit");
  same("after leaving: still in the repo", sh(scratch, `git cat-file -t ${right}`).lines, ["commit"]);
  if (!sh(scratch, "git reflog").lines.some((l) => l.startsWith(right + " "))) problems.push("after leaving, the reflog doesn't list the commit");
  if (!leave.out[0].startsWith("Warning: you are leaving 1 commit behind") || !leave.out.includes(`  ${right} Light right torch`)) problems.push("git switch main didn't warn of the commit left behind");
  if (!leave.out.includes(` git branch <new-branch-name> ${right}`)) problems.push("the warning doesn't print the id with git branch");

  // The fix: a branch on the id git printed.
  same("the fix's command uses the printed id", fix.cmd, `git branch right-torch ${right}`);
  same("the fix: right-torch's tip", sh(hall, "git log --no-decorate --oneline -1 right-torch").lines, [`${right} Light right torch`]);
  same("the fix: right-torch's right torch", sh(hall, "git show right-torch:right").lines, ["lit"]);
  same("the fix: branches holding it", sh(hall, `git branch --contains ${right}`).lines, ["  right-torch"]);

  // Better: git switch -c while still detached; then leaving warns of nothing.
  const early = build();
  for (const s of G.steps.slice(0, 3)) step(early, s);
  same("git switch -c right-torch, while detached", sh(early, "git switch -c right-torch"), { code: 0, lines: ["Switched to a new branch 'right-torch'"] });
  same("then git switch main", sh(early, "git switch main"), { code: 0, lines: ["Switched to branch 'main'"] });
  same("git switch -c: right-torch's tip", sh(early, "git log --no-decorate --oneline -1 right-torch").lines, [`${right} Light right torch`]);

  // git switch --detach: the same detached HEAD, with no advice.
  const quiet = build();
  same("git switch --detach", sh(quiet, `git switch --detach ${dark}`), { code: 0, lines: [checkout.out[checkout.out.length - 1]] });
  same("git switch --detach: git status", sh(quiet, "git status").lines[0], checkout.status);

  // Every commit id a line says is one git made in the Short.
  const made = new Set(G.steps.flatMap((s: any) => s.log.map((l: string) => l.slice(0, 7))));
  for (const b of short.beats) for (const id of `${b.text} ${b.say ?? ""}`.match(/\b[0-9a-f]{7}\b/g) ?? []) {
    if (!made.has(id) && id !== right) problems.push(`beat "${b.text}" names ${id}, which isn't a commit in the Short`);
  }
  for (const id of `${short.youtube.description}`.match(/\b[0-9a-f]{7}\b/g) ?? []) if (!made.has(id) && id !== right) problems.push(`the description names ${id}`);
} finally {
  for (const r of roots) rmSync(r, { recursive: true, force: true });
}

if (problems.length) {
  console.error(`${NAME}: the Short doesn't show what git does:\n` + problems.join("\n"));
  process.exit(1);
}
console.log(`${NAME}: ${G.steps.length - 1} git commands, the orphaned commit, the branch, switch -c and switch --detach, every line as git says it`);
