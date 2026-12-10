/**
 * Holds the Short to the real git.
 *
 * Everything the Short shows of git is in short.json's "git" block: the
 * commit made before it starts (`setup`, the Vizier's key committed by
 * mistake), then its steps. A step writes any `files` it lists (the Vizier
 * changing his key), then runs its `cmd`, if it has one, through the real
 * bash and git. For every step this checks, against what git says:
 *
 *   * the exit code and every line printed (`out`);
 *   * the history panel (`log`, what `git log --oneline` prints);
 *   * the two files the room is drawn from (`key`, the contents of
 *     vizier.key, and `ignore`, of .gitignore; null where there is none);
 *   * whether git tracks vizier.key (`tracked`: it's in the index,
 *     `git ls-files vizier.key`), which the room's chip is drawn from;
 *   * what the last commit holds of it (`head`, `git show HEAD:vizier.key`).
 *
 * Git decorates `git log` with "(HEAD -> main)" on a terminal (log.decorate's
 * default, "auto"), and the Short shows a terminal, so the scratch config sets
 * log.decorate=short, which is what "auto" does there. Colour is left off.
 *
 * It also checks what the Short says in words:
 *   * the trap: vizier.key is in .gitignore and still shows as modified,
 *     because it's tracked; `git check-ignore` says a tracked file isn't
 *     ignored, and the same rule keeps a new, untracked file out of
 *     `git add .`;
 *   * the fix: `git rm --cached` leaves the file on disk, and after the
 *     commit it's no longer in HEAD, git status says nothing about it however
 *     it changes, `git status --ignored` lists it as ignored, and `git add .`
 *     doesn't take it back;
 *   * history: the first commit still holds the old key (`git show <id>:`);
 *   * a pull deletes it: a clone made before the fix loses its vizier.key
 *     when it pulls the fix (what the description and the lesson say);
 *   * every commit id a line says is one git made in the Short.
 *
 * The ids are git's own: the authors and dates are fixed (GIT_AUTHOR_* and
 * GIT_COMMITTER_*; `date` is the default, a step may have its own), so git
 * computes the same ids every time. GIT_CONFIG_NOSYSTEM, a scratch HOME and
 * a scratch global config keep this machine's settings out of it.
 *
 *     bun content/shorts/prince/prince-gitignore-tracked/verify.ts           # from the repo root
 *     bun content/shorts/prince/prince-gitignore-tracked/verify.ts --print   # and print what git said, as short.json's steps
 */

import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const G = short.git;
const PRINT = process.argv.includes("--print");
const NAME = "prince-gitignore-tracked";
const KEY = "vizier.key";

type Run = { code: number; lines: string[] };
let root = "";
let config = "";
const roots: string[] = [];

