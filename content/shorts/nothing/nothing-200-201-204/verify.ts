/**
 * Holds "200 vs 201 vs 204" to real HTTP.
 *
 * Every slip the Short sends goes to a real HTTP server (Bun.serve) running
 * A Game About Nothing's own counter for the Jade Lantern
 * (games/nothing/http/counter.ts, with the counter's routes and fields read
 * from the game's data/episodes.json), with real fetch over a real socket,
 * and what the Short prints must be exactly what came back:
 *
 * - the status line, as the bytes on the wire say it (read off a raw TCP
 *   socket too, not only fetch's status and statusText);
 * - the headers the game shows (Content-Type, Location, ETag, Allow,
 *   WWW-Authenticate), in the game's order, and no others of those;
 * - the body, character for character, and its size in bytes (the
 *   response panel's "BODY n BYTES", or "BODY: EMPTY" for 0), counted from fetch's body and again
 *   from the raw bytes after the blank line on the wire;
 * - the data left behind: "ON THE BOOK" is a real GET /tables, one row per
 *   table, read before the first send and after every send.
 *
 * It also checks the slips themselves (the start slip and the Short's card
 * actions, applied the way page.html applies them, are the slip each send
 * says it sends, and the server got exactly that request), the rule the
 * Short teaches on what really came back (the POST is a 201 Created with a
 * Location that the new table really lives at; a GET of that Location is a
 * 200 OK whose body is that table; a DELETE of it is a 204 No Content with
 * no Content-Type and not one byte of body, and the table is gone; fetch's
 * res.ok is true for all three, and only the GET's status is 200), the
 * claims in the description that the Short doesn't show (PUT and PATCH answer
 * 200 OK here), the description's lines and the lesson's code.
 *
 *     bun content/shorts/nothing/nothing-200-201-204/verify.ts      (from the repo root)
 */

import { readFileSync } from "node:fs";
import { connect } from "node:net";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { type Counter, type State, respond } from "../../../../games/nothing/http/counter.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "../../../..");
const ID = "nothing-200-201-204";
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const game = JSON.parse(readFileSync(join(REPO, "games/nothing/data/episodes.json"), "utf8"));
const counter: Counter = game.counters[short.counter];
if (!counter) throw new Error(`no counter "${short.counter}" in the game`);
if (short.host !== counter.host) throw new Error(`the slip says Host: ${short.host}, but the game's counter is ${counter.host}`);
const SHOWN = ["Content-Type", "Location", "ETag", "Allow", "WWW-Authenticate"];
const METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"];

const problems: string[] = [];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// --- The server: the game's counter ------------------------------------------

let state: State;
let got: { method: string; path: string; headers: Record<string, string>; body: string } | null = null;
const fresh = () => { state = { items: structuredClone(short.data), v: { ...short.versions } }; };
const server = Bun.serve({
  port: 0,
  async fetch(req) {
    const headers: Record<string, string> = {};
    req.headers.forEach((value, name) => { headers[name] = value; });
    got = { method: req.method, path: new URL(req.url).pathname, headers, body: await req.text() };
    const a = respond(counter, state, got);
    return new Response(a.body, { status: a.status, headers: a.headers });
  },
});

type Slip = { method: string; path: string; headers: [string, string][]; body: string };
function slipOf(cards: string[]): Slip {
  const out: Slip = { method: "", path: "", headers: [], body: "" };
  for (const card of cards) {
    if (METHODS.includes(card)) out.method = card;
    else if (card.startsWith("/")) out.path = card;
    else if (card.startsWith("{") || card.startsWith("[")) out.body = card;
    else { const at = card.indexOf(": "); out.headers.push([card.slice(0, at), card.slice(at + 2)]); }
  }
  return out;
}

