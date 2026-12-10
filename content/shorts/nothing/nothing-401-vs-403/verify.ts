/**
 * Holds "401 vs 403" to real HTTP.
 *
 * Every slip the Short sends goes to a real HTTP server (Bun.serve) running
 * A Game About Nothing's own network counter (games/nothing/http/counter.ts,
 * with the counter's tokens and routes read from the game's
 * data/episodes.json), with real fetch over a real socket, and the response
 * the Short prints on screen (short.json's `response`, line for line) must be
 * exactly what came back:
 *
 * - the status line, as the bytes on the wire say it (read off a raw TCP
 *   socket too, not only fetch's status and statusText);
 * - the headers the game shows (Content-Type, Location, ETag, Allow,
 *   WWW-Authenticate), in the game's order, and no others of those;
 * - the body, character for character.
 *
 * It also checks the slips themselves: the cards the page puts on the slip
 * (the start slip and the Short's card actions, applied the way page.html
 * applies them) are the slip each send says it sends, and the server got
 * that request (method, path, Host, Authorization, Content-Type, body).
 * And it checks what the dialogue claims but the screen doesn't show
 * (short.json's `claims`: Lenny's token can read, and can't write), and the
 * rules RFC 9110 gives the codes the Short teaches: a 401 carries
 * WWW-Authenticate, a 201 carries Location, and a 403 to a slip that sends
 * the same token again is still a 403.
 *
 *     bun content/shorts/nothing/nothing-401-vs-403/verify.ts      (from the repo root)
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

// --- The server: the game's counter, every take from the same data -----------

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

/** Sends a slip as the Short does; the response as the game prints it. */
async function send(cards: string[]): Promise<{ lines: string[]; status: number; headers: Headers; text: string }> {
  const slip = slipOf(cards);
  fresh();
  const headers = new Headers({ Host: counter.host });
  for (const [n, v] of slip.headers) headers.append(n, v);
  const res = await fetch(`http://127.0.0.1:${server.port}${slip.path}`, { method: slip.method, headers, body: slip.body === "" ? undefined : slip.body });
  const text = await res.text();
  // What the server got is the slip, and nothing on the slip was lost.
  const g = got!;
  const where = cards.join(" | ");
  if (g.method !== slip.method || g.path !== slip.path || g.body !== slip.body) problems.push(`${where}: the server got ${g.method} ${g.path} ${g.body}`);
  if (g.headers["host"] !== counter.host) problems.push(`${where}: the server got Host ${g.headers["host"]}, the slip says ${counter.host}`);
  for (const [n, v] of slip.headers) if (g.headers[n.toLowerCase()] !== v) problems.push(`${where}: the server got ${n}: ${g.headers[n.toLowerCase()]}`);
  const line = `HTTP/1.1 ${res.status} ${res.statusText}`;
  fresh();
  const wire = await statusLine(slip);
  if (wire !== line) problems.push(`${where}: fetch says "${line}", the wire says "${wire}"`);
  const lines = [wire];
  for (const name of SHOWN) {
    const value = res.headers.get(name);
    if (value !== null) lines.push(`${name}: ${value}`);
  }
  if (text !== "") lines.push("", text);
  return { lines, status: res.status, headers: res.headers, text };
}

// --- The slips the page builds, and what each send shows ----------------------

let cards: string[] = [...short.slip];
let lastSent: string[] | null = null;
const actions = short.beats.flatMap((b: any) => b.do ?? []);
let sends = 0;
for (const a of actions) {
  if (a.kind === "card") {
    if (a.op === "add") cards.splice(a.index, 0, a.card);
    else if (a.op === "replace") {
      const i = cards.indexOf(a.from);
      if (i < 0) problems.push(`replace: "${a.from}" isn't on the slip`);
      else cards[i] = a.card;
    } else if (a.op === "redo") {
      if (!cards.includes(a.card)) problems.push(`redo: "${a.card}" isn't on the slip`);
    } else problems.push(`a card action with op ${a.op}`);
  }
  if (a.kind === "send") {
    sends++;
    if (!same(cards, a.slip)) problems.push(`send ${sends}: the page's slip is ${JSON.stringify(cards)}, but it says it sends ${JSON.stringify(a.slip)}`);
    const r = await send(a.slip);
    if (!same(r.lines, a.response)) problems.push(`send ${sends}: ${a.slip.join(" | ")}\n  shown: ${JSON.stringify(a.response)}\n  real:  ${JSON.stringify(r.lines)}`);
    // The rules the Short teaches, on what really came back.
    if (r.status === 401 && r.headers.get("WWW-Authenticate") === null) problems.push(`send ${sends}: a 401 with no WWW-Authenticate`);
    if (r.status === 201 && r.headers.get("Location") === null) problems.push(`send ${sends}: a 201 with no Location`);
    const auth = slipOf(a.slip).headers.find(([n]) => n === "Authorization");
    if (r.status === 401 && auth) problems.push(`send ${sends}: the Short says a 401 is for no token, but this slip has one`);
    if (r.status === 403 && !auth) problems.push(`send ${sends}: the Short says a 403 knows who you are, but this slip has no token`);
    if (lastSent && same(lastSent, a.slip) && r.status === 403) console.log(`  the same token again: still ${r.lines[0]}`);
    lastSent = a.slip;
    console.log(`  ${a.slip.slice(0, 3).join(" ")} -> ${r.lines[0]}`);
  }
}
if (sends === 0) problems.push("the Short sends nothing");

// --- What the dialogue claims without showing it -------------------------------

for (const c of short.claims ?? []) {
  const r = await send(c.slip);
  if (r.status !== c.status) problems.push(`claim "${c.why}": ${c.slip.join(" | ")} is ${r.lines[0]}, not ${c.status}`);
  else console.log(`  claim "${c.why}": ${r.lines[0]}`);
}

server.stop(true);
for (const p of problems) console.log(`PROBLEM ${p}`);
console.log(`VERIFY nothing-401-vs-403 result=${problems.length ? `FAIL ${problems.length}` : "ok"} sends=${sends} server=bun ${Bun.version}`);
process.exit(problems.length ? 1 : 0);