// A command line run by bash, as the viewer would type it, stdout and stderr
// in the order git wrote them.
function sh(cwd: string, line: string, who = "prince", date: string = G.date): Run {
  const [name, email] = G.authors[who];
  const run = Bun.spawnSync(["bash", "--norc", "--noprofile", "-c", `exec 2>&1\n${line}`], {
    cwd,
    env: {
      PATH: process.env.PATH ?? "", HOME: root, LC_ALL: "C", TZ: "UTC", GIT_TERMINAL_PROMPT: "0",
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

// The palace as the Short finds it, in a fresh scratch folder.
function build(): string {
  root = mkdtempSync(join(tmpdir(), "prince-ignore-"));
  roots.push(root);
  config = join(root, "gitconfig");
  writeFileSync(config, "[log]\n\tdecorate = short\n[init]\n\tdefaultBranch = main\n"); // "auto" on a terminal; nothing else but git's defaults
  const palace = join(root, "palace");
  must(sh(root, "git init -q palace"), "init");
  for (const c of G.setup) {
    write(palace, c.files ?? {});
    must(sh(palace, "git add -A", c.author), "add");
    must(sh(palace, `git commit -q -m "${c.commit}"`, c.author, c.date ?? G.date), `commit ${c.commit}`);
  }
  return palace;
}

function play(palace: string, s: any): Run {
  write(palace, s.files ?? {});
  return s.cmd ? sh(palace, s.cmd, s.author ?? "prince", s.date ?? G.date) : { code: 0, lines: [] };
}
// The palace played from scratch up to step `upto`.
function replay(upto: number): string {
  const palace = build();
  for (let i = 0; i <= upto; i++) play(palace, G.steps[i]);
  return palace;
}
const file = (palace: string, f: string) => existsSync(join(palace, f)) ? readFileSync(join(palace, f), "utf8").trimEnd() : null;
const log = (palace: string) => sh(palace, "git log --oneline").lines;
const tracked = (palace: string) => sh(palace, `git ls-files ${KEY}`).lines.length > 0;
const inHead = (palace: string) => { const r = sh(palace, `git show HEAD:${KEY}`); return r.code === 0 ? r.lines.join("") : null; };
function state(palace: string, r: Run) {
  return {
    exit: r.code, out: r.lines, log: log(palace),
    key: file(palace, KEY), ignore: file(palace, ".gitignore"), tracked: tracked(palace), head: inHead(palace),
  };
}

try {
  // The Short, step by step.
  const palace = build();
  const said: any[] = [];
  for (const [i, s] of G.steps.entries()) {
    const got = state(palace, play(palace, s));
    said.push(got);
    const where = `step ${i} ${s.cmd ? `"${s.cmd}"` : s.files ? `(writes ${Object.keys(s.files).join(", ")})` : "(the start)"}`;
    for (const k of ["exit", "out", "log", "key", "ignore", "tracked", "head"] as const) same(`${where}: ${k}`, got[k], s[k]);
  }
  if (PRINT) console.log(JSON.stringify(G.steps.map((s: any, i: number) => ({ ...s, ...said[i] })), null, 2));

  const steps = G.steps as any[];
  const find = (re: RegExp, from = 0) => { const i = steps.findIndex((s, j) => j >= from && re.test(s.cmd ?? "")); if (i < 0) throw new Error(`no step runs ${re}`); return i; };
  const ignoreAt = find(/>> \.gitignore$/);
  const trap = find(/^git status --short$/);
  const rm = find(/^git rm --cached vizier\.key$/);
  const commit = find(/git commit/, rm);
  const after = find(/^git status --short$/, commit);
  const ls = find(/^ls$/, after);
  const show = find(/^git show [0-9a-f]{7}:vizier\.key$/);

  // The trap: the key is in .gitignore, yet git still reports it modified.
  same("the trap: .gitignore names the key", said[trap].ignore, KEY);
  if (!said[trap].tracked) problems.push("the trap: the key isn't tracked");
  if (!said[trap].out.includes(` M ${KEY}`)) problems.push("the trap: git status doesn't show the key modified");
  if (said[trap].key === said[0].key) problems.push("the trap: the key wasn't changed before git status");
  const t = replay(trap);
  // check-ignore: a tracked file is not ignored (exit 1, nothing printed), whatever .gitignore says.
  same("the trap: git check-ignore on a tracked file", sh(t, `git check-ignore ${KEY}`), { code: 1, lines: [] });
  same("the trap: git check-ignore --no-index matches the pattern", sh(t, `git check-ignore --no-index ${KEY}`).lines, [KEY]);
  // .gitignore does stop an untracked file: a new one isn't added by git add .
  writeFileSync(join(t, "new.key"), "x\n");
  writeFileSync(join(t, ".gitignore"), `${KEY}\n*.key\n`);
  must(sh(t, "git add ."), "git add . with an untracked ignored file");
  same("the trap: an untracked ignored file stays out of git add .", sh(t, "git ls-files new.key").lines, []);

  // The fix: rm --cached prints rm 'vizier.key', keeps the file, untracks it.
  same("rm --cached: the key on disk afterwards", said[rm].key, said[rm - 1].key);
  same("rm --cached: tracked afterwards", said[rm].tracked, false);
  same("rm --cached: what the index says before the commit", sh(replay(rm), "git status --short").lines, [`D  ${KEY}`, "?? .gitignore"]);
  // The commit takes it out of HEAD and puts .gitignore in.
  same("the commit: the key in HEAD", said[commit].head, null);
  same("the commit: .gitignore in HEAD", sh(replay(commit), "git show HEAD:.gitignore").lines, [KEY]);
  // After it: git status is silent however the key changes, and it's on disk.
  if (said[after].key === said[commit].key) problems.push("after the fix: the key wasn't changed before git status");
  same("after the fix: git status --short", said[after].out, []);
  const a = replay(after);
  same("after the fix: git status", sh(a, "git status").lines, ["On branch main", "nothing to commit, working tree clean"]);
  same("after the fix: git status --short --ignored", sh(a, "git status --short --ignored").lines, [`!! ${KEY}`]);
  same("after the fix: git check-ignore", sh(a, `git check-ignore ${KEY}`), { code: 0, lines: [KEY] });
  must(sh(a, "git add ."), "git add . after the fix");
  same("after the fix: git add . leaves it out", sh(a, `git ls-files ${KEY}`).lines, []);
  same("ls: the key is still on disk", said[ls].out.includes(KEY), true);
  // History: the first commit still holds the first key.
  const first = said[0].log[said[0].log.length - 1].slice(0, 7);
  same("history: the commit git show reads is the first one", steps[show].cmd, `git show ${first}:${KEY}`);
  same("history: git show prints the first key", said[show].out, [said[0].key]);
  same("history: the first commit is still on main", sh(replay(show), `git merge-base --is-ancestor ${first} main`).code, 0);

  // A pull deletes it: a clone made before the fix loses vizier.key when it pulls.
  const p = replay(0);
  const clone = join(root, "court");
  must(sh(root, `git clone -q ${p} court`), "clone");
  for (let i = 1; i <= commit; i++) play(p, steps[i]);
  same("a pull: the court has the key before", existsSync(join(clone, KEY)), true);
  must(sh(clone, "git pull -q --ff-only"), "pull");
  same("a pull: the court's key after it pulls the fix", existsSync(join(clone, KEY)), false);

  // Every commit id a line says is one git made in the Short.
  const made = new Set(said.flatMap((s) => s.log.map((l: string) => l.slice(0, 7))));
  for (const b of short.beats) for (const x of `${b.text} ${b.say ?? ""}`.match(/\b[0-9a-f]{7}\b/g) ?? []) {
    if (!made.has(x)) problems.push(`beat "${b.text}" names ${x}, which isn't a commit in the Short`);
  }
  for (const s of steps) for (const x of (s.cmd ?? "").match(/\b[0-9a-f]{7}\b/g) ?? []) {
    if (!made.has(x)) problems.push(`command "${s.cmd}" names ${x}, which isn't a commit in the Short`);
  }
} finally {
  for (const r of roots) rmSync(r, { recursive: true, force: true });
}

if (problems.length) {
  console.error(`${NAME}: the Short doesn't show what git does:\n` + problems.join("\n"));
  process.exit(1);
}
console.log(`${NAME}: ${G.steps.length} steps, the trap, rm --cached, the history and the pull, every line as git says it`);
