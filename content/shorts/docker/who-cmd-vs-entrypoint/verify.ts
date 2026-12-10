// Holds the Short "CMD vs ENTRYPOINT in a Dockerfile" to the real Docker.
//
// For each Dockerfile the card shows (short.json's `dockerfiles`: the trap,
// CMD ["echo", "hello"]; the fix, ENTRYPOINT ["echo", "hello"]; and both,
// ENTRYPOINT ["echo"] with CMD ["hello"]), this builds it as `greeter` with a
// real Docker CLI and BuildKit daemon, then runs every command the console
// shows for that card (short.json's `steps`), as the text on screen, and
// demands exactly the stdout and stderr the console shows and the exit code.
//
// The one thing the console trims is the trap's error, which is too long for
// it. There, the shown pieces (`errShown`) must be the real stderr's first
// line, in order: the first piece its start, the last piece its end, the
// rows inside a piece joined by a space (the console wraps them), and the
// "…" between them standing for the part left out. It also checks what the
// console doesn't show is only the rest of that line and docker run's usage
// hint, and that the note on screen says the full error is longer.
//
// Then the claims made off the console, in the description: --entrypoint
// swaps the ENTRYPOINT itself (on the fix's image, `--entrypoint echo` with
// `bye` prints just "bye"), and the Dockerfiles are in exec form.
//
// Like games/who/tests/verify_docker.ts, the daemon is a pinned version in a
// container of its own (Docker-in-Docker, docker:29.10.1-dind), so nothing
// here touches anybody else's images, and the image is busybox:1.37.0, the
// game's, loaded into it and tagged as plain `busybox`, which the
// Dockerfiles name.
//
//     bun content/shorts/docker/who-cmd-vs-entrypoint/verify.ts      (from the repo root; needs Docker)

import { spawn } from "bun";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const HERE = dirname(new URL(import.meta.url).pathname);
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const DIND = "docker:29.10.1-dind";
const BASE = "busybox:1.37.0";
const NAME = `short-who-entry-${process.pid}`;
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

/** The trimmed error: its pieces must be the real first line's start, its end, and in order, with only "…" between. */
function trimmed(id: string, realErr: string, shown: (string[] | string)[], note: string) {
  const real = lines(realErr);
  const pieces = shown.filter((p) => p !== "…").map((p) => (p as string[]).join(" "));
  same(`${id}: the error is cut only where "…" stands, between pieces`, shown.map((p) => typeof p === "string" ? p : "piece"),
    pieces.flatMap((_, i) => i === 0 ? ["piece"] : ["…", "piece"]));
  const first = real[0] ?? "";
  if (!first.startsWith(pieces[0])) problems.push(`${id}: the real error doesn't start with the console's first piece:\n    real  ${first}\n    shown ${pieces[0]}`);
  if (!first.endsWith(pieces[pieces.length - 1])) problems.push(`${id}: the real error's first line doesn't end with the console's last piece:\n    real  ${first}\n    shown ${pieces[pieces.length - 1]}`);
  let from = 0;
  for (const p of pieces) {
    const at = first.indexOf(p, from);
    if (at < 0) { problems.push(`${id}: "${p}" isn't in the real error after what's shown before it:\n    real  ${first}`); return; }
    from = at + p.length;
  }
  // What's left out after the first line is only docker run's usage hint.
  same(`${id}: the real error's other lines (left off the console)`, real.slice(1), ["", "Run 'docker run --help' for more information"]);
  if (!/longer/.test(note)) problems.push(`${id}: the console must say the error is trimmed`);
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
  same("the daemon's version", (await sh(["docker", "exec", NAME, "docker", "version", "--format", "{{.Server.Version}}"])).out.trim(), "29.10.1");
  await sh(["docker", "exec", NAME, "mkdir", "-p", DIR]);

  const build = async (file: string) => {
    const lines = short.dockerfiles[file] as string[];
    // Exec form throughout: every CMD and ENTRYPOINT is a JSON array.
    for (const l of lines) {
      const m = /^(CMD|ENTRYPOINT) (.*)$/.exec(l);
      if (m && !Array.isArray(JSON.parse(m[2]))) problems.push(`${file}: ${l} isn't exec form`);
    }
    await write("Dockerfile", lines.join("\n") + "\n");
    const b = await inside(`docker build -q -t ${short.image} .`);
    if (b.code !== 0) throw new Error(`build of ${file} failed: ${b.err}`);
  };

  let file = "";
  for (const step of short.steps) {
    if (step.file !== file) { file = step.file; await build(file); }
    const got = await inside(step.cmd);
    same(`${step.id}: exit code of ${step.cmd}`, got.code, step.code);
    same(`${step.id}: stdout of ${step.cmd}`, lines(got.out), step.out);
    if (step.errShown) trimmed(step.id, got.err, step.errShown, step.errNote ?? "");
    else same(`${step.id}: stderr of ${step.cmd}`, lines(got.err), step.err);
  }
  // Every card had a command run against it.
  same("every Dockerfile is run on the console", [...new Set(short.steps.map((s: any) => s.file))], Object.keys(short.dockerfiles));

  // --entrypoint swaps the ENTRYPOINT itself (the description says so).
  await build("fix");
  const swap = await inside(`docker run --entrypoint echo ${short.image} bye`);
  same("--entrypoint echo on the fix's image", [swap.code, lines(swap.out)], [0, ["bye"]]);
} catch (e) {
  problems.push(String(e));
} finally {
  await sh(["docker", "rm", "-f", "-v", NAME]);
}

if (problems.length) {
  console.error("VERIFY who-cmd-vs-entrypoint: the Short shows something real Docker doesn't:\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log(`VERIFY who-cmd-vs-entrypoint ok: ${short.steps.length} commands on 3 Dockerfiles, their output, errors and exit codes, against ${DIND} with ${BASE}`);
