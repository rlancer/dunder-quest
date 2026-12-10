// Holds the Short "Docker container exits immediately? Its command finished"
// to the real Docker.
//
// Every command the console shows (short.json's `steps`) is run, in order, as
// the text on screen (the backslash-newline and all), by a real shell and a
// real Docker CLI and daemon, a second after the last (as somebody typing
// would), and must print exactly the stdout and stderr the console shows and
// exit with the step's code. `docker ps` is drawn with three of its seven
// columns (the step's `cols`) and without the clock, as Docker Who's own
// console draws it: the cells shown must be real Docker's cells for those
// columns, cut out of its full table by the header's positions, with only
// the " 2 seconds ago" taken off STATUS, set out again by Docker's own table
// rule (each column but the last as wide as its widest cell and three
// spaces, and never under ten). The id `docker run -d` prints is new every
// run: short.json has "@id", the real line must be a 64-character id, and
// this writes the ones it got to out/real.js, which page.html loads.
//
// Half a second after each step, the box the page draws must be the one real
// Docker has (straight after `docker run` returns, sh is still up for a few
// milliseconds; the first crate must have lived under a second in all):
// `docker ps -a` lists crate (or nothing, after rm), its status (Exited with
// its code, or Up) and its command, which `docker inspect` must say is the
// main process's (Path and Args).
//
// Then the claims made off the console: busybox's image's default command is
// ["sh"]; the first crate had no terminal and no stdin open (Tty and
// OpenStdin false) and printed nothing (docker logs is empty); sh run as a
// container's command is PID 1 (it prints $$ as 1); the second crate's PID 1
// is sleep 3600 (ps inside it); and crate's name can't be reused while the
// exited one still holds it (Docker's "Conflict"), which is why it's removed.
//
// Like games/who/tests/verify_docker.ts, the daemon is a pinned version in a
// container of its own (Docker-in-Docker, docker:29.10.1-dind), so nothing
// here touches anybody else's containers. The image is busybox:1.37.0, the
// game's, loaded into it and tagged as plain `busybox`, which the Short types.
//
//     bun content/shorts/docker/who-exits-immediately/verify.ts    (from the repo root; needs Docker)

import { spawn } from "bun";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const HERE = dirname(new URL(import.meta.url).pathname);
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const DIND = "docker:29.10.1-dind";
const BASE = "busybox:1.37.0";
const NAME = `short-who-exits-${process.pid}`;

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

const problems: string[] = [];
const same = (what: string, real: unknown, shown: unknown) => {
  const a = JSON.stringify(real), b = JSON.stringify(shown);
  if (a !== b) problems.push(`${what}:\n    real  ${a}\n    shown ${b}`);
};

/** Docker's table writer: every column but the last as wide as its widest cell and 3, never under 10. */
function table(rows: string[][]): string[] {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)));
  return rows.map((r) => r.map((c, i) => (i === r.length - 1 ? c : c.padEnd(Math.max(10, widths[i] + 3)))).join(""));
}
/** STATUS without the clock, as the game's console draws it. */
const noClock = (s: string) => /^Exited \(\d+\)/.exec(s)?.[0] ?? (s.startsWith("Up") ? "Up" : s);
/** Real `docker ps` output, cut to `cols` by the header's positions, without the clock. */
function trim(real: string[], cols: string[]): string[] {
  const head = real[0];
  const names = ["CONTAINER ID", "IMAGE", "COMMAND", "CREATED", "STATUS", "PORTS", "NAMES"];
  const at = names.map((n) => head.indexOf(n));
  if (at.some((x) => x < 0)) throw new Error(`not docker ps's header: ${head}`);
  const cell = (line: string, n: string) => {
    const i = names.indexOf(n);
    return line.slice(at[i], i + 1 < at.length ? at[i + 1] : undefined).trim();
  };
  return table([cols, ...real.slice(1).map((l) => cols.map((c) => (c === "STATUS" ? noClock(cell(l, c)) : cell(l, c))))]);
}

/** The box: crate as docker ps -a and docker inspect have it, or null. */
async function box(): Promise<{ name: string; status: string; cmd: string } | null> {
  const ps = await inside(`docker ps -a --format '{{.Names}}|{{.Status}}'`);
  if (ps.code !== 0) throw new Error(ps.err);
  const rows = lines(ps.out);
  if (!rows.length) return null;
  if (rows.length > 1) throw new Error(`more than one container: ${rows.join(", ")}`);
  const [name, status] = rows[0].split("|");
  const ins = await inside(`docker inspect ${name} --format '{{json .Path}}|{{json .Args}}'`);
  const [path, args] = lines(ins.out)[0].split("|").map((j) => JSON.parse(j));
  return { name, status: noClock(status), cmd: [path, ...args].join(" ") };
}

