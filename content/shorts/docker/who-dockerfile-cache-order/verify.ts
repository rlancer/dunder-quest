// Holds the Short "Why does Docker rebuild everything?" to the real Docker.
//
// The Short's whole console (short.json's `steps`) is run in order, as the
// text on screen, in one build context, by a real shell and a real Docker CLI
// and BuildKit daemon. Before each step the context's Dockerfile is the one
// the card shows (short.json's `dockerfiles`, the trap first and then the
// fix), and its other files start as short.json's `context`. Every command
// must exit 0, the echo must print nothing, and each `docker build` must
// list exactly the steps the console shows, in order, each with the status
// it ended on: CACHED or DONE. The console trims docker build's plain output
// to those step lines, without the clock and the #ids, and leaves out only
// step 1, FROM (whose status flips between CACHED and DONE from build to
// build), which this checks is all it leaves out. Then the claim the
// Dockerfile's comment makes for its stand-in: the RUN line really did put
// the package list into the image (`deps`).
//
// Like games/who/tests/verify_docker.ts, the daemon is a pinned version in a
// container of its own (Docker-in-Docker, docker:29.10.1-dind), so nothing
// here touches anybody else's build cache, and the image is busybox:1.37.0,
// the game's, loaded into it and tagged as plain `busybox`, which the
// Dockerfiles name.
//
//     bun content/shorts/docker/who-dockerfile-cache-order/verify.ts      (from the repo root; needs Docker)

import { spawn } from "bun";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const HERE = dirname(new URL(import.meta.url).pathname);
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const DIND = "docker:29.10.1-dind";
const BASE = "busybox:1.37.0";
const NAME = `short-who-cache-${process.pid}`;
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
  sh(["docker", "exec", "-i", NAME, "sh", "-c", `cat > ${DIR}/${path}`], new TextEncoder().encode(text));

const problems: string[] = [];
const same = (what: string, real: unknown, shown: unknown) => {
  const a = JSON.stringify(real), b = JSON.stringify(shown);
  if (a !== b) problems.push(`${what}:\n    real  ${a}\n    shown ${b}`);
};

/** docker build's plain output, as [n/total, instruction, status] for every step of the Dockerfile. */
function steps(log: string): string[][] {
  const head = new Map<string, [string, string]>();  // #id -> [n/total, instruction]
  const status = new Map<string, string>();
  for (const line of log.replace(/\r/g, "").split("\n")) {
    const h = /^#(\d+) \[(\d+\/\d+)\] (.*)$/.exec(line);
    if (h) { head.set(h[1], [h[2], h[3]]); continue; }
    const s = /^#(\d+) (CACHED|DONE [\d.]+s|ERROR.*)$/.exec(line);
    if (s) status.set(s[1], s[2].startsWith("DONE") ? "DONE" : s[2]);
  }
  return [...head.entries()].map(([id, [n, text]]) => [n, text, status.get(id) ?? "(no status)"])
    .sort((a, b) => parseInt(a[0]) - parseInt(b[0]));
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

  let file = "";
  for (const step of short.steps) {
    if (step.file !== file) {
      file = step.file;
      await write("Dockerfile", short.dockerfiles[file].join("\n") + "\n");
    }
    const got = await inside(step.cmd);
    same(`${step.id}: exit code of ${step.cmd}`, got.code, 0);
    if (step.build) {
      const real = steps(got.out + got.err);
      const lines = short.dockerfiles[file].filter((l: string) => l && !l.startsWith("#"));
      same(`${step.id}: step 1 is the FROM the console leaves out`, real[0]?.slice(0, 2), [`1/${lines.length}`, "FROM docker.io/library/busybox:latest@sha256:" + (real[0]?.[1].split("@sha256:")[1] ?? "")]);
      same(`${step.id}: the steps after FROM, and what each ended on`, real.slice(1), step.build);
      same(`${step.id}: the steps are the card's lines`, step.build.map((b: string[]) => b[1]), lines.slice(1));
    } else {
      same(`${step.id}: stdout of ${step.cmd}`, got.out, "");
      same(`${step.id}: stderr of ${step.cmd}`, got.err, "");
    }
  }
  // The comment says the RUN line stands in for npm install: it really did put the package list in the image.
  const deps = await sh(["docker", "exec", NAME, "docker", "run", "--rm", "app", "cat", "deps"]);
  same("the image's deps, made by the stand-in", deps.out, short.context["package.json"] + "\n");
} catch (e) {
  problems.push(String(e));
} finally {
  await sh(["docker", "rm", "-f", "-v", NAME]);
}

if (problems.length) {
  console.error("VERIFY who-dockerfile-cache-order: the Short shows something real Docker doesn't:\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log(`VERIFY who-dockerfile-cache-order ok: ${short.steps.length} commands, every build's steps and what was CACHED, against ${DIND} with ${BASE}`);
