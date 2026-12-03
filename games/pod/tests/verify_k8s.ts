// Holds the game's Kubernetes (kube/kube.gd) to a real cluster.
//
// tests/replay.gd writes tests/out/plan.json: for every scene, every
// clipboard its chips can make handed in from where the scene starts (and,
// for each that doesn't win, the solution handed in after it), and every
// lesson card's demo. Each step is an apply (the exact YAML the clipboard
// shows), a pod deleted, a deck closed by the storm, or one of the commands
// a scene watches with, and each has what the game printed and, after
// anything that changes the ship, the pods and ReplicaSets it left and the
// deck of every pod a nodeSelector pins.
//
// This plays all of it on a real cluster and demands the same. The cluster
// is kind (Kubernetes in Docker, a pinned version) with two workers
// labelled as the ship's decks, deck: lido and deck: promenade. The game's
// images (data/episodes.json, "images") are built for real from busybox
// and loaded into it: each serves its words with httpd on port 8080, the
// chef serves whatever his setting special says, and a guest just waits.
// Every session runs in a namespace of its own, several at once; the ones
// that close a deck run alone, at the end.
//
// What is compared, and how:
//  - every line kubectl apply prints, out or err, and its exit code, word for
//    word (the namespace put back to "default");
//  - get pods, get deployments and get replicasets, cell by cell in the
//    columns the game shows, with the names Kubernetes makes up (a
//    ReplicaSet's hash, a pod's last five letters) matched by shape: one
//    real hash for each of the game's, the same all through a session;
//  - kubectl exec, out and err, with a Service's address put back;
//  - where the game pins a pod to a deck, the real pod's node wears that
//    deck's label.
// The state after a change is waited for (a rollout takes a while; a pull
// that fails goes back and forth between ErrImagePull and ImagePullBackOff),
// up to a limit, and must then hold for a few seconds.
//
//     bun tests/verify_k8s.ts                 (after tests/replay.gd; CI)
//     bun tests/verify_k8s.ts --apply-only    (any cluster: only what apply says)
//
// --apply-only uses whatever cluster KUBECONFIG names (a control plane with
// no kubelet will do) and checks only kubectl apply's words. With neither,
// it makes the kind cluster, which needs Linux and Docker.

import { spawn } from "bun";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";

const KIND_VERSION = "v0.33.0";
const NODE_IMAGE = "kindest/node:v1.37.0@sha256:a1ed56cfb0e7b93589bdf97c8cd566405a265939e3620fc4f5de89adff580ae5";
const BASE = "busybox:1.37.0";
const CLUSTER = "ship";
const HERE = dirname(new URL(import.meta.url).pathname);
const plan = JSON.parse(readFileSync(join(HERE, "out", "plan.json"), "utf8"));
const APPLY_ONLY = process.argv.includes("--apply-only");
// A cluster whose decks are kwok's (no kubelet: every pod that's scheduled
// runs and is ready). Only the sessions that never need a kubelet's own
// answer are played to the end there.
const KWOK = process.argv.includes("--kwok");
const only = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "";
const WORKERS = Number(process.env.POD_WORKERS ?? (APPLY_ONLY ? 8 : 12));
const WAIT = Number(process.env.POD_WAIT ?? 180) * 1000;
const work = mkdtempSync(join(tmpdir(), "lovepod-"));
let kubectlBin = process.env.KUBECTL ?? "kubectl";
const inCluster = () => kubectlBin.endsWith("/kubectl-in-ship");

type Ran = { out: string; err: string; code: number };
type Said = { lines: [string, string][]; code: number };

async function sh(cmd: string[], opts: { cwd?: string; stdin?: string } = {}): Promise<Ran> {
  const proc = spawn({ cmd, cwd: opts.cwd, stdin: opts.stdin === undefined ? "ignore" : "pipe", stdout: "pipe", stderr: "pipe" });
  if (opts.stdin !== undefined) {
    proc.stdin!.write(opts.stdin);
    proc.stdin!.end();
  }
  const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  return { out, err, code };
}