/** The whole response as the bytes on the wire have it: the status line, the raw headers and the raw body. */
function onTheWire(slip: Slip): Promise<{ status: string; head: string[]; body: Buffer }> {
  return new Promise((done, fail) => {
    const sock = connect(server.port, "127.0.0.1");
    const chunks: Buffer[] = [];
    sock.on("data", (d) => { chunks.push(d); });
    sock.on("error", fail);
    sock.on("close", () => {
      const all = Buffer.concat(chunks);
      const end = all.indexOf("\r\n\r\n");
      const head = all.subarray(0, end).toString("latin1").split("\r\n");
      done({ status: head[0], head: head.slice(1), body: all.subarray(end + 4) });
    });
    const head = [`${slip.method} ${slip.path} HTTP/1.1`, `Host: ${counter.host}`, ...slip.headers.map(([n, v]) => `${n}: ${v}`)];
    if (slip.body !== "") head.push(`Content-Length: ${Buffer.byteLength(slip.body)}`);
    head.push("Connection: close");
    sock.write(head.join("\r\n") + "\r\n\r\n" + slip.body);
  });
}

/** Sends a slip as the Short does, to the counter as it stands; the response as the game prints it. */
async function send(cards: string[]) {
  const slip = slipOf(cards);
  const before = structuredClone(state);
  const headers = new Headers({ Host: counter.host });
  for (const [n, v] of slip.headers) headers.append(n, v);
  const res = await fetch(`http://127.0.0.1:${server.port}${slip.path}`, { method: slip.method, headers, body: slip.body === "" ? undefined : slip.body });
  const raw = new Uint8Array(await res.arrayBuffer());
  const text = new TextDecoder().decode(raw);
  const g = got!;
  const where = cards.join(" | ");
  if (g.method !== slip.method || g.path !== slip.path || g.body !== slip.body) problems.push(`${where}: the server got ${g.method} ${g.path} ${g.body}`);
  if (g.headers["host"] !== counter.host) problems.push(`${where}: the server got Host ${g.headers["host"]}, the slip says ${counter.host}`);
  for (const [n, v] of slip.headers) if (g.headers[n.toLowerCase()] !== v) problems.push(`${where}: the server got ${n}: ${g.headers[n.toLowerCase()]}`);
  for (const n of Object.keys(g.headers)) if (n === "content-type" && !slip.headers.some(([h]) => h.toLowerCase() === n)) problems.push(`${where}: the server got a Content-Type the slip hasn't got`);
  const line = `HTTP/1.1 ${res.status} ${res.statusText}`;
  // The same request again off a raw socket, from the same counter, for the
  // bytes on the wire; it must leave the counter as fetch's did.
  const after = structuredClone(state);
  state = before;
  const wire = await onTheWire(slip);
  if (wire.status !== line) problems.push(`${where}: fetch says "${line}", the wire says "${wire.status}"`);
  if (!same(state, after)) problems.push(`${where}: the raw request left the counter differently from fetch's`);
  if (wire.body.length !== raw.length) problems.push(`${where}: fetch read ${raw.length} bytes of body, the wire carried ${wire.body.length}`);
  const lines = [wire.status];
  for (const name of SHOWN) {
    const value = res.headers.get(name);
    if (value !== null) lines.push(`${name}: ${value}`);
  }
  if (text !== "") lines.push("", text);
  return { lines, status: res.status, ok: res.ok, text, bytes: raw.length, wireHead: wire.head };
}

/** What's on the book: a real GET of the collection, one row a table; it must change nothing. */
async function book(): Promise<string[]> {
  const before = structuredClone(state);
  const res = await fetch(`http://127.0.0.1:${server.port}${short.collection}`, { headers: { Host: counter.host } });
  const text = await res.text();
  if (res.status !== 200) problems.push(`GET ${short.collection} is ${res.status}, not 200`);
  if (!same(state, before)) problems.push(`GET ${short.collection} changed the counter`);
  const rows = JSON.parse(text);
  if (!Array.isArray(rows)) { problems.push(`GET ${short.collection} isn't a list`); return []; }
  const shown = rows.map((r: unknown) => JSON.stringify(r));
  if (`[${shown.join(",")}]` !== text) problems.push(`GET ${short.collection}: the rows aren't the body as sent (${text})`);
  return shown;
}

// --- The slips the page builds, what each send shows, and the book after ------

