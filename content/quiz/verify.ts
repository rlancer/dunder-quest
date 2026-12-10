// Holds every quiz at /quiz/ to the real thing: each question's code is run
// by the tool it's about, and what it prints must be the answer the quiz
// marks right. CI runs it (the "check (quiz)" job in deploy.yml).
//
//     bun content/quiz/verify.ts                 every quiz; skips a tool that isn't here
//     bun content/quiz/verify.ts --require       fails instead of skipping (CI)
//     bun content/quiz/verify.ts --only rust     one quiz, by its topic (or several, comma-separated)
//
// How a question is run. `setup` (the quiz's, then the question's) runs
// first and isn't shown; its output is thrown away, and it must succeed. Then `code`, exactly as
// the page shows it. The output is what it printed, each line's trailing
// spaces and the last newlines trimmed, and must equal `run.out` if the
// question has one, else the right choice word for word. A choice that is
// output is shown in a code face; a question with `run.out` has choices in
// words ("It raises a TypeError"), and `run.out` says what that looks like:
//
//   python  python3 runs setup + code. Stdout, then "!TypeError" (the
//           exception's class) if it raised.
//   node    node runs setup + code as an ES module (.mjs). Stdout, then
//           "!TypeError" if it threw, "!SyntaxError" if it didn't parse.
//   rust    rustc --edition 2021 compiles setup + code (warnings allowed).
//           If it doesn't compile, "!E0382" (its error codes, in order,
//           space-separated); else the program's stdout, then "!panic" if
//           it panicked.
//   git     bash runs setup, then code, in an empty folder, with stderr
//           folded into stdout, as a terminal shows them. Git is configured
//           plainly: author Prince <prince@example.com>, fixed dates, branch
//           main, no colour, no pager, no hints. Git's wording changes
//           between versions, so ask about what's stable: files, `git log
//           --oneline | wc -l`, `git status --short`, `git branch`.
//   bash    the same, without the git setup, with LC_ALL=C.UTF-8.
//   sqlite  SQLite (bun:sqlite): setup runs, then code's statements, each
//           ending in ";" at the end of a line. The output is the last
//           statement's rows, one a line, values joined by "|", NULL as
//           "NULL"; "(no rows)" for none; "!" and SQLite's message if it
//           fails.
//   http    bun runs setup + code as TypeScript, then exits: setup starts a
//           real server with Bun.serve, code talks to it with fetch. Stdout,
//           then "!TypeError" if it threw.
//   docker  sh runs setup, then code, inside a pinned Docker daemon in a
//           container of its own (docker:29.10.1-dind, as Docker Who's checks
//           use), with busybox:1.37.0 loaded as `busybox`; stderr folded in.
//           Every question starts from an empty dock, in an empty /q.
//   chrome  headless Chrome lays out `run.html` styled by code (CSS), then
//           evaluates `run.probe`, a JavaScript expression; its text is the
//           output. Finds Chrome in $CHROME, else google-chrome, chromium or
//           Playwright's.

import { spawn } from "bun";
import { Database } from "bun:sqlite";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Question, type Quiz, type Tool, loadQuizzes } from "./quiz.ts";

const args = process.argv.slice(2);
const REQUIRE = args.includes("--require");
const only = args.includes("--only") ? args[args.indexOf("--only") + 1].split(",") : null;

type Ran = { out: string; err: string; code: number };
async function sh(cmd: string[], opts: { cwd?: string; env?: Record<string, string>; stdin?: Uint8Array } = {}): Promise<Ran> {
  const proc = spawn({ cmd, cwd: opts.cwd, env: opts.env ? { ...process.env, ...opts.env } : undefined, stdin: opts.stdin ? "pipe" : "ignore", stdout: "pipe", stderr: "pipe" });
  if (opts.stdin) { proc.stdin!.write(opts.stdin); proc.stdin!.end(); }
  const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  return { out, err, code };
}

/** Trailing spaces off every line, and the newlines off the end. */
const tidy = (text: string): string => text.replace(/\r/g, "").split("\n").map((l) => l.trimEnd()).join("\n").replace(/\n+$/, "");
const joinOut = (out: string, extra: string) => (tidy(out) ? `${tidy(out)}\n${extra}` : extra);
/** A thrown error's "!Name", which THROW_HOOK marks, on a line of its own after whatever was printed. */
const thrown = (out: string): string => tidy(out.replace(/\n*\u0001/, "\n")).replace(/^\n/, "");
const scratch = (): string => mkdtempSync(join(tmpdir(), "dq-quiz-"));
const both = (q: Question, quiz: Quiz) => [quiz.setup, q.run.setup].filter(Boolean).join("\n");

