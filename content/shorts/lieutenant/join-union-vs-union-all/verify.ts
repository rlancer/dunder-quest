// Holds the Short to the real SQLite (bun's built-in bun:sqlite): both
// ledgers on the paper are what SQLite reads back from the tables, every query
// on screen is run exactly as the notebook shows it, and every printout must
// be what SQLite read back (column headers, rows and their order, which the
// query's ORDER BY fixes). The answers are also worked out by hand from the
// two ledgers (UNION as a set, every row once; UNION ALL as a bag, every row),
// and every claim the Lieutenant, Mr. Voss and Doris make must be so:
// UNION drops a repeat that sits inside one table, not only one shared by
// both, and UNION ALL is the cheaper plan (SQLite sorts both sides to find
// repeats for UNION, and just reads them for UNION ALL). render.ts runs this
// before it draws a frame; it can be run alone from the repo root:
//
//   bun content/shorts/lieutenant/join-union-vs-union-all/verify.ts

import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";

const short = JSON.parse(readFileSync("content/shorts/lieutenant/join-union-vs-union-all/short.json", "utf8"));
const D = short.db;
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const db = new Database(":memory:");
for (const s of D.setup) db.run(s);
function ask(sql: string): { columns?: string[]; rows?: unknown[][]; error?: string } {
  try {
    const q = db.query(sql);
    const rows = q.values() as unknown[][];
    return { columns: q.columnNames, rows };
  } catch (e: any) {
    return { error: String(e.message) };
  }
}

// The two ledgers, as SQLite reads them back.
check(same(Object.keys(D.ledgers), ["cheques", "cash"]), "the ledgers aren't cheques and cash");
for (const [name, L] of Object.entries<any>(D.ledgers)) {
  check(L.query === `SELECT payer, amount FROM ${name} ORDER BY rowid;`, `${name}: the ledger isn't read whole`);
  const got = ask(L.query);
  check(!got.error, `${name}: ${got.error}`);
  check(same(got.columns, L.columns), `${name}: SQLite's columns are ${JSON.stringify(got.columns)}, the Short shows ${JSON.stringify(L.columns)}`);
  check(same(got.rows, L.rows), `${name}: SQLite read back ${JSON.stringify(got.rows)}, the Short shows ${JSON.stringify(L.rows)}`);
}

// Every printout, from the SQL text exactly as the notebook shows it.
const got: Record<string, ReturnType<typeof ask>> = {};
for (const name of ["trap", "fix"]) {
  got[name] = ask(D.queries[name].join("\n"));
  const want = D.printouts[name];
  check(!got[name].error, `${name}: SQLite refused it: ${got[name].error}`);
  check(same(got[name].columns, want.columns), `${name}: SQLite's columns are ${JSON.stringify(got[name].columns)}, the Short shows ${JSON.stringify(want.columns)}`);
  check(same(got[name].rows, want.rows), `${name}: SQLite returned ${JSON.stringify(got[name].rows)}, the Short shows ${JSON.stringify(want.rows)}`);
}
check(same(Object.keys(D.printouts).sort(), ["fix", "trap"]), "a printout with no query");
for (const b of short.beats) for (const a of b.do ?? []) {
  if (a.kind === "print") check(a.set in D.printouts || a.set === "ledgers", `print of unknown set ${a.set}`);
  if (a.kind === "query") check(a.set in D.queries || a.set === "rule", `query of unknown set ${a.set}`);
  if (a.kind === "query" && a.from) check(a.from in D.queries, `edit from unknown set ${a.from}`);
  if (a.kind === "spot" && a.table) check(a.table in D.ledgers, `spot in unknown ledger ${a.table}`);
}

// The order on screen is the ORDER BY's, not luck: both queries end in it, and
// the rows are in payer order. (Without it SQLite promises no order.)
for (const q of ["trap", "fix"]) {
  check(D.queries[q][D.queries[q].length - 1] === "ORDER BY payer;", `${q} has no ORDER BY payer`);
  const rows = got[q].rows as [string, number][];
  check(rows.every((r, i) => i === 0 || rows[i - 1][0] <= r[0]), `${q}: the rows aren't in payer order`);
}

// The answers by hand: UNION ALL is every ledger row; UNION is each distinct row once.
const all = [...D.ledgers.cheques.rows, ...D.ledgers.cash.rows] as [string, number][];
const order = (rows: [string, number][]) => [...rows].sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]);
const distinct = [...new Map(all.map((r) => [JSON.stringify(r), r])).values()];
check(same(D.printouts.fix.rows, order(all)), "the UNION ALL answer isn't every row of both ledgers");
check(same(D.printouts.trap.rows, order(distinct)), "the UNION answer isn't each distinct row once");
check(D.printouts.trap.rows.length === 2 && D.printouts.fix.rows.length === 4 && all.length === 4, "not 2 rows from UNION and 4 from UNION ALL, of 4 in all");

// The trap and the fix differ by one word: UNION becomes UNION ALL.
check(same(D.queries.trap.map((l: string) => l === "UNION" ? "UNION ALL" : l), D.queries.fix) && D.queries.trap[2] === "UNION", "the fix isn't UNION changed to UNION ALL");
for (const b of short.beats) for (const a of b.do ?? []) if (a.kind === "blame") check(D.queries.trap[a.line] === "UNION", "the blamed line isn't UNION");

