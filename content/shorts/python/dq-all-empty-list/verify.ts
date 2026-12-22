// Holds the Short to the real thing: runs both versions of the code it shows,
// on every example it shows, in Python, and demands the answers it shows. Also
// checks the code is the daily review it says it is (content/daily/reviews.ts),
// and what the talk claims: an empty list is falsy, and all() of one is True.
//
//   bun content/shorts/python/dq-all-empty-list/verify.ts   (render.ts runs it)

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { reviews } from "../../../daily/reviews.ts";

const short = JSON.parse(readFileSync(join(import.meta.dir, "short.json"), "utf8"));
const fails: string[] = [];
const same = (what: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`  ${ok ? "ok  " : "FAIL"} ${what}: ${JSON.stringify(got)}`);
  if (!ok) fails.push(`${what}: got ${JSON.stringify(got)}, the Short says ${JSON.stringify(want)}`);
};
const python = (source: string) => {
  const r = spawnSync("python3", ["-I", "-W", "error", "-c", source], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
  return r.stdout.trim().split("\n");
};
const py = (x: unknown) => (x === true ? "True" : x === false ? "False" : String(x));

const review = reviews.find((r) => r.id === short.review)!;
same("the bug is the review's code", short.programs.bug.join("\n"), review.code);
same("the fix is the review's fix", short.programs.fix.join("\n"), review.fix);
same("the examples are the review's", short.examples.map((e: any) => [e.call, e.want]), review.tests.map((t) => [t[0], py(t[1])]));
for (const name of ["bug", "fix"]) {
  const calls = short.examples.map((e: any) => `print(${e.call})`).join("\n");
  same(`${name} in Python`, python(`${short.programs[name].join("\n")}\n${calls}`), short.examples.map((e: any) => e[name]));
}
same("all([]), bool([])", python("print(all([]))\nprint(bool([]))"), ["True", "False"]);
for (const block of short.lesson) {
  const [call, says] = block.code.at(-1).split("  # ");
  same(`the lesson's ${block.label}`, python(`${block.code.slice(0, -1).join("\n")}\nprint(${call})`), [says]);
}

if (fails.length) {
  console.error("verify: the Short disagrees with Python:\n" + fails.join("\n"));
  process.exit(1);
}
console.log("verify: everything the Short shows is what Python does");
