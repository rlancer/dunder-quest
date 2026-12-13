// Verifies every JSON-RPC 2.0 frame, TypeScript SDK v2 snippet, and voice
// uniqueness claim in content/videos/mcp/mcp-tools-structured-outputs/video.json.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const video = JSON.parse(readFileSync(join(DIR, "video.json"), "utf8"));

const fail = (msg: string): never => {
  throw new Error(`mcp-tools-structured-outputs verify failed: ${msg}`);
};

// 1. Verify unique Switchboard voices (no legacy collisions).
const EXPECTED_VOICES: Record<string, string> = { toby: "charlie", bea: "bella", orbit: "river" };
for (const [who, expected] of Object.entries(EXPECTED_VOICES)) {
  if (video.cast?.[who]?.voice !== expected) {
    fail(`cast.${who}.voice must be "${expected}", got "${video.cast?.[who]?.voice}"`);
  }
}

// 2. Verify wireResult JSON-RPC 2.0 response and structuredContent consistency.
const wire = JSON.parse(video.snippets.wireResult.lines.join("\n"));
if (wire.jsonrpc !== "2.0" || wire.id !== 12) fail("wireResult header mismatch");
const parsedText = JSON.parse(wire.result.content[0].text);
if (
  parsedText.id !== wire.result.structuredContent.id ||
  parsedText.severity !== wire.result.structuredContent.severity ||
  parsedText.open !== wire.result.structuredContent.open
) {
  fail("wireResult text fallback does not match structuredContent");
}

// 3. Verify both protocol-error and tool-error JSON-RPC blocks parse cleanly.
const errRaw = video.snippets.errorSplit.lines.filter((l: string) => !l.trim().startsWith("//")).join("\n");
const [protoStr, toolStr] = errRaw.split(/\n\s*\n/).map((s: string) => s.trim()).filter(Boolean);
const protoErr = JSON.parse(protoStr);
const toolErr = JSON.parse(toolStr);
if (protoErr.jsonrpc !== "2.0" || protoErr.error?.code !== -32602 || "result" in protoErr) {
  fail("protocol error snippet invalid");
}
if (toolErr.jsonrpc !== "2.0" || toolErr.result?.isError !== true || "error" in toolErr) {
  fail("tool error snippet invalid");
}

// 4. Verify every TypeScript SDK v2 snippet transpiles cleanly.
const transpiler = new Bun.Transpiler({ loader: "ts" });
for (const key of ["outputSchema", "richContent", "annotations"]) {
  const snip = video.snippets[key];
  if (!snip || !Array.isArray(snip.lines) || snip.lines.length === 0) fail(`missing snippet ${key}`);
  try {
    transpiler.transformSync(snip.lines.join("\n"));
  } catch (err) {
    fail(`TypeScript syntax error in snippet.${key}: ${err}`);
  }
}

// 5. Verify beats reference valid cast, art, and snippets.
for (const beat of video.beats) {
  if (!video.cast[beat.who]) fail(`unknown cast "${beat.who}"`);
  for (const a of beat.do ?? []) {
    if (a.art && !video.art[a.art]) fail(`unknown art "${a.art}"`);
    if (a.snippet && !video.snippets[a.snippet]) fail(`unknown snippet "${a.snippet}"`);
  }
}

console.log("mcp-tools-structured-outputs verify OK: voices verified, wire JSON-RPC 2.0 valid, 3 TS snippets transpiled.");
