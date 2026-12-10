/**
 * Holds "PUT vs PATCH" to real HTTP.
 *
 * Every slip the Short sends goes to a real HTTP server (Bun.serve) running
 * A Game About Nothing's own counter for the Jade Lantern
 * (games/nothing/http/counter.ts, with the counter's routes and fields read
 * from the game's data/episodes.json, the one Episode 3 teaches PUT and PATCH
 * at), with real fetch over a real socket, and what the Short prints must be
 * exactly what came back:
 *
 * - the status line, as the bytes on the wire say it (read off a raw TCP
 *   socket too, not only fetch's status and statusText);
 * - the headers the game shows (Content-Type, Location, ETag, Allow,
 *   WWW-Authenticate), in the game's order, and no others of those;
 * - the body, character for character;
 * - the data left behind: the booking panel ("ON THE BOOK") is read with a
 *   real GET /tables/3 before the first send and after every send, and must
 *   be what the Short shows there. The counter keeps its data from one send
 *   to the next, as a real one would.
 *
 * It also checks the slips themselves (the start slip and the Short's card
 * actions, applied the way page.html applies them, are the slip each send
 * says it sends, and the server got exactly that request), the claims the
 * dialogue and the description make without showing them (a PUT with the
 * whole booking is taken), the lesson's code blocks, and the rules the Short
 * teaches, on what really came back: the PUT with one field is refused and
 * changes nothing; the PATCH with the same one field is a 2xx, changes that
 * field and leaves every other field as it was.
 *
 *     bun content/shorts/nothing/nothing-put-vs-patch/verify.ts      (from the repo root)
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

/** What's on the book: a real GET of the item, which must change nothing. */
async function book(): Promise<string> {
  const before = structuredClone(state);
  const res = await fetch(`http://127.0.0.1:${server.port}${short.item}`, { headers: { Host: counter.host } });
  const text = await res.text();
  if (res.status !== 200) problems.push(`GET ${short.item} is ${res.status}, not 200`);
  if (!same(state, before)) problems.push(`GET ${short.item} changed the counter`);
  return text;
}

// --- The slips the page builds, what each send shows, and the book after ------

fresh();
const start = await book();
if (start !== short.book) problems.push(`on the book at the start: shown ${short.book}, real ${start}`);
let cards: string[] = [...short.slip];
const actions = short.beats.flatMap((b: any) => b.do ?? []);
const sent: { slip: string[]; status: number; book: string }[] = [];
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
    const b = await book();
    if (b !== a.book) problems.push(`send ${n}: on the book after it: shown ${a.book}, real ${b}`);
    sent.push({ slip: a.slip, status: r.status, book: b });
    console.log(`  ${a.slip.join(" ")} -> ${r.lines[0]}; on the book: ${b}`);
  }
}

// --- The rules the Short teaches, on what really came back --------------------

const put = sent.find((s) => s.slip[0] === "PUT");
const patch = sent.find((s) => s.slip[0] === "PATCH");
if (!put || !patch) problems.push("the Short should send a PUT and then a PATCH");
else {
  const putBody = JSON.parse(slipOf(put.slip).body), patchBody = JSON.parse(slipOf(patch.slip).body);
  if (!same(putBody, patchBody)) problems.push("the PUT and the PATCH should carry the same body, so only the method differs");
  if (Object.keys(putBody).length !== 1) problems.push("the trap is a PUT with one field");
  if (put.status < 400) problems.push(`the PUT with one field was taken (${put.status})`);
  if (put.book !== start) problems.push("the refused PUT changed the booking");
  if (patch.status < 200 || patch.status > 299) problems.push(`the PATCH was ${patch.status}`);
  const was = JSON.parse(put.book), now = JSON.parse(patch.book);
  for (const k of Object.keys(was)) {
    const want = k in patchBody ? patchBody[k] : was[k];
    if (!same(now[k], want)) problems.push(`after the PATCH, ${k} is ${JSON.stringify(now[k])}, not ${JSON.stringify(want)}`);
  }
  if (!same(Object.keys(now), Object.keys(was))) problems.push("the PATCH changed which fields the booking has");
}

// --- What the dialogue, the description and the lesson claim -----------------

for (const c of short.claims ?? []) {
  fresh();
  const r = await send(c.slip);
  const b = await book();
  if (!same(r.lines, c.response)) problems.push(`claim "${c.why}": ${c.slip.join(" | ")}\n  claimed: ${JSON.stringify(c.response)}\n  real:    ${JSON.stringify(r.lines)}`);
  else if (b !== c.book) problems.push(`claim "${c.why}": on the book after it: claimed ${c.book}, real ${b}`);
  else console.log(`  claim "${c.why}": ${r.lines[0]}; on the book: ${b}`);
}
// The description's three lines, each against what was sent or claimed.
const desc: string = short.youtube.description;
for (const s of [...sent.map((x, i) => ({ slip: x.slip, lines: actions.filter((a: any) => a.kind === "send")[i].response })),
                 ...(short.claims ?? []).map((c: any) => ({ slip: c.slip, lines: c.response }))]) {
  const sl = slipOf(s.slip);
  if (!desc.includes(`${sl.method} ${sl.path} ${sl.body} → ${s.lines[0]}`)) problems.push(`the description doesn't give ${sl.method} ${sl.body} → ${s.lines[0]}`);
}
for (const block of short.lesson) {
  const code: string[] = block.code;
  const reqLine = code[0].split(" ");
  const body = code.find((l) => l.startsWith("{"))!;
  const match = [...sent.map((x) => x.slip), ...(short.claims ?? []).map((c: any) => c.slip)]
    .find((sl) => { const p = slipOf(sl); return p.method === reqLine[0] && p.path === reqLine[1] && p.body === body; });
  if (!match) problems.push(`lesson "${block.label}": the Short never sends ${code[0]} ${body}`);
  const resp = code.indexOf("HTTP/1.1 200 OK");
  if (resp >= 0) {
    const s = actions.find((a: any) => a.kind === "send" && same(a.slip, match));
    if (!s || s.response[0] !== code[resp] || s.response[s.response.length - 1] !== code[resp + 1]) problems.push(`lesson "${block.label}": its response isn't the one that came back`);
  }
}

server.stop(true);
for (const p of problems) console.log(`PROBLEM ${p}`);
console.log(`VERIFY nothing-put-vs-patch result=${problems.length ? `FAIL ${problems.length}` : "ok"} sends=${sent.length} server=bun ${Bun.version}`);
process.exit(problems.length ? 1 : 0);
