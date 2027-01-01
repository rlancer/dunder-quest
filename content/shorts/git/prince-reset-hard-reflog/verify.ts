/**
 * Holds the Short to the real git.
 *
 * Everything the Short shows of git is in short.json's "git" block: the
 * commits made before it starts (`setup`), then each command the Prince runs
 * (`cmd`, after writing any `files` it lists, the way he lights a torch
 * before he commits), the lines git answers with (`out`), its exit code, the
 * history panel after it (`log`, what `git log --oneline` prints) and the two
 * torch files the room is drawn from (`left`, `right`). This builds the same
 * palace in a scratch folder, runs every command line through the real bash
 * and git, and fails unless git says exactly what the Short shows:
 *
 *   * the same exit code;
 *   * `out` is git's output, line for line, all of it;
 *   * the same `git log --oneline`;
 *   * the same two torch files.
 *
 * Git decorates `git log` and `git reflog` with "(HEAD -> main)" when it
 * prints to a terminal (log.decorate's default, "auto"), and the Short shows
 * a terminal, so the scratch config sets log.decorate=short, which is what
 * "auto" means on a terminal. Colour is left off.
 *
 * It also checks what the Short says in words:
 *   * the trap: after `git reset --hard HEAD~2` the two torch commits are in
 *     no branch's history (git log doesn't show them), yet the reflog lists them;
 *   * HEAD@{1}, read just before the fix, is the commit the reset left;
 *   * the numbers move: after the fix, HEAD@{1} is somewhere else;
 *   * a branch works too: `git branch rescue HEAD@{1}` keeps both commits;
 *   * only commits are in it: a change never committed, wiped by
 *     `reset --hard`, is gone, and the reflog gained nothing that holds it;
 *   * entries expire: with git's defaults, `git reflog expire --all` drops an
 *     entry for a commit no branch reaches once it's over 30 days old and
 *     keeps one under 30; and drops even a reachable entry over 90 days old.
 *     Git's manual keeps a reachable one for 90 days, and so did Git until
 *     2.49, but 2.50 to 2.56 have the two defaults the wrong way round
 *     (REFLOG_EXPIRE_OPTIONS_INIT in reflog.h) and drop it after 30. It's put
 *     right in Git's main branch. So the Short doesn't promise the 90 days.
 *
 * The commit ids are git's own: the authors and the dates are fixed (the
 * environment below; `date` is the default, a commit or a step may have its
 * own), so git computes the same ids every time.
 *
 *     bun content/shorts/git/prince-reset-hard-reflog/verify.ts           # from the repo root
 *     bun content/shorts/git/prince-reset-hard-reflog/verify.ts --print   # and print what git said
 */

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const G = short.git;
const PRINT = process.argv.includes("--print");
const NAME = "prince-reset-hard-reflog";

type Run = { code: number; lines: string[] };
let root = "";
let config = "";
const roots: string[] = [];

// A command line run by bash, as the viewer would type it (so HEAD@{1} is
// whatever bash makes of it), stdout and stderr in the order git wrote them.
function sh(cwd: string, line: string, who = "prince", date: string = G.date): Run {
  const [name, email] = G.authors[who];
  const run = Bun.spawnSync(["bash", "--norc", "--noprofile", "-c", `exec 2>&1\n${line}`], {
    cwd,
    env: {
      PATH: process.env.PATH ?? "", HOME: root, LC_ALL: "C", GIT_TERMINAL_PROMPT: "0",
      GIT_CONFIG_GLOBAL: config, GIT_CONFIG_NOSYSTEM: "1",
      GIT_AUTHOR_NAME: name, GIT_AUTHOR_EMAIL: email, GIT_AUTHOR_DATE: date,
      GIT_COMMITTER_NAME: name, GIT_COMMITTER_EMAIL: email, GIT_COMMITTER_DATE: date,
      GIT_EDITOR: "true",
    },
  });
  const text = run.stdout.toString();
  return { code: run.exitCode, lines: text.split("\n").map((l) => l.trimEnd()).filter((l) => l) };
}
const must = (r: Run, what: string) => {
  if (r.code !== 0) throw new Error(`setup failed at ${what}:\n${r.lines.join("\n")}`);
  return r;
};

