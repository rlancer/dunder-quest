// Holds the "Skills vs MCP vs plugins" lesson (content/lessons/ai.json) to
// the real tools. It builds the lesson's plugin out of its own cards, then:
//
//   schemas   checks plugin.json and mcp.json with the published Agent
//             Plugins 1.0.0 JSON Schemas, in Python's jsonschema.
//   claude    runs Claude Code's own `plugin validate`, then the lesson's
//             install commands in a scratch home folder, and looks for every
//             line of output the card shows.
//   mcp       points the plugin's server entry at a small MCP server here
//             and has Claude Code connect to it.
//
//     bun content/lessons/verify-plugins.ts             skips (with a warning) what isn't installed
//     bun content/lessons/verify-plugins.ts --require   fails instead of skipping (CI)
//
// Nothing here signs in or calls a model. Claude Code is installed with Bun,
// at the version below, into ~/.cache/plugin-lessons. jsonschema is imported
// from $JSONSCHEMA_PYTHON, or python3.

import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { cardIn } from "./cards.ts";
import { topicLessons } from "./lessons.ts";

const REQUIRE = process.argv.includes("--require");
const CLAUDE_CODE = "2.1.358";
const SCHEMAS = "https://agent-plugins.org/schemas/1.0.0";
const PYTHON = process.env.JSONSCHEMA_PYTHON ?? "python3";

const bank = topicLessons("ai")!;
const lines = (id: string) => cardIn(bank, id).code;
const code = (id: string) => lines(id).join("\n") + "\n";
const WORK = mkdtempSync(join(tmpdir(), "plugin-lessons-"));
const HOME = join(WORK, "home");
const MARKET = join(WORK, "our-plugins");
const PLUGIN = join(MARKET, "bike-shop");

const problems: string[] = [];
const skipped: string[] = [];
let passed = 0;
function ok(cond: unknown, what: string): boolean {
  if (cond) passed++;
  else problems.push(what);
  return Boolean(cond);
}
function skip(what: string, why: string) {
  if (REQUIRE) problems.push(`${what}: ${why}`);
  else skipped.push(`${what}: ${why}`);
}
async function sh(cmd: string[], opts: { cwd?: string; env?: Record<string, string>; stdin?: string } = {}) {
  const p = Bun.spawn(cmd, { cwd: opts.cwd ?? WORK, env: opts.env ?? process.env, stdin: opts.stdin === undefined ? "ignore" : Buffer.from(opts.stdin), stdout: "pipe", stderr: "pipe" });
  const [out, err, status] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
  return { status, out, all: out + err };
}

/** The files the folder card draws, as paths inside the plugin. */
function treeFiles(): string[] {
  const open: string[] = [];
  const files: string[] = [];
  for (const line of lines("plugin-folder").slice(2)) {
    const [, indent, name] = line.replace(/\s+#.*$/, "").match(/^((?:│   |    )*)[├└]── (.+)$/)!;
    open.length = indent.length / 4;
    if (name.endsWith("/")) open.push(name.slice(0, -1));
    else files.push([...open, name].join("/"));
  }
  return files;
}

const manifest = JSON.parse(code("plugin-manifest"));
const portable = { $schema: `${SCHEMAS}/plugin.schema.json`, name: manifest.name };
function buildPlugin() {
  const contents: Record<string, string> = {
    ".claude-plugin/plugin.json": code("plugin-manifest"),
    "mcp.json": code("plugin-mcp-json"),
    "plugin.json": JSON.stringify(portable, null, 2),
    "skills/handle-return/SKILL.md": code("skill-uses-mcp"),
  };
  ok(JSON.stringify(treeFiles().sort()) === JSON.stringify(Object.keys(contents).sort()), `plugin-folder draws ${treeFiles()}`);
  contents["../.claude-plugin/marketplace.json"] = JSON.stringify({
    name: "our-plugins", owner: { name: "The bike shop" }, description: "Our plugins.", plugins: [{ name: "bike-shop", source: "./bike-shop" }],
  });
  for (const [path, text] of Object.entries(contents)) {
    mkdirSync(dirname(join(PLUGIN, path)), { recursive: true });
    writeFileSync(join(PLUGIN, path), text);
  }
  mkdirSync(HOME, { recursive: true });
}

async function checkSchemas() {
  if ((await sh([PYTHON, "-I", "-c", "import jsonschema"])).status !== 0) return skip("Agent Plugins schemas", `${PYTHON} can't import jsonschema`);
  const jobs: { schema: unknown; value: unknown; what: string }[] = [];
  for (const [file, value] of [["plugin", portable], ["mcp", JSON.parse(code("plugin-mcp-json"))]] as const) {
    ok((value as any).$schema === `${SCHEMAS}/${file}.schema.json`, `${file}.json names the ${file} schema`);
    const res = await fetch(`${SCHEMAS}/${file}.schema.json`).catch((err) => err as Error);
    if (res instanceof Error || !res.ok) return skip("Agent Plugins schemas", `couldn't fetch ${file}.schema.json: ${res instanceof Error ? res.message : res.status}`);
    jobs.push({ schema: await res.json(), value, what: `${file}.json` });
  }
  const r = await sh([PYTHON, "-I", "-c", `
import json, sys
from jsonschema import Draft202012Validator as V
for j in json.load(sys.stdin):
    for e in V(j["schema"]).iter_errors(j["value"]): print(j["what"] + ":", e.message)
`], { stdin: JSON.stringify(jobs) });
  ok(r.status === 0 && r.out === "", `Agent Plugins 1.0.0 refuses the lesson's plugin: ${r.all}`);
}

async function installClaude(): Promise<string | null> {
  const pkg = `@anthropic-ai/claude-code-${process.platform}-${process.arch}`;
  const dir = join(homedir(), ".cache", "plugin-lessons", CLAUDE_CODE);
  const bin = join(dir, "node_modules", pkg, "claude");
  if (!existsSync(bin)) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "plugin-lessons", private: true, dependencies: { [pkg]: CLAUDE_CODE } }));
    const r = await sh([process.execPath, "install"], { cwd: dir });
    if (r.status !== 0 || !existsSync(bin)) return skip("Claude Code", `bun install failed: ${r.all.slice(-400)}`), null;
  }
  return bin;
}

