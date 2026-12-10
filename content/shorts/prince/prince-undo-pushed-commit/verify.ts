/**
 * Holds the Short to the real git.
 *
 * Everything the Short shows of git is in short.json's "git" block: the
 * commits made before it starts, then each command the Prince runs (`cmd`),
 * the lines git answers with (`out`), its exit code, the ledger panel after
 * it (`log`, what `git log --oneline --all` prints) and the door file (`door`,
 * what the room draws). This builds the same palace in a scratch folder, a
 * bare repository for the Princess's ledger and a clone-alike for the
 * Prince, runs every command with the real git, and fails unless git says
 * exactly what the Short shows:
 *
 *   * the same exit code;
 *   * `out` is git's output line for line, from the top; a step may leave
 *     the last `cut` lines off (the rejected push's four hint lines), and
 *     it must say how many;
 *   * the same `git log --oneline --all`, decorations and all (run with
 *     --decorate=short, which is what a terminal shows by default);
 *   * the same contents in the door file.
 *
 * The commit ids are git's own: the authors and the dates are fixed (the
 * environment below; `date` is the default, a commit or a step may have its
 * own, a few minutes apart so the log lists them newest first), so git
 * computes the same ids every time, and the Short shows them.
 *
 *     bun content/shorts/prince/prince-undo-pushed-commit/verify.ts           # from the repo root
 *     bun content/shorts/prince/prince-undo-pushed-commit/verify.ts --print   # and print what git said
 */

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const G = short.git;
const PRINT = process.argv.includes("--print");

const root = mkdtempSync(join(tmpdir(), "prince-short-"));
const config = join(root, "gitconfig");
writeFileSync(config, ""); // only git's defaults: no user or system config
const palace = join(root, "palace");

function git(cwd: string, args: string[], who: string, date: string = G.date): { code: number; lines: string[] } {
  const [name, email] = G.authors[who];
  // stdout and stderr in the order git wrote them, as a terminal shows them
  const run = Bun.spawnSync(["sh", "-c", 'exec git "$@" 2>&1', "git", ...args], {
    cwd,
    env: {
      PATH: process.env.PATH ?? "", HOME: root, LC_ALL: "C", GIT_TERMINAL_PROMPT: "0",
      GIT_CONFIG_GLOBAL: config, GIT_CONFIG_NOSYSTEM: "1",
      GIT_AUTHOR_NAME: name, GIT_AUTHOR_EMAIL: email, GIT_AUTHOR_DATE: date,
      GIT_COMMITTER_NAME: name, GIT_COMMITTER_EMAIL: email, GIT_COMMITTER_DATE: date,
      // `git revert` opens an editor on its message; saving it as it stands is this.
      GIT_EDITOR: "true",
    },
  });
  const text = run.stdout.toString();
  return { code: run.exitCode, lines: text.split("\n").map((l) => l.trimEnd()).filter((l) => l) };
}
const must = (r: { code: number; lines: string[] }, what: string) => {
  if (r.code !== 0) throw new Error(`setup failed at ${what}:\n${r.lines.join("\n")}`);
};

const problems: string[] = [];
const same = (what: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`${what}\n  git:   ${JSON.stringify(got)}\n  short: ${JSON.stringify(want)}`);
};

try {
  // The Princess's ledger, and the Prince's copy of it.
  must(git(root, ["init", "-q", "--bare", "-b", "main", G.remote.replace(/^\.\.\//, "")], "prince"), "init ledger");
  must(git(root, ["init", "-q", "-b", "main", "palace"], "prince"), "init palace");
  must(git(palace, ["remote", "add", "origin", G.remote], "prince"), "remote add");
  G.setup.forEach((c: any, i: number) => {
    for (const [file, line] of Object.entries(c.files)) writeFileSync(join(palace, file), `${line}\n`);
    must(git(palace, ["add", "-A"], c.author), "add");
    must(git(palace, ["commit", "-q", "-m", c.commit], c.author, c.date ?? G.date), `commit ${c.commit}`);
    if (c.push) must(git(palace, ["push", "-q", "-u", "origin", "main"], c.author), "push");
  });

  for (const [i, step] of G.steps.entries()) {
    const args = step.cmd.split(" ");
    if (args[0] !== "git") throw new Error(`step ${i} isn't a git command: ${step.cmd}`);
    const r = git(palace, args.slice(1), step.author ?? "prince", step.date ?? G.date);
    const log = git(palace, ["log", "--oneline", "--all", "--decorate=short"], "prince").lines;
    const door = readFileSync(join(palace, "door"), "utf8").trimEnd();
    if (PRINT) console.log(`$ ${step.cmd}   (exit ${r.code})\n${r.lines.map((l) => "  | " + l).join("\n")}\n  log: ${JSON.stringify(log)}\n  door: ${door}`);
    same(`step ${i} "${step.cmd}": exit code`, r.code, step.exit);
    same(`step ${i} "${step.cmd}": output`, r.lines.slice(0, step.out.length), step.out);
    same(`step ${i} "${step.cmd}": lines left off`, r.lines.length - step.out.length, step.cut ?? 0);
    same(`step ${i} "${step.cmd}": git log --oneline --all`, log, step.log);
    same(`step ${i} "${step.cmd}": door`, door, step.door);
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}

if (problems.length) {
  console.error("prince-undo-pushed-commit: the Short doesn't show what git does:\n" + problems.join("\n"));
  process.exit(1);
}
console.log(`prince-undo-pushed-commit: ${G.steps.length} git commands, every line as git says it`);