const problems: string[] = [];
const same = (what: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`${what}\n  git:   ${JSON.stringify(got)}\n  short: ${JSON.stringify(want)}`);
};
const write = (dir: string, files: Record<string, string>) => {
  for (const [file, line] of Object.entries(files)) writeFileSync(join(dir, file), `${line}\n`);
};

// The palace as the Short finds it, in a fresh scratch folder. `dates` can
// replace the setup's dates (the expiry checks).
function build(dates?: string[]): string {
  root = mkdtempSync(join(tmpdir(), "prince-reflog-"));
  roots.push(root);
  config = join(root, "gitconfig");
  writeFileSync(config, "[log]\n\tdecorate = short\n"); // what "auto" does on a terminal; nothing else but git's defaults
  const palace = join(root, "palace");
  must(sh(root, "git init -q -b main palace"), "init");
  G.setup.forEach((c: any, i: number) => {
    write(palace, c.files ?? {});
    must(sh(palace, "git add -A", c.author), "add");
    must(sh(palace, `git commit -q -m "${c.commit}"`, c.author, dates?.[i] ?? c.date ?? G.date), `commit ${c.commit}`);
  });
  return palace;
}

function step(palace: string, s: any, date?: string): Run {
  write(palace, s.files ?? {});
  return sh(palace, s.cmd, s.author ?? "prince", date ?? s.date ?? G.date);
}
const torch = (palace: string, side: string) => readFileSync(join(palace, side), "utf8").trimEnd();
const log = (palace: string) => sh(palace, "git log --oneline").lines;
const at1 = (palace: string) => sh(palace, "git rev-parse --short 'HEAD@{1}'").lines.join("");

