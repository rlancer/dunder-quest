// Holds the Short to the real SQLite (bun's built-in bun:sqlite): every query
// on screen is run exactly as the notebook shows it, every printout must be
// what SQLite read back (column headers, rows, order and NULLs), the rule card
// is tried on the same tables, and every claim the Lieutenant, Mrs. Sloane and
// Doris make must be so. render.ts runs this before it draws a frame; it can
// be run alone from the repo root:
//
//   bun content/shorts/lieutenant/join-count-star-vs-column/verify.ts

import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";

const short = JSON.parse(readFileSync("content/shorts/lieutenant/join-count-star-vs-column/short.json", "utf8"));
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

// Every printout, from the SQL text exactly as the notebook shows it (and the
// join before GROUP BY, which the page prints under its own label).
const sqlOf: Record<string, string> = { trap: D.queries.trap.join("\n"), fix: D.queries.fix.join("\n"), joined: D.joined };
const got: Record<string, { columns: string[]; rows: unknown[][] }> = {};
for (const [name, sql] of Object.entries(sqlOf)) {
  got[name] = ask(sql);
  const want = D.printouts[name];
  check(!!want, `${name}: no printout for the query`);
  if (!want) continue;
  check(same(got[name].columns, want.columns), `${name}: SQLite's columns are ${JSON.stringify(got[name].columns)}, the Short shows ${JSON.stringify(want.columns)}`);
  check(same(got[name].rows, want.rows), `${name}: SQLite returned ${JSON.stringify(got[name].rows)}, the Short shows ${JSON.stringify(want.rows)}`);
}
for (const name of Object.keys(D.printouts)) check(name in sqlOf, `printout ${name} has no query`);
for (const b of short.beats) for (const a of b.do ?? []) {
  if (a.kind === "print") check(a.set in D.printouts, `print of unknown set ${a.set}`);
  if (a.kind === "query") check(a.set in D.queries || a.set === "rule", `query of unknown set ${a.set}`);
}

// The real number of calls each suspect made, from the calls table alone: the
// page's countsRight check compares the printout with db.calls.
const everyone = ask("SELECT name FROM suspects").rows.map((r) => r[0] as string);
const made: Record<string, number> = Object.fromEntries(everyone.map((n) => [n, 0]));
for (const [caller, n] of ask(D.truth).rows) made[caller as string] = n as number;
check(same(Object.keys(D.calls).sort(), [...everyone].sort()) && everyone.every((n) => D.calls[n] === made[n]),
  `db.calls is ${JSON.stringify(D.calls)}, the calls table says ${JSON.stringify(made)}`);
const suspect = D.suspect;
check(made[suspect] === 0, `${suspect} made ${made[suspect]} calls, not none`);

// The trap: every suspect listed once, and the one with no calls counted as 1.
const counts = (rows: unknown[][]) => Object.fromEntries(rows.map((r) => [r[0], r[1]]));
check(same(got.trap.rows.map((r) => r[0]).sort(), [...everyone].sort()), "the trap doesn't list every suspect once");
check(counts(got.trap.rows)[suspect] === 1, `COUNT(*) doesn't say 1 for ${suspect}: there is no trap`);
check(!got.trap.rows.every((r) => r[1] === made[r[0] as string]), "the trap's counts are all right: there is no trap");
// ...and only hers is wrong: everyone who did call is counted right by COUNT(*).
check(got.trap.rows.every((r) => r[0] === suspect || r[1] === made[r[0] as string]), "COUNT(*) is wrong for someone other than the suspect");

// "There. 1 call. Mine." / "Oh, I see a 1. But the phone log hasn't got a single call from you."
check(ask(`SELECT COUNT(*) FROM calls WHERE caller = '${suspect}'`).rows[0][0] === 0, "the phone log has a call of hers");

// "Here's the join, before the GROUP BY. Your row has no call in it. Just NULL."
// The join must be exactly the trap's FROM, LEFT JOIN and ON, without GROUP BY.
check(D.joined.includes(`FROM suspects LEFT JOIN calls ON caller = name`) &&
  D.queries.trap.slice(1, 4).map((l: string) => l.trim()).join(" ") === "FROM suspects LEFT JOIN calls ON caller = name", "the printed join isn't the trap's join");
