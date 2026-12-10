/**
 * Holds "404 vs 405" to real HTTP.
 *
 * Every slip the Short sends goes to a real HTTP server (Bun.serve) running
 * A Game About Nothing's own broth counter, Kasimir's (games/nothing/http/
 * counter.ts, with the counter's routes and its one word, "Next!", read from
 * the game's data/episodes.json), with real fetch over a real socket, and the
 * response the Short prints on screen (short.json's `response`, line for
 * line) must be exactly what came back:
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
 * that request. It checks what the dialogue claims without showing it
 * (short.json's `claims`: nothing is at /order/30 for any method, and
 * /orders/30 is there), the description's and the lesson's lines, and the
 * rules RFC 9110 gives the codes the Short teaches, on what really came back:
 * a 405 MUST carry Allow; the method that got the 405 isn't in it; the method
 * the fix switches to is; the fix keeps the path and the body and changes
 * only the method; a 404's path is a path the 405 was not (only the path
 * changed between them).
 *
 *     bun content/shorts/nothing/nothing-404-vs-405/verify.ts      (from the repo root)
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
const actions = short.beats.flatMap((b: any) => b.do ?? []);
const sent: { slip: string[]; status: number; allow: string[] | null; lines: string[] }[] = [];
for (const a of actions) {
  if (a.kind === "card") {
    if (a.op === "add") cards.splice(a.index, 0, a.card);
    else if (a.op === "replace") {
      const i = cards.indexOf(a.from);
      if (i < 0) problems.push(`replace: "${a.from}" isn't on the slip`);
      else cards[i] = a.card;
    } else problems.push(`a card action with op ${a.op}`);
  }
  if (a.kind === "send") {
    const n = sent.length + 1;
    if (!same(cards, a.slip)) problems.push(`send ${n}: the page's slip is ${JSON.stringify(cards)}, but it says it sends ${JSON.stringify(a.slip)}`);
    const r = await send(a.slip);
    if (!same(r.lines, a.response)) problems.push(`send ${n}: ${a.slip.join(" | ")}\n  shown: ${JSON.stringify(a.response)}\n  real:  ${JSON.stringify(r.lines)}`);
    const allowHeader = r.headers.get("Allow");
    const allow = allowHeader === null ? null : allowHeader.split(", ");
    // RFC 9110 15.5.6: a 405 MUST carry Allow, and the method it refused isn't in it.
    if (r.status === 405 && allow === null) problems.push(`send ${n}: a 405 with no Allow`);
    if (r.status === 405 && allow && allow.includes(slipOf(a.slip).method)) problems.push(`send ${n}: a 405 whose Allow lists the method it refused`);
    // Kasimir's "Next!" is the body of every no: the status is what tells them apart.
    if (r.status >= 400 && r.text !== JSON.stringify({ error: "Next!" })) problems.push(`send ${n}: Kasimir said ${r.text}, not "Next!"`);
    sent.push({ slip: a.slip, status: r.status, allow, lines: r.lines });
    console.log(`  ${a.slip.slice(0, 2).join(" ")} -> ${r.lines[0]}${allowHeader ? `, Allow: ${allowHeader}` : ""}`);
  }
}
// The story the Short tells: a 404, then only the path changes and it's a 405,
// then only the method changes, to one the 405's Allow listed, and it's a 2xx.
const statuses = sent.map((s) => s.status);
if (!same(statuses, [404, 405, 200])) problems.push(`the sends came back ${statuses.join(", ")}, not 404, 405, 200`);
else {
  const [a, b, c] = sent.map((s) => slipOf(s.slip));
  if (a.method !== b.method || a.body !== b.body || !same(a.headers, b.headers) || a.path === b.path) problems.push("between the 404 and the 405, something besides the path changed");
  if (b.path !== c.path || b.body !== c.body || !same(b.headers, c.headers) || b.method === c.method) problems.push("between the 405 and the 200, something besides the method changed");
  if (!sent[1].allow!.includes(c.method)) problems.push(`the fix sends ${c.method}, which the 405's Allow doesn't list`);
}

// --- What the dialogue, the description and the lesson claim -----------------

for (const c of short.claims ?? []) {
  const r = await send(c.slip);
  if (r.status !== c.status) problems.push(`claim "${c.why}": ${c.slip.join(" | ")} is ${r.lines[0]}, not ${c.status}`);
  else console.log(`  claim "${c.why}": ${r.lines[0]}`);
}
// "Nothing there": the 404's path is a 404 for every method.
const missing = slipOf(sent[0].slip);
for (const m of METHODS) {
  const cardsM = [m, missing.path, ...(["POST", "PUT", "PATCH"].includes(m) ? [`Content-Type: application/json`, missing.body] : [])];
  const r = await send(cardsM);
  if (r.status !== 404) problems.push(`${m} ${missing.path} is ${r.lines[0]}: the Short says nothing's there`);
}
const desc: string = short.youtube.description;
for (const s of sent) {
  const sl = slipOf(s.slip);
  const said = sl.method === "PATCH" ? `${sl.method} ${sl.path} ${sl.body} → ${s.lines[0]}` : `${sl.method} ${sl.path} → ${s.lines[0]}`;
  if (!desc.includes(said)) problems.push(`the description doesn't say "${said}"`);
  const allowLine = s.lines.find((l) => l.startsWith("Allow: "));
  if (allowLine && !desc.includes(allowLine)) problems.push(`the description doesn't give "${allowLine}"`);
}
for (const block of short.lesson) {
  const code: string[] = block.code;
  const [method, path] = code[0].split(" ");
  const s = sent.find((x) => { const p = slipOf(x.slip); return p.method === method && p.path === path; });
  if (!s) { problems.push(`lesson "${block.label}": ${code[0]} isn't sent in the Short`); continue; }
  const p = slipOf(s.slip);
  for (const l of code.slice(1)) {
    if (l === "") continue;
    const onSlip = l.startsWith("{") ? l === p.body : p.headers.some(([n, v]) => `${n}: ${v}` === l);
    if (!onSlip && !s.lines.includes(l)) problems.push(`lesson "${block.label}": "${l}" is neither on the slip nor in the answer`);
  }
}

server.stop(true);
for (const p of problems) console.log(`PROBLEM ${p}`);
console.log(`VERIFY nothing-404-vs-405 result=${problems.length ? `FAIL ${problems.length}` : "ok"} sends=${sent.length} server=bun ${Bun.version}`);
process.exit(problems.length ? 1 : 0);
