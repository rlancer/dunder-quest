// The playgrounds on the topic pages (/learn/<topic>/): a place to type code
// and run it, under the topic's game. One file per topic that can be run for
// real from a web page, content/try/<topic>.json, keyed like
// content/topics.json; a topic without a file has no playground.
// docs/decisions/playgrounds.md says why only these, and how each one runs:
//
//   python      a REPL: CPython compiled to WebAssembly (Pyodide), Python's own console, in a worker
//   javascript  a REPL in your browser's own JavaScript engine, in a worker
//   regex       the browser's RegExp: the matches, their groups, a replace
//   css         the browser lays out the HTML and CSS in a sandboxed frame
//   sqlite      SQLite compiled to WebAssembly (@sqlite.org/sqlite-wasm), in a worker
//   rust        rustc on the Rust Playground (play.rust-lang.org), the Rust project's own
//
// Whatever a playground prints is the real engine's answer, worked out there and
// then, so nothing on the page claims an output. What a file does claim (that an
// example throws, or that rustc rejects it with E0382) content/try/verify.ts
// holds to the real tool, and it runs every example; CI runs it.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { GAMES, RELEASED, type GameKey } from "../../site/static/social/games.ts";
import { type TopicKey, isTopic } from "../topics.ts";

export const TRY_DIR = dirname(Bun.fileURLToPath(import.meta.url));
const ROOT = join(TRY_DIR, "..", "..");

export const KINDS = ["python", "javascript", "regex", "css", "sqlite", "rust"] as const;
export type Kind = (typeof KINDS)[number];

/** The edition the Rust playground asks for: the one Curb Your Oxidation, its quiz and its Shorts are checked with. */
export const RUST_EDITION = "2021";

export type Example = {
  /** Its button's label. */
  title: string;
  /** A Short that teaches the same thing (its folder's name), linked beside the playground when it's picked. */
  short?: string;
  /** python, javascript: what's typed into the REPL, one entry per input (a block's lines in one). Else the code put in the editor. */
  code?: string | string[];
  /** python, javascript: the errors its inputs raise or throw, by name, in order ("KeyError", "TypeError"), if any do. */
  throws?: string[];
  /** rust: the error codes rustc rejects it with, in order ("E0382"), if it doesn't compile. */
  errors?: string[];
  /** regex: the pattern (without slashes), its flags, the text it's tried on, and a replacement if it has one. */
  pattern?: string;
  flags?: string;
  text?: string;
  replace?: string;
  /** css: the HTML its stylesheet (code) lays out. */
  html?: string;
};

export type Playground = {
  key: TopicKey;
  kind: Kind;
  /** The game whose world the examples come from. */
  game: GameKey;
  /** The section's heading. */
  heading: string;
  /** A sentence or two under it: what runs it and what to try. */
  intro: string;
  /** sqlite: the case in the game's data/cases.json whose tables are loaded (its key). */
  case?: string;
  examples: Example[];
};

function load(file: string): Playground {
  const key = file.replace(/\.json$/, "");
  if (!isTopic(key)) throw new Error(`content/try/${file}: "${key}" isn't a topic in content/topics.json`);
  const raw = JSON.parse(readFileSync(join(TRY_DIR, file), "utf-8"));
  const play: Playground = { key, ...raw };
  const where = `content/try/${file}`;
  if (!KINDS.includes(play.kind)) throw new Error(`${where}: kind "${play.kind}" isn't one of ${KINDS.join(", ")}`);
  if (!RELEASED.includes(play.game)) throw new Error(`${where}: game "${play.game}" isn't a released game`);
  if (GAMES[play.game].topic !== key) throw new Error(`${where}: ${play.game} teaches ${GAMES[play.game].topic}, not ${key}`);
  if (play.kind === "sqlite") sqlSetup(play); // throws if the case isn't there
  if (!play.examples?.length) throw new Error(`${where}: no examples`);
  for (const ex of play.examples) {
    const what = `${where}, "${ex.title}"`;
    if (ex.short && !existsSync(join(ROOT, "content", "shorts", key, ex.short, "short.json"))) throw new Error(`${what}: no Short content/shorts/${key}/${ex.short}`);
    if ((play.kind === "javascript" || play.kind === "python") && !Array.isArray(ex.code)) throw new Error(`${what}: a REPL's code is a list of inputs`);
    if (play.kind === "regex" && (ex.pattern === undefined || ex.text === undefined)) throw new Error(`${what}: needs a pattern and a text`);
    if (play.kind === "css" && (typeof ex.code !== "string" || typeof ex.html !== "string")) throw new Error(`${what}: needs its CSS (code) and its html`);
    if ((play.kind === "sqlite" || play.kind === "rust") && typeof ex.code !== "string") throw new Error(`${what}: needs its code`);
    if (ex.errors && play.kind !== "rust") throw new Error(`${what}: only a Rust example has errors`);
    if (ex.throws && play.kind !== "javascript" && play.kind !== "python") throw new Error(`${what}: only a REPL's example throws`);
  }
  return play;
}

/** Every playground, in the order of content/topics.json. */
export function allPlaygrounds(): Playground[] {
  const files = readdirSync(TRY_DIR).filter((f) => f.endsWith(".json"));
  return files.map(load);
}

export function playground(key: TopicKey): Playground | undefined {
  return existsSync(join(TRY_DIR, `${key}.json`)) ? load(`${key}.json`) : undefined;
}

const sqlValue = (v: unknown) => (v === null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replaceAll("'", "''")}'`);

/** The SQL that makes a sqlite playground's tables: its case's records from the game's data/cases.json, as the game has them. */
export function sqlSetup(play: Playground): string {
  const file = join(ROOT, "games", play.game, "data", "cases.json");
  const found = JSON.parse(readFileSync(file, "utf-8")).cases.find((c: { key: string }) => c.key === play.case);
  if (!found) throw new Error(`content/try/${play.key}.json: no case "${play.case}" in games/${play.game}/data/cases.json`);
  const tables = found.tables as Record<string, { columns: [string, string][]; rows: unknown[][] }>;
  return Object.entries(tables).map(([name, t]) =>
    `CREATE TABLE ${name} (${t.columns.map(([c, type]) => `${c} ${type}`).join(", ")});\n`
    + `INSERT INTO ${name} VALUES\n${t.rows.map((row) => `  (${row.map(sqlValue).join(", ")})`).join(",\n")};`).join("\n");
}
