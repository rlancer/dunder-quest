/**
 * Holds the Short to the real git.
 *
 * Everything the Short shows of git is in short.json's "git" block: the
 * commit made before it starts (`setup`), then its steps. A step writes any
 * `files` it lists (the Prince lighting a torch), then runs its `cmd`, if it
 * has one, through the real bash and git. A step with `rewind` is the Short's
 * "take two": the palace built again from scratch and played up to that step,
 * which must leave exactly what that step left. For every step this checks,
 * against what git says:
 *
 *   * the exit code and every line git prints (`out`);
 *   * the history panel (`log`, what `git log --oneline` prints);
 *   * the two torch files in the room (`left`, `right`);
 *   * what the last commit holds of each (`head`, `git show HEAD:<file>`, or
 *     null where the file isn't in it), which the room's labels are drawn from.
 *
 * Git decorates `git log` with "(HEAD -> main)" on a terminal (log.decorate's
 * default, "auto"), and the Short shows a terminal, so the scratch config sets
 * log.decorate=short, which is what "auto" does there. Colour is left off.
 *
 * It also checks what the Short says in words:
 *   * `git commit -am` left the new right torch out: it's untracked after it;
 *   * the trap: the fix is a second commit on top, three in the log;
 *   * the amend replaced the last commit: same parent, a new id, the old id
 *     on no branch, the new message, both torches in it, two in the log;
 *   * `--no-edit` (the description and the lesson) keeps the old message and
 *     still takes the added file;
 *   * pushed: once the first commit is pushed, a plain push of the amended one
 *     is rejected, and only a force push (--force-with-lease) replaces it;
 *   * every commit id a line says is one git made in the Short.
 *
 * The ids are git's own: the authors and dates are fixed (GIT_AUTHOR_* and
 * GIT_COMMITTER_*; `date` is the default, a step may have its own), so git
 * computes the same ids every time.
 *
 *     bun content/shorts/prince/prince-commit-amend/verify.ts           # from the repo root
 *     bun content/shorts/prince/prince-commit-amend/verify.ts --print   # and print what git said, as short.json's steps
 */

import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const G = short.git;
const PRINT = process.argv.includes("--print");
const NAME = "prince-commit-amend";
const FILES = ["left", "right"];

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
  root = mkdtempSync(join(tmpdir(), "prince-amend-"));
  roots.push(root);
  config = join(root, "gitconfig");
  writeFileSync(config, "[log]\n\tdecorate = short\n"); // what "auto" does on a terminal; nothing else but git's defaults
  const palace = join(root, "palace");
  must(sh(root, "git init -q -b main palace"), "init");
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
// The palace played from scratch up to step `upto` (the steps the take keeps).
function replay(upto: number): string {
  const palace = build();
  for (let i = 0; i <= upto; i++) if (!G.steps[i].rewind) play(palace, G.steps[i]);
  return palace;
}
const torch = (palace: string, f: string) => existsSync(join(palace, f)) ? readFileSync(join(palace, f), "utf8").trimEnd() : null;
const log = (palace: string) => sh(palace, "git log --oneline").lines;
const inHead = (palace: string, f: string) => { const r = sh(palace, `git show HEAD:${f}`); return r.code === 0 ? r.lines.join("") : null; };
const rev = (palace: string, what: string) => sh(palace, `git rev-parse --short ${what}`).lines.join("");
function state(palace: string, r: Run) {
  return {
    exit: r.code, out: r.lines, log: log(palace),
    left: torch(palace, "left"), right: torch(palace, "right"),
    head: Object.fromEntries(FILES.map((f) => [f, inHead(palace, f)])),
  };
}

