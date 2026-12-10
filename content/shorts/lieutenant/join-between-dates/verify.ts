// Holds the Short to the real SQLite (bun's built-in bun:sqlite): the call log
// on the paper is what SQLite reads back from the table, every query on screen
// is run exactly as the notebook shows it, and every printout must be what
// SQLite read back (column headers, rows and their order, which the query's
// ORDER BY fixes). The answers are also worked out by hand from the log (the
// trap: text from '2026-03-01' to '2026-03-31' inclusive; the fix: every call
// whose date is in March), and every claim the Lieutenant, Mr. Brandt and Doris
// make must be so: BETWEEN does include both ends (a value equal to either end
// is in), the times are stored as text, '2026-03-31 21:15' sorts after
// '2026-03-31' (so does '2026-03-31 00:00': the whole 31st is out), Brandt's
// call is the row that goes missing, and the half-open range keeps the 31st
// and nothing from 1 April. render.ts runs this before it draws a frame; it
// can be run alone from the repo root:
//
//   bun content/shorts/lieutenant/join-between-dates/verify.ts

import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";

const short = JSON.parse(readFileSync("content/shorts/lieutenant/join-between-dates/short.json", "utf8"));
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
const one = (sql: string) => (db.query(sql).values() as unknown[][])[0][0];

