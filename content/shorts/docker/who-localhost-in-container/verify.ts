// Holds the Short "localhost doesn't work between Docker containers?" to the
// real Docker.
//
// Every command the console shows (short.json's `steps`) is run, in order, as
// the text on screen (backslash-newlines and the newline inside the quotes
// and all), by a real shell and a real Docker CLI and daemon, and must print
// exactly the stdout and stderr the console shows and exit with the step's
// code. Two lines can't be known before they're printed: the ids that
// `docker run -d` and `docker network create` print are new every time. Those
// are "@id" in short.json; the real line must be a 64-character id, and this
// writes the ids it got to out/real.js, which page.html loads, so the console
// shows the very ids the run before the render printed. After each step, the
// dock the page draws (each box, its status and the networks it's on, and the
// networks made) must be the dock real Docker has, and how the page draws a
// --rm box (its network, the host it asks for) must be what the command says.
// Then the claims made off the console: the trap isn't tea being down (tea
// was serving all along, from inside, at the moment localhost was refused);
// a box started with --network crate (the description's other way) is found
// by name too; and the default network really has no names.
//
// Like games/who/tests/verify_docker.ts, the daemon is a pinned version in a
// container of its own (Docker-in-Docker, docker:29.10.1-dind), so nothing
// here touches anybody else's containers or networks, and the words don't
// depend on the Docker installed outside. The image is busybox:1.37.0, the
// game's, loaded into it and tagged as plain `busybox`, which is what the
// Short types.
//
//     bun content/shorts/docker/who-localhost-in-container/verify.ts    (from the repo root; needs Docker)

import { spawn } from "bun";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const HERE = dirname(new URL(import.meta.url).pathname);
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const DIND = "docker:29.10.1-dind";
const BASE = "busybox:1.37.0";
const NAME = `short-who-localhost-${process.pid}`;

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
/** A shell command in the daemon's container: its own sh and docker CLI. */
const inside = (script: string): Promise<Ran> => sh(["docker", "exec", NAME, "sh", "-c", script]);
const q = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;

const problems: string[] = [];
const same = (what: string, real: unknown, shown: unknown) => {
  const a = JSON.stringify(real), b = JSON.stringify(shown);
  if (a !== b) problems.push(`${what}:\n    real  ${a}\n    shown ${b}`);
};

/** The dock as real Docker has it, in short.json's shape. */
async function dock(): Promise<any> {
  const ps = await inside(`docker ps -a --format '{{.Names}}|{{.Status}}'`);
  if (ps.code !== 0) throw new Error(ps.err);
  const boxes: any[] = [];
  for (const row of lines(ps.out).reverse()) {
    const [name, status] = row.split("|");
    const st = /^Exited \(\d+\)/.exec(status)?.[0] ?? (status.startsWith("Up") ? "Up" : status);
    const n = await inside(`docker inspect -f '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}' ${q(name)}`);
    boxes.push({ name, status: st, nets: n.out.trim().split(" ").filter(Boolean).sort() });
  }
  const nets = await inside("docker network ls --filter type=custom --format '{{.Name}}'");
  return { boxes, networks: lines(nets.out).sort() };
}

/** Wait until tea's httpd answers from inside tea (it starts a moment after run -d returns). */
async function teaUp(box: string): Promise<void> {
  for (let i = 0; ; i++) {
    if ((await inside(`docker exec ${q(box)} wget -qO- localhost:8080`)).code === 0) return;
    if (i > 40) throw new Error(`${box} never started serving`);
    await Bun.sleep(250);
  }
}

const real: Record<string, string> = {};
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

  for (const step of short.steps) {
    const text = step.cmd.join("\n");
    const got = await inside(text);
    const out = lines(got.out);
    // An id is new every run: the shown line is "@id", the real one must be an id, and the page gets the real one.
    const shownOut = step.out.map((l: string, i: number) => {
      if (l !== "@id") return l;
      if (!/^[0-9a-f]{64}$/.test(out[i] ?? "")) return `(an id, but real Docker printed ${JSON.stringify(out[i])})`;
      real[step.id] = out[i];
      return out[i];
    });
    same(`${step.id}: stdout of ${step.cmd.join(" ")}`, out, shownOut);
    same(`${step.id}: stderr`, lines(got.err), step.err);
    same(`${step.id}: exit code`, got.code, step.code);
    if (step.id === "tea") await teaUp("tea");
    same(`${step.id}: the dock`, await dock(), {
      boxes: step.dock.boxes.map((b: any) => ({ name: b.name, status: b.status, nets: [...b.nets].sort() })),
      networks: [...step.dock.networks].sort(),
    });
    // How the page draws it must be what the command says.
    const flat = step.cmd.join(" ");
    if (step.rm && !/ --rm /.test(flat)) problems.push(`${step.id}: drawn as a --rm box, but has no --rm`);
    if (step.rm) {
      const net = /--network (\S+)/.exec(flat)?.[1] ?? "bridge";
      same(`${step.id}: the new box's network`, net, step.net);
    }
    if (step.exec && !flat.startsWith(`docker exec ${step.exec} `)) problems.push(`${step.id}: drawn inside ${step.exec}, but isn't an exec in it`);
    if (step.to) {
      const host = /wget -qO- (?:http:\/\/)?([^:/\s]+)/.exec(flat)?.[1];
      same(`${step.id}: the host it asks for`, host, step.to);
    }
  }
  // The note the stamps look for is what the last step really printed.
  same("the note the Short serves", short.steps[short.steps.length - 1].out, [short.note]);
  // The lesson on /shorts/ is the console's commands.
  const shown = short.steps.map((s: any) => s.cmd.join("\n")).join("\n");
  for (const block of short.lesson) for (const l of block.code) if (!l.startsWith("#") && !shown.includes(l)) problems.push(`lesson line not on the console: ${l}`);

  // The trap isn't tea being down: right now it serves, from inside, while localhost from a new box is refused.
  same("tea serves from inside, after it all", (await inside("docker exec tea wget -qO- localhost:8080")).out, "two sugars\n");
  same("localhost from a new box is still refused", lines((await inside("docker run --rm busybox wget -qO- http://localhost:8080")).err), short.steps[1].err);
  // The default network has no names, even now tea is on crate as well.
  same("by name on the default network, still", lines((await inside("docker run --rm busybox wget -qO- http://tea:8080")).err), short.steps[3].err);
  // The description's other way: a box started with --network crate is found by name too.
  await inside("docker run -d --name kettle --network crate busybox sh -c 'echo two sugars > index.html;\n  httpd -f -p 8080'");
  await teaUp("kettle");
  same("a box run with --network crate, by name", (await inside("docker run --rm --network crate busybox wget -qO- http://kettle:8080")).out, "two sugars\n");
} catch (e) {
  problems.push(String(e));
} finally {
  await sh(["docker", "rm", "-f", "-v", NAME]);
}

for (const s of short.steps) if (s.out.includes("@id") && !real[s.id]) problems.push(`${s.id}: no real id to show`);
if (problems.length) {
  console.error("VERIFY who-localhost-in-container: the Short shows something real Docker doesn't:\n  " + problems.join("\n  "));
  process.exit(1);
}
mkdirSync(join(HERE, "out"), { recursive: true });
writeFileSync(join(HERE, "out", "real.js"), `// Written by verify.ts: the ids real Docker printed in the run before this render.\nwindow.REAL_IDS = ${JSON.stringify(real)};\n`);
console.log(`VERIFY who-localhost-in-container ok: ${short.steps.length} commands and the dock after each, against ${DIND} with ${BASE}`);
