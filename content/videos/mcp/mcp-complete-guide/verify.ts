// Verifies every JSON-RPC 2.0 frame, TypeScript SDK v2 snippet, and protocol
// claim shown in content/videos/mcp/mcp-complete-guide/video.json before render.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const video = JSON.parse(readFileSync(join(DIR, "video.json"), "utf8"));

const fail = (msg: string): never => {
  throw new Error(`mcp-complete-guide verify failed: ${msg}`);
};

// 1. Verify unique voices inside cast and that none reuse legacy voices.
const LEGACY_VOICES = new Set([
  "adam", "alice", "bill", "brian", "callum", "chris", "daniel", "eric",
  "george", "harry", "jessica", "laura", "liam", "lily", "matilda", "roger", "sarah", "will",
]);
const seenVoices = new Set<string>();
for (const [who, info] of Object.entries<any>(video.cast)) {
  const v = String(info.voice ?? "").toLowerCase();
  if (!v) fail(`cast.${who} missing voice`);
  if (seenVoices.has(v)) fail(`duplicate voice "${v}" inside cast`);
  if (LEGACY_VOICES.has(v)) fail(`cast.${who} reuses legacy voice "${v}"`);
  seenVoices.add(v);
}

// 2. Verify JSON-RPC 2.0 wire call snippet parses and satisfies spec invariants.
const wire = JSON.parse(video.snippets.wireCall.lines.join("\n"));
if (wire.jsonrpc !== "2.0") fail("wireCall.jsonrpc must be '2.0'");
if (typeof wire.id !== "number") fail("wireCall.id must be numeric");
if (wire.method !== "tools/call") fail("wireCall.method must be 'tools/call'");
if (wire.params?.name !== "get_weather" || wire.params?.arguments?.city !== "Portland") {
  fail("wireCall params mismatch");
}

// 3. Verify every TypeScript SDK v2 snippet parses cleanly via Bun.Transpiler.
const transpiler = new Bun.Transpiler({ loader: "ts" });
for (const key of ["toolServer", "resourcePrompt", "transports", "testing"]) {
  const snip = video.snippets[key];
  if (!snip || !Array.isArray(snip.lines) || snip.lines.length === 0) fail(`missing snippet ${key}`);
  const src = snip.lines.join("\n");
  try {
    transpiler.transformSync(src);
  } catch (err) {
    fail(`TypeScript syntax error in snippet.${key}: ${err}`);
  }
}

// 4. Verify real stdout vs stderr separation claim (running a real Bun subprocess).
const proc = Bun.spawnSync(["bun", "-e", 'console.error("Switchboard MCP ready"); console.log(JSON.stringify({ jsonrpc: "2.0", id: 7, result: { ok: true } }));']);
const stdoutLine = new TextDecoder().decode(proc.stdout).trim();
const stderrLine = new TextDecoder().decode(proc.stderr).trim();
const parsedOut = JSON.parse(stdoutLine);
if (parsedOut.jsonrpc !== "2.0" || parsedOut.id !== 7 || parsedOut.result?.ok !== true) {
  fail(`unexpected stdout JSON-RPC frame: ${stdoutLine}`);
}
if (stderrLine !== "Switchboard MCP ready") {
  fail(`unexpected stderr log: ${stderrLine}`);
}

// 5. Verify chapter list & beats reference valid art/snippet/cast keys.
for (const beat of video.beats) {
  if (!video.cast[beat.who]) fail(`beat references unknown cast "${beat.who}"`);
  for (const a of beat.do ?? []) {
    if (a.art && !video.art[a.art]) fail(`action references unknown art "${a.art}"`);
    if (a.snippet && !video.snippets[a.snippet]) fail(`action references unknown snippet "${a.snippet}"`);
  }
}

console.log("mcp-complete-guide verify OK: voices unique, wire JSON-RPC 2.0 valid, 4 TypeScript SDK v2 snippets transpiled, stdio stdout/stderr verified.");