/** The name of the exception in a traceback or a stack: the last "Name: message" (or bare "Name") line. */
function errorName(stderr: string): string {
  const lines = tidy(stderr).split("\n").reverse();
  for (const line of lines) {
    const m = line.match(/^(?:Uncaught )?([A-Z]\w*(?:Error|Exception|Interrupt|Exit|Iteration|Warning)|[A-Z]\w*Error|KeyError)(?::|$)/);
    if (m) return m[1];
  }
  return "error";
}

// ---- The runners: each takes a question and gives back its output. ----

async function python(q: Question, quiz: Quiz): Promise<string> {
  const dir = scratch();
  writeFileSync(join(dir, "quiz.py"), `${both(q, quiz)}\n${q.code ?? ""}\n`);
  const ran = await sh(["python3", "-I", "quiz.py"], { cwd: dir, env: { PYTHONHASHSEED: "0" } });
  rmSync(dir, { recursive: true });
  return ran.code === 0 ? tidy(ran.out) : joinOut(ran.out, `!${errorName(ran.err)}`);
}

const THROW_HOOK = `process.on("uncaughtException", (e) => { process.stdout.write("\\u0001!" + (e && e.name ? e.name : "error") + "\\n"); process.exit(3); });
process.on("unhandledRejection", (e) => { process.stdout.write("\\u0001!" + (e && e.name ? e.name : "error") + "\\n"); process.exit(3); });\n`;

async function node(q: Question, quiz: Quiz): Promise<string> {
  const dir = scratch();
  // The hook goes in a file of its own, loaded first, so a SyntaxError in the quiz's file still has line numbers of its own.
  writeFileSync(join(dir, "hook.cjs"), THROW_HOOK);
  writeFileSync(join(dir, "quiz.mjs"), `${both(q, quiz)}\n${q.code ?? ""}\n`);
  const ran = await sh(["node", "--require", "./hook.cjs", "quiz.mjs"], { cwd: dir });
  rmSync(dir, { recursive: true });
  if (ran.code === 0 || ran.code === 3) return thrown(ran.out);
  return joinOut(ran.out, `!${/SyntaxError/.test(ran.err) ? "SyntaxError" : errorName(ran.err)}`);
}

async function rust(q: Question, quiz: Quiz): Promise<string> {
  const dir = scratch();
  writeFileSync(join(dir, "main.rs"), `${both(q, quiz)}\n${q.code ?? ""}\n`);
  const built = await sh(["rustc", "--edition", "2021", "-A", "warnings", "-o", "main", "main.rs"], { cwd: dir });
  if (built.code !== 0) {
    rmSync(dir, { recursive: true });
    const codes = [...built.err.matchAll(/^error\[(E\d{4})\]/gm)].map((m) => m[1]);
    return `!${codes.length ? [...new Set(codes)].join(" ") : "error"}`;
  }
  const ran = await sh([join(dir, "main")], { cwd: dir });
  rmSync(dir, { recursive: true });
  return ran.code === 0 ? tidy(ran.out) : joinOut(ran.out, ran.code === 101 ? "!panic" : `!exit ${ran.code}`);
}

const GIT_CONFIG = `[user]
\tname = Prince
\temail = prince@example.com
[init]
\tdefaultBranch = main
[color]
\tui = never
[core]
\tpager = cat
[advice]
\tdetachedHead = false
\tstatusHints = false
\tskippedCherryPicks = false
[pull]
\trebase = false
[merge]
\tconflictStyle = merge
`;

/** setup, quietly, then code with stderr folded in, in an empty folder. */
async function shell(q: Question, quiz: Quiz, git: boolean): Promise<string> {
  const dir = scratch();
  const home = join(dir, "home");
  const work = join(dir, "work");
  mkdirSync(home);
  mkdirSync(work);
  writeFileSync(join(home, ".gitconfig"), GIT_CONFIG);
  const date = "2026-01-01T12:00:00Z";
  const env = {
    HOME: home, LC_ALL: "C.UTF-8", LANG: "C.UTF-8", TZ: "UTC", PAGER: "cat", GIT_PAGER: "cat", GIT_CONFIG_NOSYSTEM: "1",
    ...(git ? { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } : {}),
  };
  // Setup runs on its own, so the code's line numbers are its own, as in a terminal ("bash: line 2: ...").
  const setup = both(q, quiz);
  if (setup) {
    const made = await sh(["bash", "-c", setup], { cwd: work, env });
    if (made.code !== 0) throw new Error(`the setup failed: ${made.err || made.out}`);
  }
  const ran = await sh(["bash", "-c", `exec 2>&1; ${q.code ?? ""}`], { cwd: work, env });
  rmSync(dir, { recursive: true });
  return tidy(ran.out);
}