try {
  // The Short, step by step.
  let palace = build();
  const said: any[] = [];
  const at: Record<number, string> = {};
  for (const [i, s] of G.steps.entries()) {
    if (s.rewind !== undefined) palace = replay(s.rewind);
    const got = state(palace, play(palace, s));
    said.push(got);
    at[i] = palace;
    const where = `step ${i} ${s.cmd ? `"${s.cmd}"` : s.rewind !== undefined ? `(take two, back to step ${s.rewind})` : "(the start)"}`;
    for (const k of ["exit", "out", "log", "left", "right", "head"] as const) same(`${where}: ${k}`, got[k], s[k]);
    if (s.rewind !== undefined) for (const k of ["log", "left", "right", "head"] as const) same(`${where}: the take begins as step ${s.rewind} left it, ${k}`, got[k], said[s.rewind][k]);
  }
  if (PRINT) console.log(JSON.stringify(G.steps.map((s: any, i: number) => ({ ...s, ...said[i] })), null, 2));

  const steps = G.steps as any[];
  const typo = steps.findIndex((s) => /^git commit -am/.test(s.cmd ?? ""));
  const fix = steps.findIndex((s) => /git commit -m "Fix typo"/.test(s.cmd ?? ""));
  const amend = steps.findIndex((s) => /--amend/.test(s.cmd ?? ""));
  const id = (line: string) => line.slice(0, 7);

  // -am left the new torch out: right is untracked after it.
  same("after commit -am: git status --short", sh(replay(typo), "git status --short").lines, ["?? right"]);
  // The trap: a second commit on top, the typo still in the history.
  same("the trap: commits in the log", said[fix].log.length, 3);
  if (!said[fix].log.some((l: string) => l.endsWith(" Lihgt torches"))) problems.push("the trap: the typo isn't in the history");
  // The amend: a new id, same parent, the old one off the branch.
  const oldId = id(said[typo].log[0]), newId = id(said[amend].log[0]);
  const p = at[amend];
  if (oldId === newId) problems.push("the amend kept the old id");
  same("the amend: its parent", rev(p, "HEAD~1"), id(said[0].log[0]));
  same("the amend: its message", sh(p, "git log -1 --format=%s").lines, ["Light torches"]);
  same("the amend: commits in the log", said[amend].log.length, 2);
  same("the amend: both torches in it", said[amend].head, { left: "lit", right: "lit" });
  if (sh(p, `git merge-base --is-ancestor ${oldId} main`).code === 0) problems.push(`the amend: ${oldId} is still on main`);
  same("the amend: branches holding the old commit", sh(p, `git branch --contains ${oldId}`).lines, []);
  same("the amend: the console's first line names the new id", said[amend].out[0], `[main ${newId}] Light torches`);

  // --no-edit keeps the message and takes the added file.
  const ne = replay(typo);
  must(sh(ne, "git add right && git commit --amend --no-edit", "prince", steps[amend].date), "--no-edit");
  same("--no-edit: its message", sh(ne, "git log -1 --format=%s").lines, ["Lihgt torches"]);
  same("--no-edit: what it holds", Object.fromEntries(FILES.map((f) => [f, inHead(ne, f)])), { left: "lit", right: "lit" });
  same("--no-edit: commits in the log", log(ne).length, 2);

  // Pushed: a plain push of the amended commit is rejected; a force push replaces it.
  const pu = replay(typo);
  must(sh(root, "git init -q --bare -b main origin.git"), "bare remote");
  must(sh(pu, `git remote add origin ${join(root, "origin.git")} && git push -q -u origin main`), "first push");
  must(sh(pu, "git add right && git commit -q --amend -m 'Light torches'", "prince", steps[amend].date), "amend after push");
  const push = sh(pu, "git push origin main");
  if (push.code === 0 || !push.lines.some((l) => /\[rejected\].*main -> main/.test(l))) problems.push(`pushed: a plain push wasn't rejected: ${JSON.stringify(push)}`);
  must(sh(pu, "git push -q --force-with-lease origin main"), "force push");
  same("pushed: the remote after a force push", sh(join(root, "origin.git"), "git rev-parse --short main").lines.join(""), newId);

  // Every commit id a line says is one git made in the Short.
  const made = new Set(said.flatMap((s) => s.log.map(id)));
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
console.log(`${NAME}: ${G.steps.length} steps, the trap, the amend, --no-edit and the push, every line as git says it`);
