/**
 * Holds the Short to the real git.
 *
 * Everything the Short shows of git is in short.json's "git" block: the
 * commit and the branch made before it starts (`setup`), then each command
 * the Prince runs (`cmd`, after writing any `files` it lists, the way he
 * lights a torch before he commits), the lines git answers with (`out`), its
 * exit code, the history panel after it (`log`, what
 * `git log --oneline --all` prints), the branch he's on (`branch`, what
 * `git branch --show-current` prints) and the torch file (`torch`, what the
 * room draws). This builds the same palace in a scratch folder, a bare
 * repository for the Princess's ledger (origin) and the Prince's repository
 * that pushes to it, runs every command with the real git, and fails unless
 * git says exactly what the Short shows:
 *
 *   * the same exit code;
 *   * `out` is git's output, line for line, all of it;
 *   * the same `git log --oneline --all --decorate=short`;
 *   * the same current branch and the same torch file.
 *
 * It also checks what the Short says in words: that `git reset --hard` on
 * main before the commit is anywhere else leaves it on no branch at all
 * (the trap), and that `git switch main` said main was ahead of origin, not
 * pushed, which is why the reset at the end is safe.
 *
 * The commit ids are git's own: the authors and the dates are fixed (the
 * environment below; `date` is the default, a commit or a step may have its
 * own, minutes apart), so git computes the same ids every time.
 *
 *     bun content/shorts/prince/prince-wrong-branch-cherry-pick/verify.ts           # from the repo root
 *     bun content/shorts/prince/prince-wrong-branch-cherry-pick/verify.ts --print   # and print what git said
 */

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const G = short.git;
const PRINT = process.argv.includes("--print");
const NAME = "prince-wrong-branch-cherry-pick";

// A command line as a shell splits it: words, and "double-quoted" words.
function words(cmd: string): string[] {
  const out: string[] = [];
  for (const m of cmd.matchAll(/"([^"]*)"|(\S+)/g)) out.push(m[1] ?? m[2]);
  return out;
}

type Run = { code: number; lines: string[] };
let root = "";
let config = "";
function git(cwd: string, args: string[], who: string, date: string = G.date): Run {
  const [name, email] = G.authors[who];
  // stdout and stderr in the order git wrote them, as a terminal shows them
  const run = Bun.spawnSync(["sh", "-c", 'exec git "$@" 2>&1', "git", ...args], {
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
};

const problems: string[] = [];
const same = (what: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`${what}\n  git:   ${JSON.stringify(got)}\n  short: ${JSON.stringify(want)}`);
};

// The palace as the Short finds it, in a fresh scratch folder.
function build(): string {
  root = mkdtempSync(join(tmpdir(), "prince-short-"));
  config = join(root, "gitconfig");
  writeFileSync(config, ""); // only git's defaults: no user or system config
  const palace = join(root, "palace");
  must(git(root, ["init", "-q", "--bare", "-b", "main", G.remote.replace(/^\.\.\//, "")], "prince"), "init ledger");
  must(git(root, ["init", "-q", "-b", "main", "palace"], "prince"), "init palace");
  must(git(palace, ["remote", "add", "origin", G.remote], "prince"), "remote add");
  for (const c of G.setup) {
    if (c.files) for (const [file, line] of Object.entries(c.files)) writeFileSync(join(palace, file), `${line}\n`);
    if (c.commit) {
      must(git(palace, ["add", "-A"], c.author), "add");
      must(git(palace, ["commit", "-q", "-m", c.commit], c.author, c.date ?? G.date), `commit ${c.commit}`);
    }
    if (c.push) must(git(palace, ["push", "-q", "-u", "origin", "main"], c.author), "push");
    if (c.branch) must(git(palace, ["branch", c.branch], c.author ?? "prince"), `branch ${c.branch}`);
  }
  return palace;
}

function play(palace: string, steps: any[], print: boolean): Run[] {
  return steps.map((step) => {
    if (step.files) for (const [file, line] of Object.entries(step.files)) writeFileSync(join(palace, file), `${line}\n`);
    const args = words(step.cmd);
    if (args[0] !== "git") throw new Error(`not a git command: ${step.cmd}`);
    const r = git(palace, args.slice(1), step.author ?? "prince", step.date ?? G.date);
    if (print) console.log(`$ ${step.cmd}   (exit ${r.code})\n${r.lines.map((l) => "  | " + l).join("\n")}`);
    return r;
  });
}

try {
  // The Short, step by step.
  const palace = build();
  for (const [i, step] of G.steps.entries()) {
    const [r] = play(palace, [step], false);
    const log = git(palace, ["log", "--oneline", "--all", "--decorate=short"], "prince").lines;
    const branch = git(palace, ["branch", "--show-current"], "prince").lines.join("");
    const torch = readFileSync(join(palace, "torch"), "utf8").trimEnd();
    if (PRINT) console.log(`$ ${step.cmd}   (exit ${r.code})\n${r.lines.map((l) => "  | " + l).join("\n")}\n  log: ${JSON.stringify(log)}\n  branch: ${branch}  torch: ${torch}`);
    const at = `step ${i} "${step.cmd}"`;
    same(`${at}: exit code`, r.code, step.exit);
    same(`${at}: output`, r.lines, step.out);
    same(`${at}: git log --oneline --all`, log, step.log);
    same(`${at}: current branch`, branch, step.branch);
    same(`${at}: torch`, torch, step.torch);
  }
  // Every commit id the Short shows, in the panel or the console or the
  // dialogue, must be one git made in this run.
  const made = new Set(G.steps.flatMap((s: any) => s.log.map((l: string) => l.slice(0, 7))));
  for (const b of short.beats) for (const id of `${b.text} ${b.say ?? ""}`.match(/\b[0-9a-f]{7}\b/g) ?? []) {
    if (!made.has(id)) problems.push(`beat "${b.text}" names ${id}, which isn't a commit in the Short`);
  }
  rmSync(root, { recursive: true, force: true });

  // The trap the Princess warns of: reset main before the commit is on
  // another branch, and it's on no branch at all, and the torch goes dark.
  const trap = build();
  play(trap, [G.steps[0], { cmd: "git reset --hard HEAD~1" }], PRINT);
  const wrong = G.steps[0].log[0].slice(0, 7);
  const onBranch = git(trap, ["branch", "-a", "--contains", wrong], "prince");
  same("the trap: branches holding the commit after an early reset", onBranch.lines, []);
  same("the trap: the torch after an early reset", readFileSync(join(trap, "torch"), "utf8").trimEnd(), "dark");
  rmSync(root, { recursive: true, force: true });
} finally {
  if (root) rmSync(root, { recursive: true, force: true });
}

// The reset at the end is safe only because main was never pushed: the
// `git switch main` before it must say so, in git's own words.
const back = G.steps.find((s: any) => s.cmd === "git switch main");
if (!back?.out.some((l: string) => /^Your branch is ahead of 'origin\/main' by 1 commit\.$/.test(l))) problems.push("git switch main doesn't say main is ahead of origin/main");

if (problems.length) {
  console.error(`${NAME}: the Short doesn't show what git does:\n` + problems.join("\n"));
  process.exit(1);
}
console.log(`${NAME}: ${G.steps.length} git commands and the trap, every line as git says it`);