async function sqlite(q: Question, quiz: Quiz): Promise<string> {
  const db = new Database(":memory:");
  try {
    const setup = both(q, quiz);
    if (setup) db.exec(setup);
    const statements = (q.code ?? "").trim().split(/;[ \t]*\n/).map((s) => s.trim().replace(/;$/, "")).filter(Boolean);
    for (const s of statements.slice(0, -1)) db.exec(s);
    const rows = db.query(statements[statements.length - 1]).values() as unknown[][];
    if (!rows.length) return "(no rows)";
    return rows.map((row) => row.map((v) => (v === null ? "NULL" : String(v))).join("|")).join("\n");
  } catch (e) {
    return `!${(e as Error).message}`;
  } finally {
    db.close();
  }
}

async function http(q: Question, quiz: Quiz): Promise<string> {
  const dir = scratch();
  writeFileSync(join(dir, "hook.ts"), THROW_HOOK);
  writeFileSync(join(dir, "quiz.ts"), `import "./hook.ts";\n${both(q, quiz)}\n${q.code ?? ""}\nprocess.exit(0);\n`);
  const ran = await sh(["bun", "run", "quiz.ts"], { cwd: dir });
  rmSync(dir, { recursive: true });
  if (ran.code === 0 || ran.code === 3) return thrown(ran.out);
  return joinOut(ran.out, `!${errorName(ran.err)}`);
}

// Docker: one pinned daemon for the whole quiz, in a container of its own.
const DIND = "docker:29.10.1-dind";
const BASE = "busybox:1.37.0";
const DIND_NAME = `dq-quiz-${process.pid}`;
let dindUp: Promise<void> | null = null;
const inDind = (script: string) => sh(["docker", "exec", DIND_NAME, "sh", "-c", script]);

async function startDind(): Promise<void> {
  await sh(["docker", "rm", "-f", "-v", DIND_NAME]);
  for (const image of [DIND, BASE]) {
    if ((await sh(["docker", "image", "inspect", image])).code !== 0) {
      // Docker Hub sometimes answers 429 Too Many Requests: try again, slower each time.
      for (let tries = 1; ; tries++) {
        const pull = await sh(["docker", "pull", "-q", image]);
        if (pull.code === 0) break;
        if (tries === 5) throw new Error(`can't pull ${image}: ${pull.err}`);
        await Bun.sleep(5000 * tries);
      }
    }
  }
  const made = await sh(["docker", "run", "-d", "--privileged", "--name", DIND_NAME, DIND]);
  if (made.code !== 0) throw new Error(`can't start ${DIND}: ${made.err}`);
  for (let i = 0; ; i++) {
    if ((await inDind("docker info")).code === 0) break;
    if (i > 120) throw new Error("the daemon inside the container never came up");
    await Bun.sleep(500);
  }
  const saved = new Uint8Array(await new Response(spawn({ cmd: ["docker", "save", BASE], stdout: "pipe" }).stdout).arrayBuffer());
  const loaded = await sh(["docker", "exec", "-i", DIND_NAME, "docker", "load"], { stdin: saved });
  if (loaded.code !== 0) throw new Error(`can't load ${BASE}: ${loaded.err}`);
  await inDind(`docker tag ${BASE} busybox`);
}

async function docker(q: Question, quiz: Quiz): Promise<string> {
  dindUp ??= startDind();
  await dindUp;
  // An empty dock (busybox stays) and an empty /q for every question.
  await inDind("docker rm -f -v $(docker ps -aq) >/dev/null 2>&1; docker volume prune -af >/dev/null 2>&1; docker network prune -f >/dev/null 2>&1; "
    + "docker image ls --format '{{.Repository}}:{{.Tag}}' | grep -v '^busybox:' | xargs -r docker rmi -f >/dev/null 2>&1; docker builder prune -af >/dev/null 2>&1; rm -rf /q; mkdir /q; true");
  const setup = both(q, quiz);
  if (setup) {
    const made = await inDind(`cd /q; ${setup}`);
    if (made.code !== 0) throw new Error(`the setup failed: ${made.err || made.out}`);
  }
  const ran = await inDind(`cd /q; exec 2>&1; ${q.code ?? ""}`);
  return tidy(ran.out);
}

function findChrome(): string | null {
  const found = [process.env.CHROME, Bun.which("google-chrome"), Bun.which("google-chrome-stable"), Bun.which("chromium"), Bun.which("chromium-browser")];
  for (const dir of existsSync("/opt/pw-browsers") ? readdirSync("/opt/pw-browsers") : []) {
    if (dir.startsWith("chromium-")) found.push(join("/opt/pw-browsers", dir, "chrome-linux64", "chrome"), join("/opt/pw-browsers", dir, "chrome-linux", "chrome"));
  }
  for (const path of found) if (path && existsSync(path)) return path;
  return null;
}