// Every printout: the log from its own query, the answers from the SQL text
// exactly as the notebook shows it.
check(same(Object.keys(D.printouts).sort(), ["fix", "log", "trap"]), "the printouts aren't the log, the trap and the fix");
check(D.printouts.log.query === "SELECT caller, at FROM calls ORDER BY at;", "the log isn't the whole table");
const got: Record<string, ReturnType<typeof ask>> = {};
for (const name of ["log", "trap", "fix"]) {
  got[name] = ask(name === "log" ? D.printouts.log.query : D.queries[name].join("\n"));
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

// The times are text, and the log is in time order because of the ORDER BY.
check(same(db.query("SELECT DISTINCT typeof(at) AS t FROM calls").values(), [["text"]]), "the times aren't stored as text");
check(one("SELECT type FROM pragma_table_info('calls') WHERE name = 'at'") === "TEXT", "the at column isn't declared TEXT");
for (const q of ["trap", "fix"]) check(D.queries[q][D.queries[q].length - 1] === "ORDER BY at;", `${q} has no ORDER BY at`);

// The answers by hand.
const log = D.printouts.log.rows as [string, string][];
const trapByHand = log.filter(([, at]) => at >= "2026-03-01" && at <= "2026-03-31");
const march = log.filter(([, at]) => at.startsWith(D.month + "-"));
check(same(D.printouts.trap.rows, trapByHand), "the BETWEEN answer isn't the text range worked out by hand");
check(same(D.printouts.fix.rows, march), "the fix's answer isn't every call in March");
check(D.printouts.trap.rows.length === 2 && D.printouts.fix.rows.length === 3, "not 2 rows from BETWEEN and 3 from the fix");
// The row that goes missing is Brandt's call, at 21:15 on the 31st, and it's the only one.
const missing = march.filter((r) => !trapByHand.some((t) => same(t, r)));
check(same(missing, [[D.suspect, "2026-03-31 21:15"]]), `the missing rows are ${JSON.stringify(missing)}, not Brandt's at 21:15 on the 31st`);
check(!(D.printouts.trap.rows as string[][]).some((r) => r[0] === D.suspect), "Brandt is on the BETWEEN printout");
check((D.printouts.fix.rows as string[][]).filter((r) => r[0] === D.suspect).length === 1, "Brandt isn't on the fix's printout exactly once (\"One call.\")");
// The log holds a call either side of March, so the fix is seen to keep them out.
check(log.some(([, at]) => at < "2026-03-01") && log.some(([, at]) => at.startsWith("2026-04-01")), "the log has no call just before March or on 1 April");

// "BETWEEN does include both ends": a value equal to either end is in.
check(one("SELECT '2026-03-01' BETWEEN '2026-03-01' AND '2026-03-31'") === 1, "BETWEEN leaves out a value equal to its start");
check(one("SELECT '2026-03-31' BETWEEN '2026-03-01' AND '2026-03-31'") === 1, "BETWEEN leaves out a value equal to its end");
// "21:15 on the 31st sorts after plain '2026-03-31'", and so does the 31st's midnight.
check(one("SELECT '2026-03-31 21:15' > '2026-03-31'") === 1, "'2026-03-31 21:15' doesn't sort after '2026-03-31'");
check(one("SELECT '2026-03-31 00:00' BETWEEN '2026-03-01' AND '2026-03-31'") === 0, "SQLite keeps 00:00 on the 31st in the BETWEEN (the description says even that is left out)");
// "Sloane at 09:30 on the 1st is in": the start end works, since the start sorts first.
check(one("SELECT '2026-03-01 09:30' BETWEEN '2026-03-01' AND '2026-03-31'") === 1, "the call on the 1st isn't in the BETWEEN");
// The half-open range: the last minute of the 31st in, the first minute of April out.
const fixWhere = (v: string) => one(`SELECT '${v}' >= '2026-03-01' AND '${v}' < '2026-04-01'`);
check(fixWhere("2026-03-31 23:59") === 1 && fixWhere("2026-03-01 00:00") === 1 && fixWhere("2026-04-01 00:00") === 0 && fixWhere("2026-02-28 23:59") === 0, "the half-open range doesn't hold exactly March");

// The trap and the fix differ only in the WHERE.
check(D.queries.trap[0] === D.queries.fix[0] && D.queries.trap[3] === D.queries.fix[3], "the trap and the fix differ outside the WHERE");
check(same(D.queries.trap.slice(1, 3), ["WHERE at BETWEEN '2026-03-01'", "  AND '2026-03-31'"]), "the trap isn't BETWEEN the 1st and the 31st");
check(same(D.queries.fix.slice(1, 3), ["WHERE at >= '2026-03-01'", "  AND at < '2026-04-01'"]), "the fix isn't the half-open range");
for (const b of short.beats) for (const a of b.do ?? []) if (a.kind === "blame") check(D.queries.trap[a.line] === "  AND '2026-03-31'", "the blamed line isn't the BETWEEN's end");
for (const b of short.beats) for (const a of b.do ?? []) if (a.kind === "spot") {
  check(a.names.length === 1 && a.names[0] === D.suspect, "a spot that isn't Brandt");
  if (a.cell !== undefined) check(D.printouts.log.columns[a.cell] === "at", "the spotlit cell isn't the time");
}

// The rule card: the fix's own WHERE, run again here, under two true comments.
check(same(D.rule.slice(2), D.queries.fix.slice(1, 3)), "the rule card's SQL isn't the fix's WHERE");
check(same(D.rule.slice(0, 2), ["-- BETWEEN: both ends in,", "-- but the end has no time"]), `the rule card says ${JSON.stringify(D.rule)}`);
check(same(ask(`SELECT caller, at FROM calls ${D.rule.slice(2).join("\n")} ORDER BY at`).rows, D.printouts.fix.rows), "the rule card's WHERE doesn't give the fix's rows");

// The lines say what the numbers say.
const text = short.beats.map((b: any) => b.text).join(" ");
for (const s of ["21:15 on the 31st", "'2026-03-31'", "One call.", "in March"]) check(text.includes(s), `no line says ${s}`);

// The lesson block and the description say the same as the notebook.
check(same(short.lesson.map((l: any) => l.code), [D.queries.trap, D.queries.fix]), "the lesson's code isn't the Short's");
const yt = (line: string) => line.replace(/>=/g, "≥").replace(/</g, "‹");
for (const q of ["trap", "fix"]) check(short.youtube.description.includes(D.queries[q].map(yt).join("\n")), `the description's ${q} SQL isn't the SQL on screen`);
check(short.youtube.description.includes("The call log: " + log.map((r) => r.join(" ")).join(", ")), "the description's call log isn't the one on screen");
check(short.youtube.description.includes(`Returns 2 rows (${D.printouts.trap.rows.map((r: string[]) => r[0]).join(", ")})`), "the description's BETWEEN rows aren't SQLite's");
check(/[<>]/.test(short.youtube.title + short.youtube.description) === false, "a < or > in the YouTube form");
check(short.youtube.title.length <= 70, "the YouTube title is over 70 characters");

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
console.log(`verify ok: the log and both queries match SQLite ${(db.query("SELECT sqlite_version() AS v").get() as any).v}, BETWEEN includes both ends and still misses Brandt's call at 21:15 on the 31st, and the half-open range holds exactly March`);