/** Just enough of an MCP server for a client to connect and list one tool. */
function ordersServer() {
  return Bun.serve({
    port: 0, hostname: "127.0.0.1",
    async fetch(req) {
      if (req.method !== "POST") return new Response(null, { status: 405 });
      const msg: any = await req.json();
      if (msg.id === undefined) return new Response(null, { status: 202 });
      const result = msg.method === "initialize"
        ? { protocolVersion: msg.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: "orders", version: "1.0.0" } }
        : msg.method === "tools/list"
          ? { tools: [{ name: "find_order", description: "Look up an order.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } }] }
          : msg.method === "ping" ? {} : null;
      return Response.json(result ? { jsonrpc: "2.0", id: msg.id, result } : { jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: "Method not found" } });
    },
  });
}

async function checkClaude(bin: string) {
  // A clean environment: a home folder of its own, no account, no traffic it doesn't need.
  const env = { PATH: process.env.PATH!, HOME, CLAUDE_CONFIG_DIR: join(HOME, ".claude"), CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1", NO_COLOR: "1" };
  const claude = (...args: string[]) => sh([bin, ...args], { env });

  const valid = await claude("plugin", "validate", "--strict", PLUGIN);
  ok(valid.status === 0, `claude plugin validate: ${valid.all}`);
  ok(valid.all.includes(`${manifest.name}:handle-return`), `the skill isn't called /${manifest.name}:handle-return: ${valid.all}`);

  // The install card, command by command; every line of output it shows must be printed.
  let last = "";
  for (const line of lines("plugin-install")) {
    if (line.startsWith("$ claude ")) {
      const r = await claude(...line.slice(9).split(" "));
      last = r.out;
      ok(r.status === 0, `\`${line.slice(2)}\` failed: ${r.all}`);
    } else ok(last.split("\n").includes(line), `plugin-install shows "${line}", but Claude Code ${CLAUDE_CODE} prints:\n${last}`);
  }
  // Claude Code's estimate isn't a fixed number: the same version said 34 online and 54 offline (December 2026), and the
  // models count the skill's name and description as 49. So hold it to the lesson's "roughly", not to a figure.
  const cost = Number(last.match(/Always-on:\s+~(\d+) tok/)?.[1]);
  ok(cost >= 25 && cost <= 75, `the lesson says about 50 tokens a session, estimated as 34 or 54; details says ${cost}`);

  // The same entry, with a real server at the other end.
  const server = ordersServer();
  try {
    writeFileSync(join(PLUGIN, "mcp.json"), code("plugin-mcp-json").replace("https://mcp.bikeshop.example/mcp", `http://127.0.0.1:${server.port}/mcp`));
    const list = await claude("mcp", "list");
    ok(/plugin:bike-shop:orders: .*✔ Connected/.test(list.out), `Claude Code didn't connect to the plugin's server: ${list.all}`);
  } finally {
    server.stop(true);
  }
}

try {
  buildPlugin();
  const [bin] = await Promise.all([installClaude(), checkSchemas()]);
  if (bin) await checkClaude(bin);
} catch (err) {
  problems.push(`crashed: ${(err as Error).stack ?? err}`);
} finally {
  rmSync(WORK, { recursive: true, force: true });
}
for (const s of skipped) console.warn(`skipped ${s}`);
if (problems.length) {
  console.error(`${problems.length} problem(s) in the plugins lesson:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log(`plugins lesson: ${passed} checks against the real tools passed${skipped.length ? `, ${skipped.length} skipped` : ""}`);
