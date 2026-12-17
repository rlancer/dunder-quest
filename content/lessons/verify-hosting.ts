// Holds the hosting lessons (content/lessons/hosting.json) to the real tools,
// where content/lessons/hosting.test.ts can't reach:
//
//   vite       a Vite 7 build: dist/ is index.html and hashed assets, a
//              VITE_ variable is copied into the bundle and an unprefixed
//              one isn't (the card's own main.ts).
//   git        .gitignore and `git check-ignore -v .env`, output compared.
//   miniflare  Cloudflare's local Workers runtime: the card's Worker sends
//              the key upstream and never to the browser; the card's
//              wrangler.json assets settings serve index.html for /cakes/42;
//              the card's D1 lines report the rows read they state.
//   docker     the card's Dockerfile and server: answers on $PORT when bound
//              to 0.0.0.0 and not when bound to 127.0.0.1; the cards'
//              docker commands (a new container's disk, a volume) run and
//              their output compared line for line.
//   bun        the server and health check cards, run and fetched.
//   bind       named-checkzone loads the card's zone and refuses a CNAME on
//              the bare domain with the card's exact output.
//   railway    the Railway CLI's own help lists the card's flags.
//
// It also fails a pull request once content/lessons/hosting/prices.json is
// more than 90 days old (on a push to main it only warns, so production
// deploys never wait on a price check).
//
//     bun content/lessons/verify-hosting.ts             skips (with a warning) what isn't installed
//     bun content/lessons/verify-hosting.ts --require   fails instead of skipping (CI)
//
// Miniflare, Vite and the Railway CLI are installed with Bun, at the
// versions below, into ~/.cache/hosting-lessons. Docker comes with CI's
// runner; named-checkzone is bind9-utils (.github/workflows/deploy.yml, the
// "check (lessons)" job).

import { spawnSync } from "bun";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { cardIn } from "./cards.ts";
import { topicLessons } from "./lessons.ts";
import PRICES from "./hosting/prices.json";

const REQUIRE = process.argv.includes("--require");
const VERSIONS = { miniflare: "4.20260730.0", vite: "7.3.8", "@railway/cli": "5.90.1" };
const MAX_AGE_DAYS = 90;
const PORTS = { good: 18480, bad: 18481, bun: 18482 };

const bank = topicLessons("hosting")!;
const card = (id: string) => cardIn(bank, id);
const code = (id: string) => card(id).code.join("\n");
const json = (id: string) => JSON.parse(code(id));
const WORK = mkdtempSync(join(tmpdir(), "hosting-lessons-"));
const transpiler = new Bun.Transpiler({ loader: "ts" });

const problems: string[] = [];
const skipped: string[] = [];
let passed = 0;

function ok(cond: unknown, what: string): boolean {
  if (cond) passed++;
  else problems.push(what);
  return Boolean(cond);
}
function same(actual: unknown, expected: unknown, what: string): boolean {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  return ok(a === e, `${what}: expected ${e}, got ${a}`);
}
function skip(what: string, why: string) {
  if (REQUIRE) problems.push(`${what}: ${why}`);
  else skipped.push(`${what}: ${why}`);
}
const has = (tool: string) => Bun.which(tool) !== null;

function sh(cmd: string[], opts: { cwd?: string; env?: Record<string, string> } = {}) {
  const p = spawnSync(cmd, { cwd: opts.cwd ?? WORK, env: { ...process.env, ...opts.env }, stdout: "pipe", stderr: "pipe" });
  return { code: p.exitCode, out: p.stdout.toString(), err: p.stderr.toString(), all: p.stdout.toString() + p.stderr.toString() };
}

/** A card's `$ command` lines, each with the lines of output it shows. */
function transcript(id: string): { command: string; output: string[] }[] {
  const steps: { command: string; output: string[] }[] = [];
  for (const line of card(id).code) {
    if (line.startsWith("$ ")) steps.push({ command: line.slice(2), output: [] });
    else steps.at(-1)!.output.push(line);
  }
  return steps;
}

