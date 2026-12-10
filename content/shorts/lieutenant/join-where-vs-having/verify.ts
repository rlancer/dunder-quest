// Holds the Short to the real SQLite (bun's built-in bun:sqlite): every query
// on screen is run exactly as the notebook shows it, every printout must be
// what SQLite read back (column headers, rows and order), the trap's printout
// must be SQLite's own error message, word for word, and every claim the
// Lieutenant, Mr. Brandt and Doris make must be so. The answers are also
// worked out by hand from the raw rows (filter the rows, group, filter the
// groups), so the rule card's order is checked against something that isn't
// SQLite. render.ts runs this before it draws a frame; it can be run alone
// from the repo root:
//
//   bun content/shorts/lieutenant/join-where-vs-having/verify.ts

import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";

const short = JSON.parse(readFileSync("content/shorts/lieutenant/join-where-vs-having/short.json", "utf8"));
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

// Every printout, from the SQL text exactly as the notebook shows it.
const got: Record<string, ReturnType<typeof ask>> = {};
for (const name of ["trap", "fix", "both"]) {
  got[name] = ask(D.queries[name].join("\n"));
  const want = D.printouts[name];
  check(!!want, `${name}: no printout for the query`);
  if (!want) continue;
  if (want.error !== undefined) {
    check(got[name].error === want.error, `${name}: SQLite says ${JSON.stringify(got[name].error ?? "no error")}, the Short shows ${JSON.stringify(want.error)}`);
    check(!("rows" in want), `${name}: an error printout with rows`);
  } else {
    check(!got[name].error, `${name}: SQLite refused it: ${got[name].error}`);
    check(same(got[name].columns, want.columns), `${name}: SQLite's columns are ${JSON.stringify(got[name].columns)}, the Short shows ${JSON.stringify(want.columns)}`);
    check(same(got[name].rows, want.rows), `${name}: SQLite returned ${JSON.stringify(got[name].rows)}, the Short shows ${JSON.stringify(want.rows)}`);
  }
}
check(same(Object.keys(D.printouts).sort(), ["both", "fix", "trap"]), "a printout with no query");
for (const b of short.beats) for (const a of b.do ?? []) {
  if (a.kind === "print") check(a.set in D.printouts, `print of unknown set ${a.set}`);
  if (a.kind === "query") check(a.set in D.queries || a.set === "rule", `query of unknown set ${a.set}`);
  if (a.kind === "query" && a.from) check(a.from in D.queries, `edit from unknown set ${a.from}`);
}

// The game prints an error as "Error: " and SQLite's message (ui/notebook.gd); the page does the same.
check(readFileSync("games/lieutenant/ui/notebook.gd", "utf8").includes('"Error: "'), "the game no longer prints an error as \"Error: \"");

// The raw rows, and the answers worked out by hand: WHERE on each row, then
// the groups, then HAVING on each group's count.
const raw = ask("SELECT suspect, time FROM calls").rows as [string, string][];
const byHand = (keepRow: (r: [string, string]) => boolean, keepGroup: (n: number) => boolean) => {
  const n: Record<string, number> = {};
  for (const r of raw) if (keepRow(r)) n[r[0]] = (n[r[0]] ?? 0) + 1;
  return Object.entries(n).filter(([, c]) => keepGroup(c)).map(([s, c]) => [s, c]).sort((a, b) => String(a[0]).localeCompare(String(b[0])));
};
check(same(D.printouts.fix.rows, byHand(() => true, (n) => n === 3)), "the HAVING answer isn't every suspect with exactly 3 calls");
check(same(D.printouts.both.rows, byHand((r) => r[1] === "night", (n) => n === 3)), "the WHERE + HAVING answer isn't the night calls, grouped, then the groups of 3");
// The order matters: grouping first and filtering the rows after would keep Voss too (3 calls, 1 at night).
const groupsFirst = byHand(() => true, (n) => n === 3).filter(([s]) => raw.some((r) => r[0] === s && r[1] === "night"));
check(!same(groupsFirst, D.printouts.both.rows), "WHERE before or after the grouping gives the same answer: the rule card's order isn't shown");

