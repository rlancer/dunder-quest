// Runs every Short's and every course video's verify.ts, the script that puts
// what it shows through the real tool (Python, Node, rustc, git, SQLite,
// DuckDB, bash, an HTTP server, Docker, Chrome), and the database lessons'
// SQL with them. render.ts runs each one before it renders; this runs them all
// again, in CI's "check (videos)", because the tools change after a video is up.
//
//     bun content/verify.ts                every one
//     bun content/verify.ts python docker  only paths with one of these in
//
// It fails if one fails, or if a Short or a video has no verify.ts. Blood's are
// left to "check (lessons)", which already has its compiler
// (content/videos/blood/verify.ts runs them all).
//
// They run side by side, and a few time things (await in a forEach), so one
// that fails gets a second go by itself before it counts.
//
// Needs python3, node, rustc, git, sqlite3, duckdb, docker, `bun install` in
// site/ (Pyodide) and in content/shorts/ with Playwright's Chromium.

import { Glob } from "bun";
import { existsSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = join(import.meta.dir, "..");
const TIMEOUT_MS = 180_000;

/** Every Short and course video outside Blood, as its folder, and whether it has a verify.ts. */
export function checks(root = ROOT): { dir: string; has: boolean }[] {
  const scan = (pattern: string) => [...new Glob(pattern).scanSync({ cwd: root })];
  return [...scan("content/shorts/*/*/short.json"), ...scan("content/videos/*/*/video.json")]
    .map((path) => dirname(path).replaceAll("\\", "/"))
    .filter((dir) => !dir.includes("/blood/"))
    .sort()
    .map((dir) => ({ dir, has: existsSync(join(root, dir, "verify.ts")) }));
}

async function run(script: string): Promise<{ ok: boolean; out: string }> {
  const p = Bun.spawn(["bun", script], { cwd: ROOT, stdin: "ignore", stdout: "pipe", stderr: "pipe", timeout: TIMEOUT_MS });
  const [out, err, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
  return { ok: code === 0, out: (out + err).trim() };
}

if (import.meta.main) {
  const only = process.argv.slice(2);
  const wanted = (path: string) => only.length === 0 || only.some((part) => path.includes(part));
  const all = checks().filter(({ dir }) => wanted(dir));
  const missing = all.filter(({ has }) => !has).map(({ dir }) => dir);
  // The database lessons' cards, which the course's own episodes don't all lean on.
  const lessons = ["content/videos/databases/verify.ts"].filter(wanted);
  const scripts = [...lessons, ...all.filter(({ has }) => has).map(({ dir }) => `${dir}/verify.ts`)];

  const again: string[] = [];
  const queue = [...scripts];
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, async () => {
    for (let script = queue.shift(); script; script = queue.shift()) {
      if (!(await run(script)).ok) again.push(script);
    }
  }));

  const failed: string[] = [];
  for (const script of again.sort()) {
    const { ok, out } = await run(script);
    if (ok) console.log(`${script} passed on its second go, by itself`);
    else {
      failed.push(script);
      console.error(`\n--- ${script}\n${out.split("\n").slice(-40).join("\n")}`);
    }
  }
  for (const dir of missing) console.error(`${dir} has no verify.ts`);
  console.log(`\n${scripts.length - failed.length} of ${scripts.length} checks passed`);
  if (failed.length || missing.length || scripts.length === 0) {
    if (failed.length) console.error(`Failed:\n  ${failed.join("\n  ")}`);
    process.exit(1);
  }
}
