/**
 * Holds "POST vs PUT" to real HTTP.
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
 * - the body, character for character;
 * - the data left behind: the "ON THE BOOK" panel is a real GET /tables,
 *   one row per table, read before the first send, after every send and
 *   after the take-two reset, and must be what the Short shows there. The
 *   counter keeps its data from one send to the next, as a real one would;
 *   "take two" puts it back as the Short found it, as a new take does in the
 *   game.
 *
 * It also checks the slips themselves (the start slip and the Short's card
 * actions, applied the way page.html applies them, are the slip each send
 * says it sends, and the server got exactly that request), the claim Stu
 * makes without showing it (PUT ten times leaves what PUT once does), the
 * description's lines and the lesson's code, and the rule the Short teaches,
 * on what really came back: the same POST twice made two new tables, each a
 * 201 with its own Location; the same PUT twice answered the same both times
 * and left the book exactly as the first one did, one table and no more.
 *
 *     bun content/shorts/nothing/nothing-post-vs-put/verify.ts      (from the repo root)
 */

import { readFileSync } from "node:fs";
import { connect } from "node:net";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { type Counter, type State, respond } from "../../../../games/nothing/http/counter.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "../../../..");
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

/** The first line of the response, as the bytes on the wire have it. */
function statusLine(slip: Slip): Promise<string> {
  return new Promise((done, fail) => {
    const sock = connect(server.port, "127.0.0.1");
    let data = "";
    sock.on("data", (d) => { data += d.toString("latin1"); });
    sock.on("error", fail);
    sock.on("close", () => done(data.split("\r\n")[0]));
    const head = [`${slip.method} ${slip.path} HTTP/1.1`, `Host: ${counter.host}`, ...slip.headers.map(([n, v]) => `${n}: ${v}`)];
    if (slip.body !== "") head.push(`Content-Length: ${Buffer.byteLength(slip.body)}`);
    head.push("Connection: close");
    sock.write(head.join("\r\n") + "\r\n\r\n" + slip.body);
  });
}

/** Sends a slip as the Short does, to the counter as it stands; the response as the game prints it. */
async function send(cards: string[]): Promise<{ lines: string[]; status: number; text: string }> {
  const slip = slipOf(cards);
  const before = structuredClone(state);
  const headers = new Headers({ Host: counter.host });
  for (const [n, v] of slip.headers) headers.append(n, v);
  const res = await fetch(`http://127.0.0.1:${server.port}${slip.path}`, { method: slip.method, headers, body: slip.body === "" ? undefined : slip.body });
  const text = await res.text();
  const g = got!;
  const where = cards.join(" | ");
  if (g.method !== slip.method || g.path !== slip.path || g.body !== slip.body) problems.push(`${where}: the server got ${g.method} ${g.path} ${g.body}`);
  if (g.headers["host"] !== counter.host) problems.push(`${where}: the server got Host ${g.headers["host"]}, the slip says ${counter.host}`);
  for (const [n, v] of slip.headers) if (g.headers[n.toLowerCase()] !== v) problems.push(`${where}: the server got ${n}: ${g.headers[n.toLowerCase()]}`);
  const line = `HTTP/1.1 ${res.status} ${res.statusText}`;
  // The same request again off a raw socket, from the same counter, for the
  // status line's bytes; it must leave the counter as fetch's did.
  const after = structuredClone(state);
  state = before;
  const wire = await statusLine(slip);
  if (wire !== line) problems.push(`${where}: fetch says "${line}", the wire says "${wire}"`);
  if (!same(state, after)) problems.push(`${where}: the raw request left the counter differently from fetch's`);
  const lines = [wire];
  for (const name of SHOWN) {
    const value = res.headers.get(name);
    if (value !== null) lines.push(`${name}: ${value}`);
  }
  if (text !== "") lines.push("", text);
  return { lines, status: res.status, text };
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
  // The rows, each as it sits in the real body: the body is exactly them, joined.
  const shown = rows.map((r: unknown) => JSON.stringify(r));
  if (`[${shown.join(",")}]` !== text) problems.push(`GET ${short.collection}: the rows aren't the body as sent (${text})`);
  return shown;
}

// --- The slips the page builds, what each send shows, and the book after ------

