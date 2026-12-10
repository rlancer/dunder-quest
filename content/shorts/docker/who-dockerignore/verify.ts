// Holds the Short "COPY . . copied my secrets: add a .dockerignore" to the real Docker.
//
// The Short's whole console (short.json's `steps`) is run in order, as the
// text on screen, in one build context, by a real shell and a real Docker CLI
// and BuildKit daemon. The context starts as short.json's `context` (the .env
// with its key, app.js), its big folder (`bigDir`: node_modules, a file of
// that many bytes standing in for the packages) and the Dockerfile the card
// shows. When the steps reach the fix, the .dockerignore the card shows is
// written beside it, and nothing else changes. For every `docker run` the
// console shows, this demands exactly its stdout, its stderr and its exit
// code. For every `docker build` it must exit 0 and every step of the
// Dockerfile must be in its log. The console keeps one line of the first
// build's log, the build context's "transferring context: <size>" (without
// the clock and the #id), which must be the size shown: the whole context,
// node_modules and all. It reads the build context's line, not the "load
// .dockerignore" line, which says "transferring context" too. The fix's build
// shows no size, on purpose: BuildKit syncs the context incrementally, so a
// second build sends only what changed (about 200B here even with no
// .dockerignore at all), and a small number there would credit the
// .dockerignore with what the sync did. So the Short shows the size once.
//
// It also checks the claims the card and the words make: the big folder is
// the size its tag says, and the .env and node_modules are in the first
// image and not in the second (also checked with `ls -A`, which the console
// shows for both).
//
// Like games/who/tests/verify_docker.ts, the daemon is a pinned version in a
// container of its own (Docker-in-Docker, docker:29.10.1-dind), so nothing
// here touches anybody else's build cache, and the image is busybox:1.37.0,
// the game's, loaded into it and tagged as plain `busybox`, which the
// Dockerfile names. No container is left behind (`--rm`), and the console
// shows no id or random name, so nothing on screen changes from run to run.
//
//     bun content/shorts/docker/who-dockerignore/verify.ts      (from the repo root; needs Docker)

import { spawn } from "bun";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const HERE = dirname(new URL(import.meta.url).pathname);
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const DIND = "docker:29.10.1-dind";
const BASE = "busybox:1.37.0";
const NAME = `short-who-ignore-${process.pid}`;
const DIR = "/ctx";

type Ran = { out: string; err: string; code: number };
async function sh(cmd: string[], stdin?: Uint8Array): Promise<Ran> {
  const proc = spawn({ cmd, stdin: stdin === undefined ? "ignore" : "pipe", stdout: "pipe", stderr: "pipe" });
  if (stdin !== undefined) { proc.stdin!.write(stdin); proc.stdin!.end(); }
  const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  return { out, err, code };
}
const inside = (script: string): Promise<Ran> => sh(["docker", "exec", "-w", DIR, NAME, "sh", "-c", script]);
const write = (path: string, text: string) =>
  sh(["docker", "exec", "-i", NAME, "sh", "-c", `mkdir -p "$(dirname ${DIR}/${path})" && cat > ${DIR}/${path}`], new TextEncoder().encode(text));
const lines = (text: string): string[] => {
  const all = text.replace(/\r/g, "").split("\n");
  if (all[all.length - 1] === "") all.pop();
  return all;
};

const problems: string[] = [];
const same = (what: string, real: unknown, shown: unknown) => {
  const a = JSON.stringify(real), b = JSON.stringify(shown);
  if (a !== b) problems.push(`${what}:\n    real  ${a}\n    shown ${b}`);
};