// "Not just across the two ledgers: cash had you twice on its own." UNION
// drops a repeat inside one table: cash alone, UNIONed with nothing, comes back
// with Voss once; and UNION ALL with nothing keeps both.
const cashVoss = (D.ledgers.cash.rows as [string, number][]).filter((r) => r[0] === "Voss");
check(cashVoss.length === 2 && same(cashVoss[0], cashVoss[1]), "cash doesn't have Voss twice, the same amount");
const alone = ask("SELECT payer, amount FROM cash UNION SELECT payer, amount FROM cheques WHERE 0");
check(same(alone.rows, [["Voss", 500]]), `cash UNIONed with nothing gives ${JSON.stringify(alone.rows)}, not Voss once`);
const aloneAll = ask("SELECT payer, amount FROM cash UNION ALL SELECT payer, amount FROM cheques WHERE 0");
check(same(aloneAll.rows, [["Voss", 500], ["Voss", 500]]), `cash UNION ALL nothing gives ${JSON.stringify(aloneAll.rows)}`);
// And the cheques' Voss row is also the same as the cash ones: "same payer, same amount".
check(D.ledgers.cheques.rows.some((r: unknown[]) => same(r, cashVoss[0])), "the cheques don't have the same Voss row as cash");

// Mr. Voss: "I paid him $500. Once." UNION backs his story; UNION ALL doesn't:
// "3 payments, sir. $1500."
const s = D.suspect;
const sum = (sql: string) => (db.query(sql).get() as any);
const u = sum(`SELECT COUNT(*) AS n, SUM(amount) AS total FROM (${D.queries.trap.join("\n").replace(/\nORDER BY payer;$/, "")}) WHERE payer = '${s}'`);
const ua = sum(`SELECT COUNT(*) AS n, SUM(amount) AS total FROM (${D.queries.fix.join("\n").replace(/\nORDER BY payer;$/, "")}) WHERE payer = '${s}'`);
check(u.n === 1 && u.total === 500, `UNION shows ${s} ${u.n} times, ${u.total}, not once and 500`);
check(ua.n === 3 && ua.total === 1500, `UNION ALL shows ${s} ${ua.n} times, ${ua.total}, not 3 times and 1500`);
const text = short.beats.map((b: any) => b.text).join(" ");
check(text.includes("I paid him $500") && text.includes("Once.") && text.includes("3 payments, sir. $1500."), "the lines about the money aren't the numbers checked here");

// "UNION ALL is quicker": SQLite's plan for UNION sorts each side into a temp
// B-tree to find the repeats; UNION ALL just reads both tables.
const plan = (op: string) => (db.query(`EXPLAIN QUERY PLAN SELECT payer, amount FROM cheques ${op} SELECT payer, amount FROM cash`).all() as any[]).map((r) => r.detail).join(" | ");
check(/TEMP B-TREE/.test(plan("UNION")), `SQLite's UNION plan has no temp B-tree: ${plan("UNION")}`);
check(!/TEMP B-TREE/.test(plan("UNION ALL")) && /UNION ALL/.test(plan("UNION ALL")), `SQLite's UNION ALL plan isn't a plain read: ${plan("UNION ALL")}`);

// The rule card.
check(same(D.rule, ["UNION", "  -- drops repeats,", "  -- even in one table", "UNION ALL", "  -- keeps every row"]), `the rule card says ${JSON.stringify(D.rule)}`);

// The lesson block and the description say the same as the notebook.
check(same(short.lesson.map((l: any) => l.code), [D.queries.trap, D.queries.fix]), "the lesson's code isn't the Short's");
for (const q of ["trap", "fix"]) check(short.youtube.description.includes(D.queries[q].join("\n")), `the description's ${q} SQL isn't the SQL on screen`);
const ledgerText = (name: string) => `${name}: ` + D.ledgers[name].rows.map((r: unknown[]) => r.join(" ")).join(", ");
for (const name of ["cheques", "cash"]) check(short.youtube.description.includes(ledgerText(name)), `the description's ${name} ledger isn't the one on screen`);
check(short.youtube.description.includes(`Returns 2 rows (${D.printouts.trap.rows.map((r: unknown[]) => r.join(" ")).join(", ")})`), "the description's UNION rows aren't SQLite's");
check(/[<>]/.test(short.youtube.title + short.youtube.description) === false, "a < or > in the YouTube form");

// Doris reads back what comes in on her line, in the game's words.
const stock = JSON.parse(readFileSync("games/lieutenant/data/cases.json", "utf8")).stock;
const words = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
for (const b of short.beats.filter((b: any) => b.who === "doris")) {
  const p = (b.do ?? []).find((a: any) => a.kind === "print");
  const n = got[p.set].rows!.length;
  const want = n === 1 ? stock.doris.row : stock.doris.rows.replace("%d", String(n));
  check(b.text === want, `Doris says "${b.text}" over ${n} rows (the game: "${want}")`);
  check(b.say === (n === 1 ? want : `Records. ${words[n]} rows, Lieutenant.`), `Doris reads "${b.say}" over ${n} rows`);
}

// "Every query is real SQL": the game's own claim, held by its tests/verify_sql.ts against SQLite.
check(readFileSync("games/lieutenant/tests/check.sh", "utf8").includes("verify_sql.ts"), "the game's check no longer runs its SQL against SQLite");

if (problems.length) {
  console.error("verify: the Short would show something SQLite doesn't:\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log(`verify ok: both ledgers and both queries match SQLite ${(db.query("SELECT sqlite_version() AS v").get() as any).v}, UNION drops the repeat inside cash, and every claim holds`);
