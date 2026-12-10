// Holds the Short to the real SQLite (bun's built-in bun:sqlite): every query
// on screen is run exactly as shown, every printout must be what SQLite read
// back, column names, rows, order and NULLs, and every claim the Lieutenant
// and Doris make about them must be so. render.ts runs this before it draws a
// frame; it can be run alone from the repo root:
//
//   bun content/shorts/lieutenant/join-left-join-where/verify.ts

import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";

const short = JSON.parse(readFileSync("content/shorts/lieutenant/join-left-join-where/short.json", "utf8"));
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

// The three printouts, from the text exactly as the query card shows it.
const shown: Record<string, string> = { chart: D.chart, trap: D.trap.join("\n"), fix: D.fix.join("\n"), joined: D.joined };
const got: Record<string, { columns: string[]; rows: unknown[][] }> = {};
for (const [name, sql] of Object.entries(shown)) {
  got[name] = ask(sql);
  const want = D.printouts[name];
  check(same(got[name].columns, want.columns), `${name}: SQLite's columns are ${JSON.stringify(got[name].columns)}, the Short shows ${JSON.stringify(want.columns)}`);
  check(same(got[name].rows, want.rows), `${name}: SQLite returned ${JSON.stringify(got[name].rows)}, the Short shows ${JSON.stringify(want.rows)}`);
}

// The edit on screen: the WHERE line becomes an AND in the ON, nothing else changes.
check(same(D.trap.slice(0, -1), D.fix.slice(0, -1)), "the fix changes more than the last line");
check(/^WHERE /.test(D.trap.at(-1)) && /^\s+AND /.test(D.fix.at(-1)) &&
  D.trap.at(-1).replace(/^WHERE /, "") === D.fix.at(-1).trim().replace(/^AND /, ""), "the fix isn't the same test moved from WHERE to ON");

const chairs = ask("SELECT guest FROM seating").rows.map((r) => r[0]);
check(same(got.chart.rows.map((r) => r[1]), chairs) && got.chart.rows.length === ask("SELECT * FROM seating").rows.length, "the chart on screen isn't the whole seating table");
const guests = (rows: unknown[][]) => rows.map((r) => r[0]);
const suspect = D.suspect;

// "Four chairs. Three rows. And Mrs. Harrow isn't on it."
const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const lt4 = short.beats.find((b: any) => /chairs\. .* rows\./.test(b.text));
const m = /^(\w+) chairs\. (\w+) rows\./.exec(lt4.text);
check(!!m && words.indexOf(m[1].toLowerCase()) === chairs.length, `"${lt4.text}" but seating has ${chairs.length} chairs`);
check(!!m && words.indexOf(m[2].toLowerCase()) === got.trap.rows.length, `"${lt4.text}" but the trap returns ${got.trap.rows.length} rows`);
check(!guests(got.trap.rows).includes(suspect), `${suspect} is in the trap's rows`);
check(chairs.includes(suspect), `${suspect} has no chair`);
// The hook: the LEFT JOIN doesn't return all the rows of its left-hand table.
check(got.trap.rows.length < chairs.length, "the trap's LEFT JOIN returns every chair: there is no trap");

// "The join gives every chair its tickets. Her soup ticket too." and "No entree at all."
const seat = ask(`SELECT seat FROM seating WHERE guest = '${suspect}'`).rows[0][0];
check(ask(`SELECT 1 FROM orders WHERE seat = ${seat} AND course = 'soup'`).rows.length === 1, `${suspect} has no soup ticket`);
check(ask(`SELECT 1 FROM orders WHERE seat = ${seat} AND course = 'entree'`).rows.length === 0, `${suspect} has an entree ticket`);
check(guests(got.joined.rows).includes(suspect), "the join before the WHERE doesn't have her soup ticket");
check(same(new Set(guests(got.joined.rows)), new Set(chairs)), "the join before the WHERE doesn't give every chair a row");

// "Then the WHERE throws out every row that isn't an entree. And her chair goes with it."
// The page strikes the joined rows whose course isn't the WHERE's value; what's left must be the trap's rows.
const col = got.joined.columns.indexOf(D.keeps.column);
check(col >= 0 && D.trap.at(-1).includes(`.${D.keeps.column} = '${D.keeps.equals}'`), "the strike rule isn't the WHERE's test");
const kept = got.joined.rows.filter((r) => r[col] === D.keeps.equals);
const proj = (rows: unknown[][], cols: string[]) => rows.map((r) => got.trap.columns.map((c) => r[cols.indexOf(c)]));
check(same(proj(kept, got.joined.columns), got.trap.rows), "the rows the page leaves unstruck aren't the rows the WHERE keeps");
check(got.joined.rows.filter((r) => r[0] === suspect).every((r) => r[col] !== D.keeps.equals), "the WHERE doesn't throw out every row of hers");

// "A WHERE on the right-hand table turns a LEFT JOIN back into a plain JOIN."
const inner = D.trap.join("\n").replace("LEFT JOIN", "JOIN");
check(same(ask(inner).rows, got.trap.rows), "with the WHERE, the LEFT JOIN doesn't return what a plain JOIN does");
check(/^orders\./.test(D.trap.at(-1).replace(/^WHERE /, "")) && /LEFT JOIN orders/.test(D.trap.join(" ")), "the WHERE isn't on the right-hand table");

// "It picks which tickets join, and every chair stays." and "Mrs. Harrow's duck? NULL."
check(same(guests(got.fix.rows), chairs), "the fix doesn't return every chair, once each, in the chart's order");
const hers = got.fix.rows.find((r) => r[0] === suspect);
check(!!hers && hers[1] === null, `the fix doesn't show NULL beside ${suspect}`);
check(same(got.fix.rows.filter((r) => r[1] !== null), got.trap.rows), "the fix changes the rows that did have an entree");

// Doris reads back the count of the printout that comes in on her line, in the game's words.
for (const b of short.beats.filter((b: any) => b.who === "doris")) {
  const p = (b.do ?? []).find((a: any) => a.kind === "print");
  const n = got[p.set].rows.length;
  const tmpl = JSON.parse(readFileSync("games/lieutenant/data/cases.json", "utf8")).stock.doris.rows as string;
  check(b.text === tmpl.replace("%d", String(n)), `Doris says "${b.text}" over ${n} rows (the game: "${tmpl}")`);
  check(b.say === `Records. ${words[n][0].toUpperCase()}${words[n].slice(1)} rows, Lieutenant.`, `Doris reads "${b.say}" over ${n} rows`);
}

// The YouTube description gives the same two queries, in plain text.
check(short.youtube.description.includes(D.trap.join("\n")) && short.youtube.description.includes(D.fix.join("\n")), "the description's SQL isn't the SQL on screen");

// "Every query is real SQL": the game's own claim, held by its tests/verify_sql.ts against SQLite.
check(readFileSync("games/lieutenant/tests/check.sh", "utf8").includes("verify_sql.ts"), "the game's check no longer runs its SQL against SQLite");

if (problems.length) {
  console.error("verify: the Short would show something SQLite doesn't:\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log(`verify ok: ${Object.keys(shown).length} queries match SQLite ${db.query("SELECT sqlite_version() AS v").get()!.v as string}, and every claim holds`);