/** Runs a card's commands in a shell and compares each one's output to the card's. */
function replay(id: string, cwd = WORK) {
  for (const step of transcript(id)) {
    const r = sh(["sh", "-c", step.command], { cwd });
    const got = r.all.replace(/\n$/, "").split("\n").filter((l, i, all) => !(all.length === 1 && l === ""));
    same(got, step.output, `${id}: \`${step.command}\` prints`);
  }
}

// --- the tools Bun installs ---------------------------------------------

const TOOLS = join(homedir(), ".cache", "hosting-lessons");
function installTools(): boolean {
  const pkg = join(TOOLS, "package.json");
  const want = JSON.stringify({ name: "hosting-lessons", private: true, type: "module", dependencies: VERSIONS });
  if (existsSync(pkg) && readFileSync(pkg, "utf8") === want && existsSync(join(TOOLS, "node_modules", "miniflare"))) return true;
  mkdirSync(TOOLS, { recursive: true });
  writeFileSync(pkg, want);
  const r = sh([process.execPath, "install"], { cwd: TOOLS });
  if (r.code !== 0) {
    skip("miniflare, vite and the Railway CLI", `bun install failed: ${r.err.slice(-400)}`);
    return false;
  }
  return true;
}

// --- vite -----------------------------------------------------------------

const APP = join(WORK, "app");
function checkVite() {
  mkdirSync(join(APP, "src"), { recursive: true });
  writeFileSync(join(APP, "index.html"), `<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n`);
  writeFileSync(join(APP, "src", "main.ts"), code("vite-prefix-leaks") + "\n");
  const visible = "sk-ant-visible-7f3a";
  const hidden = "sk-ant-hidden-91c2";
  const r = sh([join(TOOLS, "node_modules", ".bin", "vite"), "build", "--logLevel", "error"], {
    cwd: APP,
    env: { VITE_ANTHROPIC_API_KEY: visible, ANTHROPIC_API_KEY: hidden },
  });
  if (!ok(r.code === 0, `vite build failed: ${r.all.slice(-400)}`)) return;

  // vite-build-is-static: dist is index.html and assets/index-<hash>.js
  const shown = transcript("vite-build-is-static");
  same(shown.map((s) => s.command), ["npm run build", "ls dist", "ls dist/assets"], "vite-build-is-static: its commands");
  same(readdirSync(join(APP, "dist")).sort(), shown[1].output[0].split(/\s+/).sort(), "vite-build-is-static: ls dist");
  const assets = readdirSync(join(APP, "dist", "assets"));
  const pattern = /^index-[\w-]{8}\.js$/;
  ok(assets.length === 1 && pattern.test(assets[0]), `vite-build-is-static: dist/assets is ${assets}`);
  ok(pattern.test(shown[2].output[0]), `vite-build-is-static: the card's ${shown[2].output[0]} isn't shaped like Vite's ${assets[0]}`);

  // vite-prefix-leaks
  const bundle = readFileSync(join(APP, "dist", "assets", assets[0]), "utf8");
  ok(bundle.includes(visible), "vite-prefix-leaks: the VITE_ key isn't in the bundle");
  ok(!bundle.includes(hidden), "vite-prefix-leaks: the unprefixed key is in the bundle");
}

// --- git ------------------------------------------------------------------

function checkGit() {
  if (!has("git")) return skip("secret-not-in-git", "git isn't installed");
  const repo = join(WORK, "repo");
  mkdirSync(repo);
  sh(["git", "init", "-q"], { cwd: repo });
  const steps = transcript("secret-not-in-git");
  same(steps[0].command, "cat .gitignore", "secret-not-in-git: first command");
  writeFileSync(join(repo, ".gitignore"), steps[0].output.join("\n") + "\n");
  writeFileSync(join(repo, ".env"), "ANTHROPIC_API_KEY=sk-ant-local\n");
  for (const step of steps.slice(0, 2)) {
    const r = sh(["sh", "-c", step.command], { cwd: repo });
    same(r.out.replace(/\n$/, "").split("\n"), step.output, `secret-not-in-git: \`${step.command}\``);
  }
  same(steps[2].command, "npx wrangler secret put ANTHROPIC_API_KEY", "secret-not-in-git: the secret command");
}

