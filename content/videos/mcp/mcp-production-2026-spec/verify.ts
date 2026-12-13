// Verifies Episode 5 voices, JSON-RPC 2.0 caching/subscription/MRTR/Tasks wire frames, and OAuth TypeScript snippet.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const video = JSON.parse(readFileSync(join(DIR, "video.json"), "utf8"));
const fail = (msg: string): never => { throw new Error(`mcp-production-2026-spec verify failed: ${msg}`); };

const EXPECTED = { toby: "charlie", bea: "bella", orbit: "river" };
for (const [who, voice] of Object.entries(EXPECTED)) {
  if (video.cast?.[who]?.voice !== voice) fail(`cast.${who}.voice must be ${voice}`);
}

const parseBlocks = (lines: string[]) =>
  lines.filter((l) => !l.trim().startsWith("//")).join("\n").split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean).map((s) => JSON.parse(s));

const [cacheRes, subAck] = parseBlocks(video.snippets.cacheSub.lines);
if (cacheRes.jsonrpc !== "2.0" || cacheRes.result?._meta?.cache?.ttlMs !== 30000 || !cacheRes.result?.nextCursor) {
  fail("cacheRes snippet invalid");
}
if (subAck.jsonrpc !== "2.0" || subAck.method !== "notifications/subscriptions/acknowledged" || "id" in subAck) {
  fail("subAck notification must not carry id");
}

const [mrtr, task] = parseBlocks(video.snippets.mrtrTasks.lines);
if (mrtr.result?.resultType !== "input_required" || !mrtr.result?.continuationToken) fail("MRTR snippet invalid");
if (task.result?.resultType !== "task" || !task.result?.task?.taskId) fail("Tasks snippet invalid");

const transpiler = new Bun.Transpiler({ loader: "ts" });
transpiler.transformSync(video.snippets.oauthFlow.lines.join("\n"));

for (const beat of video.beats) {
  if (!video.cast[beat.who]) fail(`unknown cast ${beat.who}`);
  for (const a of beat.do ?? []) {
    if (a.art && !video.art[a.art]) fail(`unknown art ${a.art}`);
    if (a.snippet && !video.snippets[a.snippet]) fail(`unknown snippet ${a.snippet}`);
  }
}
console.log("mcp-production-2026-spec verify OK");