async function must(cmd: string[], opts: { cwd?: string; stdin?: string } = {}): Promise<string> {
  const r = await sh(cmd, opts);
  if (r.code !== 0) throw new Error(`${cmd.join(" ")} failed (${r.code}):\n${r.out}${r.err}`);
  return r.out;
}

const lines = (text: string): string[] => {
  const all = text.replace(/\r/g, "").split("\n");
  if (all[all.length - 1] === "") all.pop();
  return all;
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// --- The cluster ----------------------------------------------------------------------

/** The game's images, as Dockerfiles. */
function dockerfile(name: string, image: any): string {
  const serves = image.serves;
  let body: string;
  if (serves === null || serves === undefined) {
    body = `trap 'exit 0' TERM; sleep 1000000 & wait`;
  } else {
    const words = String(serves).startsWith("$") ? `"$${String(serves).slice(1)}"` : `"${serves}"`;
    body = `trap 'exit 0' TERM; mkdir -p /www; echo ${words} > /www/index.html; httpd -f -p 8080 -h /www & wait`;
  }
  return `FROM ${BASE}\nCMD ["sh", "-c", ${JSON.stringify(body)}]\n`;
}

async function makeCluster(): Promise<void> {
  const bin = join(work, "kind");
  await must(["curl", "-fsSLo", bin, `https://github.com/kubernetes-sigs/kind/releases/download/${KIND_VERSION}/kind-linux-amd64`]);
  await must(["chmod", "+x", bin]);
  const decks = (plan.nodes as any[]).map((n) => `- role: worker\n  labels:\n${Object.entries(n.labels).map(([k, v]) => `    ${k}: ${v}`).join("\n")}\n`).join("");
  const config = `kind: Cluster\napiVersion: kind.x-k8s.io/v1alpha4\nnodes:\n- role: control-plane\n${decks}`;
  writeFileSync(join(work, "kind.yaml"), config);
  await sh([bin, "delete", "cluster", "--name", CLUSTER]);
  console.log("making the cluster");
  await must([bin, "create", "cluster", "--name", CLUSTER, "--image", NODE_IMAGE, "--config", join(work, "kind.yaml"), "--wait", "180s"]);
  await must(["docker", "pull", "-q", BASE]);
  for (const [name, image] of Object.entries(plan.images as Record<string, any>)) {
    const dir = join(work, "img", name.replace(":", "_"));
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "Dockerfile"), dockerfile(name, image));
    await must(["docker", "build", "-q", "-t", name, dir]);
    await must([bin, "load", "docker-image", name, "--name", CLUSTER]);
  }
  // kubectl comes from inside the cluster, the same version as it.
  kubectlBin = join(work, "kubectl-in-ship");
  writeFileSync(kubectlBin, `#!/bin/sh\nexec docker exec -i -e KUBECONFIG=/etc/kubernetes/admin.conf -w /work ${CLUSTER}-control-plane kubectl "$@"\n`);
  await must(["chmod", "+x", kubectlBin]);
  await must(["docker", "exec", `${CLUSTER}-control-plane`, "mkdir", "-p", "/work"]);
  console.log("cluster ready");
}

/** The node wearing deck: `deck`. */
async function nodeFor(deck: string): Promise<string> {
  const out = await must([kubectlBin, "get", "nodes", "-l", `deck=${deck}`, "-o", "jsonpath={.items[0].metadata.name}"]);
  return out.trim();
}

// --- One session -------------------------------------------------------------------

/** Puts what the real cluster said back into the game's terms. */
function local(text: string, ns: string): string {
  return text
    .replaceAll(`Namespace: "${ns}"`, `Namespace: "default"`)
    .replaceAll(`in ${ns} namespace`, "in default namespace")
    .replaceAll(`from ${ns} namespace`, "from default namespace")
    .replaceAll(`\\"namespace\\":\\"${ns}\\"`, `\\"namespace\\":\\"default\\"`);
}

const NAME = /\b([a-z]+)-([bcdfghjklmnpqrstvwxz2456789]{6,10})(?:-([bcdfghjklmnpqrstvwxz2456789]{5}))?\b/g;

