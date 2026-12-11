// Holds the Short to real JavaScript String.prototype.split() + RegExp.
//   bun content/shorts/regex/greedy-split-capture-group/verify.ts

import { readFileSync } from "node:fs";
import { join } from "node:path";

const short = JSON.parse(readFileSync(join(import.meta.dir, "short.json"), "utf8"));
const problems: string[] = [];
const check = (ok: boolean, msg: string) => { if (!ok) problems.push(msg); };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

for (const [k, src] of Object.entries(short.patterns) as [string, string][]) {
  const got = String(short.input).split(new RegExp(src));
  check(same(got, short.results[k]), `${k} /${src}/ gave ${JSON.stringify(got)}, short.json says ${JSON.stringify(short.results[k])}`);
}

check(short.results.trap.length === 5 && short.results.trap.includes(",") && short.results.trap.includes(";"),
  "trap must include separators and have length 5");
check(same(short.results.fix, short.want), "fix does not equal want");
check(same(short.results.alt, short.want), "alt does not equal want");

for (const k of ["title", "description"]) {
  check(!/[<>]/.test(short.youtube[k]), `YouTube ${k} contains < or >`);
}
check(short.youtube.title.length <= 70, `title is ${short.youtube.title.length} chars (max 70)`);
check(short.youtube.description.includes("https://dunderquest.com/greedy/"), "description missing game URL");

if (problems.length) {
  console.error("verify.ts:\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log(`verify.ts: all ${Object.keys(short.patterns).length} split() patterns match JavaScript RegExp`);