/** The size on the build context's "transferring context" line, and every step header, from docker build's plain log. */
function buildLog(log: string): { context: string | null; steps: string[] } {
  const all = log.replace(/\r/g, "").split("\n");
  const ctxId = all.map((l) => /^#(\d+) \[internal\] load build context$/.exec(l)).find(Boolean)?.[1];
  let context: string | null = null;
  for (const l of all) {
    const m = /^#(\d+) transferring context: (\S+)( [\d.]+s)? done$/.exec(l);
    if (m && m[1] === ctxId) context = m[2];
  }
  const steps = all.map((l) => /^#\d+ \[\d+\/\d+\] (.*)$/.exec(l)?.[1]).filter((s): s is string => !!s);
  return { context, steps };
}

await sh(["docker", "rm", "-f", "-v", NAME]);
try {
  for (const image of [DIND, BASE]) {
    if ((await sh(["docker", "image", "inspect", image])).code !== 0) {
      const pull = await sh(["docker", "pull", "-q", image]);
      if (pull.code !== 0) throw new Error(`can't pull ${image}: ${pull.err}`);
    }
  }
  const made = await sh(["docker", "run", "-d", "--privileged", "--name", NAME, DIND]);
  if (made.code !== 0) throw new Error(`can't start ${DIND}: ${made.err}`);
  for (let i = 0; ; i++) {
    if ((await sh(["docker", "exec", NAME, "docker", "info"])).code === 0) break;
    if (i > 120) throw new Error("the daemon inside the container never came up");
    await Bun.sleep(500);
  }
  const saved = new Uint8Array(await new Response(spawn({ cmd: ["docker", "save", BASE], stdout: "pipe" }).stdout).arrayBuffer());
  const loaded = await sh(["docker", "exec", "-i", NAME, "docker", "load"], saved);
  if (loaded.code !== 0) throw new Error(`can't load ${BASE}: ${loaded.err}`);
  await sh(["docker", "exec", NAME, "docker", "tag", BASE, "busybox"]);

  await sh(["docker", "exec", NAME, "mkdir", "-p", DIR]);
  for (const [path, text] of Object.entries(short.context as Record<string, string>)) await write(path, text + "\n");
  const big = short.bigDir;
  await inside(`mkdir -p "$(dirname ${big.file})" && head -c ${big.bytes} /dev/zero > ${big.file}`);
  same("the big folder's size, in MB as its tag says", `${Math.round(Number((await inside(`du -sb ${big.name}`)).out.split("\t")[0]) / 1e6)} MB`, big.label);
  await write("Dockerfile", short.dockerfile.join("\n") + "\n");

  const want = short.dockerfile.slice(1);  // every step after FROM
  let file = "trap";
  for (const step of short.steps) {
    if (step.file !== file) {
      file = step.file;
      if (file === "fix") await write(".dockerignore", short.dockerignore.join("\n") + "\n");
    }
    const got = await inside(step.cmd);
    same(`${step.id}: exit code of ${step.cmd}`, got.code, step.code);
    if (step.cmd.startsWith("docker build")) {
      const log = buildLog(got.out + got.err);
      if (step.context !== undefined) same(`${step.id}: the build context's size`, log.context, step.context);
      else if (log.context === null) problems.push(`${step.id}: no build context line in the log`);
      same(`${step.id}: the Dockerfile's steps after FROM all ran`, log.steps.filter((s) => !s.startsWith("FROM ")), want);
    } else {
      same(`${step.id}: stdout of ${step.cmd}`, lines(got.out), step.out);
      same(`${step.id}: stderr of ${step.cmd}`, lines(got.err), step.err);
    }
  }
  // Nothing was left on the dock: every run had --rm.
  same("containers left behind", (await sh(["docker", "exec", NAME, "docker", "ps", "-aq"])).out, "");
  // And node_modules really is out of the second image, as the words say (not only missing from ls).
  same("node_modules in the second image", (await sh(["docker", "exec", NAME, "docker", "run", "--rm", "app", "ls", "/app/node_modules"])).code, 1);
} catch (e) {
  problems.push(String(e));
} finally {
  await sh(["docker", "rm", "-f", "-v", NAME]);
}

if (problems.length) {
  console.error("VERIFY who-dockerignore: the Short shows something real Docker doesn't:\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log(`VERIFY who-dockerignore ok: ${short.steps.length} commands, their output, exit codes and build-context sizes, against ${DIND} with ${BASE}`);
