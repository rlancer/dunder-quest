// Holds the Short "Docker container data lost after rm?" to the real Docker.
//
// Every command the console shows (short.json's `steps`) is run, in order, as
// the text on screen, by a real shell and a real Docker CLI and daemon, and
// must print exactly the stdout and stderr the console shows and exit with the
// step's code. After each step, the dock the page draws (the step's `dock`:
// which boxes exist and their status, what each box has mounted, the files
// written inside each box, the volumes and the files in them) must be the
// dock real Docker has. Then the claims the dialogue makes that no command on
// screen shows: a stopped box still has what was written in it (checked in
// the dock after the first step), and so does one that's restarted.
//
// Like games/who/tests/verify_docker.ts, the daemon is a pinned version in a
// container of its own (Docker-in-Docker, docker:29.10.1-dind), so nothing
// here touches anybody else's containers or volumes, and the words don't
// depend on the Docker installed outside; the commands run in that
// container's own shell with its own docker CLI. The image is
// busybox:1.37.0, the game's, loaded into it and tagged as plain `busybox`,
// which is what the Short types.
//
//     bun content/shorts/docker/who-docker-volume/verify.ts          (from the repo root; needs Docker)

import { spawn } from "bun";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const HERE = dirname(new URL(import.meta.url).pathname);
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const DIND = "docker:29.10.1-dind";
const BASE = "busybox:1.37.0";
const NAME = `short-who-volume-${process.pid}`;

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
    const m = await inside(`docker inspect -f '{{range .Mounts}}{{.Name}}:{{.Destination}} {{end}}' ${q(name)}`);
    boxes.push({ name, status: st, mounts: m.out.trim() ? m.out.trim().split(" ") : [] });
  }
  const vols = await inside("docker volume ls -q");
  const volumes: any[] = [];
  for (const v of lines(vols.out).sort()) {
    // Read through a throwaway --rm box, which leaves the dock as it was.
    const ls = await inside(`docker run --rm -v ${q(v)}:/v busybox ls -A /v`);
    const files: Record<string, string> = {};
    for (const f of lines(ls.out)) files[f] = (await inside(`docker run --rm -v ${q(v)}:/v busybox cat ${q("/v/" + f)}`)).out.replace(/\n$/, "");
    volumes.push({ name: v, files });
  }
  return { boxes, volumes };
}

/** A file written inside a box (its own layer), read out with docker cp. */
async function boxFile(box: string, path: string): Promise<string | null> {
  const got = await inside(`docker cp ${q(box + ":" + path)} - | tar -xOf -`);
  return got.code === 0 ? got.out.replace(/\n$/, "") : null;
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
    if ((await inside("docker info")).code === 0) break;
    if (i > 120) throw new Error("the daemon inside the container never came up");
    await Bun.sleep(500);
  }
  const saved = new Uint8Array(await new Response(spawn({ cmd: ["docker", "save", BASE], stdout: "pipe" }).stdout).arrayBuffer());
  const loaded = await sh(["docker", "exec", "-i", NAME, "docker", "load"], saved);
  if (loaded.code !== 0) throw new Error(`can't load ${BASE}: ${loaded.err}`);
  await inside(`docker tag ${BASE} busybox`);

  for (const step of short.steps) {
    // The command exactly as the console shows it, backslash-newlines and all.
    const got = await inside(step.cmd.join("\n"));
    same(`${step.id}: stdout of ${step.cmd.join(" ")}`, lines(got.out), step.out);
    same(`${step.id}: stderr`, lines(got.err), step.err);
    same(`${step.id}: exit code`, got.code, step.code);
    const real = await dock();
    same(`${step.id}: the dock`, {
      boxes: real.boxes, volumes: real.volumes,
    }, {
      boxes: step.dock.boxes.map((b: any) => ({ name: b.name, status: b.status, mounts: b.mounts })),
      volumes: step.dock.volumes,
    });
    for (const b of step.dock.boxes) {
      for (const [path, text] of Object.entries(b.files)) same(`${step.id}: ${path} inside ${b.name}`, await boxFile(b.name, path), text);
    }
    // A step marked rm left nothing behind, and one with mounts uses them.
    if (step.rm && !/--rm\b/.test(step.cmd.join(" "))) problems.push(`${step.id}: drawn as a --rm box, but has no --rm`);
    for (const m of step.mounts ?? []) if (!step.cmd.join(" ").includes(`-v ${m}`)) problems.push(`${step.id}: drawn with ${m}, but has no -v ${m}`);
  }
  // The note the stamps look for is what the last step really printed.
  same("the note the Short remembers", short.steps[short.steps.length - 1].out, [short.note]);

  // "Stopping keeps it" (the dialogue): stop and start, or restart, a box,
  // and what was written inside it is still there.
  await inside("docker rm -f -v $(docker ps -aq) >/dev/null 2>&1; true");
  await inside("docker run -d --name keep busybox sleep 600");
  await inside(`docker exec keep sh -c 'echo Kit is a friend > /diary'`);
  await inside("docker stop -t 0 keep && docker start keep");
  same("a stopped and started box keeps /diary", (await inside("docker exec keep cat /diary")).out, "Kit is a friend\n");
  await inside("docker restart -t 0 keep");
  same("a restarted box keeps /diary", (await inside("docker exec keep cat /diary")).out, "Kit is a friend\n");
} catch (e) {
  problems.push(String(e));
} finally {
  await sh(["docker", "rm", "-f", "-v", NAME]);
}

if (problems.length) {
  console.error("VERIFY who-docker-volume: the Short shows something real Docker doesn't:\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log(`VERIFY who-docker-volume ok: ${short.steps.length} commands and the dock after each, against ${DIND} with ${BASE}`);