// --- miniflare --------------------------------------------------------------

async function checkMiniflare() {
  const { Miniflare } = await import(join(TOOLS, "node_modules", "miniflare", "dist", "src", "index.js"));
  const worker = transpiler.transformSync(code("worker-holds-the-key"));

  // worker-holds-the-key: the key goes upstream, only upstream.
  const secret = "sk-ant-secret-5d1e";
  let upstream: { url: string; headers: Record<string, string>; body: any } | undefined;
  const mf = new Miniflare({
    modules: true,
    script: worker,
    compatibilityDate: json("spa-fallback").compatibility_date,
    bindings: { ANTHROPIC_API_KEY: secret },
    outboundService: async (req: Request) => {
      upstream = { url: req.url, headers: Object.fromEntries(req.headers), body: await req.json() };
      return Response.json({ content: [{ type: "text", text: "Sharp lemon curd in a buttery shell." }] });
    },
  });
  try {
    const res = await mf.dispatchFetch("http://localhost/api/describe", {
      method: "POST",
      headers: { "content-type": "application/json", "sec-fetch-mode": "cors" },
      body: JSON.stringify({ cake: "a lemon tart" }),
    });
    const text = await res.text();
    same(res.status, 200, "worker-holds-the-key: status");
    ok(!text.includes(secret), "worker-holds-the-key: the key reached the browser");
    same(JSON.parse(text).content[0].text, "Sharp lemon curd in a buttery shell.", "worker-holds-the-key: passes the answer on");
    same(upstream?.url, "https://api.anthropic.com/v1/messages", "worker-holds-the-key: calls");
    same(upstream?.headers["x-api-key"], secret, "worker-holds-the-key: sends the key upstream");
    same(upstream?.body.messages, [{ role: "user", content: "Describe a lemon tart in one line." }], "worker-holds-the-key: the message");
    same((await mf.dispatchFetch("http://localhost/elsewhere")).status, 404, "worker-holds-the-key: other paths");
  } finally {
    await mf.dispose();
  }

  // spa-fallback: the card's assets settings, against Vite's dist.
  const config = json("spa-fallback");
  same(config.assets.directory, "./dist", "spa-fallback: directory");
  const index = readFileSync(join(APP, "dist", "index.html"), "utf8");
  for (const handling of [config.assets.not_found_handling, "none"]) {
    const site = new Miniflare({
      modules: true,
      script: "export default { fetch() { return new Response('worker', { status: 500 }); } }",
      compatibilityDate: config.compatibility_date,
      assets: { directory: join(APP, "dist"), assetConfig: { not_found_handling: handling } },
    });
    try {
      const res = await site.dispatchFetch("http://localhost/cakes/42", { headers: { "sec-fetch-mode": "navigate" } });
      const body = await res.text();
      if (handling === "none") same(res.status, 404, "spa-fallback: without the setting, /cakes/42");
      else ok(res.status === 200 && body === index, `spa-fallback: /cakes/42 is ${res.status}, not index.html`);
    } finally {
      await site.dispose();
    }
  }

  // rows-read: the card's lines, in a Worker, on a 1,000-row table.
  const stated: string[] = [];
  const lines = card("rows-read").code.map((line) => {
    const m = /^(?!\/\/|const |await )(.+?);\s*\/\/\s*(\d+)$/.exec(line);
    if (!m) return line;
    stated.push(m[2]);
    return `out.push((${m[1]}));`;
  });
  same(stated.length, 2, "rows-read: stated results");
  const d1 = new Miniflare({
    modules: true,
    compatibilityDate: config.compatibility_date,
    d1Databases: ["DB"],
    script: `export default { async fetch(request, env) {
      await env.DB.exec("CREATE TABLE orders (id INTEGER PRIMARY KEY, email TEXT, cake TEXT)");
      const rows = [];
      for (let i = 1; i <= 1000; i++) rows.push(env.DB.prepare("INSERT INTO orders (email, cake) VALUES (?, ?)").bind(i === 500 ? "ana@crumb.example" : "guest" + i + "@crumb.example", "lemon tart"));
      await env.DB.batch(rows);
      const out = [];
      ${lines.join("\n")}
      return Response.json(out);
    } }`,
  });
  try {
    const got = await (await d1.dispatchFetch("http://localhost/")).json();
    same(got, stated.map(Number), "rows-read: rows_read");
  } finally {
    await d1.dispose();
  }
}

