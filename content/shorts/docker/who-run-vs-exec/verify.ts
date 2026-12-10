// Holds the Short "docker run vs docker exec: what's the difference?" to the
// real Docker.
//
// Every command the console shows (short.json's `steps`) is run, in order, as
// the text on screen (the backslash-newline and all), by a real shell and a
// real Docker CLI and daemon, and must print exactly the stdout and stderr
// the console shows (busybox's own `ls` error, not GNU's) and exit with the
// step's code. After each step, the dock the page draws must be the one real
// Docker has: every container `docker ps -a` lists, oldest first, its name,
// its status (Exited with its code, or Up) and what `docker diff` says it
// changed. Two kinds of thing are new every run: the id `docker run -d`
// prints, and the random name Docker gives a container run without --name.
// short.json has "@id" and "@<step>" for those; the real line must be a
// 64-character id and the real name must be Docker's adjective_surname, and
// this writes the ones it got to out/real.js, which page.html loads, so the
// Short shows the very ids and names the run before the render printed.
// Then the claims made off the console: a third `docker run` still has no
// /log (every run is a new container); the log really is in the first one
// (copied out of it); and `docker exec` into a stopped container is refused
// with Docker's own "is not running" (the description says so).
//
// Like games/who/tests/verify_docker.ts, the daemon is a pinned version in a
// container of its own (Docker-in-Docker, docker:29.10.1-dind), so nothing
// here touches anybody else's containers, and the words don't depend on the
// Docker installed outside. The image is busybox:1.37.0, the game's, loaded
// into it and tagged as plain `busybox`, which is what the Short types.
//
//     bun content/shorts/docker/who-run-vs-exec/verify.ts    (from the repo root; needs Docker)

import { spawn } from "bun";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const HERE = dirname(new URL(import.meta.url).pathname);
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const DIND = "docker:29.10.1-dind";
const BASE = "busybox:1.37.0";
const NAME = `short-who-runexec-${process.pid}`;

type Ran = { out: string; err: string; code: number };
async function sh(cmd: string[], stdin?: Uint8Array): Promise<Ran> {
  const proc = spawn({ cmd, stdin: stdin === undefined ? "ignore" : "pipe", stdout: "pipe", stderr: "pipe" });
  if (stdin !== undefined) { proc.stdin!.write(stdin); proc.stdin!.end(); }
  const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  return { out, err, code };
}
const lines = (text: string): string[] => {
  const all = text.replace(/\r/g, "").split("\n");
  if (all[all.length - 1] === "") all.pop();
  return all;
};
const inside = (script: string): Promise<Ran> => sh(["docker", "exec", NAME, "sh", "-c", script]);
const q = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;

const problems: string[] = [];
const same = (what: string, real: unknown, shown: unknown) => {
  const a = JSON.stringify(real), b = JSON.stringify(shown);
  if (a !== b) problems.push(`${what}:\n    real  ${a}\n    shown ${b}`);
};

/** Every container docker ps -a lists, oldest first, in short.json's shape. */
async function dock(): Promise<{ name: string; status: string; diff: string[] }[]> {
  const ps = await inside(`docker ps -a --format '{{.Names}}|{{.Status}}'`);
  if (ps.code !== 0) throw new Error(ps.err);
  const boxes = [];
  for (const row of lines(ps.out).reverse()) {
    const [name, status] = row.split("|");
    const st = /^Exited \(\d+\)/.exec(status)?.[0] ?? (status.startsWith("Up") ? "Up" : status);
    const d = await inside(`docker diff ${q(name)}`);
    if (d.code !== 0) throw new Error(`docker diff ${name}: ${d.err}`);
    boxes.push({ name, status: st, diff: lines(d.out) });
  }
  return boxes;
}