const real: { ids: Record<string, string> } = { ids: {} };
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

  // The image's own default command, before anything runs.
  same("busybox's default command", lines((await inside(`docker image inspect busybox --format '{{json .Config.Cmd}}'`)).out), ['["sh"]']);

  for (const step of short.steps) {
    await Bun.sleep(1000);
    const got = await inside(step.cmd.join("\n"));
    let out = lines(got.out);
    if (step.cols) {
      try { out = trim(out, step.cols); } catch (e) { problems.push(`${step.id}: ${e}`); }
    }
    const shownOut = step.out.map((l: string, i: number) => {
      if (l !== "@id") return l;
      if (!/^[0-9a-f]{64}$/.test(out[i] ?? "")) return `(an id, but real Docker printed ${JSON.stringify(out[i])})`;
      real.ids[step.id] = out[i];
      return out[i];
    });
    same(`${step.id}: stdout of ${step.cmd.join(" ")}`, out, shownOut);
    same(`${step.id}: stderr`, lines(got.err), step.err);
    same(`${step.id}: exit code`, got.code, step.code);
    await Bun.sleep(500);
    same(`${step.id}: the box, half a second later`, await box(), step.box);

    if (step.id === "run") {
      // Why it stopped: no terminal, no stdin, nothing said, exit 0.
      same("the first crate: Tty, OpenStdin, exit code", lines((await inside(`docker inspect crate --format '{{.Config.Tty}} {{.Config.OpenStdin}} {{.State.ExitCode}}'`)).out), ["false false 0"]);
      const times = lines((await inside(`docker inspect crate --format '{{.State.StartedAt}} {{.State.FinishedAt}}'`)).out)[0].split(" ");
      const lived = Date.parse(times[1]) - Date.parse(times[0]);
      if (!(lived >= 0 && lived < 1000)) problems.push(`the first crate lived ${lived} ms, not under a second: ${times}`);
      else console.log(`the first crate lived ${lived} ms`);
      same("the first crate's logs", await inside("docker logs crate"), { out: "", err: "", code: 0 });
      // The name is taken until it's removed.
      const again = await inside("docker run -d --name crate busybox sleep 3600");
      if (again.code !== 125 || !/Conflict\. The container name "\/crate" is already in use/.test(again.err)) problems.push(`reusing the name: ${JSON.stringify(again)}`);
    }
  }
  // sh as a container's command is PID 1.
  same("sh's PID in a container", lines((await inside(`docker run --rm busybox sh -c 'echo $$'`)).out), ["1"]);
  // The second crate's PID 1 is sleep 3600.
  const ps = lines((await inside("docker exec crate ps -o pid,args")).out);
  if (!ps.some((l) => /^\s*1\s+sleep 3600$/.test(l))) problems.push(`PID 1 in crate: ${JSON.stringify(ps)}`);
  // The lesson on /shorts/ is the console's commands.
  const shown = short.steps.map((s: any) => s.cmd.join(" ").replace(/ \\ +/g, " ")).join("\n");
  for (const block of short.lesson) for (const l of block.code) if (!l.startsWith("#") && !shown.includes(l)) problems.push(`lesson line not on the console: ${l}`);
} catch (e) {
  problems.push(String(e));
} finally {
  await sh(["docker", "rm", "-f", "-v", NAME]);
}

for (const s of short.steps) if (s.out.includes("@id") && !real.ids[s.id]) problems.push(`${s.id}: no real id to show`);
if (problems.length) {
  console.error("VERIFY who-exits-immediately: the Short shows something real Docker doesn't:\n  " + problems.join("\n  "));
  process.exit(1);
}
mkdirSync(join(HERE, "out"), { recursive: true });
writeFileSync(join(HERE, "out", "real.js"), `// Written by verify.ts: the ids real Docker gave in the run before this render.\nwindow.REAL = ${JSON.stringify(real)};\n`);
console.log(`VERIFY who-exits-immediately ok: ${short.steps.length} commands and the box after each, against ${DIND} with ${BASE}`);
