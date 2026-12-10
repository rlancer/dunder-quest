// Runs every line the Short types into its console through the real Node
// REPL (`node -i`, the same prompt the console shows, so a string answer
// comes back quoted, '0.30') and demands that the REPL prints exactly the
// answer the Short shows under it. The lines and answers are read from
// short.json, which page.html draws from too. Then it checks the two claims
// the talk makes that no line shows: Python gives the same 0.1 + 0.2 (real
// python3), and the bill is 30 whole pennies, exactly 0.3 when divided.
//
//   bun content/shorts/javascript/flatmates-point-one-plus-point-two/verify.ts   (render.ts runs it)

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

// "Python does the same."
const first = typed.find((x) => x.code === "0.1 + 0.2");
if (!first) fails.push("the Short never types 0.1 + 0.2");
const py = spawnSync("python3", ["-c", "print(0.1 + 0.2); print(0.1 + 0.2 == 0.3)"], { encoding: "utf8" });
const pyOut = py.stdout.trim().split("\n");
const pyOk = py.status === 0 && first && pyOut[0] === first.out && pyOut[1] === "False";
console.log(`  ${pyOk ? "ok  " : "FAIL"} python3: 0.1 + 0.2 -> ${pyOut[0]}, == 0.3 -> ${pyOut[1]}`);
if (!pyOk) fails.push(`python3 says ${pyOut.join(", ")}: not what the Short claims ("Python does the same")`);

// The bill on the wall is in whole pennies, and adds up to the 30p the
// pennies line uses; "Thirty pence, exactly" is 30 / 100 printed by node.
const pennies = short.bill.reduce((s: number, [, p]: [string, string]) => s + parseInt(p, 10), 0);
const exact = spawnSync("node", ["--print", "10 + 20 === 30 && 30 / 100 === 0.3 && Number.isSafeInteger(30)"], { encoding: "utf8" }).stdout.trim();
const billOk = pennies === 30 && exact === "true";
console.log(`  ${billOk ? "ok  " : "FAIL"} the bill: ${pennies}p in whole pennies, node says ${exact}`);
if (!billOk) fails.push(`the bill adds up to ${pennies}p, node says ${exact}`);

if (fails.length) {
  console.error(`verify: the Short disagrees with Node ${version} or python3:\n` + fails.join("\n"));
  process.exit(1);
}
console.log(`verify: all ${typed.length} lines answer as Node ${version}'s REPL does, and python3 agrees on 0.1 + 0.2`);
