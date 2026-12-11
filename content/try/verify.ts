// Holds the playgrounds' examples (content/try/*.json) to the real tools:
// every example runs, and does what its file says it does. The playgrounds
// print nothing of their own (the engine's answer is worked out on the
// spot), so what's checked here is that no example is broken, and that
// what a file claims is true. CI runs it in the deploy job.
//
//     bun content/try/verify.ts             every playground; skips a tool that isn't here
//     bun content/try/verify.ts --require   fails instead of skipping (CI)
//
//   python      the page's own Python (the Pyodide the site serves, under
//               Bun), its console fed as the page feeds it
//               (site/static/try/python.ts), and then python3 here the same
//               way: in both, it may raise only the exceptions its `throws`
//               names, in order, and must leave no block open
//   javascript  node -i, one session per example, each input a line, as
//               the page's REPL takes them: it may throw only the errors
//               its `throws` names, in order (and the page's REPL runs in
//               the browser's engine, so this is Node's word, not the page's)
//   regex       new RegExp(pattern, flags) in Bun and in Node, then the
//               match and the replace the page does
//   css         headless Chrome: every declaration, CSS.supports says yes
//   sqlite      the page's own SQLite (the @sqlite.org/sqlite-wasm the
//               site bundles, under Bun), through the page's own runner
//               (site/static/try/sql.ts): the case's tables, then the
//               example, with no error
//   rust        rustc --edition 2021 (the edition the page asks the Rust
//               Playground for): the example compiles and runs and exits
//               0, or, if it has `errors`, fails to compile with exactly
//               those error codes

import { spawn } from "bun";
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { run as runSql, type Db, type Sqlite } from "../../site/static/try/sql.ts";
import { CONSOLE, feed, raised } from "../../site/static/try/python.ts";
import { type Example, type Kind, type Playground, RUST_EDITION, TRY_DIR, allPlaygrounds, sqlSetup } from "./try.ts";

const REQUIRE = process.argv.includes("--require");
const ROOT = join(TRY_DIR, "..", "..");

type Ran = { out: string; err: string; code: number };
async function sh(cmd: string[], opts: { cwd?: string; stdin?: string; env?: Record<string, string> } = {}): Promise<Ran> {
  const proc = spawn({ cmd, cwd: opts.cwd, env: { ...process.env, ...opts.env }, stdin: opts.stdin !== undefined ? "pipe" : "ignore", stdout: "pipe", stderr: "pipe" });
  if (opts.stdin !== undefined) { proc.stdin!.write(opts.stdin); proc.stdin!.end(); }
  const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  return { out, err, code };
}
const have = async (cmd: string[]) => { try { return (await sh(cmd)).code === 0; } catch { return false; } };

function findChrome(): string | null {
  const found = [process.env.CHROME, Bun.which("google-chrome"), Bun.which("google-chrome-stable"), Bun.which("chromium"), Bun.which("chromium-browser")];
  for (const dir of existsSync("/opt/pw-browsers") ? readdirSync("/opt/pw-browsers") : []) {
    if (dir.startsWith("chromium-")) found.push(join("/opt/pw-browsers", dir, "chrome-linux64", "chrome"), join("/opt/pw-browsers", dir, "chrome-linux", "chrome"));
  }
  for (const path of found) if (path && existsSync(path)) return path;
  return null;
}

/** Each example's problems, or none. */
type Check = (ex: Example, play: Playground) => Promise<string[]>;

type Pyodide = {
  version: string;
  runPython(code: string, options?: { globals?: unknown }): unknown;
  globals: { get(name: string): () => { get(name: string): { push(line: string): boolean } } };
  setStdout(o: { batched(s: string): void }): void;
  setStderr(o: { batched(s: string): void }): void;
};
let pyodide: Pyodide | null = null;

async function loadPyodide(): Promise<Pyodide> {
  if (pyodide) return pyodide;
  const dir = join(ROOT, "site", "node_modules", "pyodide");
  if (!existsSync(dir)) {
    const installed = await sh(["bun", "install", "--frozen-lockfile"], { cwd: join(ROOT, "site") });
    if (installed.code !== 0) throw new Error(`couldn't install the site's packages: ${installed.err}`);
  }
  const mod = await import(join(dir, "pyodide.mjs"));
  return (pyodide = await mod.loadPyodide({ indexURL: dir + "/" }) as Pyodide);
}

/** The same feed as the page's, in Python, for the python3 on this machine. */
const NATIVE = String.raw`import code, json, sys
inputs = json.loads(sys.argv[1])
console = code.InteractiveConsole({"__name__": "__main__", "__doc__": None})
more = False
for text in inputs:
    for line in text.rstrip("\n").split("\n"):
        more = console.push(line)
    if more and "\n" in text:
        more = console.push("")
print("OPEN" if more else "CLOSED")`;

