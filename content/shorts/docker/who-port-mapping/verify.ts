// Holds the Short "Docker port mapping not working? -p 8080 vs -p 8080:80" to
// the real Docker.
//
// Every command the console shows (short.json's `steps`) is run, in order, as
// the text on screen (backslash-newlines and the newline inside the quotes
// and all), by a real shell and a real Docker CLI and daemon, and must print
// exactly the stdout and stderr the console shows and exit with the step's
// code. The console is the Docker host's own shell, so `wget localhost:8080`
// there is the host asking its own port 8080, as it would be on your machine.
//
// Three things can't be known before they're printed: the ids `docker run -d`
// prints, and the random host port `-p 8080` publishes to. Those are "@id" and
// "@port" in short.json; the real id must be a 64-character id and the real
// port a number, and this writes them to out/real.js, which page.html loads,
// so the console shows the very ids and port the run before the render got.
// The lesson and the YouTube description name that port (32768, the first one
// Docker hands out on a fresh daemon), so it must be that one.
//
// After each step, the dock the page draws (each box, its status, the port
// the server inside really listens on, from netstat in the box, and the ports
// published, from `docker port`) must be the dock real Docker has. Then the
// claims made off the console: the trap isn't tea being down (inside the box,
// port 80 serves, at the moment localhost:8080 was refused); the random port
// leads to the box's 8080, where nothing answers; and EXPOSE publishes nothing
// (an image with EXPOSE 80, run without -p: `docker port` prints nothing and
// the host's port 80 is refused).
//
// Like games/who/tests/verify_docker.ts, the daemon is a pinned version in a
// container of its own (Docker-in-Docker, docker:29.10.1-dind), so nothing
// here touches anybody else's containers or ports, and the words don't depend
// on the Docker installed outside. The image is busybox:1.37.0, the game's,
// loaded into it and tagged as plain `busybox`, which is what the Short types.
//
//     bun content/shorts/docker/who-port-mapping/verify.ts    (from the repo root; needs Docker)

import { spawn } from "bun";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const HERE = dirname(new URL(import.meta.url).pathname);
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const DIND = "docker:29.10.1-dind";
const BASE = "busybox:1.37.0";
const NAME = `short-who-port-${process.pid}`;
const SAID_PORT = "32768";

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
/** A shell command on the Docker host: the daemon's container, its own sh and docker CLI. */
const inside = (script: string): Promise<Ran> => sh(["docker", "exec", NAME, "sh", "-c", script]);
const q = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;

const problems: string[] = [];
const same = (what: string, real: unknown, shown: unknown) => {
  const a = JSON.stringify(real), b = JSON.stringify(shown);
  if (a !== b) problems.push(`${what}:\n    real  ${a}\n    shown ${b}`);
};

const real: Record<string, string> = {};
/** A shown line with "@port" filled in from the real run. */
const fill = (l: string) => l.replace("@port", real.port ?? "@port");

/** The dock as real Docker has it, in short.json's shape. */
async function dock(): Promise<any> {
  const ps = await inside(`docker ps -a --format '{{.Names}}|{{.Status}}'`);
  if (ps.code !== 0) throw new Error(ps.err);
  const boxes: any[] = [];
  for (const row of lines(ps.out).reverse()) {
    const [name, status] = row.split("|");
    const st = /^Exited \(\d+\)/.exec(status)?.[0] ?? (status.startsWith("Up") ? "Up" : status);
    const ns = await inside(`docker exec ${q(name)} netstat -ltn`);
    const listen = lines(ns.out).filter((l) => /LISTEN/.test(l)).map((l) => l.trim().split(/\s+/)[3].split(":").pop()!).sort();
    const dp = await inside(`docker port ${q(name)}`);
    const ports = lines(dp.out).map((l) => { const m = /^(\S+) -> \S+:(\d+)$/.exec(l); return m ? [m[1], m[2]] : [l, "?"]; });
    boxes.push({ name, status: st, listen, ports });
  }
  return { boxes };
}

/** Wait until the box's httpd answers from inside it (it starts a moment after run -d returns). */
async function serving(box: string): Promise<void> {
  for (let i = 0; ; i++) {
    if ((await inside(`docker exec ${q(box)} wget -qO- localhost:80`)).code === 0) return;
    if (i > 40) throw new Error(`${box} never started serving`);
    await Bun.sleep(250);
  }
}

