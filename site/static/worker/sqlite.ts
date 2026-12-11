// The SQL playground's engine (static/try.ts starts it, as a module worker):
// SQLite compiled to WebAssembly (@sqlite.org/sqlite-wasm), with its .wasm
// served from static/vendor/. In a worker, so a query that never ends can be
// stopped without freezing the page.
//
//   { id, setup: "CREATE TABLE ..." }   a fresh database, made by this SQL; the reply has SQLite's version
//   { id, run: "SELECT ..." }           each statement in turn (static/try/sql.ts): the reply is what each gave

import sqlite3InitModule from "@sqlite.org/sqlite-wasm";
import { type Db, type Sqlite, message, run } from "../try/sql.ts";

const post = (m: unknown) => (self as unknown as { postMessage(m: unknown): void }).postMessage(m);
// The package's types say init takes nothing, but it passes Emscripten's options on: locateFile says where the .wasm is.
const init = sqlite3InitModule as unknown as (options: { locateFile(file: string): string }) => ReturnType<typeof sqlite3InitModule>;
const ready = init({ locateFile: (file) => new URL(`../vendor/${file}`, import.meta.url).href });
let db: (Db & { close(): void }) | undefined;

self.onmessage = async (e: MessageEvent) => {
  const { id } = e.data;
  try {
    const sqlite3 = await ready;
    if (e.data.setup !== undefined) {
      db?.close();
      db = new sqlite3.oo1.DB(":memory:") as unknown as Db & { close(): void };
      const made = run(sqlite3 as unknown as Sqlite, db, e.data.setup);
      const failed = made.find((r) => "error" in r);
      post(failed ? { id, error: `The tables couldn't be made: ${(failed as { error: string }).error}` } : { id, version: sqlite3.version.libVersion });
      return;
    }
    if (!db) throw new Error("no database yet");
    post({ id, ran: run(sqlite3 as unknown as Sqlite, db, e.data.run) });
  } catch (err) {
    post({ id, error: message(err) });
  }
};
