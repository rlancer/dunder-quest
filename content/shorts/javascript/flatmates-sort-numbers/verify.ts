// Runs every line the Short's console shows (the preamble that's on screen
// from the first frame, then every line typed) through one real Node REPL
// session (`node -i`, the same prompt the console shows, so an array comes
// back as [ 1, 10, 2 ] and a string quoted), in the same order, and demands
// that the REPL prints exactly the answer the Short shows under each. The
// lines and answers are read from short.json, which page.html draws from too.
// Then it checks the claims the talk makes that no answer shows on its own:
// the default sort is the order of the numbers' strings, and toSorted() left
// owed exactly as it was.
//
//   bun content/shorts/javascript/flatmates-sort-numbers/verify.ts   (render.ts runs it)

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const typed: { code: string; out: string }[] = [
  ...(short.preamble ?? []),
  ...short.beats.flatMap((b: any) => (b.do ?? []).filter((a: any) => a.kind === "type")),
];
if (typed.length < 2) throw new Error("nothing typed");

// One REPL session, every line in order. With its input piped, the REPL
// doesn't echo it: it prints "> " and then the answer.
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

// The claims, each run as its own node program.
const claims: [string, string][] = [
  // "sort turns every number into a string, and compares them like words"
  ["const a = [1, 10, 2, 25, 100]; JSON.stringify(a.slice().sort()) === JSON.stringify(a.map(String).sort().map(Number))", "the default sort is the strings' order"],
  // sort() returns the same array it changed
  ["const a = [1, 10, 2, 25, 100]; a.sort() === a", "sort() returns the array itself"],
  // the description's spelling of the fix, a plain function, and the title's [1, 10, 2].sort()
  ["JSON.stringify([1, 10, 2, 25, 100].sort(function (a, b) { return a - b })) === '[1,2,10,25,100]' && JSON.stringify([1, 10, 2].sort()) === '[1,10,2]'", "the description's code"],
  // toSorted() returns a new array and leaves the original alone
  ["const a = [100, 25, 10, 2, 1]; const b = a.toSorted((x, y) => x - y); b !== a && JSON.stringify(a) === '[100,25,10,2,1]'", "toSorted() leaves the original alone"],
];
for (const [code, what] of claims) {
  const out = spawnSync("node", ["--print", code], { encoding: "utf8" }).stdout.trim();
  console.log(`  ${out === "true" ? "ok  " : "FAIL"} ${what}`);
  if (out !== "true") fails.push(`${what}: node says ${out}`);
}

if (fails.length) {
  console.error(`verify: the Short disagrees with Node ${version}:\n` + fails.join("\n"));
  process.exit(1);
}
console.log(`verify: all ${typed.length} lines answer as Node ${version}'s REPL does, and its claims hold`);