// --- bun ------------------------------------------------------------------

async function serve(source: string, port: number, paths: Record<string, string>, what: string) {
  const file = join(WORK, `${what}.ts`);
  writeFileSync(file, source);
  const proc = Bun.spawn([process.execPath, file], { env: { ...process.env, PORT: String(port) }, stdout: "ignore", stderr: "pipe" });
  try {
    for (let i = 0; i < 50; i++) {
      try {
        await fetch(`http://127.0.0.1:${port}/`);
        break;
      } catch {
        await Bun.sleep(100);
      }
    }
    for (const [path, body] of Object.entries(paths)) {
      const res = await fetch(`http://127.0.0.1:${port}${path}`).catch((e) => e as Error);
      same(res instanceof Response ? await res.text() : String(res), body, `${what}: GET ${path}`);
    }
  } finally {
    proc.kill();
    await proc.exited;
  }
}

async function checkBun() {
  await serve(code("server-needs-a-process"), PORTS.bun, { "/": "Crumb is up" }, "server-needs-a-process");
  await serve(code("health-check"), PORTS.bun, { "/healthz": "ok", "/": "Crumb" }, "health-check");
}

// --- docker -----------------------------------------------------------------

async function checkDocker() {
  if (!has("docker") || sh(["docker", "info"]).code !== 0) return skip("the Docker cards", "docker isn't running");
  const ctx = join(WORK, "image");
  mkdirSync(ctx);
  writeFileSync(join(ctx, "Dockerfile"), code("dockerfile") + "\n");
  const server = code("listen-on-port");
  ok(server.includes(`hostname: "0.0.0.0"`), "listen-on-port: binds 0.0.0.0");
  const variants = { good: server, bad: server.replace(`hostname: "0.0.0.0"`, `hostname: "127.0.0.1"`) };
  const containers: string[] = [];
  try {
    for (const [name, source] of Object.entries(variants) as [keyof typeof variants, string][]) {
      writeFileSync(join(ctx, "server.ts"), source + "\n");
      const tag = `hosting-lessons-${name}`;
      const b = sh(["docker", "build", "-q", "-t", tag, ctx]);
      if (!ok(b.code === 0, `dockerfile: docker build failed: ${b.all.slice(-400)}`)) return;
      const run = sh(["docker", "run", "-d", "--rm", "-e", "PORT=8080", "-p", `127.0.0.1:${PORTS[name]}:8080`, tag]);
      containers.push(run.out.trim());
    }
    await Bun.sleep(1500);
    const res = await fetch(`http://127.0.0.1:${PORTS.good}/`).then((r) => r.text()).catch((e) => String(e));
    same(res, "Crumb is up", "listen-on-port: on 0.0.0.0, the container answers on $PORT");
    const bad = await fetch(`http://127.0.0.1:${PORTS.bad}/`).then((r) => r.text()).catch(() => "unreachable");
    same(bad, "unreachable", "listen-on-port: on 127.0.0.1, the container doesn't answer");
  } finally {
    for (const c of containers) if (c) sh(["docker", "rm", "-f", c]);
  }

  // The disk cards run against an image tagged crumb, as they name it.
  sh(["docker", "tag", "hosting-lessons-good", "crumb"]);
  sh(["docker", "rm", "-f", "v1"]);
  sh(["docker", "volume", "rm", "-f", "crumb-data"]);
  try {
    replay("container-disk-resets");
    replay("volume-keeps-it");
  } finally {
    sh(["docker", "rm", "-f", "v1"]);
    sh(["docker", "volume", "rm", "-f", "crumb-data"]);
    sh(["docker", "rmi", "-f", "crumb", "hosting-lessons-good", "hosting-lessons-bad"]);
  }
}