try {
  // The Short, step by step.
  const palace = build();
  let before1 = "";
  for (const [i, s] of G.steps.entries()) {
    if (s.cmd.includes("HEAD@{1}")) before1 = at1(palace);
    const r = step(palace, s);
    const l = log(palace);
    if (PRINT) console.log(`$ ${s.cmd}   (exit ${r.code})\n${r.lines.map((x) => "  | " + x).join("\n")}\n  log: ${JSON.stringify(l)}\n  left: ${torch(palace, "left")}  right: ${torch(palace, "right")}`);
    const where = `step ${i} "${s.cmd}"`;
    same(`${where}: exit code`, r.code, s.exit);
    same(`${where}: output`, r.lines, s.out);
    same(`${where}: git log --oneline`, l, s.log);
    same(`${where}: left torch`, torch(palace, "left"), s.left);
    same(`${where}: right torch`, torch(palace, "right"), s.right);
  }
  const [commit, reset, reflog, fix] = G.steps;
  const lost = commit.log.slice(0, 2).map((l: string) => l.slice(0, 7));

  // The trap: after the reset, the two torch commits are out of git log, but in the reflog.
  for (const id of lost) {
    if (reset.log.some((l: string) => l.startsWith(id))) problems.push(`the trap: ${id} is still in git log after the reset`);
    if (!reflog.out.some((l: string) => l.startsWith(id + " "))) problems.push(`the reflog doesn't list ${id}`);
  }
  // HEAD@{1} just before the fix was the commit before the reset, the right torch.
  same("HEAD@{1} before the fix", before1, lost[0]);
  same("the reflog's HEAD@{1} line", reflog.out.find((l: string) => l.includes("HEAD@{1}:"))?.slice(0, 7), lost[0]);
  // The numbers move: after the fix, HEAD@{1} is where the reset left HEAD.
  const after1 = at1(palace);
  if (after1 === before1) problems.push("HEAD@{1} didn't move after the fix");
  same("HEAD@{1} after the fix", after1, reset.log[0].slice(0, 7));
  // Every commit id the Short says or captions is one git made.
  const made = new Set(G.steps.flatMap((s: any) => s.log.map((l: string) => l.slice(0, 7))));
  for (const b of short.beats) for (const id of `${b.text} ${b.say ?? ""}`.match(/\b[0-9a-f]{7}\b/g) ?? []) {
    if (!made.has(id)) problems.push(`beat "${b.text}" names ${id}, which isn't a commit in the Short`);
  }

  // Or a branch: `git branch rescue HEAD@{1}` keeps both commits.
  const alt = build();
  step(alt, commit); step(alt, reset);
  must(sh(alt, "git branch rescue 'HEAD@{1}'"), "branch rescue");
  same("git branch rescue HEAD@{1}: its log", sh(alt, "git log --oneline --no-decorate rescue").lines.slice(0, 2).map((l) => l.slice(0, 7)), lost);

  // Only commits: an uncommitted change wiped by reset --hard is in no reflog entry.
  const wip = build();
  step(wip, commit);
  const reflogBefore = sh(wip, "git reflog --format=%H").lines;
  writeFileSync(join(wip, "left"), "blazing\n");
  sh(wip, "git reset --hard HEAD", "prince", reset.date);
  const reflogAfter = sh(wip, "git reflog --format=%H").lines;
  same("an uncommitted change: the reset's entry is HEAD itself", reflogAfter.slice(1), reflogBefore);
  same("an uncommitted change: the reset's entry points where HEAD was", reflogAfter[0], reflogBefore[0]);
  if (torch(wip, "left") !== "lit") problems.push("reset --hard didn't wipe the uncommitted change");
  const found = sh(wip, "git rev-list --all --reflog --objects | cut -c1-40 | git cat-file --batch | grep -c blazing || true").lines.join("");
  same("an uncommitted change: anywhere in the history or the reflog", found, "0");

  // Expiry, with git's defaults (gc.reflogExpire 90 days, gc.reflogExpireUnreachable 30).
  const day = 86400, now = Math.floor(Date.now() / 1000);
  const ago = (d: number) => `${now - d * day} +0000`;
  const listed = (days: number, reachable: boolean) => {
    const p = build(G.setup.map(() => ago(days)));
    step(p, commit, ago(days));
    if (!reachable) step(p, reset, ago(days));
    const before = sh(p, "git log -g --format=%h").lines;
    must(sh(p, "git reflog expire --all"), "reflog expire");
    return { before, after: sh(p, "git log -g --format=%h").lines };
  };
  const u29 = listed(29, false), u31 = listed(31, false), r29 = listed(29, true), r89 = listed(89, true), r91 = listed(91, true);
  // unreachable: the torch commits (HEAD@{1}, HEAD@{2} after the reset)
  const lostOf = (x: { before: string[] }) => x.before.slice(1, 3);
  if (!lostOf(u29).every((id) => u29.after.includes(id))) problems.push(`expiry: unreachable entries 29 days old were dropped: ${JSON.stringify(u29)}`);
  if (lostOf(u31).some((id) => u31.after.includes(id))) problems.push(`expiry: unreachable entries 31 days old were kept: ${JSON.stringify(u31)}`);
  if (r29.after.length !== r29.before.length) problems.push(`expiry: reachable entries 29 days old were dropped: ${JSON.stringify(r29)}`);
  const [major, minor] = sh(root, "git --version").lines[0].match(/\d+/g)!.map(Number);
  const swapped = major === 2 && minor >= 50 && minor <= 56;
  if (!swapped && r89.after.length !== r89.before.length) problems.push(`expiry: reachable entries 89 days old were dropped: ${JSON.stringify(r89)}`);
  if (r91.after.length !== 0) problems.push(`expiry: reachable entries 91 days old were kept: ${JSON.stringify(r91)}`);
} finally {
  for (const r of roots) rmSync(r, { recursive: true, force: true });
}

if (problems.length) {
  console.error(`${NAME}: the Short doesn't show what git does:\n` + problems.join("\n"));
  process.exit(1);
}
console.log(`${NAME}: ${G.steps.length} git commands, the trap, the branch, the lost change and the expiry, every line as git says it`);
