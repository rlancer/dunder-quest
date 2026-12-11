// How the SQL playground runs what's typed: each statement in turn, through
// the SQLite it's given (the WebAssembly build, @sqlite.org/sqlite-wasm). The
// page's worker (static/worker/sqlite.ts) and content/try/verify.ts both run
// it, so CI runs every example through exactly what the page does.

/** What one statement gave: its rows, or how many rows it changed, or SQLite's error (which stops the rest). */
export type Ran =
  | { sql: string; columns: string[]; rows: unknown[][]; more: number }
  | { sql: string; changes: number }
  | { sql: string; error: string };

/** The most rows shown for one statement; the rest are counted. */
export const MAX_ROWS = 200;

// The parts of the package's API this uses.
type Stmt = { columnCount: number; getColumnNames(): string[]; step(): boolean; get(into: unknown[]): unknown[]; finalize(): void };
export type Db = { prepare(sql: string): Stmt; changes(total: boolean): number };
export type Sqlite = { capi: { sqlite3_complete(sql: string): number } };

/** The statements in the text, split where SQLite says a statement is complete. */
export function statements(sqlite: Sqlite, text: string): string[] {
  const out: string[] = [];
  let start = 0;
  for (let i = text.indexOf(";"); i >= 0; i = text.indexOf(";", i + 1)) {
    const piece = text.slice(start, i + 1);
    if (sqlite.capi.sqlite3_complete(piece)) {
      if (piece.replace(/--[^\n]*|\/\*[\s\S]*?\*\/|;/g, "").trim()) out.push(piece.trim());
      start = i + 1;
    }
  }
  const rest = text.slice(start).replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, "").trim();
  if (rest) out.push(text.slice(start).trim());
  return out;
}

/** SQLite's own message, without the package's "SQLITE_ERROR: sqlite3 result code 1: " in front. */
export const message = (e: unknown) => String(e instanceof Error ? e.message : e).replace(/^SQLITE_\w+: sqlite3 result code \d+: /, "");

export function run(sqlite: Sqlite, db: Db, text: string): Ran[] {
  const ran: Ran[] = [];
  for (const sql of statements(sqlite, text)) {
    let stmt: Stmt | undefined;
    try {
      stmt = db.prepare(sql);
      if (stmt.columnCount === 0) {
        // The total, before and after: SQLite's count for the last statement isn't reset by one that changes no rows (CREATE TABLE).
        const before = db.changes(true);
        while (stmt.step()) { /* a statement without columns has no rows to keep */ }
        ran.push({ sql, changes: db.changes(true) - before });
        continue;
      }
      const columns = stmt.getColumnNames();
      const rows: unknown[][] = [];
      let more = 0;
      while (stmt.step()) {
        if (rows.length < MAX_ROWS) rows.push(stmt.get([]).map((v) => (v instanceof Uint8Array ? `<${v.length} byte blob>` : typeof v === "bigint" ? v.toString() : v)));
        else more++;
      }
      ran.push({ sql, columns, rows, more });
    } catch (e) {
      ran.push({ sql, error: message(e) });
      break;
    } finally {
      stmt?.finalize();
    }
  }
  return ran;
}