const python: Check = async (ex) => {
  const inputs = ex.code as string[];
  const want = ex.throws ?? [];
  const problems: string[] = [];
  const py = await loadPyodide();
  let err = "";
  py.setStdout({ batched: () => {} });
  py.setStderr({ batched: (s) => { err += s + "\n"; } });
  const ns = py.globals.get("dict")();
  py.runPython(CONSOLE, { globals: ns });
  const console = ns.get("console");
  let open = false;
  for (const input of inputs) open = feed(input, (line) => Boolean(console.push(line)));
  if (open) problems.push("Pyodide's console still waits for more at the end");
  const threw = raised(err);
  if (JSON.stringify(threw) !== JSON.stringify(want)) problems.push(`Pyodide raised ${JSON.stringify(threw)}, the file says ${JSON.stringify(want)}:\n${err}`);
  const r = await sh(["python3", "-c", NATIVE, JSON.stringify(inputs)], { env: { PYTHONWARNINGS: "ignore" } });
  const nativeThrew = raised(r.err);
  // What the console echoed comes first; the feed's verdict is the last line.
  const verdict = r.out.trim().split("\n").pop();
  if (verdict !== "CLOSED") problems.push(`python3's console ${verdict === "OPEN" ? "still waits for more at the end" : `failed: ${r.err}`}`);
  if (JSON.stringify(nativeThrew) !== JSON.stringify(want)) problems.push(`python3 raised ${JSON.stringify(nativeThrew)}, the file says ${JSON.stringify(want)}:\n${r.err}`);
  return problems;
};

const javascript: Check = async (ex) => {
  const inputs = ex.code as string[];
  // As the Shorts do: piped, the REPL doesn't echo, and an uncaught error comes out as "Uncaught TypeError: ...".
  const r = await sh(["node", "-i"], { stdin: inputs.join("\n") + "\n.exit\n", env: { NODE_DISABLE_COLORS: "1", NODE_REPL_HISTORY: "" } });
  if (r.code !== 0) return [`node -i failed: ${r.err}`];
  const threw = [...(r.out + r.err).matchAll(/Uncaught (\w+)/g)].map((m) => m[1]);
  const want = ex.throws ?? [];
  return JSON.stringify(threw) === JSON.stringify(want) ? [] : [`node threw ${JSON.stringify(threw)}, the file says ${JSON.stringify(want)}:\n${r.out}`];
};

const regex: Check = async (ex) => {
  const problems: string[] = [];
  const doIt = (pattern: string, flags: string, text: string, replace?: string) => {
    const re = new RegExp(pattern, flags);
    const found = re.global ? [...text.matchAll(re)].length : re.exec(text) ? 1 : 0;
    return { found, replaced: replace === undefined ? null : text.replace(new RegExp(pattern, flags), replace) };
  };
  let here: ReturnType<typeof doIt>;
  try { here = doIt(ex.pattern!, ex.flags ?? "", ex.text!, ex.replace); } catch (e) { return [`Bun's RegExp: ${e}`]; }
  if (!here.found) problems.push("it matches nothing in its text");
  // And V8's, the engine most visitors' browsers run.
  const script = `const [p, f, t, r] = JSON.parse(process.argv[1]); const re = new RegExp(p, f);
    const found = re.global ? [...t.matchAll(re)].length : re.exec(t) ? 1 : 0;
    console.log(JSON.stringify({ found, replaced: r === null ? null : t.replace(new RegExp(p, f), r) }));`;
  const r = await sh(["node", "-e", script, JSON.stringify([ex.pattern, ex.flags ?? "", ex.text, ex.replace ?? null])]);
  if (r.code !== 0) problems.push(`Node's RegExp: ${r.err.trim().split("\n").find((l) => /Error/.test(l)) ?? r.err}`);
  else if (r.out.trim() !== JSON.stringify(here)) problems.push(`Node and Bun disagree: ${r.out.trim()} and ${JSON.stringify(here)}`);
  return problems;
};