/** The game's names and the real ones, matched by shape: a hash for a hash. */
class Names {
  game2real = new Map<string, string>();
  real2game = new Map<string, string>();
  /** Replaces every made-up name in `text` by its shape: owner-#n-*, where n is the hash's number in the game's terms. */
  shape(text: string, side: "game" | "real", assign = false): string {
    return text.replace(NAME, (_all, owner, hash, pod) => {
      const key = `${owner}-${hash}`;
      let id = side === "game" ? key : this.real2game.get(key);
      if (id === undefined) id = `?${key}`;
      return `${owner}-<${id}>${pod ? "-*" : ""}`;
    });
  }
  /** Tries to pair the unpaired real hashes with the unpaired game hashes so that `real` reads as `game`. */
  pair(game: string[], real: string[]): boolean {
    const hashes = (rows: string[]) => [...new Set(rows.flatMap((r) => [...r.matchAll(NAME)].map((m) => `${m[1]}-${m[2]}`)))];
    const gFree = hashes(game).filter((h) => !this.game2real.has(h));
    const rFree = hashes(real).filter((h) => !this.real2game.has(h));
    if (gFree.length !== rFree.length) return this.same(game, real);
    const tryAll = (i: number): boolean => {
      if (i === gFree.length) return this.same(game, real);
      for (const r of rFree) {
        if (this.real2game.has(r) || r.split("-")[0] !== gFree[i].split("-")[0]) continue;
        this.game2real.set(gFree[i], r);
        this.real2game.set(r, gFree[i]);
        if (tryAll(i + 1)) return true;
        this.game2real.delete(gFree[i]);
        this.real2game.delete(r);
      }
      return false;
    };
    return tryAll(0);
  }
  /** Compared with the gaps between columns closed up: a made-up name's
   *  length (a hash is 8 to 10 letters) moves the columns after it. */
  same(game: string[], real: string[]): boolean {
    const flat = (r: string) => r.replace(/ {2,}/g, "  ");
    const a = game.map((r) => flat(this.shape(r, "game"))).sort();
    const b = real.map((r) => flat(this.shape(r, "real"))).sort();
    return JSON.stringify(a) === JSON.stringify(b);
  }
}

/** A table's rows cut to the columns the game shows, laid out as kubectl lays them out. */
function cut(text: string, columns: number): string[] {
  const rows = lines(text).map((l) => l.trim().split(/\s{2,}/).slice(0, columns));
  const widths: number[] = [];
  for (const row of rows) row.forEach((c, i) => (widths[i] = Math.max(widths[i] ?? 0, c.length)));
  return rows.map((row) => row.map((c, i) => (i === row.length - 1 ? c : c.padEnd(widths[i] + 3))).join(""));
}

/** The words a model result printed, as stdout and stderr lines. */
function said(s: Said): { out: string[]; err: string[]; code: number } {
  return {
    out: s.lines.filter((l) => l[0] === "out").map((l) => l[1]),
    err: s.lines.filter((l) => l[0] === "err").map((l) => l[1]),
    code: s.code,
  };
}

class Session {
  names = new Names();
  dir: string;
  constructor(public s: any, public ns: string) {
    this.dir = join(work, ns);
    mkdirSync(this.dir, { recursive: true });
  }

  async kubectl(args: string[], cwd?: string): Promise<Ran> {
    const r = await sh([kubectlBin, "-n", this.ns, ...args], { cwd });
    return { out: local(r.out, this.ns), err: local(r.err, this.ns), code: r.code };
  }

  async apply(yaml: string): Promise<Ran> {
    if (!inCluster()) {
      writeFileSync(join(this.dir, "clipboard.yaml"), yaml);
      return this.kubectl(["apply", "-f", "clipboard.yaml"], this.dir);
    }
    // kubectl runs inside the control-plane node: hand it the file there.
    const r = await sh(["docker", "exec", "-i", "-e", "KUBECONFIG=/etc/kubernetes/admin.conf", `${CLUSTER}-control-plane`, "sh", "-c", `mkdir -p /work/${this.ns} && cat > /work/${this.ns}/clipboard.yaml && cd /work/${this.ns} && kubectl -n ${this.ns} apply -f clipboard.yaml`], { stdin: yaml });
    return { out: local(r.out, this.ns), err: local(r.err, this.ns), code: r.code };
  }