await sh(["docker", "rm", "-f", "-v", NAME]);
try {
  for (const image of [DIND, BASE]) {
    if ((await sh(["docker", "image", "inspect", image])).code !== 0) {
      const pull = await sh(["docker", "pull", "-q", image]);
      if (pull.code !== 0) throw new Error(`can't pull ${image}: ${pull.err}`);
    }
  }
  // IPv4 only, as in games/who/tests/verify_docker.ts: where the machine has
  // IPv6 (GitHub's runners do), Docker publishes each port on [::] as well, so
  // `docker port` has a second line and localhost is tried as ::1. The Short
  // shows a host without it, so it's switched off in the daemon's container.
  const made = await sh(["docker", "run", "-d", "--privileged", "--name", NAME, DIND, "sh", "-c",
    "if [ -d /proc/sys/net/ipv6 ]; then sysctl -w net.ipv6.conf.all.disable_ipv6=1 net.ipv6.conf.default.disable_ipv6=1 net.ipv6.conf.lo.disable_ipv6=1 >&2 || exit 1; fi; exec dockerd-entrypoint.sh dockerd"]);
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

  for (const step of short.steps) {
    const text = step.cmd.join("\n");
    const got = await inside(text);
    const out = lines(got.out);
    const shownOut = step.out.map((l: string, i: number) => {
      if (l === "@id") {
        if (!/^[0-9a-f]{64}$/.test(out[i] ?? "")) return `(an id, but real Docker printed ${JSON.stringify(out[i])})`;
        real[step.id] = out[i];
        return out[i];
      }
      if (l.includes("@port")) {
        const pat = new RegExp("^" + l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace("@port", "(\\d+)") + "$");
        const m = pat.exec(out[i] ?? "");
        if (!m) return `(${l}, but real Docker printed ${JSON.stringify(out[i])})`;
        if (real.port && real.port !== m[1]) return `(port ${real.port} again, but real Docker printed ${m[1]})`;
        real.port = m[1];
      }
      return fill(l);
    });
    same(`${step.id}: stdout of ${step.cmd.join(" ")}`, out, shownOut);
    same(`${step.id}: stderr`, lines(got.err), step.err);
    same(`${step.id}: exit code`, got.code, step.code);
    if (step.cmd[0].startsWith("docker run")) await serving("tea");
    // The random port is printed by `docker port`, but the dock shows it from the first step: take it from the daemon.
    if (!real.port) {
      const m = /^\S+:(\d+)$/.exec(lines((await inside("docker port tea 8080")).out)[0] ?? "");
      if (m) real.port = m[1];
    }
    same(`${step.id}: the dock`, await dock(), {
      boxes: step.dock.boxes.map((b: any) => ({ name: b.name, status: b.status, listen: [...b.listen].sort(), ports: b.ports.map(([c, h]: string[]) => [c, fill(h)]) })),
    });
    // How the page draws a request must be what the command says.
    if (step.get) same(`${step.id}: the host port it asks for`, /localhost:(\d+)/.exec(text)?.[1], step.get);
    // The trap isn't tea being down: inside the box, port 80 serves while localhost:8080 is refused.
    if (step.id === "refused") same("tea serves on 80 from inside, as localhost:8080 is refused", (await inside("docker exec tea wget -qO- localhost:80")).out, short.note + "\n");
    // The random port leads to the box's 8080, and nothing answers there.
    if (step.id === "port") {
      const r = await inside(`wget -qO- localhost:${real.port}`);
      if (r.code === 0) problems.push(`the random port ${real.port} answered: ${r.out}`);
      if ((await inside("docker exec tea wget -qO- localhost:8080")).code === 0) problems.push("something answers on the box's own 8080");
    }
    // What the command publishes is what the page says it does.
    const p = /-p (\S+)/.exec(text)?.[1];
    if (p) {
      const [hostPart, boxPart] = p.includes(":") ? p.split(":") : ["@port", p];
      same(`${step.id}: what -p ${p} publishes`, step.dock.boxes[0].ports, [[`${boxPart}/tcp`, hostPart]]);
    }
  }
  same("the port the lesson and description name", real.port, SAID_PORT);
  same("the note the Short serves", short.steps[short.steps.length - 1].out, [short.note]);
  // The lesson on /shorts/ is the console's commands and what they printed.
  const shown = short.steps.map((s: any) => s.cmd.join("\n")).join("\n");
  const printed = short.steps.flatMap((s: any) => [...s.out, ...s.err].map(fill));
  for (const block of short.lesson) for (const l of block.code) {
    if (l.startsWith("# ")) { if (!printed.includes(l.slice(2))) problems.push(`lesson output not on the console: ${l}`); }
    else if (!shown.includes(l)) problems.push(`lesson line not on the console: ${l}`);
  }
  const desc: string = short.youtube.description;
  for (const claim of [`8080/tcp → 0.0.0.0:${real.port}`, "80/tcp → 0.0.0.0:8080"]) if (!desc.includes(claim)) problems.push(`description doesn't say ${claim}`);
  if (!printed.includes(`8080/tcp -> 0.0.0.0:${real.port}`) || !printed.includes("80/tcp -> 0.0.0.0:8080")) problems.push("docker port didn't print what the description says");

  // EXPOSE publishes nothing: an image that EXPOSEs 80, run without -p.
  const commit = await inside("docker commit --change 'EXPOSE 80/tcp' tea exposed");
  if (commit.code !== 0) throw new Error(`can't make an image with EXPOSE: ${commit.err}`);
  same("the image EXPOSEs 80", (await inside("docker image inspect -f '{{json .Config.ExposedPorts}}' exposed")).out.trim(), '{"80/tcp":{}}');
  await inside("docker run -d --name exposed exposed sh -c 'echo two sugars > index.html;\n  httpd -f -p 80'");
  await serving("exposed");
  const ep = await inside("docker port exposed");
  same("docker port of a box whose image EXPOSEs 80, run without -p", [lines(ep.out), lines(ep.err), ep.code], [[], [], 0]);
  if ((await inside("wget -qO- localhost:80")).code === 0) problems.push("the host's port 80 answered, with only EXPOSE");
} catch (e) {
  problems.push(String(e));
} finally {
  await sh(["docker", "rm", "-f", "-v", NAME]);
}

for (const s of short.steps) if (s.out.includes("@id") && !real[s.id]) problems.push(`${s.id}: no real id to show`);
if (!real.port) problems.push("no real port to show");
if (problems.length) {
  console.error("VERIFY who-port-mapping: the Short shows something real Docker doesn't:\n  " + problems.join("\n  "));
  process.exit(1);
}
mkdirSync(join(HERE, "out"), { recursive: true });
writeFileSync(join(HERE, "out", "real.js"), `// Written by verify.ts: the ids and the port real Docker printed in the run before this render.\nwindow.REAL = ${JSON.stringify(real)};\n`);
console.log(`VERIFY who-port-mapping ok: ${short.steps.length} commands and the dock after each, against ${DIND} with ${BASE} (random port ${real.port})`);