/** The declarations in a stylesheet, as written: [property, value]. Comments and at-rules aside, which the examples don't use. */
function declarations(css: string): [string, string][] {
  const out: [string, string][] = [];
  for (const block of css.replace(/\/\*[\s\S]*?\*\//g, "").split("}")) {
    const body = block.slice(block.indexOf("{") + 1);
    for (const decl of body.split(";")) {
      const at = decl.indexOf(":");
      if (at > 0) out.push([decl.slice(0, at).trim(), decl.slice(at + 1).trim()]);
    }
  }
  return out;
}

const css: Check = async (ex) => {
  const decls = declarations(ex.code as string);
  if (!decls.length) return ["no declarations"];
  const dir = mkdtempSync(join(tmpdir(), "dq-try-"));
  const html = `<!doctype html><meta charset="utf-8"><script>
const bad = ${JSON.stringify(decls)}.filter(([p, v]) => !CSS.supports(p, v)).map(([p, v]) => p + ": " + v);
const pre = document.createElement("pre"); pre.id = "dq-out"; pre.textContent = JSON.stringify(bad); document.documentElement.append(pre);
</script>`;
  writeFileSync(join(dir, "try.html"), html);
  const ran = await sh([findChrome()!, "--headless=new", "--no-sandbox", "--disable-gpu", "--dump-dom", `file://${join(dir, "try.html")}`]);
  rmSync(dir, { recursive: true });
  const m = ran.out.match(/<pre id="dq-out">(.*?)<\/pre>/s);
  if (!m) return [`Chrome gave nothing back:\n${ran.err.slice(-800)}`];
  const bad: string[] = JSON.parse(m[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&"));
  return bad.map((d) => `Chrome doesn't take "${d}"`);
};

let wasm: { sqlite3: Sqlite & { oo1: { DB: new (name: string) => Db & { close(): void } } }; version: string } | null = null;
async function sqliteWasm() {
  if (wasm) return wasm;
  const file = join(ROOT, "site", "node_modules", "@sqlite.org", "sqlite-wasm", "dist", "node.mjs");
  if (!existsSync(file)) {
    const installed = await sh(["bun", "install", "--frozen-lockfile"], { cwd: join(ROOT, "site") });
    if (installed.code !== 0) throw new Error(`couldn't install the site's packages: ${installed.err}`);
  }
  const sqlite3 = await (await import(file)).default();
  return (wasm = { sqlite3, version: sqlite3.version.libVersion });
}

const sqlite: Check = async (ex, play) => {
  const { sqlite3 } = await sqliteWasm();
  const db = new sqlite3.oo1.DB(":memory:");
  try {
    const made = runSql(sqlite3, db, sqlSetup(play));
    const madeErr = made.find((r) => "error" in r);
    if (madeErr) return [`the tables: ${(madeErr as { error: string }).error}`];
    const ran = runSql(sqlite3, db, ex.code as string);
    if (!ran.length) return ["no statements"];
    return ran.filter((r) => "error" in r).map((r) => `${r.sql}: ${(r as { error: string }).error}`);
  } finally {
    db.close();
  }
};

const rust: Check = async (ex) => {
  const dir = mkdtempSync(join(tmpdir(), "dq-try-"));
  try {
    writeFileSync(join(dir, "main.rs"), ex.code as string);
    const built = await sh(["rustc", "--edition", RUST_EDITION, "-A", "warnings", "--error-format=json", "-o", join(dir, "main"), join(dir, "main.rs")]);
    const codes = built.err.split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l))
      .filter((d) => d.level === "error" && d.code?.code).map((d) => d.code.code as string);
    const want = ex.errors ?? [];
    if (want.length) {
      if (built.code === 0) return [`it compiles, the file says rustc rejects it with ${want.join(" ")}`];
      return JSON.stringify(codes) === JSON.stringify(want) ? [] : [`rustc rejects it with ${JSON.stringify(codes)}, the file says ${JSON.stringify(want)}`];
    }
    if (built.code !== 0) return [`it doesn't compile: ${codes.join(" ") || built.err.slice(0, 800)}`];
    const ran = await sh([join(dir, "main")]);
    return ran.code === 0 ? [] : [`it exits ${ran.code}: ${ran.err.slice(0, 400)}`];
  } finally {
    rmSync(dir, { recursive: true });
  }
};

const CHECKS: Record<Kind, Check> = { python, javascript, regex, css, sqlite, rust };
/** What each kind needs on this machine (null: Bun has it). */
const NEEDS: Record<Kind, () => Promise<boolean>> = {
  python: () => have(["python3", "--version"]),
  javascript: () => have(["node", "--version"]),
  regex: () => have(["node", "--version"]),
  css: async () => findChrome() !== null,
  sqlite: async () => true,
  rust: () => have(["rustc", "--version"]),
};

const problems: string[] = [];
const skipped: string[] = [];
let checked = 0;
for (const play of allPlaygrounds()) {
  if (!(await NEEDS[play.kind]())) {
    if (REQUIRE) problems.push(`${play.key}: the tool for ${play.kind} isn't here`);
    else skipped.push(play.key);
    continue;
  }
  for (const ex of play.examples) {
    const found = await CHECKS[play.kind](ex, play).catch((e) => [String(e)]);
    checked++;
    console.log(`  ${found.length ? "FAIL" : "ok  "} ${play.key}: ${ex.title}`);
    for (const p of found) problems.push(`${play.key}, "${ex.title}": ${p}`);
  }
}
if (wasm) console.log(`(SQLite ${wasm.version}, the WebAssembly build the page runs)`);
if (pyodide) console.log(`(Pyodide ${pyodide.version}, the Python the page runs)`);
if (skipped.length) console.log(`skipped, its tool isn't here: ${skipped.join(", ")}`);
if (problems.length) {
  console.error(`\n${problems.length} problem${problems.length === 1 ? "" : "s"}:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
console.log(`verify: all ${checked} playground examples run in the real tools`);