const real: { ids: Record<string, string>; names: Record<string, string> } = { ids: {}, names: {} };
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
    if ((await inside("docker info")).code === 0) break;
    if (i > 120) throw new Error("the daemon inside the container never came up");
    await Bun.sleep(500);
  }
  const saved = new Uint8Array(await new Response(spawn({ cmd: ["docker", "save", BASE], stdout: "pipe" }).stdout).arrayBuffer());
  const loaded = await sh(["docker", "exec", "-i", NAME, "docker", "load"], saved);
  if (loaded.code !== 0) throw new Error(`can't load ${BASE}: ${loaded.err}`);
  await inside(`docker tag ${BASE} busybox`);

  let before: string[] = [];
  for (const step of short.steps) {
    const got = await inside(step.cmd.join("\n"));
    const out = lines(got.out);
    const shownOut = step.out.map((l: string, i: number) => {
      if (l !== "@id") return l;
      if (!/^[0-9a-f]{64}$/.test(out[i] ?? "")) return `(an id, but real Docker printed ${JSON.stringify(out[i])})`;
      real.ids[step.id] = out[i];
      return out[i];
    });
    same(`${step.id}: stdout of ${step.cmd.join(" ")}`, out, shownOut);
    same(`${step.id}: stderr`, lines(got.err), step.err);
    same(`${step.id}: exit code`, got.code, step.code);

    const now = await dock();
    // A container run without --name: the one new name, Docker's adjective_surname.
    const fresh = now.map((b) => b.name).filter((n) => !before.includes(n));
    const flat = step.cmd.join(" ");
    if (flat.startsWith("docker run ")) {
      if (fresh.length !== 1) problems.push(`${step.id}: docker run made ${fresh.length} containers, not one`);
      const named = /--name (\S+)/.exec(flat)?.[1];
      if (named) same(`${step.id}: the name`, fresh[0], named);
      else if (!/^[a-z]+_[a-z]+\d*$/.test(fresh[0] ?? "")) problems.push(`${step.id}: not a random name: ${fresh[0]}`);
      else real.names[step.id] = fresh[0];
    } else if (fresh.length) problems.push(`${step.id}: made a container: ${fresh.join(" ")}`);
    if (step.exec && !flat.startsWith(`docker exec ${step.exec} `)) problems.push(`${step.id}: drawn inside ${step.exec}, but isn't an exec in it`);
    before = now.map((b) => b.name);
    same(`${step.id}: the dock`, now, step.dock.map((b: any) => ({
      name: b.name.startsWith("@") ? (real.names[b.name.slice(1)] ?? b.name) : b.name, status: b.status, diff: b.diff,
    })));
  }
  // The file the page names is the one the last step printed.
  same("the file the Short finds", short.steps[short.steps.length - 1].out, [short.file]);
  // The lesson on /shorts/ is the console's commands.
  const shown = short.steps.map((s: any) => s.cmd.join(" ").replace(/ \\ +/g, " ")).join("\n");
  for (const block of short.lesson) for (const l of block.code) if (!l.startsWith("#") && !shown.includes(l)) problems.push(`lesson line not on the console: ${l}`);

  // Every run is a new container: a third one still has no /log.
  same("a third docker run, still no /log", lines((await inside("docker run --rm busybox ls /log")).err), short.steps[1].err);
  // The log is in the first container, exited as it is: copy it out.
  const first = real.names.touch;
  const cp = await inside(`docker cp ${q(first)}:/log /tmp/got && ls /tmp/got`);
  same("the log copied out of the first container", lines(cp.out), ["/tmp/got"]);
  // exec only works while the container is running.
  await inside("docker stop -t 0 crate");
  const stopped = await inside("docker exec crate ls /log");
  if (stopped.code === 0 || !/is not running/.test(stopped.err)) problems.push(`exec into a stopped container: ${JSON.stringify(stopped)}`);
} catch (e) {
  problems.push(String(e));
} finally {
  await sh(["docker", "rm", "-f", "-v", NAME]);
}

for (const s of short.steps) if (s.out.includes("@id") && !real.ids[s.id]) problems.push(`${s.id}: no real id to show`);
for (const s of short.steps) for (const b of s.dock) if (b.name.startsWith("@") && !real.names[b.name.slice(1)]) problems.push(`${s.id}: no real name for ${b.name}`);
if (problems.length) {
  console.error("VERIFY who-run-vs-exec: the Short shows something real Docker doesn't:\n  " + problems.join("\n  "));
  process.exit(1);
}
mkdirSync(join(HERE, "out"), { recursive: true });
writeFileSync(join(HERE, "out", "real.js"), `// Written by verify.ts: the ids and names real Docker gave in the run before this render.\nwindow.REAL = ${JSON.stringify(real)};\n`);
console.log(`VERIFY who-run-vs-exec ok: ${short.steps.length} commands and the dock after each, against ${DIND} with ${BASE}`);
