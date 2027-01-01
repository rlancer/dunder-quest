// Holds the game's Docker (dock/docker.gd) to the real one.
//
// tests/replay.gd writes tests/out/plan.json: every scene's solution, every
// line its cards can make from where the scene starts, every lesson card's
// demo, and a spread of Dockerfiles, each with what the game printed, its
// exit code, and the dock it left behind (containers and their state,
// ports, volumes and network; the volumes; the networks; what answers on
// each published port; the files a scene reads).
//
// This runs all of it for real and demands the same. The real Docker is a
// daemon of its own inside a container (Docker-in-Docker, a pinned
// version), so nothing here touches the containers, volumes or images of
// whoever runs it, and the words of an error don't depend on the Docker
// installed outside. The game's images (data/episodes.json, "images") are
// built for real from busybox, from the same lists of steps the game's
// Docker follows.
//
// What is compared, and how:
//  - stdout, stderr and the exit code of every command, with the things
//    Docker makes up afresh each time put back to the game's: 64-digit ids,
//    the names it picks for unnamed containers, the address in a wget error;
//  - `docker ps` through --format, since the game shows four of its seven
//    columns: the real cells, without the clock in STATUS and the address in
//    PORTS, laid out by Docker's own table rule (which is itself checked
//    against a real table);
//  - curl from outside, with the real curl on this machine;
//  - a flag the game refuses as "not taught yet" must be in that command's
//    real --help; one it calls unknown gets Docker's own error to compare;
//  - builds with --progress=plain: the steps, which of them were CACHED,
//    and the error a failed build ends on.
//
// It needs a Linux machine with Docker, where a container's address can be
// reached from outside it (CI, a cloud session): not Docker Desktop.
//
//     bun tests/verify_docker.ts            (after tests/replay.gd)

import { spawn } from "bun";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, chmodSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir, cpus } from "node:os";

const DIND = "docker:29.10.1-dind";
const BASE = "busybox:1.37.0";
const HERE = dirname(new URL(import.meta.url).pathname);
const plan = JSON.parse(readFileSync(join(HERE, "out", "plan.json"), "utf8"));
const WORKERS = Math.max(1, Math.min(4, cpus().length, Number(process.env.WHO_WORKERS ?? 4)));
const only = process.argv[2] ?? "";

type Said = { out: string[]; err: string[]; code: number; registry?: boolean };
type Ran = { out: string; err: string; code: number };

async function sh(cmd: string[], stdin?: Uint8Array | string): Promise<Ran> {
  const proc = spawn({ cmd, stdin: stdin === undefined ? "ignore" : "pipe", stdout: "pipe", stderr: "pipe" });
  if (stdin !== undefined) {
    proc.stdin!.write(stdin);
    proc.stdin!.end();
  }
  const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  return { out, err, code };
}

const lines = (text: string): string[] => {
  const all = text.replace(/\r/g, "").split("\n");
  if (all[all.length - 1] === "") all.pop();
  return all;
};

// --- The game's images, built for real ----------------------------------------------

