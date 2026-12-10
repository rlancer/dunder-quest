// Runs every line the Short types into its console through the real Node
// REPL (`node -i`, the same prompt the console shows) and demands that the REPL
// prints exactly the answer the Short shows under it. The lines and answers
// are read from short.json, which page.html draws from too.
//
//   bun content/shorts/javascript/flatmates-double-vs-triple-equals/verify.ts   (render.ts runs it)

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const typed: { code: string; out: string }[] = short.beats.flatMap((b: any) => (b.do ?? []).filter((a: any) => a.kind === "type"));
if (!typed.length) throw new Error("nothing typed");

// One REPL session, every line in the order the Short types them. With its
// input piped, the REPL doesn't echo it: it prints "> " and then the answer.
const r = spawnSync("node", ["-i"], {
  input: typed.map((x) => x.code).join("\n") + "\n.exit\n",
  encoding: "utf8",
  env: { ...process.env, NODE_DISABLE_COLORS: "1", NODE_REPL_HISTORY: "" },
});
if (r.status !== 0) throw new Error(`node -i failed: ${r.stderr}`);
const answers = r.stdout.split("\n").filter((l) => l.startsWith("> ") && l.length > 2).map((l) => l.slice(2));

const version = spawnSync("node", ["--version"], { encoding: "utf8" }).stdout.trim();
const fails: string[] = [];
if (answers.length !== typed.length) fails.push(`the REPL gave ${answers.length} answers for ${typed.length} lines:\n${r.stdout}`);
typed.forEach((x, i) => {
  const got = answers[i];
  const ok = got === x.out;
  console.log(`  ${ok ? "ok  " : "FAIL"} > ${x.code}  ->  ${got}${ok ? "" : `  (the Short shows ${x.out})`}`);
  if (!ok) fails.push(`> ${x.code}: node says ${got}, the Short shows ${x.out}`);
});

// Every claim the talk makes about a line is one of those lines' answers,
// so checking the answers checks the claims; the stamps are checked by the
// page against the browser's own JavaScript as well.
if (fails.length) {
  console.error(`verify: the Short disagrees with Node ${version}:\n` + fails.join("\n"));
  process.exit(1);
}
console.log(`verify: all ${typed.length} lines answer as Node ${version}'s REPL does`);