const hers = got.joined.rows.filter((r) => r[0] === suspect);
check(hers.length === 1 && hers[0][1] === null, `the join doesn't give ${suspect} exactly one row with a NULL call`);
// "The LEFT JOIN keeps you anyway, as one row. And COUNT(*) counts rows."
for (const n of everyone) {
  const rows = got.joined.rows.filter((r) => r[0] === n);
  check(counts(got.trap.rows)[n] === rows.length, `COUNT(*) for ${n} isn't the number of joined rows`);
  check(counts(got.fix.rows)[n] === rows.filter((r) => r[1] !== null).length, `COUNT(calls.id) for ${n} isn't the number of non-NULL calls.id`);
}
check(ask(D.queries.trap.join("\n").replace("LEFT JOIN", "JOIN")).rows.every((r) => r[0] !== suspect), "a plain JOIN keeps her too: the LEFT JOIN isn't what keeps her");

// The fix: the first line, COUNT(*) becomes COUNT(calls.id), nothing else changes, and every count is right.
check(same(D.queries.trap.slice(1), D.queries.fix.slice(1)), "the fix changes more than the first line");
check(D.queries.fix[0] === D.queries.trap[0].replace("COUNT(*)", "COUNT(calls.id)"), "the fix isn't COUNT(*) turned into COUNT(calls.id)");
check(got.fix.rows.every((r) => r[1] === made[r[0] as string]) && got.fix.rows.length === everyone.length, "COUNT(calls.id) doesn't give every suspect's real count");
// "0 calls, ma'am."
check(counts(got.fix.rows)[suspect] === 0, `COUNT(calls.id) doesn't say 0 for ${suspect}`);

// The rule card, tried on the same join: COUNT(*) counts rows, COUNT(col) the
// values that aren't NULL, COUNT(DISTINCT col) the different ones (never NULL).
const rule = D.rule.map((l: string) => l.split("--")[0].trim());
check(same(rule, ["COUNT(*)", "COUNT(col)", "COUNT(DISTINCT col)"]), `the rule card says ${JSON.stringify(rule)}`);
const [all, nonNull, distinct] = ask(D.probe).rows[0] as number[];
const joinedAll = ask("SELECT caller FROM suspects LEFT JOIN calls ON caller = name").rows.map((r) => r[0]);
check(all === joinedAll.length, "COUNT(*) isn't the number of rows");
check(nonNull === joinedAll.filter((v) => v !== null).length && nonNull < all, "COUNT(caller) isn't the number of non-NULL callers, or there's no NULL to skip");
check(distinct === new Set(joinedAll.filter((v) => v !== null)).size && distinct < nonNull, "COUNT(DISTINCT caller) isn't the number of different non-NULL callers, or no caller repeats");
check(ask("SELECT COUNT(DISTINCT x) FROM (SELECT NULL AS x UNION ALL SELECT NULL)").rows[0][0] === 0, "COUNT(DISTINCT) counts a NULL");
// "My dog's called Null. COUNT(*) would count him. COUNT(column) never does."
check(same(ask("SELECT COUNT(*), COUNT(x) FROM (SELECT NULL AS x)").rows[0], [1, 0]), "COUNT(*) doesn't count a row of NULL, or COUNT(x) does");

// The lesson block and the description say the same as the notebook.
check(same(short.lesson[0].code, D.queries.trap) && same(short.lesson[1].code, D.queries.fix) && same(short.lesson[2].code, D.rule), "the lesson's code isn't the Short's");
check(short.youtube.description.includes(D.queries.trap.join("\n")) && short.youtube.description.includes(D.queries.fix.join("\n")), "the description's SQL isn't the SQL on screen");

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
console.log(`verify ok: ${Object.keys(sqlOf).length + 2} queries match SQLite ${db.query("SELECT sqlite_version() AS v").get()!.v as string}, and every claim holds`);
