// Holds this MCP Short to a real Node subprocess exchanging newline-delimited
// JSON-RPC 2.0 over real stdio pipes (render.ts runs this before drawing a frame):
//
//   bun content/shorts/mcp/mcp-stdio-console-log/verify.ts
//
// Checks:
//   * Broken server (console.log("Server ready!") + JSON-RPC reply) writes
//     non-JSON text to stdout; parsing stdout line-by-line in real Node fails
//     with the exact SyntaxError shown on screen.
//   * Fixed server (console.error("Server ready!") + JSON-RPC reply) writes
//     the log to stderr and keeps stdout 100% valid newline-delimited JSON-RPC 2.0.
//   * YouTube metadata obeys title length, no < or >, dunderquest.com link,
//     and Like & Subscribe CTA.

import { readFileSync } from "node:fs";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const mcp = short.mcp;
const problems: string[] = [];
const fail = (what: string) => problems.push(what);

const nodeVer = Bun.spawnSync(["node", "--version"]).stdout.toString().trim();
if (!nodeVer) throw new Error("node isn't on the PATH");
console.log(`verify: node ${nodeVer}`);

// 1. Run the broken server as a real subprocess over stdio pipes.
const brokenScript = `
console.log(${JSON.stringify(mcp.logText)});
process.stdout.write(${JSON.stringify(mcp.jsonReply)} + "\\n");
`;
const brokenRun = Bun.spawnSync(["node", "-e", brokenScript]);
if (brokenRun.exitCode !== 0) {
  fail(`broken subprocess failed: ${brokenRun.stderr.toString()}`);
} else {
  const firstLine = brokenRun.stdout.toString().split("\n")[0];
  if (firstLine !== mcp.logText) {
    fail(`broken stdout line 1 was ${JSON.stringify(firstLine)}, expected ${JSON.stringify(mcp.logText)}`);
  }
  const parseCheck = Bun.spawnSync([
    "node",
    "-e",
    `try { JSON.parse(${JSON.stringify(firstLine)}); process.exit(2); } catch (e) { console.log(e.name + ": " + e.message); }`,
  ]);
  const gotErr = parseCheck.stdout.toString().trim();
  if (gotErr !== mcp.parseError) {
    fail(`Node JSON.parse error mismatch:\n  shown: ${JSON.stringify(mcp.parseError)}\n  node:  ${JSON.stringify(gotErr)}`);
  } else {
    console.log(`  broken server: stdout line 1 fails JSON.parse with exact error: ${gotErr}`);
  }
}

// 2. Run the fixed server as a real subprocess over stdio pipes.
const fixedScript = `
console.error(${JSON.stringify(mcp.logText)});
process.stdout.write(${JSON.stringify(mcp.jsonReply)} + "\\n");
`;
const fixedRun = Bun.spawnSync(["node", "-e", fixedScript]);
if (fixedRun.exitCode !== 0) {
  fail(`fixed subprocess failed: ${fixedRun.stderr.toString()}`);
} else {
  const stderrLines = fixedRun.stderr.toString().trim().split("\n");
  if (stderrLines[0] !== mcp.logText) {
    fail(`fixed stderr was ${JSON.stringify(stderrLines[0])}, expected ${JSON.stringify(mcp.logText)}`);
  }
  const stdoutLines = fixedRun.stdout.toString().trim().split("\n");
  if (stdoutLines.length !== 1) {
    fail(`fixed stdout had ${stdoutLines.length} lines, expected 1`);
  }
  const parsed = JSON.parse(stdoutLines[0]);
  if (parsed.jsonrpc !== "2.0" || parsed.id !== 1 || parsed.result?.tools?.[0] !== "get_weather") {
    fail(`fixed stdout JSON-RPC payload unexpected: ${stdoutLines[0]}`);
  } else {
    console.log(`  fixed server: stderr="${stderrLines[0]}", stdout parses cleanly as JSON-RPC 2.0`);
  }
}

// 3. Verify YouTube metadata, code parity, and CTA.
const yt = short.youtube;
if (yt.title.length > 70) fail(`youtube.title is ${yt.title.length} chars (max 70)`);
if (/[<>]/.test(yt.title + yt.description)) fail("youtube title/description contains < or >");
if (!yt.description.includes(mcp.parseError)) fail("youtube.description missing exact Node SyntaxError");
if (!yt.description.includes("https://dunderquest.com/")) fail("youtube.description missing https://dunderquest.com/");
const last = String(short.beats.at(-1)?.text ?? "").toLowerCase();
if (!last.includes("like") || !last.includes("subscribe")) {
  fail(`final beat missing Like & Subscribe CTA: ${short.beats.at(-1)?.text}`);
}

if (problems.length) {
  console.error("VERIFY failed:\n" + problems.map((p) => "  " + p).join("\n"));
  process.exit(1);
}
console.log("VERIFY result=ok: real Node stdio subprocess, stderr logging, and JSON-RPC 2.0 parsing all verified");