  /** Waits for `probe` to come back as the game said, and stay so. Returns what it last got. */
  async until(probe: () => Promise<string | null>, hold = 3000): Promise<string | null> {
    const end = Date.now() + WAIT;
    let last: string | null = "";
    while (Date.now() < end) {
      last = await probe();
      if (last === null) {
        await sleep(hold);
        last = await probe();
        if (last === null) return null;
      }
      await sleep(1500);
    }
    return last;
  }

  async table(command: string, columns: number, expect: Said): Promise<string | null> {
    const args = command.split(" ").slice(1);
    const want = said(expect);
    const r = await this.kubectl(args);
    const got = { out: r.out.trim() === "" ? [] : cut(r.out, columns), err: lines(r.err), code: r.code };
    if (JSON.stringify(got.err) !== JSON.stringify(want.err) || got.code !== want.code || !this.names.pair(want.out, got.out)) {
      return `${command}\n  game: ${JSON.stringify(want)}\n  real: ${JSON.stringify(got)}`;
    }
    return null;
  }

  async exec(command: string, expect: Said): Promise<string | null> {
    const want = said(expect);
    const r = await this.kubectl(command.split(" ").slice(1));
    const ip = /\(\d+\.\d+\.\d+\.\d+\)/g;
    const got = { out: lines(r.out), err: lines(r.err).map((l) => l.replace(ip, "(IP)")), code: r.code };
    const w = { ...want, err: want.err.map((l) => l.replace(ip, "(IP)")) };
    if (JSON.stringify(got) !== JSON.stringify(w)) return `${command}\n  game: ${JSON.stringify(w)}\n  real: ${JSON.stringify(got)}`;
    return null;
  }

  async run(command: string, expect: Said): Promise<string | null> {
    const words = command.split(" ");
    if (words[1] === "get" && words[2] === "pods") return this.table(command, 3, expect);
    if (words[1] === "get" && (words[2] === "deployments" || words[2] === "replicasets")) return this.table(command, 4, expect);
    return this.exec(command, expect);
  }

  async decks(want: Record<string, string>): Promise<string | null> {
    if (Object.keys(want).length === 0) return null;
    const pods = JSON.parse((await this.kubectl(["get", "pods", "-o", "json"])).out).items;
    const nodes = JSON.parse((await sh([kubectlBin, "get", "nodes", "-o", "json"])).out).items;
    const deckOf = (node: string) => nodes.find((n: any) => n.metadata.name === node)?.metadata.labels?.deck ?? "";
    const real: string[] = [];
    for (const p of pods) if (p.spec.nodeSelector && p.spec.nodeName) real.push(`${this.names.shape(p.metadata.name, "real")} ${deckOf(p.spec.nodeName)}`);
    const game = Object.entries(want).filter(([_, d]) => d !== "").map(([n, d]) => `${this.names.shape(n, "game")} ${d}`);
    if (JSON.stringify(real.sort()) !== JSON.stringify(game.sort())) return `decks\n  game: ${JSON.stringify(game)}\n  real: ${JSON.stringify(real)}`;
    return null;
  }

