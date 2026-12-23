// The truth check for every Short made from a daily code review. A Short's
// verify.ts is one line, `import "../../daily-review.ts"`, and render.ts runs it.
// It runs both versions of the code on screen, on every example on screen, in
// the real thing (Node, Python or SQLite) and demands the answers shown, checks
// all of it against the review in content/daily/reviews.ts, and runs the
// Short's `claims`: what the talk says, as [code, answer].

import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { literal } from "../../site/pages/daily.ts";
import { type Result, reviews } from "../daily/reviews.ts";

const short = JSON.parse(readFileSync(join(dirname(process.argv[1]), "short.json"), "utf8"));
const review = reviews.find((r) => r.id === short.review);
if (!review) throw new Error(`no review called ${short.review}`);
const fails: string[] = [];
const same = (what: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`  ${ok ? "ok  " : "FAIL"} ${what}: ${JSON.stringify(got)}`);
  if (!ok) fails.push(`${what}: got ${JSON.stringify(got)}, the Short says ${JSON.stringify(want)}`);
};

/** What each input gives, written the way the Short writes it. */
function run(code: string, inputs: string[]): string[] {
  const { topic } = review!;
  let values: Result[];
  if (topic === "sql") {
    const db = new Database(":memory:");
    values = inputs.map((rows) => db.query(`WITH ${review!.table} AS (VALUES ${rows}) ${code}`).values()[0][0] as Result);
    db.close();
  } else {
    const command = topic === "python"
      ? ["python3", "-I", "-W", "error", "-c", `import json\n${code}\nprint(json.dumps([${inputs.join(", ")}]))`]
      : ["node", "-e", `${code}\nconsole.log(JSON.stringify([${inputs.join(", ")}]))`];
    const r = Bun.spawnSync(command);
    if (!r.success) throw new Error(r.stderr.toString());
    values = JSON.parse(r.stdout.toString());
  }
  return values.map((v) => literal(topic, v));
}

same("the language", short.language, review.topic);
same("the table", short.table, review.topic === "sql" ? review.table : undefined);
same("the code is the review's", short.programs.bug.join("\n"), review.code);
same("the fix is the review's", short.programs.fix?.join("\n"), review.fix);
same("the examples are the review's", short.examples.map((e: any) => [e.call, e.want]), review.tests.map((t) => [t[0], literal(review.topic, t[1])]));
const calls = short.examples.map((e: any) => e.call);
for (const name of Object.keys(short.programs)) {
  same(`${name}, run for real`, run(short.programs[name].join("\n"), calls), short.examples.map((e: any) => e[name]));
}
for (const [code, answer] of short.claims ?? []) {
  same(code, review.topic === "sql"
    ? [literal("sql", new Database(":memory:").query(code).values()[0][0] as Result)] : run("", [code]), [answer]);
}
// The lesson on the site is the code on screen.
same("the lesson", short.lesson.map((b: any) => b.code), [short.programs.bug, ...(short.programs.fix ? [short.programs.fix] : [])]);

if (fails.length) {
  console.error("verify: the Short disagrees with the real thing:\n" + fails.join("\n"));
  process.exit(1);
}
console.log(`verify: everything ${short.review} shows is true`);