// The suspect: "I'm in bed by nine. I barely knew the man." / "3 calls, yes. In the daytime."
const s = D.suspect;
const his = raw.filter((r) => r[0] === s);
check(his.length === 3, `${s} made ${his.length} calls, not 3`);
check(his.every((r) => r[1] === "night"), `not all of ${s}'s calls were at night`);
check(D.printouts.fix.rows.some((r: unknown[]) => r[0] === s && r[1] === 3) && D.printouts.both.rows.length === 1 && D.printouts.both.rows[0][0] === s, `${s} isn't the one the night query finds`);
check(D.printouts.fix.rows.length === 2, "the HAVING query doesn't find two suspects");

// The trap and the fix: the WHERE line on a count becomes a HAVING line after GROUP BY, nothing else changes.
check(same(D.queries.trap.slice(0, 2), D.queries.fix.slice(0, 2)), "the fix changes the SELECT or FROM");
check(D.queries.trap[2] === "WHERE COUNT(*) = 3" && D.queries.fix[3] === "HAVING COUNT(*) = 3;" && D.queries.fix[2] === "GROUP BY suspect" && D.queries.trap[3] === "GROUP BY suspect;", "the fix isn't the WHERE test moved to HAVING");
check(same([...D.queries.fix.slice(0, 2), "WHERE time = 'night'", ...D.queries.fix.slice(2)], D.queries.both), "the last query isn't the fix with one WHERE line added");
// A WHERE on a count is refused whatever the count; a WHERE on a row's column is fine.
check(ask("SELECT suspect FROM calls WHERE COUNT(*) = 1 GROUP BY suspect").error === D.printouts.trap.error, "a WHERE on another count isn't refused the same way");
check(!ask("SELECT suspect FROM calls WHERE time = 'night'").error, "a WHERE on a row's column is refused");

// The Lieutenant's explanation is the game's own: Judge's stock line for this error.
const stock = JSON.parse(readFileSync("games/lieutenant/data/cases.json", "utf8")).stock;
check(stock.errors.aggregate_where.startsWith("WHERE looks at one row at a time. There's no count yet. A test on a count goes in HAVING."), "the game's line for a count in WHERE has changed");
const lt = short.beats.map((b: any) => b.text).join(" ");
check(lt.includes("WHERE looks at one row at a time. There's no count yet.") && lt.includes("A test on a count goes in HAVING"), "the Lieutenant doesn't say the game's line");

// The rule card.
const rule = D.rule.map((l: string) => l.split("--").map((x) => x.trim()));
check(same(rule, [["WHERE", "filters rows"], ["GROUP BY", "makes groups"], ["HAVING", "filters groups"]]), `the rule card says ${JSON.stringify(rule)}`);

// The lesson block and the description say the same as the notebook.
check(same(short.lesson.map((l: any) => l.code), [D.queries.trap, D.queries.fix, D.queries.both]), "the lesson's code isn't the Short's");
for (const q of ["trap", "fix", "both"]) check(short.youtube.description.includes(D.queries[q].join("\n")), `the description's ${q} SQL isn't the SQL on screen`);
check(short.youtube.description.includes(D.printouts.trap.error), "the description's error isn't SQLite's");

// Doris reads back what comes in on her line, in the game's words.
const words = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
for (const b of short.beats.filter((b: any) => b.who === "doris")) {
  const p = (b.do ?? []).find((a: any) => a.kind === "print");
  const r = got[p.set];
  if (r.error) { check(b.text === stock.doris.error, `Doris says "${b.text}" over an error (the game: "${stock.doris.error}")`); continue; }
  const n = r.rows!.length;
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
console.log(`verify ok: 3 queries match SQLite ${(db.query("SELECT sqlite_version() AS v").get() as any).v}, the error is SQLite's own, and every claim holds`);
