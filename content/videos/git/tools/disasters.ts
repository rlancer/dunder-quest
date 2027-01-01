// Every disaster in the Git videos, done for real: each one runs in its own throwaway repository, with fixed dates and
// names so the commit IDs come out the same every time. A script shows what this returns; verify.ts runs it again.
//   bun content/videos/git/tools/disasters.ts        # print them all
import { spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export type Step = { cmd: string; out: string[]; exit: number };

/** What Git prints now, in the words of the Git the videos were recorded with (2.43). Newer ones word one message
 * differently, as a hint you can turn off, and say the same thing. Only that exact message is turned back: anything else
 * Git changes still fails the check. */
const REWORDED = [{
  now: ["error: the branch 'bridge' is not fully merged", "hint: If you are sure you want to delete it, run 'git branch -D bridge'", 'hint: Disable this message with "git config set advice.forceDeleteBranch false"'],
  then: ["error: the branch 'bridge' is not fully merged.", "If you are sure you want to delete it, run 'git branch -D bridge'"],
}];
export const asRecorded = (all: Record<string, Step[]>): Record<string, Step[]> => Object.fromEntries(Object.entries(all).map(([name, steps]) =>
  [name, steps.map((s) => ({ ...s, out: REWORDED.find((r) => r.now.join("\n") === s.out.join("\n"))?.then ?? s.out }))]));

export function disasters(): Record<string, Step[]> {
  const top = mkdtempSync(join(tmpdir(), "golden-ruins-"));
  let clock = 1798700000;
  const all: Record<string, Step[]> = {};
  writeFileSync(join(top, ".gitconfig"), "[init]\n defaultBranch = main\n[advice]\n detachedHead = false\n[user]\n name = The Prince\n email = prince@palace.example\n");
  /** One palace: a folder, and ways to run things in it. `show` keeps what it printed; `quiet` is only the setting up. */
  const place = (name: string, dir = name) => {
    const at = join(top, dir), steps: Step[] = (all[name] ??= []);
    mkdirSync(at, { recursive: true });
    const git = (cmd: string) => {
      clock += 60;
      const env = { PATH: process.env.PATH, HOME: top, GIT_CONFIG_NOSYSTEM: "1", LC_ALL: "C", TZ: "UTC", GIT_AUTHOR_DATE: `${clock} +0000`, GIT_COMMITTER_DATE: `${clock} +0000`, GIT_TERMINAL_PROMPT: "0" };
      const r = spawnSync("bash", ["-c", `${cmd} 2>&1`], { cwd: at, env, encoding: "utf8" });
      // Git rubs its progress out with a carriage return: keep what's left on the screen.
      const out = r.stdout.split("\n").map((l) => l.split("\r").at(-1)!.replace(/\x1b\[K/g, "").trimEnd()).filter((l) => l);
      return { cmd, out, exit: r.status ?? 1 };
    };
    return {
      show: (cmd: string) => { const s = git(cmd); steps.push(s); return s; },
      quiet: (cmd: string) => { const s = git(cmd); if (s.exit) throw new Error(`${name}: ${cmd}: ${s.out.join("\n")}`); return s; },
      write: (file: string, text: string) => writeFileSync(join(at, file), text + "\n"),
      add: (file: string, text: string) => appendFileSync(join(at, file), text + "\n"),
      read: (file: string) => readFileSync(join(at, file), "utf8").trim(),
    };
  };
  const must = (ok: boolean, why: string) => { if (!ok) throw new Error(`disasters.ts: ${why}`); };
  try {
    // git branch -D: the commits stay, and the farewell message has the ID that brings them back.
    let p = place("branch");
    p.quiet("git init"); p.write("walls", "stone"); p.quiet("git add . && git commit -m 'Build the walls'");
    p.quiet("git switch -c bridge"); p.write("bridge", "wood"); p.quiet("git add . && git commit -m 'Build the bridge'"); p.quiet("git switch main");
    must(p.show("git branch -d bridge").exit !== 0, "-d should refuse an unmerged branch");
    const gone = p.show("git branch -D bridge"), was = gone.out[0].match(/was (\w+)/)![1];
    p.show(`git branch bridge ${was}`); p.show("git log -1 --oneline bridge");

    // git stash drop: gone from the list, but not yet from the repository.
    p = place("stash");
    p.quiet("git init"); p.write("coat", "plain"); p.quiet("git add . && git commit -m 'Hang up the coat'");
    p.write("coat", "gold buttons"); p.show("git stash");
    must(p.read("coat") === "plain", "stash should put the old coat back");
    const drop = p.show("git stash drop"), ticket = drop.out[0].match(/\((\w+)\)/)![1];
    p.show(`git stash apply ${ticket.slice(0, 7)}`); must(p.read("coat") === "gold buttons", "the coat should come back");
    p.quiet("git checkout coat"); must(p.show("git fsck --no-reflogs | grep dangling").out.some((l) => l.includes(ticket)), "fsck should find it");

    // git reset --hard: the commit comes back. What was never committed doesn't.
    p = place("reset");
    p.quiet("git init"); p.write("walls", "stone"); p.write("roof", "thatch"); p.quiet("git add . && git commit -m 'Build the walls'");
    p.write("towers", "tall"); p.quiet("git add . && git commit -m 'Build the towers'"); p.write("roof", "solid gold");
    p.show("git status --short"); p.show("git reset --hard HEAD~1"); p.show("git reflog -2"); p.show("git reset --hard HEAD@{1}"); p.show("git status --short");
    must(p.read("towers") === "tall" && p.read("roof") === "thatch", "towers back, gold roof gone");

    // git push --force: over somebody else's commit.
    p = place("force");
    place("force", "server.git").quiet("git init --bare");
    p.quiet("git init"); p.write("walls", "stone"); p.quiet("git add . && git commit -m 'Build the walls'"); p.write("torch", "lit"); p.quiet("git add . && git commit -m 'Light the torch'");
    p.quiet("git remote add origin ../server.git && git push -u origin main && git clone ../server.git ../shirin");
    const shirin = place("force", "shirin");
    shirin.write("bridge", "marble"); shirin.quiet("git add . && git -c user.name='Princess Shirin' commit -m 'Build the bridge' && git push");
    p.write("torch", "properly lit"); p.quiet("git commit -a --amend -m 'Light the torch properly'");
    must(p.show("git push").exit !== 0, "a plain push should be refused");
    must(p.show("git push --force-with-lease").exit !== 0, "the lease should be refused");
    must(p.show("git push --force").exit === 0, "force should win");
    must(!p.show("git ls-tree --name-only origin/main").out.includes("bridge"), "her bridge should be off the server");
    must(shirin.read("bridge") === "marble", "and still in her copy");

    // git clean -fdx: files Git never knew. There's nothing to bring back.
    p = place("clean");
    p.quiet("git init"); p.write("walls", "stone"); p.write(".gitignore", ".env"); p.quiet("git add . && git commit -m 'Build the walls'");
    p.write(".env", "API_KEY=open-sesame"); p.write("notes.txt", "the good idea");
    p.show("git clean -ndx"); must(p.read("notes.txt") === "the good idea", "-n should remove nothing");
    p.show("git clean -fdx"); must(!p.show("git reflog").out.join().includes("notes"), "the reflog shouldn't know"); must(p.show("git fsck --lost-found").out.length === 0, "nor should fsck");

    // git rebase: copies with new IDs. The old ones are where they were.
    p = place("rebase");
    p.quiet("git init"); p.write("walls", "stone"); p.quiet("git add . && git commit -m 'Build the walls'");
    p.quiet("git switch -c moat"); p.write("moat", "dug"); p.quiet("git add . && git commit -m 'Dig the moat'"); p.write("crocodile", "hungry"); p.quiet("git add . && git commit -m 'Add the crocodile'");
    p.quiet("git switch main"); p.write("gate", "shut"); p.quiet("git add . && git commit -m 'Shut the gate' && git switch moat");
    const before = p.show("git log -2 --oneline"); p.show("git rebase main");
    const after = p.show("git log -2 --oneline"); must(after.out.every((l, i) => l !== before.out[i] && l.slice(8) === before.out[i].slice(8)), "same commits, new IDs");
    p.show("git reset --hard ORIG_HEAD"); must(p.show("git log -2 --oneline").out.join() === before.out.join(), "back to the letter");

    // git add . : a key that can't be taken back.
    p = place("add");
    place("add", "public.git").quiet("git init --bare");
    p.quiet("git init"); p.write("walls", "stone"); p.quiet("git add . && git commit -m 'Build the walls' && git remote add origin ../public.git && git push -u origin main");
    p.write(".env", "API_KEY=open-sesame"); p.write("walls", "smooth stone");
    p.show("git add ."); p.show('git commit -m "Small fix"'); p.show("git push");
    p.show("git rm .env"); p.show('git commit -m "Oops"'); p.show("git push");
    p.quiet("git clone ../public.git ../stranger"); must(!all.add.length || p.quiet("ls -A ../stranger").out.every((l) => l !== ".env"), "a new clone looks clean");
    must(place("add", "stranger").show("git show HEAD~1:.env").out.join() === "API_KEY=open-sesame", "and isn't");
    // Afterwards: ignored before it's added.
    p = place("ignore");
    p.quiet("git init"); p.write("walls", "stone"); p.quiet("git add . && git commit -m 'Build the walls'"); p.write(".env", "API_KEY=a-new-one");
    p.show("echo .env >> .gitignore"); p.show("git add ."); must(!p.show("git status --short").out.join().includes(".env"), ".env shouldn't be staged");
  } finally {
    rmSync(top, { recursive: true, force: true });
  }
  return all;
}

if (import.meta.main) for (const [name, steps] of Object.entries(disasters())) {
  console.log(`\n== ${name}`);
  steps.forEach((s, i) => console.log(`${i}  $ ${s.cmd}${s.out.map((l) => `\n     ${l}`).join("")}${s.exit ? `\n     [exit ${s.exit}]` : ""}`));
}