async function chrome(q: Question, quiz: Quiz): Promise<string> {
  const binary = findChrome()!;
  const dir = scratch();
  // The answer goes in an element made after the probe has run, so it can't move anything the probe measures.
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;font:16px/1 monospace}</style><style>\n${q.code ?? ""}\n</style></head><body>${q.run.html ?? ""}
<script>
let got;
try { got = String((() => (${q.run.probe}))()); } catch (e) { got = "!" + e.name; }
const pre = document.createElement("pre"); pre.id = "dq-out"; pre.textContent = JSON.stringify(got); document.body.append(pre);
</script></body></html>`;
  writeFileSync(join(dir, "quiz.html"), html);
  const ran = await sh([binary, "--headless=new", "--no-sandbox", "--disable-gpu", "--window-size=800,600", "--dump-dom", `file://${join(dir, "quiz.html")}`]);
  rmSync(dir, { recursive: true });
  const m = ran.out.match(/<pre id="dq-out">(.*?)<\/pre>/s);
  if (!m) throw new Error(`Chrome gave nothing back:\n${ran.err.slice(-1500)}`);
  const text = m[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  return tidy(JSON.parse(text));
}

export const RUNNERS: Record<Tool, (q: Question, quiz: Quiz) => Promise<string>> = {
  python, node, rust, sqlite, http, docker, chrome,
  git: (q, quiz) => shell(q, quiz, true),
  bash: (q, quiz) => shell(q, quiz, false),
};

/** Is the tool here? */
async function have(tool: Tool): Promise<boolean> {
  const exe: Record<Tool, string[] | null> = {
    python: ["python3", "--version"], node: ["node", "--version"], rust: ["rustc", "--version"], git: ["git", "--version"],
    bash: ["bash", "--version"], sqlite: null, http: null, docker: ["docker", "info"], chrome: null,
  };
  if (tool === "chrome") return findChrome() !== null;
  const cmd = exe[tool];
  if (!cmd) return true;
  try { return (await sh(cmd)).code === 0; } catch { return false; }
}

const problems: string[] = [];
let checked = 0;
const skipped: string[] = [];

async function verify(quiz: Quiz): Promise<void> {
  if (!(await have(quiz.tool))) {
    if (REQUIRE) problems.push(`${quiz.key}: ${quiz.tool} isn't here`);
    else skipped.push(`${quiz.key} (no ${quiz.tool})`);
    return;
  }
  for (const [i, q] of quiz.questions.entries()) {
    const at = `${quiz.key} question ${i + 1}`;
    let got: string;
    try {
      got = await RUNNERS[quiz.tool](q, quiz);
    } catch (e) {
      problems.push(`${at}: couldn't run: ${(e as Error).message}`);
      continue;
    }
    checked++;
    const want = tidy(q.run.out ?? q.choices[q.answer]);
    if (got !== want) {
      problems.push(`${at} (${q.ask})\n    the quiz says: ${JSON.stringify(want)}\n    ${quiz.tool} says:   ${JSON.stringify(got)}`);
    }
    // A question in words mustn't print a wrong choice word for word either.
    if (q.run.out !== undefined) {
      const clash = q.choices.findIndex((c, k) => k !== q.answer && tidy(c) === got);
      if (clash >= 0) problems.push(`${at}: ${quiz.tool} printed choice ${clash + 1}, "${q.choices[clash]}", which the quiz marks wrong`);
    }
  }
}

if (import.meta.main) {
  const quizzes = loadQuizzes().filter((quiz) => !only || only.includes(quiz.key));
  if (only && !quizzes.length) throw new Error(`no quiz called ${only.join(", ")}`);
  try {
    // Docker and Chrome are heavy: those run one at a time, the rest side by side.
    const light = quizzes.filter((q) => q.tool !== "docker" && q.tool !== "chrome");
    const heavy = quizzes.filter((q) => q.tool === "docker" || q.tool === "chrome");
    await Promise.all([Promise.all(light.map(verify)), (async () => { for (const q of heavy) await verify(q); })()]);
  } finally {
    if (dindUp) await sh(["docker", "rm", "-f", "-v", DIND_NAME]);
  }

  for (const p of problems) console.log(`PROBLEM ${p}`);
  if (skipped.length) console.log(`skipped: ${skipped.join(", ")} (--require fails instead)`);
  console.log(`QUIZ result=${problems.length ? `FAIL ${problems.length}` : "ok"} quizzes=${quizzes.length - skipped.length} questions=${checked}`);
  process.exit(problems.length ? 1 : 0);
}