fresh();
const start = await book();
if (!same(start, short.book)) problems.push(`on the book at the start: shown ${JSON.stringify(short.book)}, real ${JSON.stringify(start)}`);
let cards: string[] = [...short.slip];
const actions = short.beats.flatMap((b: any) => b.do ?? []);
type Sent = { slip: string[]; status: number; lines: string[]; before: string[]; book: string[] };
const sent: Sent[] = [];
let onBook = start;
for (const a of actions) {
  if (a.kind === "card") {
    if (a.op === "add") cards.splice(a.index, 0, a.card);
    else if (a.op === "replace") {
      const i = cards.indexOf(a.from);
      if (i < 0) problems.push(`replace: "${a.from}" isn't on the slip`);
      else cards[i] = a.card;
    } else problems.push(`a card action with op ${a.op}`);
  }
  if (a.kind === "reset") {
    fresh();
    const b = await book();
    if (!same(b, a.book)) problems.push(`take two: on the book: shown ${JSON.stringify(a.book)}, real ${JSON.stringify(b)}`);
    if (!same(b, short.book)) problems.push("take two doesn't put the counter back as the Short found it");
    onBook = b;
    console.log(`  take two: on the book: ${b.join(" ")}`);
  }
  if (a.kind === "send") {
    const n = sent.length + 1;
    if (!same(cards, a.slip)) problems.push(`send ${n}: the page's slip is ${JSON.stringify(cards)}, but it says it sends ${JSON.stringify(a.slip)}`);
    const r = await send(a.slip);
    if (!same(r.lines, a.response)) problems.push(`send ${n}: ${a.slip.join(" | ")}\n  shown: ${JSON.stringify(a.response)}\n  real:  ${JSON.stringify(r.lines)}`);
    const b = await book();
    if (!same(b, a.book)) problems.push(`send ${n}: on the book after it: shown ${JSON.stringify(a.book)}, real ${JSON.stringify(b)}`);
    sent.push({ slip: a.slip, status: r.status, lines: r.lines, before: onBook, book: b });
    onBook = b;
    console.log(`  ${a.slip.join(" ")} -> ${r.lines[0]}${r.lines.find((l) => l.startsWith("Location:")) ? ", " + r.lines.find((l) => l.startsWith("Location:")) : ""}; on the book: ${b.length} table(s)`);
  }
}

// --- The rule the Short teaches, on what really came back --------------------

const posts = sent.filter((s) => s.slip[0] === "POST");
const puts = sent.filter((s) => s.slip[0] === "PUT");
if (posts.length !== 2 || puts.length !== 2) problems.push("the Short should send the same POST twice and then the same PUT twice");
else {
  const [p1, p2] = posts, [u1, u2] = puts;
  if (!same(p1.slip, p2.slip)) problems.push("the two POSTs should be the same slip");
  if (!same(u1.slip, u2.slip)) problems.push("the two PUTs should be the same slip");
  if (!same(slipOf(p1.slip).body, slipOf(u1.slip).body)) problems.push("the POST and the PUT should carry the same body");
  if (sent.indexOf(p2) !== sent.indexOf(p1) + 1 || sent.indexOf(u2) !== sent.indexOf(u1) + 1) problems.push("each pair should be sent back to back");
  // POST twice: two 201s, two different Locations, two new tables, each the body with its id.
  const loc = (s: Sent) => (s.lines.find((l) => l.startsWith("Location: ")) ?? "").slice(10);
  if (p1.status !== 201 || p2.status !== 201) problems.push(`the POSTs were ${p1.status} and ${p2.status}, not 201 and 201`);
  if (!loc(p1) || !loc(p2) || loc(p1) === loc(p2)) problems.push(`the POSTs' Locations should be two different addresses: ${loc(p1)}, ${loc(p2)}`);
  if (p2.book.length !== p1.before.length + 2) problems.push(`two POSTs should leave two more tables: ${p1.before.length} → ${p2.book.length}`);
  const body = JSON.parse(slipOf(p1.slip).body);
  for (const s of [p1, p2]) {
    const made = JSON.parse(s.lines[s.lines.length - 1]);
    if (`/tables/${made.id}` !== loc(s)) problems.push(`a POST made table ${made.id} but its Location says ${loc(s)}`);
    if (!s.book.includes(JSON.stringify(made))) problems.push(`table ${made.id} isn't on the book after its POST`);
    for (const k of Object.keys(body)) if (made[k] !== body[k]) problems.push(`table ${made.id}'s ${k} isn't the body's`);
  }
  // PUT twice: the same answer twice, the book after the second exactly as after the first, no new table.
  if (u1.status !== 200 || u2.status !== 200) problems.push(`the PUTs were ${u1.status} and ${u2.status}`);
  if (!same(u1.lines, u2.lines)) problems.push("the two PUTs should answer the same");
  if (!same(u1.book, u2.book)) problems.push("the second PUT changed the book");
  if (u2.book.length !== u1.before.length) problems.push(`two PUTs changed how many tables there are: ${u1.before.length} → ${u2.book.length}`);
  const path = slipOf(u1.slip).path, id = Number(path.split("/").pop());
  const row = u2.book.map((r) => JSON.parse(r)).find((r) => r.id === id);
  if (!row || !same(row, { id, ...JSON.parse(slipOf(u1.slip).body) })) problems.push(`after the PUTs, table ${id} isn't the body put there`);
}