// --- bind -----------------------------------------------------------------

function checkZone() {
  if (!has("named-checkzone")) return skip("the DNS cards", "named-checkzone (bind9-utils) isn't installed");
  const zone = code("zone-records") + "\n";
  writeFileSync(join(WORK, "crumb.zone"), zone);
  const good = sh(["named-checkzone", "crumb.example", "crumb.zone"]);
  same([good.code, good.out.trim()], [0, "zone crumb.example/IN: loaded serial 1\nOK"], "zone-records: named-checkzone loads it");

  const apexA = "@    IN A     203.0.113.10";
  ok(zone.includes(apexA), "zone-records: has the bare domain's A record");
  const bad = card("apex-cname").code[1];
  writeFileSync(join(WORK, "bad.zone"), zone.replace(apexA, bad));
  replay("apex-cname");
  const r = sh(["named-checkzone", "crumb.example", "bad.zone"]);
  same(r.code, 1, "apex-cname: named-checkzone exits");
}

// --- railway --------------------------------------------------------------

function checkRailway() {
  const shown = transcript("railway-limit")[0].command;
  const args = shown.split(/\s+/);
  same(args.slice(0, 4), ["railway", "usage", "limit", "set"], "railway-limit: command");
  const help = sh([join(TOOLS, "node_modules", ".bin", "railway"), "usage", "limit", "set", "--help"]);
  if (!ok(help.code === 0, `railway-limit: railway --help failed: ${help.all.slice(-300)}`)) return;
  for (const flag of args.filter((a) => a.startsWith("--"))) ok(help.out.includes(`${flag} <`), `railway-limit: the Railway CLI has no ${flag}`);
  ok(/--target <TARGET>.*workspace/.test(help.out), "railway-limit: workspace is a --target");
  ok(/--hard <HARD>\s+Hard limit in dollars/.test(help.out), "railway-limit: --hard is in dollars");
}

// --- the prices' age --------------------------------------------------------

function checkAge() {
  const age = Math.floor((Date.now() - Date.parse(`${PRICES.checked}T00:00:00Z`)) / 86_400_000);
  if (age <= MAX_AGE_DAYS) return void passed++;
  const say = `content/lessons/hosting/prices.json was checked ${age} days ago (more than ${MAX_AGE_DAYS}): open each source, update what moved, and set checked to today`;
  if (process.env.GITHUB_EVENT_NAME === "pull_request") problems.push(say);
  else console.warn(process.env.CI ? `::warning::${say}` : `warning: ${say}`);
}

// --- run ------------------------------------------------------------------

try {
  checkAge();
  checkGit();
  checkZone();
  await checkBun();
  if (installTools()) {
    checkVite();
    // Miniflare keeps a .wrangler/ cache in the current folder: keep it in WORK.
    const here = process.cwd();
    process.chdir(WORK);
    try {
      await checkMiniflare();
    } finally {
      process.chdir(here);
    }
    checkRailway();
  }
  await checkDocker();
} catch (err) {
  problems.push(`crashed: ${(err as Error).stack ?? err}`);
} finally {
  rmSync(WORK, { recursive: true, force: true });
}

for (const s of skipped) console.warn(`skipped ${s}`);
if (problems.length) {
  console.error(`${problems.length} problem(s) in the hosting lessons:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log(`hosting lessons: ${passed} checks against the real tools passed${skipped.length ? `, ${skipped.length} skipped` : ""}`);
