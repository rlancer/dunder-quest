// Holds the Short to the real thing: runs both versions of the code it shows,
// on every example it shows, in Node, and demands the answers it shows. Also
// checks the code is the daily review it says it is (content/daily/reviews.ts),
// and what the talk claims: zero is falsy, and ?? steps in only for null and undefined.
//
//   bun content/shorts/javascript/flatmates-or-vs-nullish/verify.ts   (render.ts runs it)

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
const node = (source: string) => {
  const r = spawnSync("node", ["-e", source], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
  return JSON.parse(r.stdout);
};

const review = reviews.find((r) => r.id === short.review)!;
same("the bug is the review's code", short.programs.bug.join("\n"), review.code);
same("the fix is the review's fix", short.programs.fix.join("\n"), review.fix);
same("the examples are the review's", short.examples.map((e: any) => [e.call, e.want]), review.tests.map((t) => [t[0], t[1]]));
for (const name of ["bug", "fix"]) {
  const calls = short.examples.map((e: any) => e.call).join(", ");
  same(`${name} in Node`, node(`${short.programs[name].join("\n")}\nconsole.log(JSON.stringify([${calls}]))`), short.examples.map((e: any) => e[name]));
}
same("zero is falsy", node("console.log(Boolean(0))"), false);
same("?? steps in for null and undefined only",
  node('console.log(JSON.stringify([null, undefined, 0, "", false, NaN].map((x) => (x ?? "used") === "used")))'), [true, true, false, false, false, false]);

if (fails.length) {
  console.error("verify: the Short disagrees with Node:\n" + fails.join("\n"));
  process.exit(1);
}
console.log("verify: everything the Short shows is what Node does");