  async step(st: any): Promise<string | null> {
    switch (st.op) {
      case "apply": {
        const want = said(st.expect);
        const r = await this.apply(st.yaml);
        const got = { out: lines(r.out), err: lines(r.err), code: r.code };
        if (JSON.stringify(got) !== JSON.stringify(want)) return `apply\n${st.yaml}  game: ${JSON.stringify(want)}\n  real: ${JSON.stringify(got)}`;
        return null;
      }
      case "delete": {
        if (APPLY_ONLY) return null;
        const pods = JSON.parse((await this.kubectl(["get", "pods", "-o", "json"])).out).items
          .filter((p: any) => p.metadata.name === st.owner || p.metadata.name.startsWith(st.owner + "-"))
          .filter((p: any) => !p.metadata.deletionTimestamp)
          .map((p: any) => p.metadata.name)
          .sort();
        const r = await this.kubectl(["delete", "pod", pods[0]]);
        const want = said(st.expect);
        const got = { out: lines(r.out), err: lines(r.err), code: r.code };
        if (!this.names.pair(want.out, got.out) || JSON.stringify(got.err) !== JSON.stringify(want.err)) return `delete\n  game: ${JSON.stringify(want)}\n  real: ${JSON.stringify(got)}`;
        return null;
      }
      case "storm": {
        if (APPLY_ONLY) return null;
        const node = await nodeFor(st.deck);
        await must([kubectlBin, "cordon", node]);
        const pods = JSON.parse((await this.kubectl(["get", "pods", "-o", "json"])).out).items
          .filter((p: any) => p.spec.nodeName === node && (p.metadata.ownerReferences ?? []).length > 0)
          .map((p: any) => p.metadata.name);
        if (pods.length) await this.kubectl(["delete", "pod", "--wait=false", ...pods]);
        return null;
      }
      case "check": {
        if (APPLY_ONLY) return null;
        return this.until(async () =>
          (await this.table("kubectl get pods", 3, st.pods)) ??
          (await this.table("kubectl get replicasets", 4, st.replicasets)) ??
          (await this.decks(st.decks)));
      }
      case "run": {
        if (APPLY_ONLY) return null;
        return this.until(() => this.run(st.command, st.expect), 0);
      }
    }
    return `a step I don't know: ${st.op}`;
  }

  async play(): Promise<string | null> {
    const made = await sh([kubectlBin, "create", "namespace", this.ns]);
    if (made.code !== 0) return `couldn't make the namespace ${this.ns}: ${made.err.trim()}`;
    // Pods are made with the namespace's own service account.
    for (let i = 0; i < 60; i++) {
      if ((await sh([kubectlBin, "-n", this.ns, "get", "serviceaccount", "default"])).code === 0) break;
      await sleep(500);
    }
    try {
      for (const st of this.s.steps) {
        const wrong = await this.step(st);
        if (wrong) return wrong;
      }
      return null;
    } finally {
      await sh([kubectlBin, "delete", "namespace", this.ns, "--wait=false"]);
    }
  }
}

// --- All of it ----------------------------------------------------------------------

// Every run's namespaces have a prefix of their own, so a run cut short
// can't leave anything behind for the next one to trip over.
const RUN = `p${Date.now().toString(36)}`;

async function main(): Promise<void> {
  if (!APPLY_ONLY && !KWOK) await makeCluster();
  const kubeletFree = (s: any) => !/ImagePullBackOff|CreateContainerConfigError|0\/1     Running|kubectl exec/.test(JSON.stringify(s));
  const sessions: any[] = (plan.sessions as any[]).filter((s) => (only === "" || String(s.id).startsWith(only)) && (!KWOK || kubeletFree(s)));
  const parallel = sessions.filter((s) => !s.serial);
  const serial = sessions.filter((s) => s.serial);
  const failures: string[] = [];
  let done = 0;
  let n = 0;
  const started = Date.now();
  const one = async (s: any) => {
    const ns = `${RUN}-${++n}`;
    const wrong = await new Session(s, ns).play();
    done++;
    if (wrong) {
      failures.push(`${s.id}\n${wrong}`);
      console.log(`MISMATCH ${s.id}\n${wrong}\n`);
    }
    if (done % 20 === 0) console.log(`${done}/${sessions.length} sessions, ${Math.round((Date.now() - started) / 1000)}s`);
  };
  const queue = [...parallel];
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    while (queue.length) await one(queue.shift());
  }));
  for (const s of serial) {
    await one(s);
    if (!APPLY_ONLY) for (const n of plan.nodes) await sh([kubectlBin, "uncordon", await nodeFor(n.labels.deck)]);
  }
  rmSync(work, { recursive: true, force: true });
  console.log(`VERIFY sessions=${sessions.length} mode=${APPLY_ONLY ? "apply-only" : KWOK ? "kwok" : "kind"} seconds=${Math.round((Date.now() - started) / 1000)} result=${failures.length ? "FAILED" : "ok"}`);
  process.exit(failures.length ? 1 : 0);
}

await main();
