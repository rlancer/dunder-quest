// Holds the Short to the real SQLite (bun's built-in bun:sqlite): every query
// on screen is run exactly as the notebook shows it, every printout must be
// what SQLite read back (column names, rows, order and NULLs), and every
// claim the Lieutenant, Mrs. Sloane and Doris make must be so. render.ts runs
// this before it draws a frame; it can be run alone from the repo root:
//
//   bun content/shorts/lieutenant/join-not-in-null/verify.ts

import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";

const short = JSON.parse(readFileSync("content/shorts/lieutenant/join-not-in-null/short.json", "utf8"));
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
const names = (rows: unknown[][]) => rows.map((r) => r[0]);
const one = (sql: string) => ask(sql).rows[0][0];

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
for (const b of short.beats) for (const a of b.do ?? []) {
  if (a.kind === "print") check(a.set in D.printouts, `print of unknown set ${a.set}`);
  if (a.kind === "query") check(a.set in D.queries, `query of unknown set ${a.set}`);
  if (a.kind === "query" && a.from) check(a.from in D.queries, `edit from unknown set ${a.from}`);
}

// Who really has no alibi card: worked out without NOT IN at all.
const everyone = ask("SELECT id, name FROM suspects").rows as [number, string][];
const carded = new Set(ask("SELECT suspect_id FROM alibis").rows.map((r) => r[0]));
const noAlibi = everyone.filter(([id]) => !carded.has(id)).map(([, n]) => n);
check(same(D.noAlibi, noAlibi) && noAlibi.length === 1, `the page is told ${JSON.stringify(D.noAlibi)} have no alibi; it's ${JSON.stringify(noAlibi)}`);

// The hook and the trap: NOT IN returns nothing, though someone has no card,
// and it's the one NULL suspect_id that does it.
check(got.trap.rows.length === 0, "NOT IN returned rows: there is no trap");
check(names(got.alibis.rows).filter((v) => v === null).length === 1, "the alibi cards don't have exactly one NULL suspect_id");
db.run("CREATE TEMP TABLE alibis_saved AS SELECT * FROM alibis");
db.run("DELETE FROM alibis WHERE suspect_id IS NULL");
check(same(names(ask(D.queries.trap.join("\n")).rows), noAlibi), "without the NULL card, NOT IN doesn't find the suspect: the NULL isn't the cause");
db.run("DELETE FROM alibis");
db.run("INSERT INTO alibis SELECT * FROM alibis_saved");
check(same(ask(D.queries.alibis.join("\n")).rows, got.alibis.rows), "the alibis table wasn't put back");

// "This one has no name on it. Its suspect_id is NULL."
const spot = short.beats.flatMap((b: any) => b.do ?? []).find((a: any) => a.kind === "spot");
check(same(spot.names, [null]) && got.alibis.rows.some((r) => r[spot.cell] === null), "the spotted card isn't the NULL one");

// "Your id is 4, ma'am. NOT IN checks 4 against the list: not 1, not 2, not 3, not 5..."
const sloaneId = one(D.also.sloaneId);
check(sloaneId === 4, `Sloane's id is ${sloaneId}, not 4`);
const listed = names(got.alibis.rows).filter((v) => v !== null);
check(same(listed, [1, 2, 3, 5]), `the list's ids are ${JSON.stringify(listed)}, not 1, 2, 3, 5`);
check(D.queries.demo.join(" ").includes(`(${[...listed, "NULL"].join(", ")})`) && D.queries.demo[0].includes(`SELECT ${sloaneId} NOT IN`), "the demo isn't Sloane's id NOT IN the cards' ids");
for (const n of listed) check(one(`SELECT ${sloaneId} <> ${n}`) === 1, `${sloaneId} <> ${n} isn't true`);
// "and not NULL? Who knows! So the answer is NULL. Not true."
check(one(`SELECT ${sloaneId} <> NULL`) === null && one(`SELECT ${sloaneId} = NULL`) === null, "4 <> NULL or 4 = NULL isn't NULL");
check(same(got.demo.rows, [[null]]), "SELECT 4 NOT IN (1, 2, 3, 5, NULL) isn't NULL");
check(one(`SELECT ${sloaneId} NOT IN (${listed.join(", ")})`) === 1, "without the NULL, 4 NOT IN the list isn't true");
// The truth traps in the description: a value that's in the list gives false; one that isn't gives NULL.
check(one(D.also.oneNotIn) === 0 && short.youtube.description.includes("1 NOT IN (1, NULL) is 0"), "1 NOT IN (1, NULL) isn't 0 (false)");
check(one(D.also.fourNotIn) === null, "4 NOT IN (1, NULL) isn't NULL");

