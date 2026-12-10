// Holds the Short to the real SQLite (bun's built-in bun:sqlite): every query
// on screen is run exactly as the notebook shows it, every printout must be
// what SQLite read back (column names, rows, order and NULLs), the rows the
// page strikes must be the rows whose test SQLite doesn't call true, and every
// claim the Lieutenant, Voss and Doris make must be so. render.ts runs this
// before it draws a frame; it can be run alone from the repo root:
//
//   bun content/shorts/lieutenant/join-equals-null/verify.ts

import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";

const short = JSON.parse(readFileSync("content/shorts/lieutenant/join-equals-null/short.json", "utf8"));
const D = short.db;
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const db = new Database(":memory:");
for (const s of D.setup) db.run(s);
function ask(sql: string) {
  const q = db.query(sql);
  const rows = q.values() as unknown[][];
  return { columns: q.columnNames, rows };
}

// Every printout, from the query text exactly as the notebook shows it.
const got: Record<string, { columns: string[]; rows: unknown[][] }> = {};
for (const [name, lines] of Object.entries(D.queries) as [string, string[]][]) {
  got[name] = ask(lines.join("\n"));
  const want = D.printouts[name];
  check(!!want, `${name}: no printout for the query`);
  if (!want) continue;
  check(same(got[name].columns, want.columns), `${name}: SQLite's columns are ${JSON.stringify(got[name].columns)}, the Short shows ${JSON.stringify(want.columns)}`);
  check(same(got[name].rows, want.rows), `${name}: SQLite returned ${JSON.stringify(got[name].rows)}, the Short shows ${JSON.stringify(want.rows)}`);
}
for (const name of Object.keys(D.printouts)) check(name in D.queries, `printout ${name} has no query on the card`);
// Every print and query action names a set the Short has.
for (const b of short.beats) for (const a of b.do ?? []) {
  if (a.kind === "print") check(a.set in D.printouts, `print of unknown set ${a.set}`);
  if (a.kind === "query") check(a.set in D.queries, `query of unknown set ${a.set}`);
}

const everyone = ask("SELECT name FROM suspects").rows.map((r) => r[0]);
const noAlibi = ask("SELECT name FROM suspects WHERE alibi IS NULL").rows.map((r) => r[0]);
const names = (rows: unknown[][]) => rows.map((r) => r[0]);

// The hook and the trap: WHERE alibi = NULL returns nothing, though some alibis are NULL.
check(got.trap.rows.length === 0, "WHERE alibi = NULL returned rows: there is no trap");
check(noAlibi.length > 0, "nobody's alibi is NULL: there is no trap");
check(same(names(got.all.rows), everyone) && got.all.rows.length === everyone.length, "the whole table on screen isn't the whole suspects table");

// "Bannister and Sloane: NULL."
const spot = short.beats.flatMap((b: any) => b.do ?? []).find((a: any) => a.kind === "spot");
check(same(spot.names, noAlibi), `the page spots ${JSON.stringify(spot.names)}, the NULL alibis are ${JSON.stringify(noAlibi)}`);
check(spot.names.every((n: string) => got.all.rows.find((r) => r[0] === n)?.[spot.cell] === null), "a spotted cell isn't NULL");
const said5 = short.beats.find((b: any) => /: NULL\./.test(b.text));
check(!!said5 && same(said5.text.split(":")[0].split(" and "), noAlibi), `"${said5?.text}" doesn't name the NULL alibis`);

// "So NULL = NULL is NULL. Not true."
check(same(got.nulleq.rows, [[null]]), "SELECT NULL = NULL isn't NULL");

// "WHERE keeps a row only if its test is true. So every row goes."
// The page strikes each row of the whole table whose test isn't 1, from db.test; that must be SQLite's test, and must strike them all.
const test = ask(D.also.test);
check(same(test.rows, D.test.rows), `the test row by row is ${JSON.stringify(test.rows)} in SQLite, the Short has ${JSON.stringify(D.test.rows)}`);
check(test.columns[1] === D.queries.trap.at(-1).replace(/^WHERE /, "").replace(/;$/, ""), "the struck test isn't the WHERE's test");
check(same(names(test.rows), names(got.all.rows)), "the test's rows aren't the printout's rows");
const kept = test.rows.filter((r) => r[1] === 1).map((r) => r[0]);
check(same(kept, names(got.trap.rows)), "the rows the page leaves unstruck aren't the rows the WHERE keeps");
check(kept.length === 0, "not every row is struck");

// "!= NULL? Same."
check(ask(D.also.notEquals.join("\n")).rows.length === 0, "WHERE alibi != NULL returns rows");
check(D.also.notEquals.join("\n") === D.queries.trap.join("\n").replace(" = NULL", " != NULL"), "the != query isn't the trap with != ");

// The fix: the last line, = NULL becomes IS NULL, nothing else changes; it finds exactly the NULL alibis.
check(same(D.queries.trap.slice(0, -1), D.queries.fix.slice(0, -1)), "the fix changes more than the last line");
check(D.queries.fix.at(-1) === D.queries.trap.at(-1).replace("= NULL", "IS NULL"), "the fix isn't = NULL turned into IS NULL");
check(same(names(got.fix.rows), noAlibi) && noAlibi.length === 2, "IS NULL doesn't find the two with no alibi");
// The lesson block and the description say the same.
check(same(short.lesson[0].code, D.queries.trap) && same(short.lesson[1].code, D.queries.fix), "the lesson's code isn't the Short's");
check(short.youtube.description.includes(D.queries.trap.join("\n")) && short.youtube.description.includes(D.queries.fix.join("\n")), "the description's SQL isn't the SQL on screen");
// "or IS NOT NULL", in the description: it finds the rest.
const notNull = ask(D.also.isNotNull.join("\n")).rows.map((r) => r[0]);
check(same([...notNull, ...noAlibi].sort(), [...everyone].sort()) && notNull.length === everyone.length - noAlibi.length, "IS NOT NULL doesn't find the rest");

// Voss: "Zero. So we all have alibis." It's what the printout says, and it's wrong.
check(got.trap.rows.length === 0 && noAlibi.length > 0, "Voss's zero isn't the trap's count, or his claim is true");

// "My dog's called Null. He isn't equal to anybody. Not even himself."
check(ask("SELECT NULL = 'Null'").rows[0][0] === null && ask("SELECT NULL = NULL").rows[0][0] === null, "NULL equals something");

// Doris reads back the count of the printout that comes in on her line, in the game's words.
const words = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const tmpl = JSON.parse(readFileSync("games/lieutenant/data/cases.json", "utf8")).stock.doris.rows as string;
for (const b of short.beats.filter((b: any) => b.who === "doris")) {
  const p = (b.do ?? []).find((a: any) => a.kind === "print");
  const n = got[p.set].rows.length;
  check(b.text === tmpl.replace("%d", String(n)), `Doris says "${b.text}" over ${n} rows (the game: "${tmpl}")`);
  check(b.say === `Records. ${words[n]} rows, Lieutenant.`, `Doris reads "${b.say}" over ${n} rows`);
}

// "Every query is real SQL": the game's own claim, held by its tests/verify_sql.ts against SQLite.
check(readFileSync("games/lieutenant/tests/check.sh", "utf8").includes("verify_sql.ts"), "the game's check no longer runs its SQL against SQLite");

if (problems.length) {
  console.error("verify: the Short would show something SQLite doesn't:\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log(`verify ok: ${Object.keys(D.queries).length + 3} queries match SQLite ${db.query("SELECT sqlite_version() AS v").get()!.v as string}, and every claim holds`);
