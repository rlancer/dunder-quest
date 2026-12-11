// Holds the Short to real SQLite (bun:sqlite): every query shown in the
// notebook runs verbatim, every printout matches SQLite byte for byte, and
// every claim Lt. Colonna, Mr. Voss and Doris make holds.
//
//   bun content/shorts/sql/join-nulls-order-by/verify.ts

import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";

const short = JSON.parse(readFileSync("content/shorts/sql/join-nulls-order-by/short.json", "utf8"));
const D = short.db;
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const db = new Database(":memory:");
for (const s of D.setup) db.run(s);
function ask(sql: string) {
  const q = db.query(sql);
  return { columns: q.columnNames, rows: q.values() as unknown[][] };
}

const got: Record<string, { columns: string[]; rows: unknown[][] }> = {};
for (const [name, lines] of Object.entries(D.queries) as [string, string[]][]) {
  got[name] = ask(lines.join("\n"));
  const want = D.printouts[name];
  check(!!want, `${name}: no printout for query`);
  if (!want) continue;
  check(same(got[name].columns, want.columns), `${name}: columns ${JSON.stringify(got[name].columns)} != ${JSON.stringify(want.columns)}`);
  check(same(got[name].rows, want.rows), `${name}: rows ${JSON.stringify(got[name].rows)} != ${JSON.stringify(want.rows)}`);
}

// The real earliest non-NULL arrival.
const nonNull = ask("SELECT suspect, arrived_min FROM entries").rows.filter((r) => r[1] !== null) as [string, number][];
nonNull.sort((a, b) => a[1] - b[1]);
check(same(D.earliest, nonNull[0]), `earliest is ${JSON.stringify(nonNull[0])}, short.json says ${JSON.stringify(D.earliest)}`);

// Trap: ASC puts Voss (NULL) on top.
check(same(got.trap.rows, [["Voss", null]]), `trap didn't put Voss (NULL) first: ${JSON.stringify(got.trap.rows)}`);
check(got.all.rows[0][0] === "Voss" && got.all.rows[0][1] === null, "all-rows sort didn't put Voss (NULL) at row 0");

// Fixes: NULLS LAST and IS NOT NULL both return Bannister, 12.
check(same(got.fix.rows, [D.earliest]), `NULLS LAST returned ${JSON.stringify(got.fix.rows)}`);
check(same(got.alt.rows, [D.earliest]), `IS NOT NULL returned ${JSON.stringify(got.alt.rows)}`);

// Lesson and description stay in sync with screen SQL, and obey YouTube limits.
check(same(short.lesson.map((l: any) => l.code), [D.queries.trap, D.queries.fix, D.queries.alt]), "lesson code differs from queries");
for (const k of ["trap", "fix", "alt"]) {
  check(short.youtube.description.includes(D.queries[k].join("\n")), `description missing ${k} SQL`);
}
check(!/[<>]/.test(short.youtube.title + short.youtube.description), "a < or > in YouTube title/description");
check(short.youtube.title.length <= 70, `title is ${short.youtube.title.length} chars (max 70)`);

// Doris's stock phrasing matches games/lieutenant/data/cases.json.
const stock = JSON.parse(readFileSync("games/lieutenant/data/cases.json", "utf8")).stock.doris;
for (const b of short.beats.filter((b: any) => b.who === "doris")) {
  const p = (b.do ?? []).find((a: any) => a.kind === "print");
  const n = got[p.set].rows.length;
  const want = n === 0 ? stock.none : n === 1 ? stock.row : stock.rows.replace("%d", String(n));
  check(b.text === want, `Doris says "${b.text}" over ${n} rows (game: "${want}")`);
}

if (problems.length) {
  console.error("verify failed:\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log(`verify ok: ${Object.keys(D.queries).length} queries match SQLite ${db.query("SELECT sqlite_version() AS v").get()!.v as string}`);