/** A program's steps (the same ones dock/docker.gd follows) as a shell script. */
function script(ops: any[]): string {
  const endless = ops.some((op) => op[0] === "serve" || op[0] === "stay");
  const quoted = (text: string): string => {
    if (/["`\\]/.test(text)) throw new Error(`can't put ${text} in a script`);
    return `"${text}"`;
  };
  const body = ops.map((op) => {
    switch (op[0]) {
      case "echo": return `echo ${quoted(op[1])}`;
      case "write": return `echo ${quoted(op[2])} > ${op[1]}`;
      case "append": return `echo ${quoted(op[2])} >> ${op[1]}`;
      case "cat": return `cat ${op[1]}`;
      case "serve": return `httpd -f -p ${op[1]} -h ${op[2]} &\nwait`;
      case "stay": return `tail -f /dev/null &\nwait`;
    }
    throw new Error(`no such step: ${op[0]}`);
  });
  return ["#!/bin/sh", ...(endless ? ["trap 'exit 0' TERM"] : []), ...body, ""].join("\n");
}

/** The build context of one of the game's images: a Dockerfile on busybox. */
function imageContext(name: string, image: any): string {
  const dir = mkdtempSync(join(tmpdir(), `who-${name}-`));
  const dirs = new Set<string>();
  for (const [path, content] of Object.entries(image.files ?? {})) {
    mkdirSync(join(dir, "root", dirname(path)), { recursive: true });
    writeFileSync(join(dir, "root", path), (content as string[]).join("\n") + "\n");
  }
  mkdirSync(join(dir, "root", "usr", "local", "bin"), { recursive: true });
  for (const [prog, ops] of Object.entries(image.programs ?? {})) {
    const path = join(dir, "root", "usr", "local", "bin", prog);
    writeFileSync(path, script(ops as any[]));
    chmodSync(path, 0o755);
    for (const op of ops as any[]) {
      if (op[0] === "write" || op[0] === "append") dirs.add(dirname(op[1]));
      if (op[0] === "serve") dirs.add(op[2]);
    }
  }
  const file = [`FROM ${BASE}`];
  for (const [key, value] of Object.entries(image.env ?? {})) file.push(`ENV ${key}="${value}"`);
  file.push("COPY root/ /");
  const made = [...dirs].filter((d) => d !== "/");
  if (made.length) file.push(`RUN mkdir -p ${made.join(" ")}`);
  file.push(`CMD ${JSON.stringify(image.cmd)}`);
  writeFileSync(join(dir, "Dockerfile"), file.join("\n") + "\n");
  return dir;
}

// --- One real daemon -------------------------------------------------------------------

class Daemon {
  ip = "";
  constructor(public name: string) {}

  async up(base: Uint8Array, contexts: Record<string, string>): Promise<void> {
    await sh(["docker", "rm", "-f", this.name]);
    // IPv4 only, so a busy port has one answer. Where the machine has IPv6
    // (GitHub's runners do), Docker publishes a port twice, on 0.0.0.0 and on
    // [::], and when it's taken the error names whichever of the two binds
    // failed first: "Bind for 0.0.0.0:8080" on most runs, "Bind for :::8080"
    // on some, which failed CI. Where there's no IPv6 at all (a cloud
    // session) it only ever binds 0.0.0.0, and says so 600 times out of 600.
    // The game prints that one, so IPv6 is switched off inside the daemon's
    // own container before it starts (the container is privileged, so it can
    // set its own network namespace's sysctls; where there's no IPv6 there's
    // nothing to switch off), and ipv4Only() below proves it took.
    const made = await sh(["docker", "run", "-d", "--privileged", "--name", this.name, DIND, "sh", "-c",
      "if [ -d /proc/sys/net/ipv6 ]; then sysctl -w net.ipv6.conf.all.disable_ipv6=1 net.ipv6.conf.default.disable_ipv6=1 >&2 || exit 1; fi; " +
      'exec dockerd-entrypoint.sh dockerd --host=unix:///var/run/docker.sock --host=tcp://0.0.0.0:2375 --tls=false']);
    if (made.code !== 0) throw new Error(`can't start ${DIND}: ${made.err}`);
    for (let i = 0; i < 120; i++) {
      this.ip = (await sh(["docker", "inspect", "-f", "{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}", this.name])).out.trim();
      try {
        if (this.ip && (await fetch(`http://${this.ip}:2375/_ping`, { signal: AbortSignal.timeout(1000) })).ok) break;
      } catch {}
      await Bun.sleep(250);
      if (i === 119) throw new Error("the daemon inside the container never came up (is this Docker Desktop? see the top of this file)");
    }
    const loaded = await sh(["docker", "exec", "-i", this.name, "docker", "load"], base);
    if (loaded.code !== 0) throw new Error(`can't load ${BASE}: ${loaded.err}`);
    await this.ipv4Only();
    for (const [name, dir] of Object.entries(contexts)) {
      const built = await this.build(name, dir);
      if (built.code !== 0) throw new Error(`can't build the image ${name}: ${built.err}`);
    }
    await this.api("POST", "/build/prune?all=true");
  }

  /** Publishes a port and fails unless Docker bound it on 0.0.0.0 alone:
   * with a [::] bind as well, a busy port's error could name either. */
  async ipv4Only(): Promise<void> {
    const ran = await this.docker(["run", "-d", "--name", "ipv4-only", "-p", "8080:80", BASE, "sleep", "60"]);
    const port = await this.docker(["port", "ipv4-only"]);
    await this.docker(["rm", "-f", "ipv4-only"]);
    if (ran.code !== 0 || port.out.trim() !== "80/tcp -> 0.0.0.0:8080") {
      throw new Error(`the daemon must publish ports on IPv4 only, so a busy port's error is always "Bind for 0.0.0.0:...", as the game's; it published ${JSON.stringify(port.out.trim() || ran.err.trim())}`);
    }
  }

  async down(): Promise<void> {
    await sh(["docker", "rm", "-f", "-v", this.name]);
  }

  /** The dind's own docker CLI. */
  docker(argv: string[], stdin?: Uint8Array | string): Promise<Ran> {
    return sh(["docker", "exec", ...(stdin === undefined ? [] : ["-i"]), this.name, "docker", ...argv], stdin);
  }

  async build(tag: string, dir: string): Promise<Ran> {
    const tar = spawn({ cmd: ["tar", "-c", "-C", dir, "."], stdout: "pipe" });
    const bytes = new Uint8Array(await new Response(tar.stdout).arrayBuffer());
    return this.docker(["build", "--progress=plain", "-t", tag, "-"], bytes);
  }

  async api(method: string, path: string): Promise<any> {
    const res = await fetch(`http://${this.ip}:2375${path}`, { method });
    const text = await res.text();
    try { return JSON.parse(text); } catch { return text; }
  }

  /** Back to an empty dock: no containers, volumes or networks of ours, and
   * only the hold's images. */
  async reset(keep: string[], cache = false): Promise<void> {
    for (const c of await this.api("GET", "/containers/json?all=true")) await this.api("DELETE", `/containers/${c.Id}?force=true`);
    for (const v of (await this.api("GET", "/volumes")).Volumes ?? []) await this.api("DELETE", `/volumes/${v.Name}`);
    for (const n of await this.api("GET", "/networks")) if (!["bridge", "host", "none"].includes(n.Name)) await this.api("DELETE", `/networks/${n.Id}`);
    for (const image of await this.api("GET", "/images/json")) {
      for (const tag of image.RepoTags ?? []) {
        const name = tag.replace(/:latest$/, "");
        if (tag !== BASE && !keep.includes(name) && plan.images[name] === undefined) await this.api("DELETE", `/images/${encodeURIComponent(tag)}?force=true`);
      }
    }
    if (cache) await this.api("POST", "/build/prune?all=true");
  }

  /** What can be seen from outside, in the plan's own shape. */
  async seen(ports: number[], files: string[], hold: string[]): Promise<any> {
    const listed: any[] = (await this.api("GET", "/containers/json?all=true")).reverse();
    const containers = listed.map((c) => ({
      real: c.Names[0].replace(/^\//, ""),
      image: c.Image.replace(/:latest$/, ""),
      status: status(c.Status),
      ports: c.State === "running" ? portsOf(c.Ports) : "",
      mounts: (c.Mounts ?? []).filter((m: any) => m.Type === "volume").map((m: any) => `${m.Name}:${m.Destination}`),
      network: Object.keys(c.NetworkSettings?.Networks ?? {})[0] ?? "bridge",
      state: c.State,
    }));
    const volumes = ((await this.api("GET", "/volumes")).Volumes ?? []).map((v: any) => v.Name).sort();
    const networks = (await this.api("GET", "/networks")).map((n: any) => n.Name).filter((n: string) => !["bridge", "host", "none"].includes(n)).sort();
    const images = [...new Set((await this.api("GET", "/images/json")).flatMap((i: any) => i.RepoTags ?? []).filter((t: string) => t !== BASE).map((t: string) => t.replace(/:latest$/, "")))]
      .filter((name) => hold.includes(name as string) || plan.images[name as string] === undefined).sort();
    const http: Record<string, string[] | null> = {};
    for (const port of ports) {
      try {
        const res = await fetch(`http://${this.ip}:${port}/`, { signal: AbortSignal.timeout(2000) });
        http[String(port)] = lines(await res.text());
      } catch {
        http[String(port)] = null;
      }
    }
    const read: Record<string, string[] | null> = {};
    for (const key of files) {
      const name = key.split(":")[0];
      const box = containers.find((c) => c.real === name);
      if (!box || box.state !== "running") {
        read[key] = null;
        continue;
      }
      const got = await this.docker(["exec", name, "cat", key.slice(name.length + 1)]);
      read[key] = got.code === 0 ? lines(got.out) : null;
    }
    return { containers, volumes, networks, images, http, files: read };
  }
}

/** STATUS without the clock: "Up 2 seconds" is "Up". */
function status(text: string): string {
  if (text.startsWith("Up")) return "Up";
  const exited = /^Exited \((\d+)\)/.exec(text);
  return exited ? `Exited (${exited[1]})` : text;
}

/** PORTS without the address: "0.0.0.0:8080->80/tcp" is "8080->80/tcp". */
function portsOf(ports: any[]): string {
  const seen = new Set<string>();
  for (const p of ports ?? []) if (p.PublicPort) seen.add(`${p.PublicPort}->${p.PrivatePort}/${p.Type}`);
  return [...seen].join(", ");
}

const trimPorts = (text: string): string => [...new Set(text.split(", ").filter((p) => p !== "").filter((p) => p.includes("->")).map((p) => p.replace(/^.*:(\d+->)/, "$1")))].join(", ");

/** Docker's table writer: each column but the last is as wide as its widest
 * cell and three spaces, and never under ten. */
function table(rows: string[][]): string[] {
  const widths: number[] = [];
  for (const row of rows) row.forEach((cell, i) => (widths[i] = Math.max(widths[i] ?? 0, cell.length)));
  return rows.map((row) => row.map((cell, i) => (i === row.length - 1 ? cell : cell.padEnd(Math.max(10, widths[i] + 3)))).join(""));
}

// --- Comparing -----------------------------------------------------------------------------

const problems: string[] = [];
let checked = 0;
/** How many times a session was set up again for new ids (idClash). */
let rerolled = 0;
const laterFlags = new Map<string, Set<string>>();

/** The names Docker picked for unnamed containers, matched to the game's in
 * the order they were made. */
function autoNames(real: any, game: any): Map<string, string> {
  const names = new Map<string, string>();
  const autos = (game.containers as any[]).filter((c) => c.auto);
  const explicit = new Set((game.containers as any[]).filter((c) => !c.auto).map((c) => c.name));
  const unnamed = (real.containers as any[]).filter((c) => !explicit.has(c.real));
  unnamed.forEach((c, i) => { if (autos[i]) names.set(c.real, autos[i].name); });
  return names;
}

function sameDock(real: any, game: any): string {
  const names = autoNames(real, game);
  const mine = JSON.stringify({
    containers: (real.containers as any[]).map((c) => ({ name: names.get(c.real) ?? c.real, image: c.image, status: c.status, ports: c.ports, mounts: c.mounts, network: c.network })),
    volumes: real.volumes, networks: real.networks, images: real.images, http: real.http, files: real.files,
  });
  const theirs = JSON.stringify({
    containers: (game.containers as any[]).map((c) => ({ name: c.name, image: c.image, status: c.status, ports: c.ports, mounts: c.mounts, network: c.network })),
    volumes: game.volumes, networks: game.networks, images: game.images, http: game.http, files: game.files,
  });
  return mine === theirs ? "" : `the dock differs:\n      real ${mine}\n      game ${theirs}`;
}

/** What real Docker printed, with what it makes up afresh put to the game's. */
function settle(text: string[], names: Map<string, string>): string[] {
  return text.map((line) => {
    let out = line.replace(/\b[0-9a-f]{64}\b/g, "<id>").replace(/\((\d+\.\d+\.\d+\.\d+)\)/g, (all, ip) => (ip === "127.0.0.1" ? all : "(<ip>)"));
    out = out.replace(/after \d+ ms: Could(n't| not) connect to server/, "after 0 ms: Couldn't connect to server");
    out = out.replace(/checksum of ref \S+: /, "checksum of ref <ref>: ");
    // For a Dockerfile that doesn't start with FROM, BuildKit wraps the same
    // error either way from one run to the next (it failed CI on main and on
    // PRs alike); the game prints the "failed to solve" one.
    out = out.replace(/failed to run Build function: (no build stage in current context)/, "failed to solve: $1");
    for (const [real, game] of names) out = out.replace(new RegExp(`\\b${real}\\b`, "g"), game);
    return out;
  });
}

const gameText = (text: string[]): string[] => text.map((line) => line.replace(/\b[0-9a-f]{64}\b/g, "<id>").replace(/\(172\.18\.0\.2\)/g, "(<ip>)").replace(/checksum of ref \S+: /, "checksum of ref <ref>: "));

/** Runs one of the game's commands for real, as the game means it. */
async function really(d: Daemon, argv: string[]): Promise<Ran> {
  if (argv[0] === "curl") {
    const address = argv[1].replace(/^http:\/\//, "").replace(/\/$/, "");
    const port = address.includes(":") ? address.split(":")[1] : "80";
    return sh(["curl", "-sS", "--max-time", "5", "--resolve", `localhost:${port}:${d.ip}`, `http://${address}/`]);
  }
  if (argv[1] === "ps") {
    // The game's four columns, through --format; the real table is checked
    // against the same layout rule in tableRule().
    const got = await d.docker([...argv.slice(1), "--format", "{{.Image}}|{{.Status}}|{{.Ports}}|{{.Names}}"]);
    if (got.code !== 0) return got;
    const rows = [["IMAGE", "STATUS", "PORTS", "NAMES"], ...lines(got.out).map((row) => {
      const cells = row.split("|");
      return [cells[0], status(cells[1]), trimPorts(cells[2]), cells[3]];
    })];
    return { out: table(rows).join("\n") + "\n", err: got.err, code: 0 };
  }
  if (argv[1] === "images") {
    const got = await d.docker([...argv.slice(1), "--format", "{{.Repository}}:{{.Tag}}"]);
    if (got.code !== 0) return got;
    return { out: ["IMAGE", ...lines(got.out).filter((tag) => tag !== BASE).sort()].join("\n") + "\n", err: got.err, code: 0 };
  }
  return d.docker(argv.slice(1));
}

/** One command: run it, wait for the dock to settle, compare. */
async function step(d: Daemon, where: string, s: any, session: any): Promise<void> {
  checked++;
  const said: Said = s.said;
  const got = await really(d, s.argv);
  let seen: any = null;
  let differs = "";
  // A box that has just been started may not have finished, or not be
  // listening yet: give the dock a moment to become what the game says.
  for (let i = 0; i < 30; i++) {
    seen = await d.seen(session.ports, session.files, session.hold);
    differs = sameDock(seen, s.dock);
    if (differs === "") break;
    await Bun.sleep(100);
  }
  const names = autoNames(seen, s.dock);
  const out = settle(lines(got.out), names);
  const err = settle(lines(got.err), names);
  const what = `${where}: ${s.argv.join(" ")}`;
  if (said.registry) {
    // No registry out here: only Docker's first line, and that it failed.
    if (err[0] !== said.err[0] || got.code !== said.code) problems.push(`${what}\n      real ${JSON.stringify(err.slice(0, 1))} (${got.code})\n      game ${JSON.stringify(said.err.slice(0, 1))} (${said.code})`);
  } else {
    if (JSON.stringify(out) !== JSON.stringify(gameText(said.out))) problems.push(`${what}: stdout\n      real ${JSON.stringify(out)}\n      game ${JSON.stringify(gameText(said.out))}`);
    if (JSON.stringify(err) !== JSON.stringify(gameText(said.err))) problems.push(`${what}: stderr\n      real ${JSON.stringify(err)}\n      game ${JSON.stringify(gameText(said.err))}`);
    if (got.code !== said.code) problems.push(`${what}: exit code ${got.code}, the game says ${said.code}`);
  }
  if (differs !== "") problems.push(`${what}: ${differs}`);
}

async function setup(d: Daemon, session: any, cache = false): Promise<void> {
  await d.reset(session.hold, cache);
  for (const text of session.setup ?? []) {
    const got = await really(d, text.split(" "));
    if (got.code !== 0 && !/cat: can't open/.test(got.err)) problems.push(`${session.name}: its setup "${text}" failed: ${got.err.trim()}`);
  }
}

/** Docker takes the start of a container's or a network's id for its name,
 * so a word in a line that happens to be hexadecimal (the "a" in "Kit is a
 * friend.") names a real box whenever a made-up id begins with it: one time
 * in sixteen, which failed CI on a pull request that hadn't touched the game.
 * The game's dock has no ids of the daemon's to run into, so this says when
 * the real one does, and the session is set up again for new ones. */
async function idClash(d: Daemon, argv: string[]): Promise<boolean> {
  const words = argv.filter((word) => /^[0-9a-f]+$/.test(word));
  if (words.length === 0) return false;
  const boxes: any[] = await d.api("GET", "/containers/json?all=true");
  const nets: any[] = (await d.api("GET", "/networks")).filter((n: any) => !["bridge", "host", "none"].includes(n.Name));
  const names = new Set([...boxes.flatMap((c) => (c.Names ?? []).map((name: string) => name.replace(/^\//, ""))), ...nets.map((n) => n.Name)]);
  const ids: string[] = [...boxes.map((c) => c.Id), ...nets.map((n) => n.Id)];
  return words.some((word) => !names.has(word) && ids.some((id) => id.startsWith(word)));
}

async function runSession(d: Daemon, session: any): Promise<void> {
  await setup(d, session);
  for (const s of session.steps ?? []) await step(d, session.name, s, session);
  let dirty = false;
  for (const p of session.probes ?? []) {
    if (p.refused !== undefined) {
      if (p.refused === "later") {
        const verb = p.argv[0] === "docker" ? (["volume", "network"].includes(p.argv[1]) ? `${p.argv[1]} ${p.argv[2]}` : p.argv[1]) : "";
        if (!laterFlags.has(verb)) laterFlags.set(verb, new Set());
        laterFlags.get(verb)!.add(p.token);
      }
      continue;
    }
    if (dirty) await setup(d, session);
    // Probes only: they are where a scene's loose words end up as arguments,
    // and a session of them has no steps, so its setup is all there is to redo.
    for (let i = 0; i < 20 && await idClash(d, p.argv); i++) {
      rerolled++;
      await setup(d, session);
    }
    await step(d, session.name, p, session);
    dirty = p.changed;
  }
}

/** A Dockerfile: built for real (twice, if the scene changes a file), then
 * whatever the scene runs from it. */
async function runBuild(d: Daemon, entry: any): Promise<void> {
  await setup(d, entry, true);
  for (const s of entry.script) {
    checked++;
    const what = `${entry.name}: ${s.line}`;
    if (s.build === undefined) {
      const got = await really(d, s.line.split(" "));
      const out = settle(lines(got.out), new Map());
      const err = settle(lines(got.err), new Map());
      if (JSON.stringify(out) !== JSON.stringify(s.said.out) || JSON.stringify(err) !== JSON.stringify(s.said.err) || got.code !== s.said.code) {
        problems.push(`${what}\n      real ${JSON.stringify({ out, err, code: got.code })}\n      game ${JSON.stringify(s.said)}`);
      }
      continue;
    }
    const dir = mkdtempSync(join(tmpdir(), "who-build-"));
    writeFileSync(join(dir, "Dockerfile"), s.build.file.join("\n") + "\n");
    for (const [name, content] of Object.entries(s.build.context)) writeFileSync(join(dir, name), (content as string[]).join("\n") + "\n");
    const got = await d.build(s.build.tag, dir);
    rmSync(dir, { recursive: true, force: true });
    const plain = lines(got.err);
    // "#6 [3/4] RUN forge" names a step; "#6 CACHED" says it wasn't run again.
    const steps: { text: string; cached: boolean }[] = [];
    const byNumber = new Map<string, number>();
    for (const line of plain) {
      const named = /^#(\d+) (\[\d+\/\d+\] .*)$/.exec(line);
      if (named && !byNumber.has(named[1])) {
        byNumber.set(named[1], steps.length);
        steps.push({ text: named[2].replace(/@sha256:[0-9a-f]+$/, ""), cached: false });
      }
      const cached = /^#(\d+) CACHED$/.exec(line);
      if (cached && byNumber.has(cached[1])) steps[byNumber.get(cached[1])!].cached = true;
    }
    const mine = JSON.stringify(steps.map((x) => [x.text, x.cached]));
    const theirs = JSON.stringify((s.steps as any[]).map((x) => [x.text, x.cached]));
    const failed = got.code !== 0;
    if (failed !== (s.said.code !== 0)) {
      problems.push(`${what}: the real build ${failed ? "failed" : "worked"}, the game's ${s.said.code !== 0 ? "failed" : "worked"}\n      ${plain.slice(-3).join("\n      ")}`);
      continue;
    }
    if (failed) {
      const last = settle(plain.slice(-1), new Map())[0];
      const game = gameText(s.said.err.slice(-1))[0];
      if (last !== game) problems.push(`${what}: the build's error\n      real ${last}\n      game ${game}`);
      // A failed build names the steps it got to, but not always all of them.
      continue;
    }
    if (mine !== theirs) problems.push(`${what}: the build's steps\n      real ${mine}\n      game ${theirs}`);
  }
}

/** The game lays `docker ps` out by a rule: check the rule on a real table. */
async function tableRule(d: Daemon): Promise<void> {
  await d.reset(Object.keys(plan.images));
  await d.docker(["run", "-d", "--name", "lamp", "-p", "8080:80", "beacon"]);
  await d.docker(["run", "--name", "card", "postcard"]);
  const format = "{{.Image}}\t{{.Status}}\t{{.Ports}}\t{{.Names}}";
  const read = async () => (await d.docker(["ps", "-a", "--format", format.replace(/\t/g, "|")])).out;
  // The ages ("Up 1 second") move on between one `docker ps` and the next, so the
  // cells are read on both sides of the table: if they're the same, so are its.
  let real: string[] = [], before = "", after = "";
  for (let i = 0; i < 10 && (i === 0 || before !== after); i++) {
    before = await read();
    real = lines((await d.docker(["ps", "-a", "--format", `table ${format}`])).out);
    after = await read();
  }
  if (before !== after) problems.push("docker ps -a never said the same thing twice running, so its table couldn't be checked");
  const mine = table([["IMAGE", "STATUS", "PORTS", "NAMES"], ...lines(after).map((row) => row.split("|"))]);
  if (JSON.stringify(real.map((l) => l.trimEnd())) !== JSON.stringify(mine.map((l) => l.trimEnd()))) problems.push(`Docker's table isn't laid out by the game's rule:\n      real ${JSON.stringify(real)}\n      rule ${JSON.stringify(mine)}`);
  const volumes = lines((await d.docker(["volume", "ls"])).out);
  if (volumes[0] !== table([["DRIVER", "VOLUME NAME"]])[0]) problems.push(`docker volume ls's heading is ${JSON.stringify(volumes[0])}`);
}

/** Every flag the game refuses as "real, but not taught" must be real. */
async function laterRule(d: Daemon): Promise<void> {
  for (const [verb, flags] of laterFlags) {
    if (verb === "") continue;
    const help = (await d.docker([...verb.split(" "), "--help"])).out;
    for (const flag of flags) {
      checked++;
      if (!new RegExp(`(^|\\s)${flag.replace(/-/g, "\\-")}[,\\s]`, "m").test(help)) problems.push(`the game says docker ${verb} has a flag ${flag} it doesn't teach, but real Docker has no such flag`);
    }
  }
}

// --- Go ---------------------------------------------------------------------------------------

const started = Date.now();
const pulled = await sh(["docker", "image", "inspect", BASE]);
if (pulled.code !== 0) {
  const pull = await sh(["docker", "pull", "-q", BASE]);
  if (pull.code !== 0) {
    console.error(`VERIFY can't pull ${BASE}: ${pull.err}`);
    process.exit(1);
  }
}
const saved = spawn({ cmd: ["docker", "save", BASE], stdout: "pipe" });
const base = new Uint8Array(await new Response(saved.stdout).arrayBuffer());
const contexts: Record<string, string> = {};
for (const [name, image] of Object.entries(plan.images)) contexts[name] = imageContext(name, image);

const sessions: any[] = (plan.sessions as any[]).filter((s) => s.name.includes(only));
const builds: any[] = (plan.builds as any[]).filter((s) => s.name.includes(only));
type Job = { kind: "session" | "build"; job: any };
const queue: Job[] = [...sessions.map((job) => ({ kind: "session" as const, job })), ...builds.map((job) => ({ kind: "build" as const, job }))];
const daemons = Array.from({ length: Math.min(WORKERS, Math.max(1, queue.length)) }, (_, i) => new Daemon(`dq-who-verify-${i}`));
try {
  await Promise.all(daemons.map((d) => d.up(base, contexts)));
  await tableRule(daemons[0]);
  await Promise.all(daemons.map(async (d) => {
    while (queue.length > 0) {
      const next = queue.shift()!;
      try {
        if (next.kind === "session") await runSession(d, next.job);
        else await runBuild(d, next.job);
      } catch (error) {
        problems.push(`${next.job.name}: ${error}`);
      }
    }
  }));
  await laterRule(daemons[0]);
} finally {
  await Promise.all(daemons.map((d) => d.down()));
  for (const dir of Object.values(contexts)) rmSync(dir, { recursive: true, force: true });
}

for (const problem of problems.slice(0, 40)) console.log(`PROBLEM ${problem}`);
if (problems.length > 40) console.log(`... and ${problems.length - 40} more`);
const version = DIND.replace(/^docker:|-dind$/g, "");
console.log(`VERIFY docker=${version} sessions=${sessions.length} builds=${builds.length} commands=${checked} rerolled=${rerolled} seconds=${Math.round((Date.now() - started) / 1000)} result=${problems.length === 0 ? "ok" : "FAILED"}`);
process.exit(problems.length === 0 ? 0 : 1);