// --- What the dialogue, the description and the lesson claim -----------------

for (const c of short.claims ?? []) {
  fresh();
  let last: string[] = [];
  const books: string[][] = [];
  for (let i = 0; i < (c.times ?? 1); i++) {
    const r = await send(c.slip);
    if (i > 0 && !same(r.lines, last)) problems.push(`claim "${c.why}": send ${i + 1} answered differently`);
    last = r.lines;
    books.push(await book());
  }
  if (!same(last, c.response)) problems.push(`claim "${c.why}": ${c.slip.join(" | ")}\n  claimed: ${JSON.stringify(c.response)}\n  real:    ${JSON.stringify(last)}`);
  else if (!books.every((b) => same(b, c.book))) problems.push(`claim "${c.why}": on the book: claimed ${JSON.stringify(c.book)}, real ${JSON.stringify(books)}`);
  else console.log(`  claim "${c.why}": ${c.times ?? 1} sends, ${last[0]} each time; on the book: ${books[books.length - 1].join(" ")}`);
}
// The description: one line per send, in order, each against what came back.
const desc: string = short.youtube.description;
const descLines = desc.split("\n").filter((l) => l.includes(" → "));
if (descLines.length !== sent.length) problems.push(`the description gives ${descLines.length} sends, the Short makes ${sent.length}`);
sent.forEach((s, i) => {
  const sl = slipOf(s.slip);
  const want = `${sl.method} ${sl.path} ${sl.body} → ${s.lines[0]}`;
  const l = descLines[i] ?? "";
  if (!l.startsWith(want)) problems.push(`the description's line ${i + 1} should start "${want}": ${l}`);
  const rest = l.slice(want.length);
  const loc = s.lines.find((x) => x.startsWith("Location: "));
  if (loc && rest !== `, ${loc}`) problems.push(`the description's line ${i + 1} should end with ${loc}`);
  if (!loc && rest !== "" && rest !== ", still one table") problems.push(`the description's line ${i + 1} adds "${rest}"`);
  if (rest === ", still one table" && !(s.book.length === 1 && i > 0 && same(s.book, sent[i - 1].book))) problems.push(`the description's line ${i + 1} says "still one table"`);
});
// The lesson: the request is one the Short sends, and the responses are the ones that came back.
for (const block of short.lesson) {
  const code: string[] = block.code;
  const [method, path] = code[0].split(" ");
  const body = code.find((l) => l.startsWith("{"))!;
  const pair = sent.filter((s) => { const p = slipOf(s.slip); return p.method === method && p.path === path && p.body === body; });
  if (pair.length !== 2) { problems.push(`lesson "${block.label}": the Short doesn't send ${code[0]} ${body} twice`); continue; }
  if (!code.includes(slipOf(pair[0].slip).headers.map(([n, v]) => `${n}: ${v}`)[0])) problems.push(`lesson "${block.label}": its headers aren't the slip's`);
  const after = code.slice(code.indexOf(body) + 1).filter((l) => l !== "");
  const real = pair.flatMap((s) => s.lines.filter((l) => l.startsWith("HTTP/") || l.startsWith("Location: ")));
  if (method === "POST" && !same(after, real)) problems.push(`lesson "${block.label}": shows ${JSON.stringify(after)}, real ${JSON.stringify(real)}`);
  if (method === "PUT" && !same(after, [pair[1].lines[0], pair[1].lines[pair[1].lines.length - 1]])) problems.push(`lesson "${block.label}": its response isn't the one that came back`);
}

server.stop(true);
for (const p of problems) console.log(`PROBLEM ${p}`);
console.log(`VERIFY nothing-post-vs-put result=${problems.length ? `FAIL ${problems.length}` : "ok"} sends=${sent.length} server=bun ${Bun.version}`);
process.exit(problems.length ? 1 : 0);