fresh();
const start = await book();
if (!same(start, short.book)) problems.push(`on the book at the start: shown ${JSON.stringify(short.book)}, real ${JSON.stringify(start)}`);
const cards: string[] = [...short.slip];
const actions = short.beats.flatMap((b: any) => b.do ?? []);
type Sent = Awaited<ReturnType<typeof send>> & { slip: string[]; before: string[]; book: string[] };
const sent: Sent[] = [];
let onBook = start;
for (const a of actions) {
  if (a.kind === "card") {
    if (a.op === "add") cards.splice(a.index, 0, a.card);
    else if (a.op === "replace") {
      const i = cards.indexOf(a.from);
      if (i < 0) problems.push(`replace: "${a.from}" isn't on the slip`);
      else cards[i] = a.card;
    } else if (a.op === "remove") {
      const i = cards.indexOf(a.card);
      if (i < 0) problems.push(`remove: "${a.card}" isn't on the slip`);
      else cards.splice(i, 1);
    } else problems.push(`a card action with op ${a.op}`);
  }
  if (a.kind === "reset") problems.push("this Short has no take two");
  if (a.kind === "send") {
    const n = sent.length + 1;
    if (!same(cards, a.slip)) problems.push(`send ${n}: the page's slip is ${JSON.stringify(cards)}, but it says it sends ${JSON.stringify(a.slip)}`);
    const r = await send(a.slip);
    if (!same(r.lines, a.response)) problems.push(`send ${n}: ${a.slip.join(" | ")}\n  shown: ${JSON.stringify(a.response)}\n  real:  ${JSON.stringify(r.lines)}`);
    if (a.bytes !== r.bytes) problems.push(`send ${n}: shown BODY ${a.bytes} BYTES, real ${r.bytes}`);
    const b = await book();
    if (!same(b, a.book)) problems.push(`send ${n}: on the book after it: shown ${JSON.stringify(a.book)}, real ${JSON.stringify(b)}`);
    sent.push({ ...r, slip: a.slip, before: onBook, book: b });
    onBook = b;
    console.log(`  ${a.slip.join(" ")} -> ${r.lines[0]}${r.lines.find((l) => l.startsWith("Location:")) ? ", " + r.lines.find((l) => l.startsWith("Location:")) : ""}; body ${r.bytes} bytes; res.ok ${r.ok}; on the book: ${b.length} table(s)`);
  }
}

// --- The rule the Short teaches, on what really came back --------------------

const [p, g, d] = sent;
const loc = (s: Sent) => (s.lines.find((l) => l.startsWith("Location: ")) ?? "").slice(10);
if (sent.length !== 3 || p.slip[0] !== "POST" || g.slip[0] !== "GET" || d.slip[0] !== "DELETE") problems.push("the Short should send a POST, then a GET, then a DELETE");
else {
  // 201: a new table, at its Location.
  if (p.status !== 201 || p.lines[0] !== "HTTP/1.1 201 Created") problems.push(`the POST was ${p.lines[0]}, not 201 Created`);
  const made = JSON.parse(p.text);
  if (!loc(p) || loc(p) !== `/tables/${made.id}`) problems.push(`the POST's Location (${loc(p)}) isn't where table ${made.id} lives`);
  if (p.book.length !== p.before.length + 1 || !p.book.includes(JSON.stringify(made)) || p.before.includes(JSON.stringify(made))) problems.push("the POST should leave one new table, the one it answered with");
  const body = JSON.parse(slipOf(p.slip).body);
  for (const k of Object.keys(body)) if (made[k] !== body[k]) problems.push(`the new table's ${k} isn't the body's`);
  // 200: the GET of that Location is the table, in the body.
  if (slipOf(g.slip).path !== loc(p)) problems.push(`the GET should go to the POST's Location, ${loc(p)}`);
  if (slipOf(g.slip).body !== "" || slipOf(g.slip).headers.length) problems.push("the GET should carry no body and no headers");
  if (g.status !== 200 || g.lines[0] !== "HTTP/1.1 200 OK") problems.push(`the GET was ${g.lines[0]}, not 200 OK`);
  if (g.text !== JSON.stringify(made)) problems.push(`the GET's body (${g.text}) isn't the table the POST made`);
  if (!same(g.book, g.before)) problems.push("the GET changed the book");
  // 204: the DELETE of it, and nothing comes back.
  if (slipOf(d.slip).path !== loc(p)) problems.push(`the DELETE should go to ${loc(p)}`);
  if (d.status !== 204 || !same(d.lines, ["HTTP/1.1 204 No Content"])) problems.push(`the DELETE answered ${JSON.stringify(d.lines)}, not a bare 204 No Content`);
  if (d.bytes !== 0 || d.text !== "") problems.push(`the 204 had ${d.bytes} bytes of body`);
  if (d.wireHead.some((h) => /^content-type:/i.test(h))) problems.push(`the 204 carried a Content-Type on the wire: ${d.wireHead.join(" | ")}`);
  if (d.wireHead.some((h) => /^content-length:\s*[1-9]/i.test(h))) problems.push(`the 204 claimed a body length on the wire: ${d.wireHead.join(" | ")}`);
  if (d.book.length !== d.before.length - 1 || d.book.includes(JSON.stringify(made))) problems.push("the DELETE should leave the table gone, and only that");
  console.log(`  204 on the wire: ${d.wireHead.length} header(s) (${d.wireHead.map((h) => h.split(":")[0]).join(", ")}), ${d.bytes} bytes of body`);
  // res.ok: true for every one of them, and only one is exactly 200.
  if (!sent.every((s) => s.ok)) problems.push("res.ok should be true for all three");
  if (sent.filter((s) => s.status === 200).length !== 1) problems.push("only the GET should be exactly 200");
}

