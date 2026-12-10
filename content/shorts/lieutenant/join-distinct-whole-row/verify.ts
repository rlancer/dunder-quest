// Holds the Short to the real SQLite (bun's built-in bun:sqlite): the
// sightings ledger on the paper is what SQLite reads back from the table,
// every query on screen is run exactly as the notebook shows it, and every
// printout must be what SQLite read back (column headers, rows and their
// order, which each query's ORDER BY fixes). The answers are also worked out
// by hand from the ledger (DISTINCT over two columns keeps each different
// (suspect, city) pair once; over one, each suspect once; GROUP BY gives one
// row a suspect and the count of his rows), and every claim the Lieutenant,
// Mr. Voss and Doris make must be so. render.ts runs this before it draws a
// frame; it can be run alone from the repo root:
//
//   bun content/shorts/lieutenant/join-distinct-whole-row/verify.ts

import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";

const short = JSON.parse(readFileSync("content/shorts/lieutenant/join-distinct-whole-row/short.json", "utf8"));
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

// The ledger, as SQLite reads it back.
check(same(Object.keys(D.ledgers), ["sightings"]), "the ledger isn't sightings");
const L = D.ledgers.sightings;
check(L.query === "SELECT suspect, city FROM sightings ORDER BY rowid;", "the ledger isn't read whole");
const ledger = ask(L.query);
check(!ledger.error, `sightings: ${ledger.error}`);
check(same(ledger.columns, L.columns), `sightings: SQLite's columns are ${JSON.stringify(ledger.columns)}, the Short shows ${JSON.stringify(L.columns)}`);
check(same(ledger.rows, L.rows), `sightings: SQLite read back ${JSON.stringify(ledger.rows)}, the Short shows ${JSON.stringify(L.rows)}`);
check(same(ask("SELECT * FROM sightings").columns, ["suspect", "city"]), "sightings has more columns than the paper shows");

// Every printout, from the SQL text exactly as the notebook shows it.
const names = ["trap", "fix", "group"];
check(same(Object.keys(D.printouts).sort(), [...names].sort()) && same(Object.keys(D.queries).sort(), [...names].sort()), "a printout with no query, or a query with no printout");
const got: Record<string, ReturnType<typeof ask>> = {};
for (const name of names) {
  got[name] = ask(D.queries[name].join("\n"));
  const want = D.printouts[name];
  check(!got[name].error, `${name}: SQLite refused it: ${got[name].error}`);
  check(same(got[name].columns, want.columns), `${name}: SQLite's columns are ${JSON.stringify(got[name].columns)}, the Short shows ${JSON.stringify(want.columns)}`);
  check(same(got[name].rows, want.rows), `${name}: SQLite returned ${JSON.stringify(got[name].rows)}, the Short shows ${JSON.stringify(want.rows)}`);
}
for (const b of short.beats) for (const a of b.do ?? []) {
  if (a.kind === "print") check(a.set in D.printouts, `print of unknown set ${a.set}`);
  if (a.kind === "query") check(a.set in D.queries || a.set === "rule", `query of unknown set ${a.set}`);
  if (a.kind === "query" && a.from) check(a.from in D.queries, `edit from unknown set ${a.from}`);
}

// The order on screen is the ORDER BY's, not luck: every query ends in one
// that orders by every column shown but a count, and the rows are in that order.
check(same(D.queries.trap.slice(-2), ["ORDER BY", "  suspect, city;"]), "the trap isn't ordered by suspect, city");
check(same(D.queries.fix.slice(-2), ["ORDER BY", "  suspect;"]), "the fix isn't ordered by suspect");
check(D.queries.group[D.queries.group.length - 1] === "ORDER BY suspect;", "the GROUP BY isn't ordered by suspect");
const sorted = (rows: unknown[][], k: number) => rows.every((r, i) => i === 0 || JSON.stringify(rows[i - 1].slice(0, k)) <= JSON.stringify(r.slice(0, k)));
check(sorted(got.trap.rows!, 2) && sorted(got.fix.rows!, 1) && sorted(got.group.rows!, 1), "a printout isn't in its ORDER BY's order");

// The answers by hand, from the ledger.
const rows = L.rows as [string, string][];
const cmp = (a: unknown[], b: unknown[]) => JSON.stringify(a) < JSON.stringify(b) ? -1 : 1;
const pairs = [...new Map(rows.map((r) => [JSON.stringify(r), r])).values()].sort(cmp);
const people = [...new Set(rows.map((r) => r[0]))].sort().map((s) => [s]);
const counts = people.map(([s]) => [s, rows.filter((r) => r[0] === s).length]);
check(same(D.printouts.trap.rows, pairs), "the trap's answer isn't each different (suspect, city) once");
check(same(D.printouts.fix.rows, people), "the fix's answer isn't each suspect once");
check(same(D.printouts.group.rows, counts), "the GROUP BY answer isn't each suspect and his count");