// "WHERE keeps a row only if it's true. One NULL in the list, and NOT IN is never true."
const test = ask(D.also.test).rows;
check(test.every((r) => r[1] !== 1), "NOT IN is true for some suspect");
check(same(test.filter((r) => r[1] === null).map((r) => r[0]), noAlibi), "NOT IN isn't NULL exactly for the suspect with no card");
check(test.filter((r) => r[1] === 0).length === everyone.length - noAlibi.length, "NOT IN isn't false for every suspect with a card");
check(D.queries.trap[1].includes("NOT IN"), "the blamed line isn't the NOT IN");

// The fix: NOT EXISTS finds her; the aside's IS NOT NULL list finds her too.
check(same(names(got.fix.rows), noAlibi), "NOT EXISTS doesn't find the suspect with no card");
check(same(names(got.alt.rows), noAlibi), "NOT IN without the NULLs doesn't find the suspect with no card");
check(D.queries.fix.join("\n").includes("NOT EXISTS") && D.queries.alt.join("\n").includes("IS NOT NULL"), "the fixes aren't NOT EXISTS and IS NOT NULL");
// The aside edits only the subquery's lines of the trap.
check(same(D.queries.alt.filter((l: string) => !D.queries.trap.includes(l)).length, 2), "the aside changes more than the subquery");

// "IN still finds its matches with a NULL there. It's NOT IN that breaks."
const matched = names(ask(D.also.in).rows);
check(same(matched, names(ask(D.also.inNoNull).rows)) && matched.length === everyone.length - noAlibi.length, "IN with a NULL in the list doesn't find the same matches as without it");

// The lesson block and the description say the same as the card.
check(same(short.lesson.map((l: any) => l.code), [D.queries.trap, D.queries.fix, D.queries.alt]), "the lesson's code isn't the Short's");
for (const set of ["trap", "fix", "alt"]) check(short.youtube.description.includes(D.queries[set].join("\n")), `the description's SQL isn't the ${set} on screen`);
check(short.youtube.description.includes("4 NOT IN (1, 2, 3, 5, NULL) is NULL"), "the description's demo isn't the one on screen");
check(!/[<>]/.test(short.youtube.title + short.youtube.description), "a < or > in the YouTube form");

// Mrs. Sloane: "Nothing. So we all have alibis." It's what the printout says, and it's wrong.
check(got.trap.rows.length === 0 && noAlibi.includes("Sloane"), "Sloane's claim is true, or isn't the trap's printout");

// Doris reads back the count of the printout on her line, in the game's own words.
const stock = JSON.parse(readFileSync("games/lieutenant/data/cases.json", "utf8")).stock.doris;
for (const b of short.beats.filter((b: any) => b.who === "doris")) {
  const p = (b.do ?? []).find((a: any) => a.kind === "print");
  const n = got[p.set].rows.length;
  const want = n === 0 ? stock.none : n === 1 ? stock.row : stock.rows.replace("%d", String(n));
  check(b.text === want, `Doris says "${b.text}" over ${n} rows (the game: "${want}")`);
  check(b.say.replace(/^\[[^\]]*\]\s*/, "") === want, `Doris reads "${b.say}" over ${n} rows`);
}

// "Every query is real SQL": the game's own claim, held by its tests/verify_sql.ts against SQLite.
check(readFileSync("games/lieutenant/tests/check.sh", "utf8").includes("verify_sql.ts"), "the game's check no longer runs its SQL against SQLite");

if (problems.length) {
  console.error("verify: the Short would show something SQLite doesn't:\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log(`verify ok: ${Object.keys(D.queries).length} queries on screen match SQLite ${db.query("SELECT sqlite_version() AS v").get()!.v as string}, and every claim holds`);