// --- What the description and the lesson claim -------------------------------

for (const c of short.claims ?? []) {
  fresh();
  const r = await send(c.slip);
  if (!same(r.lines, c.response)) problems.push(`claim "${c.why}": ${c.slip.join(" | ")}\n  claimed: ${JSON.stringify(c.response)}\n  real:    ${JSON.stringify(r.lines)}`);
  else console.log(`  claim "${c.why}": ${r.lines[0]}`);
}
const desc: string = short.youtube.description;
for (const m of ["PUT", "PATCH"]) if (!(short.claims ?? []).some((c: any) => c.slip[0] === m)) problems.push(`no claim checks ${m}`);
const descLines = desc.split("\n").filter((l) => l.includes(" → "));
if (descLines.length !== sent.length) problems.push(`the description gives ${descLines.length} sends, the Short makes ${sent.length}`);
sent.forEach((s, i) => {
  const sl = slipOf(s.slip);
  const want = `${sl.method} ${sl.path}${sl.body ? " " + sl.body : ""} → ${s.lines[0]}`;
  const l = descLines[i] ?? "";
  if (!l.startsWith(want)) { problems.push(`the description's line ${i + 1} should start "${want}": ${l}`); return; }
  const rest = l.slice(want.length);
  const location = s.lines.find((x) => x.startsWith("Location: "));
  const ok = location ? rest === `, ${location}` : s.bytes === 0 ? rest === ", no body" : rest === `, ${s.text}`;
  if (!ok) problems.push(`the description's line ${i + 1} ends "${rest}"`);
});
if (/[<>]/.test(desc + short.youtube.title)) problems.push("a < or > in the YouTube form");
for (const block of short.lesson) {
  const code: string[] = block.code;
  const [method, path] = code[0].split(" ");
  const s = sent.find((x) => { const q = slipOf(x.slip); return q.method === method && q.path === path; });
  if (!s) { problems.push(`lesson "${block.label}": the Short doesn't send ${code[0]}`); continue; }
  const q = slipOf(s.slip);
  const req = [code[0], ...q.headers.map(([n, v]) => `${n}: ${v}`), ...(q.body ? ["", q.body] : [])];
  if (!same(code.slice(0, req.length), req) || code[0] !== `${method} ${path} HTTP/1.1`) problems.push(`lesson "${block.label}": the request isn't the slip sent`);
  const resp = code.slice(req.length + 1);
  if (code[req.length] !== "") problems.push(`lesson "${block.label}": no blank line before the response`);
  // The response: a run of the real one's lines from its status line on (a header may be left out, nothing added).
  let k = 0;
  for (const l of resp) { while (k < s.lines.length && s.lines[k] !== l) k++; if (k === s.lines.length) { problems.push(`lesson "${block.label}": "${l}" isn't in the real answer, in order`); break; } k++; }
  if (resp[0] !== s.lines[0]) problems.push(`lesson "${block.label}": should start with the status line`);
}

server.stop(true);
for (const q of problems) console.log(`PROBLEM ${q}`);
console.log(`VERIFY ${ID} result=${problems.length ? `FAIL ${problems.length}` : "ok"} sends=${sent.length} server=bun ${Bun.version}`);
process.exit(problems.length ? 1 : 0);