// The trap: DISTINCT still shows Voss twice (Reno and Tahoe), though it did
// drop the exact repeat (Voss, Reno), so it is working, on the whole row.
const vossTrap = got.trap.rows!.filter((r) => r[0] === D.suspect);
check(same(vossTrap, [["Voss", "Reno"], ["Voss", "Tahoe"]]), `the trap shows Voss as ${JSON.stringify(vossTrap)}, not in Reno and in Tahoe`);
check(rows.filter((r) => same(r, ["Voss", "Reno"])).length === 2 && got.trap.rows!.length === rows.length - 1, "DISTINCT didn't drop the one exact repeat");
// Without DISTINCT, the same query gives every row; so it did something.
const plain = ask(D.queries.trap.join("\n").replace("SELECT DISTINCT", "SELECT"));
check(plain.rows!.length === 4, "without DISTINCT the trap doesn't give all 4 rows");
// The stamps' claim: one row per suspect is false for the trap, true for both fixes.
const onePer = (r: unknown[][]) => new Set(r.map((x) => x[0])).size === r.length;
check(!onePer(got.trap.rows!) && onePer(got.fix.rows!) && onePer(got.group.rows!), "the stamps' one-per-suspect claim isn't what SQLite returned");
// DISTINCT( suspect ), city is the same query: the parentheses don't scope it.
check(same(ask("SELECT DISTINCT(suspect), city FROM sightings ORDER BY suspect, city;").rows, got.trap.rows), "DISTINCT(suspect), city gives something else");

// The blamed lines are the DISTINCT and its two columns.
for (const b of short.beats) for (const a of b.do ?? []) if (a.kind === "blame") check(same(a.lines.map((i: number) => D.queries.trap[i]), ["SELECT DISTINCT", "  suspect, city"]), "the blamed lines aren't DISTINCT and its columns");
// The fix differs from the trap only by the city.
check(same(D.queries.trap.map((l: string) => l.replace(", city", "")), D.queries.fix), "the fix isn't the trap without city");

// "3 sightings, sir. Reno twice." The count is Voss's.
check(same(counts.find((c) => c[0] === D.suspect), ["Voss", 3]), "Voss isn't seen 3 times");
check(rows.filter((r) => r[0] === "Voss" && r[1] === "Reno").length === 2, "Voss isn't in Reno twice");
const text = short.beats.map((b: any) => b.text).join(" ");
check(text.includes("3 sightings, sir. Reno twice.") && text.includes("Voss in Reno, Voss in Tahoe"), "the lines about Voss aren't the rows checked here");

// The rule card.
check(same(D.rule, ["DISTINCT a, b", "  -- each (a, b) once", "DISTINCT a", "  -- each a once", "GROUP BY a  -- + COUNT"]), `the rule card says ${JSON.stringify(D.rule)}`);

// The lesson block and the description say the same as the notebook.
check(same(short.lesson.map((l: any) => l.code), names.map((n) => D.queries[n])), "the lesson's code isn't the Short's");
for (const q of names) check(short.youtube.description.includes(D.queries[q].join("\n")), `the description's ${q} SQL isn't the SQL on screen`);
check(short.youtube.description.includes("sightings: " + rows.map((r) => r.join(" ")).join(", ")), "the description's table isn't the one on screen");
check(short.youtube.description.includes(`Returns ${got.trap.rows!.length} rows (Voss twice: Reno and Tahoe)`), "the description's trap count isn't SQLite's");
check(short.youtube.description.includes(`Returns ${got.fix.rows!.length} rows (${got.fix.rows!.map((r) => r[0]).join(", ")})`), "the description's fix rows aren't SQLite's");
check(short.youtube.description.includes(`(${got.group.rows!.map((r) => r.join(" ")).join(", ")})`), "the description's GROUP BY rows aren't SQLite's");
check(/[<>]/.test(short.youtube.title + short.youtube.description) === false, "a < or > in the YouTube form");
check(short.youtube.title.length <= 70, "the title is over 70 characters");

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
console.log(`verify ok: the ledger and all three queries match SQLite ${(db.query("SELECT sqlite_version() AS v").get() as any).v}, DISTINCT keeps Voss twice, and every claim holds`);
